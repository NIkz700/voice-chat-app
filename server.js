const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const port = process.env.PORT || 10000;
const onlinePeers = new Map(); // socket.id -> peerId

function broadcastOnlineUsers() {
  const uniqueIds = [...new Set(onlinePeers.values())];
  io.emit('online-users', uniqueIds);
}

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('register', (peerId) => {
    if (peerId) {
      socket.join(peerId);
      onlinePeers.set(socket.id, peerId);
      broadcastOnlineUsers();
    }
  });

  socket.on('signal', ({ to, data }) => {
    io.to(to).emit('signal', { from: socket.id, data });
  });

  socket.on('relay-chat', ({ to, payload }) => {
    if (to && payload) {
      io.to(to).emit('relay-chat', { from: socket.id, payload });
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
