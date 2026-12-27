const riderCardTemplate = document.querySelector("#rider-card-template");

class RiderCard extends HTMLElement {
  connectedCallback() {
    if (!riderCardTemplate) {
      throw new Error("Missing rider-card-template.");
    }

    const card = riderCardTemplate.content.cloneNode(true);
    const photo = card.querySelector("[data-rider-photo]");
    photo.src = this.requiredAttribute("photo");
    photo.alt = this.requiredAttribute("photo-alt");
    card.querySelector("[data-rider-number]").textContent = this.requiredAttribute("rider-number");
    card.querySelector("[data-rider-name]").textContent = this.requiredAttribute("rider-name");
    card.querySelector("[data-rider-bio]").textContent = this.requiredAttribute("bio");
    card.querySelector("[data-rider-disciplines]").textContent = this.requiredAttribute("disciplines");
    this.replaceChildren(card);
  }

  requiredAttribute(name) {
    const value = this.getAttribute(name);
    if (value === null) {
      throw new Error(`<rider-card> requires the "${name}" attribute.`);
    }
    return value;
  }
}

customElements.define("rider-card", RiderCard);
