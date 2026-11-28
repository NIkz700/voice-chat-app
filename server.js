const path = require('path');
const express = require('express');
const { PeerServer } = require('peer');

const app = express();
const port = process.env.PORT || 9000;

app.use(express.static(path.join(__dirname, 'public')));

const httpServer = app.listen(port, () => {
  console.log(`HTTP server running on port ${port}`);
});

const peerServer = PeerServer({
  server: httpServer,
  path: '/myapp',
  allow_discovery: true
});

peerServer.on('connection', (client) => {
  console.log('Client connected:', client.getId());
});

peerServer.on('disconnect', (client) => {
  console.log('Client disconnected:', client.getId());
});
