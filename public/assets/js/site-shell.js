class SiteHeader extends HTMLElement {
  connectedCallback() {
    const activePage = this.getAttribute("active-page");

    this.innerHTML = `
      <a class="wordmark" href="/" aria-label="Godspeed Racing home">
        <img class="site-logo" src="assets/img/web/godspeedracing_whiteblack_logo.png" alt="Godspeed Racing">
      </a>
      <nav class="site-nav" aria-label="Main navigation">
        <a href="/" data-page="team">The team</a>
        <a href="/rides" data-page="rides">Group rides</a>
        <!-- <a href="/area-rides" data-page="area-rides">Area rides</a> -->
        <a href="/sponsors" data-page="sponsors">Sponsors</a>
      </nav>
    `;

    for (const link of this.querySelectorAll("[data-page]")) {
      if (link.dataset.page === activePage) {
        link.setAttribute("aria-current", "page");
      }
    }

    if (activePage === "team") {
      this.updateScrollVisibility = () => {
        this.toggleAttribute("data-scroll-visible", window.scrollY > window.innerHeight * 0.25);
      };
      window.addEventListener("scroll", this.updateScrollVisibility, { passive: true });
      this.updateScrollVisibility();
    }
  }

  disconnectedCallback() {
    if (this.updateScrollVisibility) {
      window.removeEventListener("scroll", this.updateScrollVisibility);
    }
  }
}

class SiteFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <p class="footer-mark">Godspeed<span>.</span> Racing</p>
      <nav class="footer-socials" aria-label="Contact links">
        <a href="mailto:godspeedracing11@gmail.com" aria-label="Email Godspeed Racing">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <rect x="3" y="5" width="18" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/>
            <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </a>
        <a href="https://www.instagram.com/god_speed_collective/" target="_blank" rel="noopener noreferrer" aria-label="Godspeed Collective on Instagram">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/>
            <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/>
            <circle cx="17.5" cy="6.8" r="1.1" fill="currentColor"/>
          </svg>
        </a>
        <a href="https://discord.gg/bBN8rNrYS" target="_blank" rel="noopener noreferrer" aria-label="Join Godspeed Collective on Discord">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M7.25 6.1A15.2 15.2 0 0 1 12 5a15.2 15.2 0 0 1 4.75 1.1c1.74 2.31 2.76 5.24 3 8.48.05.64-.24 1.25-.77 1.61a14.6 14.6 0 0 1-3.56 1.74l-.87-1.44c.56-.2 1.1-.44 1.62-.72H7.83c.52.28 1.06.52 1.62.72l-.87 1.44a14.6 14.6 0 0 1-3.56-1.74 1.94 1.94 0 0 1-.77-1.61c.24-3.24 1.26-6.17 3-8.48Z" fill="currentColor"/>
            <circle cx="9.5" cy="12" r="1.25" fill="var(--ink)"/>
            <circle cx="14.5" cy="12" r="1.25" fill="var(--ink)"/>
          </svg>
        </a>
      </nav>
    `;
  }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-footer", SiteFooter);
