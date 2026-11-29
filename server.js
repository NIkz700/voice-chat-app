const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  maxHttpBufferSize: 5e6,
  pingInterval: 10000,
  pingTimeout: 25000
});

const port = process.env.PORT || 10000;
const onlinePeers = new Map(); // socket.id -> { id, name }
const peerToSocket = new Map(); // peerId -> socket.id

function broadcastOnlineUsers() {
  const uniqueMap = new Map();
  for (const entry of onlinePeers.values()) {
    if (entry && entry.id) {
      uniqueMap.set(entry.id, {
        id: entry.id,
        name: entry.name || entry.id
      });
    }
  }
  io.emit('online-users', Array.from(uniqueMap.values()));
}

function resolveTargetRoom(target) {
  if (!target) return null;
  if (peerToSocket.has(target)) {
    return peerToSocket.get(target);
  }
  return target;
}

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('register', (payload) => {
    const peerId = typeof payload === 'string' ? payload : payload?.id;
    const displayName =
      typeof payload === 'object' && payload?.name && String(payload.name).trim()
        ? String(payload.name).trim()
        : peerId;

    if (peerId) {
      socket.join(peerId);
      onlinePeers.set(socket.id, { id: peerId, name: displayName });
      peerToSocket.set(peerId, socket.id);
      broadcastOnlineUsers();
    }
  });

  socket.on('signal', ({ to, data }) => {
    const dest = resolveTargetRoom(to);
    if (dest && data) {
      io.to(dest).emit('signal', { from: socket.id, data });
    }
  });

  socket.on('relay-chat', ({ to, payload }) => {
    const dest = resolveTargetRoom(to);
    if (dest && payload) {
      io.to(dest).emit('relay-chat', { from: socket.id, payload });
    }
  });

  socket.on('relay-audio', ({ to, chunk }) => {
    const dest = resolveTargetRoom(to);
    if (dest && chunk) {
      io.to(dest).emit('relay-audio', { from: socket.id, chunk });
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    const info = onlinePeers.get(socket.id);
    if (info && info.id && peerToSocket.get(info.id) === socket.id) {
      peerToSocket.delete(info.id);
    }
    onlinePeers.delete(socket.id);
    broadcastOnlineUsers();
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on port ${port}`);
});
