class SiteHeader extends HTMLElement {
  connectedCallback() {
    const activePage = this.getAttribute("active-page");

    this.innerHTML = `
      <a class="wordmark" href="/" aria-label="Godspeed Racing home">Godspeed<span>.</span></a>
      <nav class="site-nav" aria-label="Main navigation">
        <a href="/index.html" data-page="team">The team</a>
        <a href="/rides" data-page="rides">Group rides</a>
        <a href="/sponsors" data-page="sponsors">Sponsors</a>
      </nav>
    `;

    for (const link of this.querySelectorAll("[data-page]")) {
      if (link.dataset.page === activePage) {
        link.setAttribute("aria-current", "page");
      }
    }
  }
}

class SiteFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <p class="footer-mark">Godspeed<span>.</span> Racing</p>
    `;
  }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-footer", SiteFooter);
