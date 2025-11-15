# Video Meet - Zoom Clone

A modern video conferencing application built with Next.js, WebRTC, and Socket.io. Perfect for local network meetings!

## Features

- 🎥 Real-time video and audio communication
- 👥 Multi-participant support
- 🎤 Mute/unmute audio
- 📹 Enable/disable camera
- 🖥️ Screen sharing
- 🎨 Modern, beautiful UI
- 🌐 Works on local network

## Prerequisites

- Node.js 18+ installed
- npm or yarn

## Installation

1. Navigate to the project directory:
```bash
cd meetup-app
```

2. Install dependencies (already done):
```bash
npm install
```

## Running the Application

### Development Mode (with HTTPS - Recommended)

HTTPS is required for camera/microphone access on local network IPs.

```bash
npm run dev
```

This will automatically use HTTPS if certificates are available. The application will start on:
- **HTTPS**: `https://localhost:3000` (or `https://YOUR_IP:3000` for network access)
- **HTTP**: `http://localhost:3080` (fallback)

### First Time Setup

If you haven't generated SSL certificates yet:

```bash
npm run dev:setup
```

This will generate self-signed certificates and start the server.

### HTTP Only Mode

If you want to run without HTTPS (camera/mic won't work on IP addresses):

```bash
npm run dev:http
```

### Production Mode

```bash
npm run build
npm start
```

## How to Use

1. **Start the server** on one machine using `npm run dev`
2. **Find your local IP address**:
   - Windows: Run `ipconfig` in Command Prompt and look for IPv4 Address
   - Mac/Linux: Run `ifconfig` or `ip addr` and look for your local IP
3. **Access from other devices** on the same network:
   - Open browser and go to `https://YOUR_IP_ADDRESS:3000` (use HTTPS!)
   - Example: `https://10.121.63.103:3000`
   - **Important**: Accept the security warning for the self-signed certificate
   - This is safe for local network use

4. **Create or Join a Meeting**:
   - Enter your name (optional)
   - Click "Create New Meeting" to create a room
   - Or enter a room ID and click "Join" to join an existing room
   - Share the room ID with others on your network

5. **In the Meeting**:
   - Use the bottom controls to mute/unmute, toggle camera, share screen, or leave
   - All participants on the same network can join using the room ID

## Network Configuration

If you're having trouble connecting from other devices:

1. Make sure all devices are on the same Wi-Fi network
2. Check that your firewall allows connections on port 3000
3. Use your computer's local IP with **HTTPS** (not HTTP) when accessing from other devices
4. Accept the browser security warning for the self-signed certificate
5. **Important**: Use `https://` not `http://` when accessing via IP address

## Technology Stack

- **Next.js 16** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Socket.io** - Real-time signaling
- **WebRTC (simple-peer)** - Peer-to-peer video/audio
- **Node.js** - Server runtime

## Project Structure

```
meetup-app/
├── app/
│   ├── page.tsx              # Homepage (create/join room)
│   ├── room/
│   │   └── [roomId]/
│   │       └── page.tsx      # Room page with video
│   └── layout.tsx            # Root layout
├── server.js                 # Custom server with Socket.io
└── package.json
```

## Notes

- This app is designed for local network use only
- No authentication required - simple and straightforward
- No database needed - rooms are managed in memory
- Works best with modern browsers (Chrome, Firefox, Edge, Safari)

## Troubleshooting

**Camera/Microphone not working:**
- Make sure you've allowed browser permissions for camera and microphone
- Check your browser settings

**Can't connect from other devices:**
- Verify all devices are on the same network
- Check firewall settings
- Use the computer's local IP, not localhost

**Video quality issues:**
- Check your network connection
- Close other bandwidth-intensive applications

Enjoy your video meetings! 🎉
