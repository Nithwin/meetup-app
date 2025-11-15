const { createServer } = require('https');
const { createServer: createHttpServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = process.env.PORT || 3000;
const httpPort = process.env.HTTP_PORT || 3080; // HTTP on different port if HTTPS available

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Certificate paths
const certDir = path.join(__dirname, 'certs');
const keyPath = path.join(certDir, 'key.pem');
const certPath = path.join(certDir, 'cert.pem');

let httpsOptions = null;

// Try to load HTTPS certificates
if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  try {
    httpsOptions = {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath),
    };
    console.log('✅ HTTPS certificates loaded');
  } catch (err) {
    console.warn('⚠️  Could not load HTTPS certificates, falling back to HTTP');
  }
}

app.prepare().then(() => {
  const createServerHandler = async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  };

  // Create HTTP server (for redirect or fallback)
  const httpServer = createHttpServer(createServerHandler);

  // Create HTTPS server if certificates are available
  let httpsServer = null;
  if (httpsOptions) {
    httpsServer = createServer(httpsOptions, createServerHandler);
  }

  // Socket.io setup
  const serverForSocket = httpsServer || httpServer;
  const io = new Server(serverForSocket, {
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
      console.log(`User ${userName} (${userId}) joining room ${normalizedRoomId}, socket ID: ${socket.id}`);
      
      // Join the socket to the room
      socket.join(normalizedRoomId);
      
      // Verify socket joined
      const socketsInRoom = io.sockets.adapter.rooms.get(normalizedRoomId);
      const socketCount = socketsInRoom ? socketsInRoom.size : 0;
      console.log(`Socket ${socket.id} joined room ${normalizedRoomId}, room now has ${socketCount} socket(s)`);
      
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
      console.log(`Room ${normalizedRoomId} now has ${roomUsers.size} user(s) in rooms map`);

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

  // Start HTTPS server if certificates are available (primary on port 3000)
  if (httpsServer) {
    httpsServer
      .once('error', (err) => {
        console.error('HTTPS Server error:', err);
      })
      .listen(port, () => {
        console.log(`\n🔒 HTTPS Server is running!`);
        console.log(`📱 Local: https://localhost:${port}`);
        console.log(`🌐 Network: https://0.0.0.0:${port}`);
        console.log(`\n💡 To access from other devices:`);
        console.log(`   1. Find your computer's IP address (ipconfig on Windows)`);
        console.log(`   2. Open https://YOUR_IP:${port} in a browser`);
        console.log(`   3. Accept the security warning (self-signed certificate)`);
        console.log(`   4. Example: https://10.121.63.103:${port}\n`);
      });

    // Also start HTTP server on different port for redirect/fallback
    httpServer
      .once('error', (err) => {
        console.error('HTTP Server error:', err);
      })
      .listen(httpPort, () => {
        console.log(`📡 HTTP Server also running on port ${httpPort} (redirect to HTTPS)\n`);
      });
  } else {
    // Fallback to HTTP if no certificates
    httpServer
      .once('error', (err) => {
        console.error('HTTP Server error:', err);
        process.exit(1);
      })
      .listen(port, () => {
        console.log(`\n🚀 HTTP Server is running!`);
        console.log(`📱 Local: http://localhost:${port}`);
        console.log(`🌐 Network: http://0.0.0.0:${port}`);
        console.log(`\n⚠️  HTTPS not available. Run 'npm run dev:setup' to generate certificates.`);
        console.log(`💡 To access from other devices:`);
        console.log(`   1. Find your computer's IP address (ipconfig on Windows)`);
        console.log(`   2. Open http://YOUR_IP:${port} in a browser`);
        console.log(`   3. Note: Camera/mic may not work without HTTPS\n`);
      });
  }
});

