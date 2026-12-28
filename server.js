const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve public assets locally, matching Vercel's public directory behavior
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname)));

app.get('/rides', (req, res) => {
  res.sendFile(path.join(__dirname, 'rides.html'));
});

app.get('/sponsors', (req, res) => {
  res.sendFile(path.join(__dirname, 'sponsors.html'));
});

app.get('/hello.html', (req, res) => {
  res.redirect(301, '/');
});

// Route to serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
