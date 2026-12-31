# Godspeed Racing

The Godspeed Racing website: a lightweight, static HTML/CSS/JavaScript site with a small Express server for local development.

## Pages

- `/` - team homepage
- `/rides` - group rides and Strava route embeds
- `/area-rides` - other Louisville-area group rides
- `/sponsors` - team sponsors

Shared navigation, footer, and contact links are defined in `public/assets/js/site-shell.js`. Public website files and assets live under `public/`.

## Run locally

Requires Node.js and npm.

```sh
npm install
npm start
```

Open <http://localhost:3000>. Set the `PORT` environment variable to use a different port.

## Images

Original JPEGs are kept in `private/images/`; the site uses optimized derivatives in `public/assets/img/web/`. Private originals are excluded from Vercel deployments.

To regenerate the web images on Windows with PowerShell:

```sh
npm run images:optimize
```

The script caps the long edge at 1600 pixels and saves JPEGs at quality 92 by default. You can override either value:

```powershell
npm run images:optimize -- -MaxDimension 1200 -Quality 90
```

## Deployment

The Vercel configuration selects the **Other** framework preset, skips the build command, and publishes `public/` directly. Clean URLs make pages such as `rides.html` available at `/rides`. `.vercelignore` excludes `private/`.

## Changelog

Add a dated subsection for each release, newest first. Use the package version for the release heading.
To start a release, run `npm run version:increment -- major`, `npm run version:increment -- minor`, or `npm run version:increment -- patch`.

### [Unreleased]

- Add a separate area group ride catalogue with reusable cards, status examples, and prioritized Instagram, Discord, or website links.

### Features I'd like to add to this project

- Route library. List Strava routes we endorse that aren't group rides such as blunk loop, doolittle O&B, earn your ice cream, 111 o&B, many other routes. add a description for each
- Live tracking. This one is complex and low cost/benefit at the moment. Imagine a way to report live location from one or more captains of the team to allow jump ins and live race tracking. This is complex and would require backend development but could be a really cool feature. 
- make header shorter on mobile. logo may need desized or less padding. sitewide might be a good idea too
- use flexbox to align card heights/elements eg the icons on area rides or the maps on area rides
- custom javascript library selection for gpx map display. evaluate options and show demos given a sample gpx file


### [1.0.4] - 2026-12-30

- Automated versioning
- Improve SEO
- Adjust Russo bio
- Make header smaller

### [Released]

### [1.0.3] - 2026-12-30

- Switch the shared header to the white/black Godspeed Racing logo.
- Reduce the logo size on smaller screens and prevent navigation labels from wrapping.

### [1.0.2] - 2026-12-29

- Update rehive, bbc, shifty logo
- Change headers on /rides and /sponsors to be standard
- Add logo to top left
- Add hidden/sticky header to main page

### [1.0.1] - 2026-12-29

- Changelog tracking started
- Move files for clients to /public/ and everything elsewhere

### [1.0.0] - 2026-12-27

- Initial deployment to Vercel
