const groupRideTemplate = document.querySelector("#group-ride-template");

class GroupRide extends HTMLElement {
  connectedCallback() {
    if (!groupRideTemplate) {
      throw new Error("Missing group-ride-template.");
    }

    const card = groupRideTemplate.content.cloneNode(true);
    const rideGroup = this.requiredAttribute("ride-group");
    const iframe = card.querySelector(".ride-map");
    const stravaEmbed = card.querySelector("[data-strava-placeholder]");
    const activityLink = card.querySelector(".ride-strava-link");
    const embedUrl = this.getAttribute("embed-url");
    const stravaLinkUrl = this.getAttribute("strava-url") || this.getAttribute("activity-url");

    card.querySelector("[data-ride-group]").textContent = rideGroup;
    card.querySelector("[data-ride-description]").textContent = this.requiredAttribute("description");

    if (stravaLinkUrl) {
      const safeUrl = this.stravaUrl(stravaLinkUrl, /^\/(?:activities|routes)\/\d+(?:\/|$)/);
      const isRoute = new URL(safeUrl).pathname.startsWith("/routes/");
      activityLink.href = safeUrl;
      card.querySelector("[data-strava-link-label]").textContent = `View ${isRoute ? "route" : "activity"} on Strava`;
      activityLink.hidden = false;
    }

    if (embedUrl) {
      iframe.src = this.stravaUrl(embedUrl, /^\/(?:activities|routes)\/\d+\/embed(?:\/|$)/);
      iframe.title = `${rideGroup} Strava route preview`;
      iframe.hidden = false;
      card.querySelector("[data-route-placeholder]").hidden = true;
    }

    if (this.hasAttribute("embed-id") || this.hasAttribute("embed-token") || this.hasAttribute("embed-type")) {
      const embedType = this.requiredAttribute("embed-type");
      const embedId = this.requiredAttribute("embed-id");
      const embedToken = this.requiredAttribute("embed-token");
      if (!["activity", "route"].includes(embedType) || !/^\d+$/.test(embedId) || !embedToken) {
        throw new Error(`Invalid Strava embed data on <group-ride> for ${rideGroup}.`);
      }

      stravaEmbed.dataset.embedType = embedType;
      stravaEmbed.dataset.embedId = embedId;
      stravaEmbed.dataset.style = this.getAttribute("embed-style") || "standard";
      stravaEmbed.dataset.fromEmbed = this.getAttribute("embed-from-embed") || "false";
      stravaEmbed.dataset.token = embedToken;
      const mapHash = this.getAttribute("embed-map-hash");
      if (mapHash) {
        stravaEmbed.dataset.mapHash = mapHash;
      }
      stravaEmbed.classList.add("strava-embed-placeholder");
      card.querySelector("[data-strava-embed]").hidden = false;
      card.querySelector("[data-route-placeholder]").hidden = true;
    }

    this.replaceChildren(card);
  }

  requiredAttribute(name) {
    const value = this.getAttribute(name);
    if (value === null) {
      throw new Error(`<group-ride> requires the "${name}" attribute.`);
    }
    return value;
  }

  stravaUrl(value, validPath) {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "www.strava.com" || !validPath.test(url.pathname)) {
      throw new Error(`Invalid Strava URL on <group-ride>: ${value}`);
    }
    return url.href;
  }
}

customElements.define("group-ride", GroupRide);
