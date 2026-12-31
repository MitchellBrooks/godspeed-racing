const assert = require("node:assert/strict");
const test = require("node:test");
const { sanitizeGpxXml } = require("./sanitize-gpx");

const fixture = `<?xml version="1.0"?>
<gpx version="1.1" creator="Private User Export" xmlns="http://www.topografix.com/GPX/1/1"
 xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">
  <metadata><name>Private Ride</name><time>2026-12-30T10:00:00Z</time>
    <author><name>Rider Name</name><email id="rider" domain="example.com"/></author>
  </metadata>
  <wpt lat="38.1" lon="-85.1"><name>Home</name></wpt>
  <trk><name>Rider Name's ride</name><trkseg>
    <trkpt lat="38.1" lon="-85.1"><ele>120.5</ele><time>2026-12-30T10:00:00Z</time>
      <extensions><power>200</power><gpxtpx:TrackPointExtension><gpxtpx:hr>140</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions>
    </trkpt>
    <trkpt lat="38.2" lon="-85.2"><ele>121.5</ele><time>2026-12-30T10:00:01Z</time></trkpt>
  </trkseg></trk>
</gpx>`;

test("removes metadata and sensors while preserving route coordinates and elevation", () => {
  const result = sanitizeGpxXml(fixture);

  assert.equal(result.points, 2);
  assert.equal(result.elevations, 2);
  assert.match(result.xml, /creator="Sanitized GPX"/);
  assert.match(result.xml, /lat="38\.1" lon="-85\.1"/);
  assert.match(result.xml, /<ele>120\.5<\/ele>/);
  assert.doesNotMatch(result.xml, /Private User Export|Rider Name|2026-12-30|<time\b|<extensions\b|<power\b|<gpxtpx:hr\b|<wpt\b|<metadata\b/);
});

test("rejects malformed and non-GPX XML", () => {
  assert.throws(() => sanitizeGpxXml("<gpx><trk>"), /Invalid GPX XML/);
  assert.throws(() => sanitizeGpxXml("<root/>"), /root element is not <gpx>/);
});
