const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io = null;

function init(server) {
  io = new Server(server, {
    cors: { origin: (process.env.CLIENT_URL || 'http://localhost:3000,http://localhost:5173').split(','), credentials: true },
  });
  // JWT-authenticated sockets; each joins its own user room and a role room
  io.use((socket, next) => {
    try {
      socket.user = jwt.verify(socket.handshake.auth?.token || '', process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });
  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);
    socket.join(`role:${socket.user.role}`);
  });
  return io;
}

const emitToUser = (userId, event, payload) => io && io.to(`user:${userId}`).emit(event, payload);
const emitToRole = (role, event, payload) => io && io.to(`role:${role}`).emit(event, payload);

module.exports = { init, emitToUser, emitToRole };
