const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { DOMParser, XMLSerializer } = require("@xmldom/xmldom");
const { sanitizeGpxXml } = require("./sanitize-gpx");

const root = path.resolve(__dirname, "..");
const defaultInputDirectory = path.join(root, "private", "assets", "gpx");
const defaultOutputDirectory = path.join(root, "public", "assets", "gpx");
const toleranceMeters = 5;
const metersPerDegree = 111320;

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

function parseXml(xml) {
  const errors = [];
  let document;
  try {
    document = new DOMParser({
      onError(level, message) {
        if (level === "error" || level === "fatalError") errors.push(message);
      },
    }).parseFromString(xml, "application/xml");
  } catch (error) {
    throw new Error(`Could not parse sanitized GPX XML: ${error.message}`);
  }
  if (errors.length > 0) {
    throw new Error(`Could not parse sanitized GPX XML: ${errors[0]}`);
  }
  return document;
}

function simplifiedIndices(points, tolerance) {
  if (points.length <= 2) return points.map((_, index) => index);

  const kept = new Uint8Array(points.length);
  kept[0] = 1;
  kept[points.length - 1] = 1;
  const pending = [[0, points.length - 1]];

  while (pending.length > 0) {
    const [first, last] = pending.pop();
    const [startX, startY] = points[first];
    const [endX, endY] = points[last];
    const deltaX = endX - startX;
    const deltaY = endY - startY;
    const lengthSquared = deltaX * deltaX + deltaY * deltaY;
    let splitIndex = -1;
    let largestDistance = tolerance;

    for (let index = first + 1; index < last; index++) {
      const [x, y] = points[index];
      const ratio = lengthSquared === 0
        ? 0
        : Math.max(0, Math.min(1, ((x - startX) * deltaX + (y - startY) * deltaY) / lengthSquared));
      const distance = Math.hypot(
        x - (startX + ratio * deltaX),
        y - (startY + ratio * deltaY),
      );

      if (distance > largestDistance) {
        largestDistance = distance;
        splitIndex = index;
      }
    }

    if (splitIndex !== -1) {
      kept[splitIndex] = 1;
      pending.push([first, splitIndex], [splitIndex, last]);
    }
  }

  return [...kept.entries()].filter(([, keep]) => keep).map(([index]) => index);
}

function simplifyPoints(container, pointTagName) {
  const pointNodes = childElements(container).filter((child) => localName(child) === pointTagName);
  if (pointNodes.length <= 2) return { before: pointNodes.length, after: pointNodes.length };

  const latitudes = pointNodes.map((point) => Number(point.getAttribute("lat")));
  const meanLatitude = latitudes.reduce((total, latitude) => total + latitude, 0) / latitudes.length;
  const longitudeScale = Math.cos(meanLatitude * Math.PI / 180);
  const coordinates = pointNodes.map((point) => [
    Number(point.getAttribute("lon")) * metersPerDegree * longitudeScale,
    Number(point.getAttribute("lat")) * metersPerDegree,
  ]);
  const retainedIndices = new Set(simplifiedIndices(coordinates, toleranceMeters));

  pointNodes.forEach((point, index) => {
    if (!retainedIndices.has(index)) container.removeChild(point);
  });

  return { before: pointNodes.length, after: retainedIndices.size };
}

function createGpxPreview(source) {
  const sanitizedFull = sanitizeGpxXml(source);
  const document = parseXml(sanitizedFull.xml);
  let previewPoints = 0;

  for (const track of childElements(document.documentElement).filter((child) => localName(child) === "trk")) {
    for (const segment of childElements(track).filter((child) => localName(child) === "trkseg")) {
      previewPoints += simplifyPoints(segment, "trkpt").after;
    }
  }
  for (const route of childElements(document.documentElement).filter((child) => localName(child) === "rte")) {
    previewPoints += simplifyPoints(route, "rtept").after;
  }

  if (previewPoints === 0) {
    throw new Error("No track or route points remain after simplification.");
  }

  const serializedPreview = new XMLSerializer().serializeToString(document);
  const sanitizedPreview = sanitizeGpxXml(serializedPreview);
  return {
    fullXml: sanitizedFull.xml,
    previewXml: sanitizedPreview.xml,
    fullPoints: sanitizedFull.points,
    previewPoints: sanitizedPreview.points,
    elevations: sanitizedPreview.elevations,
  };
}

function listGpxFiles(directory) {
  if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
    throw new Error(`Full-density GPX input directory does not exist: ${directory}`);
  }

  const files = [];
  function visit(currentDirectory) {
    for (const entry of fs.readdirSync(currentDirectory, { withFileTypes: true })) {
      const entryPath = path.join(currentDirectory, entry.name);
      if (entry.isDirectory()) {
        visit(entryPath);
      } else if (entry.isFile()
        && path.extname(entry.name).toLowerCase() === ".gpx"
        && !/_preview\.gpx$/i.test(entry.name)) {
        files.push(entryPath);
      }
    }
  }

  visit(directory);
  return files.sort((first, second) => first.localeCompare(second));
}

function removeStagedFiles(stagedFiles) {
  for (const staged of stagedFiles) {
    for (const temporaryPath of [staged.fullTemporaryPath, staged.previewTemporaryPath]) {
      if (fs.existsSync(temporaryPath)) fs.unlinkSync(temporaryPath);
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.length > 1) {
    throw new Error("Usage: npm run gpx:previews -- [private-gpx-directory]");
  }

  const inputDirectory = path.resolve(args[0] || defaultInputDirectory);
  const files = listGpxFiles(inputDirectory);
  if (files.length === 0) {
    throw new Error(`No full-density .gpx files found in ${inputDirectory}`);
  }

  const routeNames = new Set();
  const outputDirectory = defaultOutputDirectory;
  fs.mkdirSync(outputDirectory, { recursive: true });
  const stagedFiles = [];

  try {
    for (const filePath of files) {
      const baseName = path.parse(filePath).name;
      if (routeNames.has(baseName.toLowerCase())) {
        throw new Error(`Multiple full-density files would overwrite ${baseName}_preview.gpx.`);
      }
      routeNames.add(baseName.toLowerCase());

      const source = fs.readFileSync(filePath, "utf8");
      const preview = createGpxPreview(source);
      const previewPath = path.join(outputDirectory, `${baseName}_preview.gpx`);
      const fullTemporaryPath = `${filePath}.${randomUUID()}.preview.tmp`;
      const previewTemporaryPath = `${previewPath}.${randomUUID()}.preview.tmp`;
      const staged = {
        filePath,
        previewPath,
        fullTemporaryPath,
        previewTemporaryPath,
        originalBytes: Buffer.byteLength(source),
        preview,
      };
      fs.writeFileSync(fullTemporaryPath, preview.fullXml, { encoding: "utf8", flag: "wx" });
      try {
        fs.writeFileSync(previewTemporaryPath, preview.previewXml, { encoding: "utf8", flag: "wx" });
      } catch (error) {
        if (fs.existsSync(fullTemporaryPath)) fs.unlinkSync(fullTemporaryPath);
        throw error;
      }
      stagedFiles.push(staged);
    }
  } catch (error) {
    removeStagedFiles(stagedFiles);
    throw error;
  }

  console.warn("Sanitizing full-density files in place without backups and replacing public previews.");
  console.warn("Route coordinates remain in both files and can reveal locations.");
  for (let index = 0; index < stagedFiles.length; index++) {
    const staged = stagedFiles[index];
    try {
      fs.renameSync(staged.fullTemporaryPath, staged.filePath);
      fs.renameSync(staged.previewTemporaryPath, staged.previewPath);
    } catch (error) {
      removeStagedFiles(stagedFiles.slice(index));
      throw new Error(
        `Could not replace ${staged.filePath} or ${staged.previewPath}; earlier files may already be updated: ${error.message}`,
      );
    }
    console.log(`${path.relative(root, staged.filePath)} -> ${path.relative(root, staged.previewPath)}: `
      + `${staged.preview.fullPoints.toLocaleString()} -> ${staged.preview.previewPoints.toLocaleString()} points; `
      + `${staged.originalBytes.toLocaleString()} -> ${Buffer.byteLength(staged.preview.fullXml).toLocaleString()} full bytes, `
      + `${Buffer.byteLength(staged.preview.previewXml).toLocaleString()} preview bytes`);
  }
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`GPX preview generation failed: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { createGpxPreview };
