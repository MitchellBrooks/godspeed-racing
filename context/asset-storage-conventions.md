# Asset storage conventions

This documents the user's decision to keep full-fidelity source assets out of the deployed site and publish only optimized derivatives.

## General rule

- Store original or full-fidelity source assets under `private/`.
- Store optimized, browser-ready assets under `public/`.
- `public/` is deployed by Vercel. `.vercelignore` excludes `private/` from deployment.
- `private/` is not automatically a security boundary for Git: check whether it is tracked before committing sensitive location data.

This follows the existing image workflow: original JPEGs live in `private/images/`, while optimized derivatives live in `public/assets/img/web/`.

## GPX route assets

For a route named `Lunch_Ride`:

| Purpose | Location | Contents |
| --- | --- | --- |
| Full-density source | `private/assets/gpx/Lunch_Ride.gpx` | Full route-point density and elevation; not deployed or served to site visitors |
| Low-density preview | `public/assets/gpx/Lunch_Ride_preview.gpx` | Simplified route geometry and elevation for an interactive map |
| Static thumbnail | `public/assets/img/routes/Lunch_Ride.svg` | Small SVG route drawing generated only from the low-density preview |

The word “full-density” means the route retains its detailed point geometry. It does **not** mean the file retains timestamps or performance sensors.

## GPX privacy decision

Always remove timestamps, sensor fields (including heart rate, cadence, and power), user/author metadata, names, links, and waypoints from both full-density and preview GPX files. The website does not need those fields. Keep route coordinates and valid elevations.

The sanitizer rewrites GPX files in place without backups. The user chose this behavior because the removed data is not needed. Route coordinates remain and may still reveal a rider's home, workplace, or regular route; review and trim route endpoints before publishing.

## Commands

1. Put a full-density GPX source in `private/assets/gpx/`.
2. Run `npm run gpx:previews`. It sanitizes the source in place, creates or replaces a 5-meter-simplified `_preview.gpx` under `public/assets/gpx/`, and sanitizes that preview.
3. Run `npm run routes:thumbnails`. It reads only `_preview.gpx` files and writes SVGs under `public/assets/img/routes/`.
4. Run `npm run gpx:sanitize` to sanitize every GPX in both the private source and public preview directories without regenerating previews.

Keep the high-density source out of `public/`; visitors should receive a preview only when an interactive map needs it, or an SVG thumbnail for static route cards.

For testing point reduction, `/area-rides` reveals a side-by-side Leaflet comparison only when the local Express server can access both GPX files. The full-density source is served only to loopback requests, and the comparison page and GPX endpoint are disabled when `NODE_ENV=production`. The standalone `npm run gpx:compare` utility also serves the comparison over loopback. Neither comparison page is included in the deployed static site.
