const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = process.env.PORT || 3000;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  const rooms = new Map(); // roomId -> Map<userId, {socketId, userName}>

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join-room', (roomId, userId, userName) => {
      // Normalize room ID to lowercase for case-insensitive matching
      const normalizedRoomId = roomId?.toLowerCase() || roomId;
      socket.join(normalizedRoomId);
      
      if (!rooms.has(normalizedRoomId)) {
        rooms.set(normalizedRoomId, new Map());
      }
      
      const roomUsers = rooms.get(normalizedRoomId);
      
      // Notify existing users about the new user
      socket.to(normalizedRoomId).emit('user-connected', userId, userName);
      
      // Send existing users to the new user
      const existingUsers = Array.from(roomUsers.entries()).map(([id, data]) => ({
        userId: id,
        userName: data.userName
      }));
      
      if (existingUsers.length > 0) {
        socket.emit('existing-users', existingUsers);
      }
      
      // Add new user to room
      roomUsers.set(userId, { socketId: socket.id, userName });

      socket.on('disconnect', () => {
        socket.to(normalizedRoomId).emit('user-disconnected', userId);
        if (rooms.has(normalizedRoomId)) {
          rooms.get(normalizedRoomId).delete(userId);
          if (rooms.get(normalizedRoomId).size === 0) {
            rooms.delete(normalizedRoomId);
          }
        }
      });
    });

    socket.on('offer', (roomId, offer, userId) => {
      const normalizedRoomId = roomId?.toLowerCase() || roomId;
      socket.to(normalizedRoomId).emit('offer', offer, userId);
    });

    socket.on('answer', (roomId, answer, userId) => {
      const normalizedRoomId = roomId?.toLowerCase() || roomId;
      socket.to(normalizedRoomId).emit('answer', answer, userId);
    });

    socket.on('ice-candidate', (roomId, candidate, userId) => {
      const normalizedRoomId = roomId?.toLowerCase() || roomId;
      socket.to(normalizedRoomId).emit('ice-candidate', candidate, userId);
    });

    // Chat events
    socket.on('chat-message', (roomId, userId, userName, message) => {
      const normalizedRoomId = roomId?.toLowerCase() || roomId;
      console.log(`Chat message from ${userName} (${userId}) in room ${normalizedRoomId}: ${message}`);
      
      // Get room info
      const roomUsers = rooms.get(normalizedRoomId);
      const roomSize = roomUsers ? roomUsers.size : 0;
      console.log(`Room ${normalizedRoomId} has ${roomSize} user(s) in rooms map`);
      
      // Get sockets in the room
      const socketsInRoom = io.sockets.adapter.rooms.get(normalizedRoomId);
      const socketCount = socketsInRoom ? socketsInRoom.size : 0;
      console.log(`Room ${normalizedRoomId} has ${socketCount} socket(s) joined`);
      
      // Make sure sender is in the room
      if (!socket.rooms.has(normalizedRoomId)) {
        console.log(`Warning: Sender socket ${socket.id} not in room ${normalizedRoomId}, joining now...`);
        socket.join(normalizedRoomId);
      }
      
      // Broadcast to all users in the room (including sender, but client will filter)
      io.to(normalizedRoomId).emit('chat-message', userId, userName, message, new Date().toISOString());
      console.log(`Chat message broadcasted to room ${normalizedRoomId} (${socketCount} sockets)`);
    });

    // Reaction events
    socket.on('reaction', (roomId, userId, userName, emoji) => {
      const normalizedRoomId = roomId?.toLowerCase() || roomId;
      console.log(`Reaction from ${userName} (${userId}) in room ${normalizedRoomId}: ${emoji}`);
      
      // Get room info
      const roomUsers = rooms.get(normalizedRoomId);
      const roomSize = roomUsers ? roomUsers.size : 0;
      console.log(`Broadcasting to ${roomSize} user(s) in room ${normalizedRoomId}`);
      
      // Broadcast to all users in the room (including sender, but client will filter)
      io.to(normalizedRoomId).emit('reaction', userId, userName, emoji, new Date().toISOString());
      console.log(`Reaction broadcasted to room ${normalizedRoomId}`);
    });
  });

  httpServer
    .once('error', (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`\n🚀 Server is running!`);
      console.log(`📱 Local: http://localhost:${port}`);
      console.log(`🌐 Network: http://0.0.0.0:${port}`);
      console.log(`\n💡 To access from other devices on your network:`);
      console.log(`   1. Find your computer's IP address (ipconfig on Windows, ifconfig on Mac/Linux)`);
      console.log(`   2. Open http://YOUR_IP:${port} in a browser on other devices\n`);
    });
});

