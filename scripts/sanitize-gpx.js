const fs = require("node:fs");
const path = require("node:path");
const { DOMParser, XMLSerializer } = require("@xmldom/xmldom");

const root = path.resolve(__dirname, "..");
const defaultInputDirectories = [
  path.join(root, "private", "assets", "gpx"),
  path.join(root, "public", "assets", "gpx"),
];
const gpxNamespaces = new Set([
  "http://www.topografix.com/GPX/1/0",
  "http://www.topografix.com/GPX/1/1",
]);
const gpxNamespace11 = "http://www.topografix.com/GPX/1/1";

function localName(node) {
  return (node.localName || node.nodeName.split(":").pop()).toLowerCase();
}

function childElements(node) {
  const elements = [];
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (child.nodeType === 1) elements.push(child);
  }
  return elements;
}

function parseXml(source) {
  if (/<!DOCTYPE\b/i.test(source)) {
    throw new Error("DOCTYPE declarations are not supported in GPX files.");
  }

  const errors = [];
  let document;
  try {
    document = new DOMParser({
      onError(level, message) {
        if (level === "error" || level === "fatalError") errors.push(message);
      },
    }).parseFromString(source, "application/xml");
  } catch (error) {
    throw new Error(`Invalid GPX XML: ${error.message}`);
  }

  if (errors.length > 0) {
    throw new Error(`Invalid GPX XML: ${errors[0]}`);
  }

  const sourceRoot = document.documentElement;
  if (!sourceRoot || localName(sourceRoot) !== "gpx") {
    throw new Error("The XML root element is not <gpx>.");
  }

  const sourceNamespace = sourceRoot.namespaceURI || gpxNamespace11;
  if (!gpxNamespaces.has(sourceNamespace)) {
    throw new Error(`Unsupported GPX namespace: ${sourceNamespace}`);
  }

  return { document, sourceRoot, sourceNamespace };
}

function getCoordinates(point) {
  const latitudeText = point.getAttribute("lat");
  const longitudeText = point.getAttribute("lon");
  const latitude = Number(latitudeText);
  const longitude = Number(longitudeText);

  if (latitudeText.trim() === "" || !Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || longitudeText.trim() === "" || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error(`Invalid coordinates on <${localName(point)}>.`);
  }

  return { latitudeText, longitudeText };
}

function makeCleanPoint(sourcePoint, tagName, document, namespace, counts) {
  const { latitudeText, longitudeText } = getCoordinates(sourcePoint);
  const point = document.createElementNS(namespace, tagName);
  point.setAttribute("lat", latitudeText);
  point.setAttribute("lon", longitudeText);
  counts.points += 1;

  const elevation = childElements(sourcePoint).find((child) => localName(child) === "ele");
  if (elevation) {
    const value = elevation.textContent.trim();
    if (value !== "" && !Number.isFinite(Number(value))) {
      throw new Error(`Invalid elevation on <${localName(sourcePoint)}>.`);
    }
    if (value !== "") {
      const cleanElevation = document.createElementNS(namespace, "ele");
      cleanElevation.appendChild(document.createTextNode(value));
      point.appendChild(cleanElevation);
      counts.elevations += 1;
    }
  }

  return point;
}

function sanitizeGpxXml(source) {
  const { document: sourceDocument, sourceRoot, sourceNamespace } = parseXml(source);
  const namespace = sourceNamespace || gpxNamespace11;
  const cleanDocument = sourceDocument.implementation.createDocument(namespace, "gpx", null);
  const cleanRoot = cleanDocument.documentElement;
  const sourceVersion = sourceRoot.getAttribute("version");
  cleanRoot.setAttribute("version", sourceVersion === "1.0" ? "1.0" : "1.1");
  cleanRoot.setAttribute("creator", "Sanitized GPX");

  const counts = { points: 0, elevations: 0 };
  for (const sourceTrack of childElements(sourceRoot).filter((child) => localName(child) === "trk")) {
    const track = cleanDocument.createElementNS(namespace, "trk");
    for (const sourceSegment of childElements(sourceTrack).filter((child) => localName(child) === "trkseg")) {
      const segment = cleanDocument.createElementNS(namespace, "trkseg");
      for (const sourcePoint of childElements(sourceSegment).filter((child) => localName(child) === "trkpt")) {
        segment.appendChild(makeCleanPoint(sourcePoint, "trkpt", cleanDocument, namespace, counts));
      }
      if (segment.childNodes.length > 0) track.appendChild(segment);
    }
    if (track.childNodes.length > 0) cleanRoot.appendChild(track);
  }

  for (const sourceRoute of childElements(sourceRoot).filter((child) => localName(child) === "rte")) {
    const route = cleanDocument.createElementNS(namespace, "rte");
    for (const sourcePoint of childElements(sourceRoute).filter((child) => localName(child) === "rtept")) {
      route.appendChild(makeCleanPoint(sourcePoint, "rtept", cleanDocument, namespace, counts));
    }
    if (route.childNodes.length > 0) cleanRoot.appendChild(route);
  }

  if (counts.points === 0) {
    throw new Error("No track or route points were found; the file was not changed.");
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(cleanDocument)}\n`;
  return { xml, ...counts };
}

function listGpxFiles(directory) {
  if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
    throw new Error(`GPX input directory does not exist: ${directory}`);
  }

  const files = [];
  function visit(currentDirectory) {
    for (const entry of fs.readdirSync(currentDirectory, { withFileTypes: true })) {
      const entryPath = path.join(currentDirectory, entry.name);
      if (entry.isDirectory()) {
        visit(entryPath);
      } else if (entry.isFile() && path.extname(entry.name).toLowerCase() === ".gpx") {
        files.push(entryPath);
      }
    }
  }

  visit(directory);
  return files.sort((first, second) => first.localeCompare(second));
}

function removeStagedFiles(stagedFiles) {
  for (const { temporaryPath } of stagedFiles) {
    if (fs.existsSync(temporaryPath)) fs.unlinkSync(temporaryPath);
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.length > 1) {
    throw new Error("Usage: npm run gpx:sanitize -- [input-directory]");
  }

  const inputDirectories = args.length > 0
    ? [path.resolve(args[0])]
    : defaultInputDirectories.filter((directory) => fs.existsSync(directory));
  const files = [...new Set(inputDirectories.flatMap((directory) => listGpxFiles(directory)))]
    .sort((first, second) => first.localeCompare(second));
  if (files.length === 0) {
    throw new Error(`No .gpx files found in ${inputDirectories.join(", ")}`);
  }

  console.warn(`Overwriting ${files.length} GPX file(s) in place without backups.`);
  console.warn("Route coordinates remain and can still reveal locations.");

  const stagedFiles = [];
  try {
    for (const filePath of files) {
      const source = fs.readFileSync(filePath, "utf8");
      const sanitized = sanitizeGpxXml(source);
      const temporaryPath = `${filePath}.${process.pid}.sanitize.tmp`;
      fs.writeFileSync(temporaryPath, sanitized.xml, { encoding: "utf8", flag: "wx" });
      stagedFiles.push({
        filePath,
        temporaryPath,
        originalBytes: Buffer.byteLength(source),
        sanitized,
      });
    }
  } catch (error) {
    removeStagedFiles(stagedFiles);
    throw error;
  }

  for (let index = 0; index < stagedFiles.length; index++) {
    const staged = stagedFiles[index];
    try {
      fs.renameSync(staged.temporaryPath, staged.filePath);
    } catch (error) {
      removeStagedFiles(stagedFiles.slice(index));
      throw new Error(
        `Could not replace ${staged.filePath}; earlier files may already be sanitized: ${error.message}`,
      );
    }
    console.log(`${path.relative(root, staged.filePath)}: `
      + `${staged.sanitized.points.toLocaleString()} route points, `
      + `${staged.sanitized.elevations.toLocaleString()} elevations; `
      + `${staged.originalBytes.toLocaleString()} -> ${Buffer.byteLength(staged.sanitized.xml).toLocaleString()} bytes`);
  }
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`GPX sanitization failed: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { sanitizeGpxXml };
