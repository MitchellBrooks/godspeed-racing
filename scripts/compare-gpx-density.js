const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const port = Number(process.env.GPX_COMPARE_PORT || 4174);
const routes = new Map([
  ["/", {
    filePath: path.join(__dirname, "gpx-density-demo.html"),
    contentType: "text/html; charset=utf-8",
  }],
  ["/data/full.gpx", {
    filePath: path.join(root, "private", "assets", "gpx", "Lunch_Ride.gpx"),
    contentType: "application/xml; charset=utf-8",
  }],
  ["/data/preview.gpx", {
    filePath: path.join(root, "public", "assets", "gpx", "Lunch_Ride_preview.gpx"),
    contentType: "application/xml; charset=utf-8",
  }],
]);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("GPX_COMPARE_PORT must be a valid TCP port.");
}

for (const route of routes.values()) {
  if (!fs.existsSync(route.filePath) || !fs.statSync(route.filePath).isFile()) {
    throw new Error(`Required comparison file is missing: ${route.filePath}`);
  }
}

const server = http.createServer((request, response) => {
  if (request.method !== "GET") {
    response.writeHead(405, { Allow: "GET" }).end("Method not allowed");
    return;
  }

  const pathname = new URL(request.url, "http://127.0.0.1").pathname;
  const route = routes.get(pathname);
  if (!route) {
    response.writeHead(404, { "Cache-Control": "no-store" }).end("Not found");
    return;
  }

  try {
    const content = fs.readFileSync(route.filePath);
    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Length": content.length,
      "Content-Type": route.contentType,
      "X-Content-Type-Options": "nosniff",
    });
    response.end(content);
  } catch (error) {
    console.error(`Could not read ${route.filePath}: ${error.message}`);
    response.writeHead(500, { "Cache-Control": "no-store" }).end("Could not read comparison data.");
  }
});

server.on("error", (error) => {
  console.error(`Could not start the local GPX comparison: ${error.message}`);
  process.exitCode = 1;
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Local-only GPX comparison: http://127.0.0.1:${port}`);
  console.log("Press Ctrl+C to stop. Full-density GPX is served only over loopback.");
});
