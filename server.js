const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const publicDirectory = path.join(__dirname, 'public');

function isLoopbackRequest(request) {
  const address = request.socket.remoteAddress;
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

if (process.env.NODE_ENV !== 'production') {
  const densityDemoPath = path.join(__dirname, 'scripts', 'gpx-density-demo.html');
  const fullGpxPath = path.join(__dirname, 'private', 'assets', 'gpx', 'Lunch_Ride.gpx');
  const previewGpxPath = path.join(__dirname, 'public', 'assets', 'gpx', 'Lunch_Ride_preview.gpx');

  app.get('/__dev/gpx-density/available', (request, response) => {
    if (!isLoopbackRequest(request)) return response.sendStatus(404);
    const available = [densityDemoPath, fullGpxPath, previewGpxPath]
      .every((filePath) => fs.existsSync(filePath));
    response.set('Cache-Control', 'no-store').json({ available });
  });

  app.get('/__dev/gpx-density/', (request, response) => {
    if (!isLoopbackRequest(request)) return response.sendStatus(404);
    response.set('Cache-Control', 'no-store').sendFile(densityDemoPath);
  });

  app.get('/__dev/gpx-density/data/full.gpx', (request, response) => {
    if (!isLoopbackRequest(request) || !fs.existsSync(fullGpxPath)) return response.sendStatus(404);
    response.set('Cache-Control', 'no-store').type('application/xml').sendFile(fullGpxPath);
  });

  app.get('/__dev/gpx-density/data/preview.gpx', (request, response) => {
    if (!isLoopbackRequest(request) || !fs.existsSync(previewGpxPath)) return response.sendStatus(404);
    response.set('Cache-Control', 'no-store').type('application/xml').sendFile(previewGpxPath);
  });
}

app.use(express.static(publicDirectory));

app.get('/rides', (req, res) => {
  res.sendFile(path.join(publicDirectory, 'rides.html'));
});

app.get('/area-rides', (req, res) => {
  res.sendFile(path.join(publicDirectory, 'area-rides.html'));
});

app.get('/sponsors', (req, res) => {
  res.sendFile(path.join(publicDirectory, 'sponsors.html'));
});

app.get('/hello.html', (req, res) => {
  res.redirect(301, '/');
});

// Route to serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(publicDirectory, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
