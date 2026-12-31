const loadButton = document.querySelector("#load-gpx-demos");
const demoStatus = document.querySelector("#gpx-demo-status");
const leafletMapElement = document.querySelector("#leaflet-demo-map");
const mapLibreElement = document.querySelector("#maplibre-demo-map");
const previewGpxUrl = "assets/gpx/Lunch_Ride_preview.gpx";
const leafletVersion = "1.9.4";
const mapLibreVersion = "5.7.1";

function loadStylesheet(id, href) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`#${id}`);
    if (existing) {
      resolve();
      return;
    }

    const stylesheet = document.createElement("link");
    stylesheet.id = id;
    stylesheet.rel = "stylesheet";
    stylesheet.href = href;
    stylesheet.onload = resolve;
    stylesheet.onerror = () => reject(new Error(`Could not load map stylesheet: ${href}`));
    document.head.append(stylesheet);
  });
}

function loadScript(id, src, globalName) {
  return new Promise((resolve, reject) => {
    if (window[globalName]) {
      resolve();
      return;
    }

    const existing = document.querySelector(`#${id}`);
    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", () => reject(new Error(`Could not load map library: ${src}`)), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = id;
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load map library: ${src}`));
    document.head.append(script);
  });
}

async function loadRoutePreview() {
  const response = await fetch(previewGpxUrl);
  if (!response.ok) {
    throw new Error(`Route preview request failed with HTTP ${response.status}.`);
  }

  const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
  if (xml.querySelector("parsererror")) {
    throw new Error("The simplified GPX preview is not valid XML.");
  }

  const points = [...xml.getElementsByTagNameNS("*", "trkpt")].map((point) => {
    const latitude = Number(point.getAttribute("lat"));
    const longitude = Number(point.getAttribute("lon"));
    const elevationElement = point.getElementsByTagNameNS("*", "ele")[0];
    const elevation = elevationElement ? Number(elevationElement.textContent) : null;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(elevation)) {
      throw new Error("The simplified GPX preview contains an invalid route point.");
    }
    return { latitude, longitude, elevation };
  });

  if (points.length < 2) {
    throw new Error("The simplified GPX preview has fewer than two route points.");
  }

  let distanceMeters = 0;
  let ascentMeters = 0;
  const cumulativeDistances = [0];
  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1];
    const current = points[index];
    distanceMeters += distanceBetween(previous, current);
    ascentMeters += Math.max(0, current.elevation - previous.elevation);
    cumulativeDistances.push(distanceMeters);
  }

  return {
    points,
    coordinates: points.map((point) => [point.longitude, point.latitude]),
    distanceMeters,
    ascentMeters,
    cumulativeDistances,
  };
}

function distanceBetween(first, second) {
  const radians = Math.PI / 180;
  const latitudeDelta = (second.latitude - first.latitude) * radians;
  const longitudeDelta = (second.longitude - first.longitude) * radians;
  const latitude1 = first.latitude * radians;
  const latitude2 = second.latitude * radians;
  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(latitude1) * Math.cos(latitude2) * Math.sin(longitudeDelta / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function showRouteSummary(route) {
  for (const summary of document.querySelectorAll("[data-route-summary]")) {
    summary.hidden = false;
    summary.querySelector("[data-route-distance]").textContent = `${(route.distanceMeters / 1609.344).toFixed(1)} mi`;
    summary.querySelector("[data-route-climb]").textContent = `${Math.round(route.ascentMeters * 3.28084)} ft`;
  }

  for (const profile of document.querySelectorAll("[data-route-profile]")) {
    profile.hidden = false;
    renderElevationProfile(profile.querySelector("svg"), route);
  }
}

function renderElevationProfile(svg, route) {
  const width = 600;
  const height = 120;
  const padding = 8;
  const elevations = route.points.map((point) => point.elevation);
  const minimum = Math.min(...elevations);
  const maximum = Math.max(...elevations);
  const range = Math.max(1, maximum - minimum);
  const maxDistance = Math.max(1, route.distanceMeters);

  const coordinates = route.points.map((point, index) => {
    const x = padding + (route.cumulativeDistances[index] / maxDistance) * (width - padding * 2);
    const y = height - padding - ((point.elevation - minimum) / range) * (height - padding * 2);
    return [x, y];
  });
  const linePath = coordinates.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const fillPath = `${linePath} L${coordinates[coordinates.length - 1][0].toFixed(1)} ${height - padding} L${padding} ${height - padding} Z`;

  svg.innerHTML = `<path class="gpx-profile-fill" d="${fillPath}"></path><path class="gpx-profile-line" d="${linePath}"></path>`;
}

function addLeafletMarkers(map, route) {
  const start = route.points[0];
  const finish = route.points[route.points.length - 1];
  const markers = [
    { point: start, label: "Start", color: "#f04b91" },
    { point: finish, label: "Finish", color: "#101010" },
  ];

  for (const marker of markers) {
    window.L.circleMarker([marker.point.latitude, marker.point.longitude], {
      radius: 7,
      color: "#ffffff",
      weight: 2,
      fillColor: marker.color,
      fillOpacity: 1,
    }).bindPopup(marker.label).addTo(map);
  }
}

function renderLeafletMap(route) {
  const map = window.L.map(leafletMapElement, { scrollWheelZoom: false });
  window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  const latLngs = route.points.map((point) => [point.latitude, point.longitude]);
  window.L.polyline(latLngs, { color: "#ffffff", weight: 8, opacity: 0.9 }).addTo(map);
  window.L.polyline(latLngs, { color: "#f04b91", weight: 4, opacity: 1 }).addTo(map);
  addLeafletMarkers(map, route);
  map.fitBounds(window.L.latLngBounds(latLngs), { padding: [28, 28] });
}

function renderMapLibreMarkers(map, route) {
  const mapLibre = window.maplibregl;
  const start = route.points[0];
  const finish = route.points[route.points.length - 1];
  const markers = [
    { point: start, label: "Start", color: "#f04b91" },
    { point: finish, label: "Finish", color: "#ffffff" },
  ];

  for (const marker of markers) {
    new mapLibre.Marker({ color: marker.color })
      .setLngLat([marker.point.longitude, marker.point.latitude])
      .setPopup(new mapLibre.Popup({ offset: 18 }).setText(marker.label))
      .addTo(map);
  }
}

function renderMapLibreMap(route) {
  const mapLibre = window.maplibregl;
  const map = new mapLibre.Map({
    container: mapLibreElement,
    style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
    center: route.coordinates[0],
    zoom: 11,
    maxPitch: 60,
  });

  map.addControl(new mapLibre.NavigationControl({ visualizePitch: true }), "top-right");
  map.once("load", () => {
    map.addSource("ride-route", {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: route.coordinates },
      },
    });
    map.addLayer({
      id: "ride-route-outline",
      type: "line",
      source: "ride-route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#ffffff", "line-width": 8, "line-opacity": 0.9 },
    });
    map.addLayer({
      id: "ride-route-line",
      type: "line",
      source: "ride-route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#f04b91", "line-width": 4 },
    });

    renderMapLibreMarkers(map, route);
    const bounds = new mapLibre.LngLatBounds();
    for (const coordinate of route.coordinates) {
      bounds.extend(coordinate);
    }
    map.fitBounds(bounds, { padding: 36, maxZoom: 14 });
  });
}

loadButton.addEventListener("click", async () => {
  loadButton.disabled = true;
  demoStatus.textContent = "Loading the simplified GPX preview and map libraries…";

  try {
    const [route] = await Promise.all([
      loadRoutePreview(),
      loadStylesheet("leaflet-demo-css", `https://cdn.jsdelivr.net/npm/leaflet@${leafletVersion}/dist/leaflet.css`),
      loadStylesheet("maplibre-demo-css", `https://cdn.jsdelivr.net/npm/maplibre-gl@${mapLibreVersion}/dist/maplibre-gl.css`),
      loadScript("leaflet-demo-js", `https://cdn.jsdelivr.net/npm/leaflet@${leafletVersion}/dist/leaflet.js`, "L"),
      loadScript("maplibre-demo-js", `https://cdn.jsdelivr.net/npm/maplibre-gl@${mapLibreVersion}/dist/maplibre-gl.js`, "maplibregl"),
    ]);

    showRouteSummary(route);
    renderLeafletMap(route);
    renderMapLibreMap(route);
    loadButton.hidden = true;
    demoStatus.textContent = `Loaded ${route.points.length.toLocaleString()} simplified route points. The same geometry and elevation profile appear in both demos.`;
  } catch (error) {
    demoStatus.textContent = `Could not load the map demos: ${error.message} Reload the page to try again.`;
    console.error(error);
  }
});
