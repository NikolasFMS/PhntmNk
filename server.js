const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use('/audio', express.static(path.join(__dirname, 'audio')));
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/ico', express.static(path.join(__dirname, 'ico')));
app.use('/scripts', express.static(path.join(__dirname, 'scripts')));

app.get('/manifest.json', (_req, res) => {
  res.sendFile(path.join(__dirname, 'manifest.json'));
});

app.get('/service-worker.js', (_req, res) => {
  res.sendFile(path.join(__dirname, 'service-worker.js'));
});

app.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Phantom Ink Assistant listening on http://${HOST}:${PORT}`);
});
