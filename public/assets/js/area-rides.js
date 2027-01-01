const areaRideTemplate = document.createElement("template");
areaRideTemplate.innerHTML = `
  <article class="area-ride-card">
    <div class="area-ride-card-heading">
      <div>
        <p class="area-ride-team" data-team-name></p>
        <h3 data-ride-title></h3>
      </div>
      <p class="area-ride-distance" data-distance></p>
    </div>
    <div class="area-ride-meta">
      <p data-ride-day></p>
      <span class="area-ride-status" data-ride-status></span>
    </div>
    <p class="area-ride-description" data-ride-description></p>
    <gpx-route-map></gpx-route-map>
    <div class="area-ride-card-footer">
      <a class="area-ride-social-link" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"></svg>
        <span data-social-label></span>
      </a>
    </div>
  </article>
`;

const socialLinkTypes = [
  {
    attribute: "instagram-url",
    label: "Instagram",
    hostnames: ["instagram.com", "www.instagram.com"],
    icon: `
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <circle cx="17.5" cy="6.8" r="1.1" fill="currentColor"/>
    `,
  },
  {
    attribute: "discord-url",
    label: "Discord",
    hostnames: ["discord.gg", "discord.com", "www.discord.com"],
    icon: `
      <path d="M7.25 6.1A15.2 15.2 0 0 1 12 5a15.2 15.2 0 0 1 4.75 1.1c1.74 2.31 2.76 5.24 3 8.48.05.64-.24 1.25-.77 1.61a14.6 14.6 0 0 1-3.56 1.74l-.87-1.44c.56-.2 1.1-.44 1.62-.72H7.83c.52.28 1.06.52 1.62.72l-.87 1.44a14.6 14.6 0 0 1-3.56-1.74 1.94 1.94 0 0 1-.77-1.61c.24-3.24 1.26-6.17 3-8.48Z" fill="currentColor"/>
      <circle cx="9.5" cy="12" r="1.25" fill="var(--paper)"/>
      <circle cx="14.5" cy="12" r="1.25" fill="var(--paper)"/>
    `,
  },
  {
    attribute: "website-url",
    label: "Website",
    hostnames: null,
    icon: `
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <path d="M3 12h18M12 3c2.4 2.5 3.5 5.5 3.5 9s-1.1 6.5-3.5 9c-2.4-2.5-3.5-5.5-3.5-9S9.6 5.5 12 3Z" fill="none" stroke="currentColor" stroke-width="1.5"/>
    `,
  },
];

const rideStatusLabels = {
  active: "Confirmed active",
  "off-season": "Off season",
  "rained-out": "Rained out",
  "needs-confirmation": "Needs confirmation",
};

class GpxRouteMap extends HTMLElement {
  connectedCallback() {
    if (this.querySelector("[data-gpx-map]")) return;

    const map = document.createElement("div");
    map.className = "area-ride-map";
    map.dataset.gpxMap = "";
    map.setAttribute("role", "img");
    map.setAttribute("aria-label", this.getAttribute("label") || "GPX route map preview");

    const label = document.createElement("p");
    label.className = "area-ride-map-label";
    label.textContent = "GPX route map";

    const message = document.createElement("p");
    message.textContent = "Interactive route map will appear here when a GPX file is added.";

    map.append(label, message);
    this.replaceChildren(map);
  }
}

class AreaGroupRide extends HTMLElement {
  connectedCallback() {
    const title = this.requiredAttribute("ride-title");
    const teamName = this.requiredAttribute("team-name");
    const distance = this.requiredAttribute("distance");
    const description = this.requiredAttribute("description");
    const status = this.requiredAttribute("status");
    const statusLabel = rideStatusLabels[status];
    if (!statusLabel) {
      throw new Error(`Invalid status on <area-group-ride> for ${title}: ${status}`);
    }

    const card = areaRideTemplate.content.cloneNode(true);
    card.querySelector("[data-team-name]").textContent = teamName;
    card.querySelector("[data-ride-title]").textContent = title;
    card.querySelector("[data-distance]").textContent = distance;
    card.querySelector("[data-ride-description]").textContent = description;
    card.querySelector("[data-ride-status]").textContent = statusLabel;
    card.querySelector("[data-ride-status]").classList.add(`area-ride-status--${status}`);

    const day = this.getAttribute("day");
    const dayElement = card.querySelector("[data-ride-day]");
    if (day) {
      dayElement.textContent = day;
    } else {
      dayElement.remove();
    }

    const map = card.querySelector("gpx-route-map");
    map.setAttribute("label", `${title} route map`);

    const socialLink = card.querySelector(".area-ride-social-link");
    const socialType = socialLinkTypes.find((type) => {
      const value = this.getAttribute(type.attribute);
      return value && value.trim();
    });
    if (socialType) {
      const value = this.getAttribute(socialType.attribute).trim();
      const url = new URL(value);
      const allowedProtocol = url.protocol === "https:";
      const allowedHost = !socialType.hostnames || socialType.hostnames.includes(url.hostname);
      if (!allowedProtocol || !allowedHost) {
        throw new Error(`Invalid ${socialType.label} URL on <area-group-ride> for ${title}: ${value}`);
      }
      socialLink.href = url.href;
      socialLink.setAttribute("aria-label", `${teamName} on ${socialType.label}`);
      socialLink.querySelector("svg").innerHTML = socialType.icon;
      socialLink.querySelector("[data-social-label]").textContent = socialType.label;
    } else {
      socialLink.remove();
    }

    this.replaceChildren(card);
  }

  requiredAttribute(name) {
    const value = this.getAttribute(name);
    if (value === null || !value.trim()) {
      throw new Error(`<area-group-ride> requires the "${name}" attribute.`);
    }
    return value.trim();
  }
}

customElements.define("gpx-route-map", GpxRouteMap);
customElements.define("area-group-ride", AreaGroupRide);
