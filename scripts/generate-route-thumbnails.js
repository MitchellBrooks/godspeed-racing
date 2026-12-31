const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const defaultInput = path.join(root, "public", "assets", "gpx");
const defaultOutput = path.join(root, "public", "assets", "img", "routes");
const width = 640;
const height = 360;
const padding = 30;
const simplificationTolerance = 1.1;

function usage() {
  console.error("Usage: npm run routes:thumbnails -- [input.gpx|input-directory] [output-directory]");
  process.exit(1);
}

function listGpxFiles(inputPath) {
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input path does not exist: ${inputPath}`);
  }

  const stats = fs.statSync(inputPath);
  if (stats.isFile()) {
    if (path.extname(inputPath).toLowerCase() !== ".gpx") {
      throw new Error(`Input file must have a .gpx extension: ${inputPath}`);
    }
    return [inputPath];
  }

  if (!stats.isDirectory()) {
    throw new Error(`Input path must be a GPX file or directory: ${inputPath}`);
  }

  const files = [];
  function visit(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(entryPath);
      } else if (entry.isFile() && path.extname(entry.name).toLowerCase() === ".gpx") {
        files.push(entryPath);
      }
    }
  }

  visit(inputPath);
  return files.sort((first, second) => first.localeCompare(second));
}

function preferPreviewFiles(files) {
  const originalsWithPreviews = new Set(
    files
      .filter((filePath) => /_preview\.gpx$/i.test(filePath))
      .map((filePath) => path.resolve(
        path.dirname(filePath),
        `${path.parse(filePath).name.replace(/_preview$/i, "")}.gpx`,
      ).toLowerCase()),
  );

  return files.filter((filePath) => !originalsWithPreviews.has(path.resolve(filePath).toLowerCase()));
}

function readPoints(xml, tagName) {
  const tagPattern = new RegExp(`<(?:[\\w.-]+:)?${tagName}\\b([^>]*)>`, "gi");
  const attributePattern = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  const points = [];

  for (const tagMatch of xml.matchAll(tagPattern)) {
    const attributes = new Map();
    for (const attributeMatch of tagMatch[1].matchAll(attributePattern)) {
      attributes.set(attributeMatch[1].toLowerCase(), attributeMatch[2] ?? attributeMatch[3]);
    }

    const latitude = Number(attributes.get("lat"));
    const longitude = Number(attributes.get("lon"));
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
      || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw new Error(`Found an invalid ${tagName} latitude/longitude pair.`);
    }
    points.push({ latitude, longitude });
  }

  return points;
}

function extractSegments(xml) {
  const trackSegments = [...xml.matchAll(
    /<(?:[\w.-]+:)?trkseg\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?trkseg\s*>/gi,
  )].map((match) => readPoints(match[1], "trkpt"));

  if (trackSegments.length > 0) {
    return trackSegments.filter((segment) => segment.length >= 2);
  }

  const routeSegments = [...xml.matchAll(
    /<(?:[\w.-]+:)?rte\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?rte\s*>/gi,
  )].map((match) => readPoints(match[1], "rtept"));

  if (routeSegments.length > 0) {
    return routeSegments.filter((segment) => segment.length >= 2);
  }

  const unsegmentedTrack = readPoints(xml, "trkpt");
  return unsegmentedTrack.length >= 2 ? [unsegmentedTrack] : [];
}

function simplify(points, tolerance) {
  if (points.length <= 2) return points;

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

  return points.filter((_, index) => kept[index]);
}

function escapeXml(value) {
  return value.replace(/[<>&"']/g, (character) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "\"": "&quot;",
    "'": "&apos;",
  })[character]);
}

function renderSvg(filePath) {
  const xml = fs.readFileSync(filePath, "utf8");
  const segments = extractSegments(xml);
  const pointCount = segments.reduce((total, segment) => total + segment.length, 0);
  if (pointCount < 2) {
    throw new Error("No GPX track or route with at least two valid points was found.");
  }

  const latitudeTotal = segments.reduce(
    (total, segment) => total + segment.reduce((segmentTotal, point) => segmentTotal + point.latitude, 0),
    0,
  );
  const meanLatitude = latitudeTotal / pointCount;
  const longitudeScale = Math.cos(meanLatitude * Math.PI / 180);
  const projectedSegments = segments.map((segment) => segment.map((point) => [
    point.longitude * longitudeScale,
    -point.latitude,
  ]));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const segment of projectedSegments) {
    for (const [x, y] of segment) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  if (spanX === 0 && spanY === 0) {
    throw new Error("The GPX points do not cover any geographic distance.");
  }

  const scaleX = spanX === 0 ? Infinity : (width - padding * 2) / spanX;
  const scaleY = spanY === 0 ? Infinity : (height - padding * 2) / spanY;
  const scale = Math.min(scaleX, scaleY);
  const renderedWidth = spanX * scale;
  const renderedHeight = spanY * scale;
  const offsetX = (width - renderedWidth) / 2;
  const offsetY = (height - renderedHeight) / 2;
  const screenSegments = projectedSegments.map((segment) => simplify(segment.map(([x, y]) => [
    offsetX + (x - minX) * scale,
    offsetY + (y - minY) * scale,
  ]), simplificationTolerance));
  const pathData = screenSegments.map((segment) => segment.map(([x, y], index) =>
    `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ")).join(" ");
  const [startX, startY] = screenSegments[0][0];
  const lastSegment = screenSegments[screenSegments.length - 1];
  const [finishX, finishY] = lastSegment[lastSegment.length - 1];
  const reducedPointCount = screenSegments.reduce((total, segment) => total + segment.length, 0);
  const routeName = path.parse(filePath).name.replace(/_preview$/i, "").replace(/[_-]+/g, " ");
  const accessibleName = escapeXml(routeName);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">
  <title id="title">${accessibleName} route preview</title>
  <desc id="description">A simplified line drawing of the ${accessibleName} route. Pink marks the route; outlined dots mark the start and finish.</desc>
  <rect width="${width}" height="${height}" rx="18" fill="#f2f2f0"/>
  <g font-family="Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="1">
    <circle cx="34" cy="34" r="6" fill="#ffffff" stroke="#f04b91" stroke-width="3"/>
    <text x="47" y="38" fill="#555555">START</text>
    <circle cx="112" cy="34" r="5" fill="#101010" stroke="#ffffff" stroke-width="2"/>
    <text x="123" y="38" fill="#555555">FINISH</text>
  </g>
  <path d="${pathData}" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${pathData}" fill="none" stroke="#f04b91" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${startX.toFixed(1)}" cy="${startY.toFixed(1)}" r="8" fill="#ffffff" stroke="#f04b91" stroke-width="3"/>
  <circle cx="${finishX.toFixed(1)}" cy="${finishY.toFixed(1)}" r="4" fill="#101010" stroke="#ffffff" stroke-width="1"/>
</svg>
`;

  return { svg, pointCount, reducedPointCount };
}

function main() {
  const args = process.argv.slice(2);
  if (args.length > 2) usage();

  const inputPath = path.resolve(args[0] || defaultInput);
  const outputDirectory = path.resolve(args[1] || defaultOutput);
  let files = listGpxFiles(inputPath);
  if (fs.statSync(inputPath).isDirectory()) {
    files = preferPreviewFiles(files);
  }
  if (files.length === 0) {
    throw new Error(`No .gpx files found in ${inputPath}`);
  }

  const outputNames = new Set();
  const outputs = files.map((filePath) => {
    const sourceName = path.parse(filePath).name.replace(/_preview$/i, "");
    const outputName = `${sourceName}.svg`;
    if (outputNames.has(outputName.toLowerCase())) {
      throw new Error(`Multiple input files would overwrite ${outputName}; use separate input folders.`);
    }
    outputNames.add(outputName.toLowerCase());
    return { filePath, outputPath: path.join(outputDirectory, outputName) };
  });

  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const { filePath, outputPath } of outputs) {
    const { svg, pointCount, reducedPointCount } = renderSvg(filePath);
    fs.writeFileSync(outputPath, svg, "utf8");
    console.log(`${path.relative(root, filePath)} -> ${path.relative(root, outputPath)} `
      + `(${pointCount.toLocaleString()} points to ${reducedPointCount.toLocaleString()}, `
      + `${Buffer.byteLength(svg)} bytes)`);
  }

  console.warn("SVG thumbnails contain route geometry. Only generate thumbnails for routes you intend to publish.");
}

try {
  main();
} catch (error) {
  console.error(`Route thumbnail generation failed: ${error.message}`);
  process.exit(1);
}
