const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  maxHttpBufferSize: 5e6
});

const port = process.env.PORT || 10000;
const onlinePeers = new Map(); // socket.id -> { id, name }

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
      broadcastOnlineUsers();
    }
  });

  socket.on('signal', ({ to, data }) => {
    if (to && data) {
      io.to(to).emit('signal', { from: socket.id, data });
    }
  });

  socket.on('relay-chat', ({ to, payload }) => {
    if (to && payload) {
      io.to(to).emit('relay-chat', { from: socket.id, payload });
    }
  });

  // Fallback audio relay para sa mahigpit na mobile data / NAT networks
  socket.on('relay-audio', ({ to, chunk }) => {
    if (to && chunk) {
      io.to(to).emit('relay-audio', { from: socket.id, chunk });
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    onlinePeers.delete(socket.id);
    broadcastOnlineUsers();
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on port ${port}`);
});
