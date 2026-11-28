const express = require('express');
const { ExpressPeerServer } = require('peer');

const app = express();
const port = process.env.PORT || 9000;

// Health check / status route para hindi "Cannot GET /" kapag binuksan sa browser
app.get('/', (req, res) => {
  res.status(200).send('PeerJS Signaling Server is running.');
});

const server = app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});

const peerServer = ExpressPeerServer(server, {
  path: '/myapp',
  allow_discovery: true
});

app.use('/myapp', peerServer);

peerServer.on('connection', (client) => {
  console.log('Client connected:', client.getId());
});

peerServer.on('disconnect', (client) => {
  console.log('Client disconnected:', client.getId());
});
