const assert = require("node:assert/strict");
const test = require("node:test");
const { createGpxPreview } = require("./generate-gpx-previews");

const fixture = `<?xml version="1.0"?>
<gpx version="1.1" creator="StravaGPX" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><time>2026-12-30T10:00:00Z</time></metadata>
  <trk><name>Rider's ride</name><trkseg>
    <trkpt lat="38.0000" lon="-85.0000"><ele>100</ele><time>2026-12-30T10:00:00Z</time><extensions><power>200</power></extensions></trkpt>
    <trkpt lat="38.0001" lon="-85.0001"><ele>101</ele></trkpt>
    <trkpt lat="38.0002" lon="-85.0002"><ele>102</ele></trkpt>
    <trkpt lat="38.0003" lon="-85.0003"><ele>103</ele></trkpt>
  </trkseg></trk>
</gpx>`;

test("creates a lower-density sanitized GPX and retains endpoints and elevation", () => {
  const result = createGpxPreview(fixture);

  assert.equal(result.fullPoints, 4);
  assert.equal(result.previewPoints, 2);
  assert.equal(result.elevations, 2);
  assert.match(result.previewXml, /lat="38\.0000" lon="-85\.0000"/);
  assert.match(result.previewXml, /lat="38\.0003" lon="-85\.0003"/);
  assert.doesNotMatch(result.fullXml, /StravaGPX|2026-12-30|<time\b|<extensions\b|<power\b|<name\b/);
  assert.doesNotMatch(result.previewXml, /StravaGPX|2026-12-30|<time\b|<extensions\b|<power\b|<name\b/);
});
