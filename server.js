const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const publicDirectory = path.join(__dirname, 'public');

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
