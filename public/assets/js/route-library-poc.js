const routeLibrary = document.querySelector("[data-route-library]");

if (routeLibrary) {
  const routeCards = [...routeLibrary.querySelectorAll("[data-route-card]")];
  const routeMaps = new WeakMap();
  const routeMapPromises = new WeakMap();
  const routeDataPromises = new Map();
  let activeRouteCard = null;
  let leafletPromise = null;

  function loadStylesheet() {
    const href = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css";
    if (document.querySelector('link[data-leaflet-styles]')) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = href;
      stylesheet.dataset.leafletStyles = "";
      stylesheet.onload = resolve;
      stylesheet.onerror = () => {
        stylesheet.remove();
        reject(new Error("Could not load Leaflet styles."));
      };
      document.head.append(stylesheet);
    });
  }

  function loadScript() {
    const src = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js";
    if (window.L) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        reject(new Error("Could not load Leaflet."));
      };
      document.head.append(script);
    });
  }

  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (!leafletPromise) {
      leafletPromise = Promise.all([loadStylesheet(), loadScript()])
        .then(() => {
          if (!window.L) throw new Error("Leaflet loaded without exposing its map API.");
          return window.L;
        })
        .catch((error) => {
          leafletPromise = null;
          throw error;
        });
    }
    return leafletPromise;
  }

  function loadRouteData(url) {
    if (!routeDataPromises.has(url)) {
      routeDataPromises.set(url, fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error(`Route preview request failed with HTTP ${response.status}.`);
          return response.text();
        })
        .then((source) => {
          const xml = new DOMParser().parseFromString(source, "application/xml");
          if (xml.querySelector("parsererror")) throw new Error("The route preview is not valid GPX.");

          const trackPoints = [...xml.getElementsByTagNameNS("*", "trkpt")];
          const routePoints = trackPoints.length > 0
            ? trackPoints
            : [...xml.getElementsByTagNameNS("*", "rtept")];
          const points = routePoints.map((point) => [
            Number(point.getAttribute("lat")),
            Number(point.getAttribute("lon")),
          ]);
          if (points.length < 2 || points.some((point) =>
            !Number.isFinite(point[0]) || !Number.isFinite(point[1]))) {
            throw new Error("The route preview has fewer than two valid points.");
          }
          return points;
        })
        .catch((error) => {
          routeDataPromises.delete(url);
          throw error;
        }));
    }
    return routeDataPromises.get(url);
  }

  function distanceInKilometers(points) {
    const earthRadiusKm = 6371;
    let distance = 0;

    for (let index = 1; index < points.length; index++) {
      const [previousLatitude, previousLongitude] = points[index - 1].map((value) => value * Math.PI / 180);
      const [latitude, longitude] = points[index].map((value) => value * Math.PI / 180);
      const latitudeDelta = latitude - previousLatitude;
      const longitudeDelta = longitude - previousLongitude;
      const arc = 2 * Math.asin(Math.sqrt(
        Math.sin(latitudeDelta / 2) ** 2
        + Math.cos(previousLatitude) * Math.cos(latitude) * Math.sin(longitudeDelta / 2) ** 2,
      ));
      distance += earthRadiusKm * arc;
    }

    return distance;
  }

  function fitRoute(state) {
    state.map.fitBounds(state.routeLayer.getBounds(), { padding: [28, 28] });
  }

  function createRouteMap(card, leaflet, points) {
    const mapElement = card.querySelector("[data-route-map]");
    const map = leaflet.map(mapElement);
    const routeLayer = leaflet.polyline(points, {
      color: "#f04b91",
      opacity: 0.95,
      weight: 5,
    }).addTo(map);

    leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    leaflet.circleMarker(points[0], {
      color: "#f04b91",
      fillColor: "#ffffff",
      fillOpacity: 1,
      radius: 7,
      weight: 3,
    }).addTo(map).bindPopup("Start");
    leaflet.circleMarker(points[points.length - 1], {
      color: "#101010",
      fillColor: "#ffffff",
      fillOpacity: 1,
      radius: 6,
      weight: 3,
    }).addTo(map).bindPopup("Finish");
    leaflet.control.scale({ imperial: true, metric: true }).addTo(map);

    const state = { map, routeLayer };
    const distanceKm = distanceInKilometers(points);
    const distanceMiles = distanceKm * 0.621371;
    card.querySelector("[data-route-distance]").textContent =
      `${distanceMiles.toFixed(1)} mi (${distanceKm.toFixed(1)} km)`;
    card.querySelector("[data-route-points]").textContent = points.length.toLocaleString();
    card.querySelector("[data-route-status]").textContent =
      "Pan and zoom the map, inspect the endpoints, or fit the full route.";
    card.querySelector("[data-fit-route]").disabled = false;
    fitRoute(state);
    return state;
  }

  async function showRouteMap(card) {
    const existingMap = routeMaps.get(card);
    if (existingMap) {
      requestAnimationFrame(() => {
        existingMap.map.invalidateSize();
        fitRoute(existingMap);
      });
      return;
    }

    let mapPromise = routeMapPromises.get(card);
    if (!mapPromise) {
      mapPromise = Promise.all([
        loadLeaflet(),
        loadRouteData(card.dataset.gpxUrl),
      ]).then(([leaflet, points]) => createRouteMap(card, leaflet, points));
      routeMapPromises.set(card, mapPromise);
    }

    try {
      const routeMap = await mapPromise;
      routeMaps.set(card, routeMap);
      requestAnimationFrame(() => {
        routeMap.map.invalidateSize();
        fitRoute(routeMap);
      });
    } catch (error) {
      routeMapPromises.delete(card);
      card.querySelector("[data-route-status]").textContent = error.message;
      console.error("Could not open the route preview:", error);
    }
  }

  routeCards.forEach((card) => {
    const toggle = card.querySelector("[data-route-toggle]");
    const detail = card.querySelector("[data-route-detail]");
    const fitButton = card.querySelector("[data-fit-route]");

    toggle.addEventListener("click", () => {
      activeRouteCard = activeRouteCard === card ? null : card;

      routeCards.forEach((routeCard) => {
        const isExpanded = routeCard === activeRouteCard;
        routeCard.classList.toggle("is-expanded", isExpanded);
        routeCard.querySelector("[data-route-toggle]").setAttribute("aria-expanded", String(isExpanded));
        routeCard.querySelector("[data-route-detail]").hidden = !isExpanded;
        const toggleCopy = routeCard.querySelector("[data-route-toggle-copy]");
        if (toggleCopy) {
          toggleCopy.textContent = isExpanded
            ? "Close"
            : routeCard.dataset.gpxUrl
              ? "Open map"
              : "View placeholder";
        }
      });

      if (activeRouteCard && activeRouteCard.dataset.gpxUrl) {
        activeRouteCard.querySelector("[data-route-map-panel]").hidden = false;
        showRouteMap(activeRouteCard);
      }
    });

    if (fitButton) {
      fitButton.addEventListener("click", () => {
        const routeMap = routeMaps.get(card);
        if (routeMap) fitRoute(routeMap);
      });
    }
  });
}
