# GPX file options for route maps

Notes on exporting, editing, and preparing cycling routes for the Godspeed Racing website.

The current storage and processing decisions are documented in [Asset storage conventions](./asset-storage-conventions.md): keep full-density sanitized GPX in `private/`, publish low-density sanitized previews and SVG thumbnails under `public/`, and generate SVGs from previews only.

## Recommended workflow

For a map showing a ride that actually happened:

1. Export a copy of the activity as GPX from Strava.
2. Open the GPX in [gpx.studio](https://gpx.studio/) and trim or adjust the copy.
3. Check the edited file's start and end points and any included timestamps before publishing.
4. Keep the Strava activity unchanged and link to it separately if useful.

For a clean, planned route rather than the exact recorded GPS trace, use a route planner such as Ride with GPS or Komoot, then export its GPX.

## Strava exports

- **Activity GPX:** Strava's web activity page offers GPX export. For your own activity, use the activity menu's **Export GPX** option. Strava's current help page documents exporting activity GPX files.
- **Other athletes' activities:** Strava documents a **GPX Download** control on activity maps. Export access follows activity privacy controls; Strava says those downloads respect map visibility and strip performance data, except for the owner's own file.
- **Saved Routes:** Strava's Routes API includes a GPX export endpoint, but API use requires authentication. For manual work, check the route page's web menu for an export option; availability may depend on the route and account access.
- **Crop in Strava:** Strava's Crop tool can trim the beginning or end of an activity, but it edits the activity on Strava. Export a backup first if you may want the original unchanged.

## Editing options

- **gpx.studio:** A quick visual editor for viewing and editing GPX files, including trimming a route and saving an edited copy. Check its current privacy information before loading a sensitive ride.
- **Ride with GPS or Komoot:** Better when the intent is to redraw or adjust the course as a planned route instead of preserving the precise recorded trace.
- **GPX data itself:** GPX holds route/track points and can include elevation and timestamps. It does not determine the website map's colors or controls; those belong to the map renderer.

## Privacy reminder

Trimming a route does not necessarily remove sensitive data. Review exact start/end points and metadata before publishing, especially if the activity begins near a rider's home or includes timestamps.

## Sources

- [Strava: How Do I Export My Strava Data?](https://support.strava.com/en-us/articles/15401919-how-do-i-export-my-strava-data)
- [Strava: Download a GPX route from another athlete's activity](https://support.strava.com/en-us/articles/15402129-how-do-i-download-a-gpx-route-from-other-athletes-activities-on-strava)
- [Strava Routes API](https://developers.strava.com/docs/reference/#api-Routes)
- [Strava API authentication](https://developers.strava.com/docs/authentication/)
- [gpx.studio](https://gpx.studio/)
