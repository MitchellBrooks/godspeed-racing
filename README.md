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

## Route thumbnails

Generate SVG thumbnails from low-density GPX preview files under `public/assets/gpx/`:

```sh
npm run routes:thumbnails
```

SVGs are written to `public/assets/img/routes/`. The command accepts only `*_preview.gpx` inputs; it does not generate thumbnails from full-density GPX files.

```sh
npm run routes:thumbnails -- public/assets/gpx/Lunch_Ride_preview.gpx
```

The SVG line is further simplified to fit the image. Route coordinates can still reveal locations, so only publish routes intended to be public.

## GPX previews

Keep full-density GPX sources in `private/assets/gpx/`. Generate sanitized, low-density previews in `public/assets/gpx/` with:

```sh
npm run gpx:previews
```

The command sanitizes each full-density source in place, preserves route points and elevation, simplifies the geometry with a 5-meter tolerance, then writes a sanitized `*_preview.gpx` to `public/assets/gpx/`. It does not create backups.

## Sanitize GPX files

Run the sanitizer on every `.gpx` file under both `private/assets/gpx/` and `public/assets/gpx/`:

```sh
npm run gpx:sanitize
```

It overwrites those files in place **without backups**. It keeps track/route coordinates and valid elevations, while removing metadata, waypoints, names, timestamps, links, and extensions such as heart rate, cadence, and power. The route geometry remains and may reveal locations; filenames are unchanged. Full-density sources in `private/` are excluded from Vercel deployment, but check Git tracking separately.

The user's decision is to strip sensor and user data from both full-density and low-density GPX files because the website does not need it. See [context/asset-storage-conventions.md](context/asset-storage-conventions.md) for the complete source/derivative workflow.

Run focused tests with `npm run test:gpx:sanitize` and `npm run test:gpx:previews`.

When running the local Express server, `/area-rides` also shows a local-only Leaflet comparison of the full-density GPX and its preview when both files are available. The full-density file is served only to loopback requests, and the comparison endpoints are disabled when `NODE_ENV=production`. For a standalone comparison, run `npm run gpx:compare` and open <http://127.0.0.1:4174>. Neither comparison is deployed.

## Deployment

The Vercel configuration selects the **Other** framework preset, skips the build command, and publishes `public/` directly. Clean URLs make pages such as `rides.html` available at `/rides`. `.vercelignore` excludes `private/`.

## Changelog

Add a dated subsection for each release, newest first. Use the package version for the release heading.
To start a release, run `npm run version:increment -- major`, `npm run version:increment -- minor`, or `npm run version:increment -- patch`.

### [Unreleased]

- Add a separate area group ride catalogue with reusable cards, status examples, and prioritized Instagram, Discord, or website links.
- Add interactive Leaflet and MapLibre GPX map demos with a sanitized route preview.
- Add a local-only full-density and preview GPX comparison to `/area-rides`.
- Add scripts for generating sanitized low-density GPX previews and SVG route thumbnails.
- Add an in-place GPX sanitizer for timestamps, sensor fields, and personal metadata.

### Features I'd like to add to this project

- Route library. List Strava routes we endorse that aren't group rides such as blunk loop, doolittle O&B, earn your ice cream, 111 o&B, many other routes. add a description for each
- Live tracking. This one is complex and low cost/benefit at the moment. Imagine a way to report live location from one or more captains of the team to allow jump ins and live race tracking. This is complex and would require backend development but could be a really cool feature. 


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
