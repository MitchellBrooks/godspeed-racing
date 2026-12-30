class SponsorCard extends HTMLElement {
  connectedCallback() {
    const name = this.requiredAttribute("sponsor-name");
    const imageSource = this.getAttribute("image");
    const content = [];

    if (imageSource) {
      const frame = document.createElement("div");
      frame.className = "sponsor-image-frame";

      const image = document.createElement("img");
      image.className = "sponsor-image";
      image.src = imageSource;
      image.alt = this.getAttribute("image-alt") || `${name} logo`;
      image.loading = "lazy";
      image.decoding = "async";
      frame.append(image);
      content.push(frame);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className = "sponsor-image-placeholder";
      placeholder.setAttribute("role", "img");
      placeholder.setAttribute("aria-label", `${name} image placeholder`);

      const placeholderText = document.createElement("span");
      placeholderText.textContent = "Image coming soon";
      placeholder.append(placeholderText);
      content.push(placeholder);
    }

    const heading = document.createElement("h3");
    heading.textContent = name;
    content.push(heading);

    this.setAttribute("role", "article");
    this.classList.add("sponsor-card");
    this.replaceChildren(...content);
  }

  requiredAttribute(name) {
    const value = this.getAttribute(name);
    if (value === null || value.trim() === "") {
      throw new Error(`<sponsor-card> requires the "${name}" attribute.`);
    }
    return value;
  }
}

customElements.define("sponsor-card", SponsorCard);
