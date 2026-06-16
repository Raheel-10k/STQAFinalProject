require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const User = require('./models/User');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

// ── Online user tracking ────────────────────────────────────────────
const onlineUsers = new Map(); // userId -> Set<socketId>

function isOnline(userId) {
  const sockets = onlineUsers.get(userId);
  return sockets && sockets.size > 0;
}

function broadcastStatus(userId) {
  io.emit('user_status', { userId, online: isOnline(userId) });
}

// ── Auth Routes ─────────────────────────────────────────────────────
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ error: 'Email already registered' });
    const user = await User.create({ name, email, password });
    res.status(201).json({ _id: user._id, name: user.name, email: user.email, profileImage: user.profileImage });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || user.password !== password) return res.status(401).json({ error: 'Invalid credentials' });
    res.json({ _id: user._id, name: user.name, email: user.email, profileImage: user.profileImage });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── User Routes ─────────────────────────────────────────────────────
app.get('/api/users/search', async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) return res.json([]);
    const users = await User.find({ email: { $regex: email, $options: 'i' } }).select('-password').limit(10);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/users/profile', async (req, res) => {
  try {
    const { userId, name, profileImage } = req.body;
    const user = await User.findByIdAndUpdate(userId, { name, profileImage }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Chat Routes ─────────────────────────────────────────────────────
app.get('/api/chats', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: 'userId required' });

    // Find distinct users this user has exchanged messages with
    const sent = await Message.distinct('receiver', { sender: userId });
    const received = await Message.distinct('sender', { receiver: userId });
    const partnerIds = [...new Set([...sent.map(String), ...received.map(String)])];

    const partners = await User.find({ _id: { $in: partnerIds } }).select('-password');

    // For each partner, get last message and unread count
    const chats = await Promise.all(partners.map(async (p) => {
      const lastMsg = await Message.findOne({
        $or: [
          { sender: userId, receiver: p._id },
          { sender: p._id, receiver: userId },
        ],
      }).sort({ createdAt: -1 });

      const unread = await Message.countDocuments({ sender: p._id, receiver: userId, read: false });

      return {
        user: p,
        lastMessage: lastMsg,
        unreadCount: unread,
        online: isOnline(p._id.toString()),
      };
    }));

    chats.sort((a, b) => {
      const ta = a.lastMessage ? a.lastMessage.createdAt : 0;
      const tb = b.lastMessage ? b.lastMessage.createdAt : 0;
      return tb - ta;
    });

    res.json(chats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/messages/:otherUserId', async (req, res) => {
  try {
    const { userId } = req.query;
    const { otherUserId } = req.params;
    const messages = await Message.find({
      $or: [
        { sender: userId, receiver: otherUserId },
        { sender: otherUserId, receiver: userId },
      ],
    }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Socket.io ───────────────────────────────────────────────────────
io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId;
  if (!userId) return;

  // Register online
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socket.id);
  broadcastStatus(userId);

  // Send message
  socket.on('send_message', async (data, callback) => {
    try {
      const { sender, receiver, text } = data;
      const msg = await Message.create({ sender, receiver, text });

      // Emit to all sockets of the receiver
      const receiverSockets = onlineUsers.get(receiver);
      if (receiverSockets) {
        receiverSockets.forEach((sid) => io.to(sid).emit('receive_message', msg));
      }
      // Also echo back to sender's other tabs/sockets
      const senderSockets = onlineUsers.get(sender);
      if (senderSockets) {
        senderSockets.forEach((sid) => {
          if (sid !== socket.id) io.to(sid).emit('receive_message', msg);
        });
      }

      if (callback) callback(msg);
    } catch (err) {
      if (callback) callback({ error: err.message });
    }
  });

  // Mark messages as read
  socket.on('read_messages', async ({ reader, sender }) => {
    await Message.updateMany({ sender, receiver: reader, read: false }, { read: true });
    // Notify the original sender that their messages have been read
    const senderSockets = onlineUsers.get(sender);
    if (senderSockets) {
      senderSockets.forEach((sid) => io.to(sid).emit('messages_read', { reader, sender }));
    }
  });

  // Disconnect
  socket.on('disconnect', () => {
    const sockets = onlineUsers.get(userId);
    if (sockets) {
      sockets.delete(socket.id);
      if (sockets.size === 0) onlineUsers.delete(userId);
    }
    broadcastStatus(userId);
  });
});

// ── DB & Start ──────────────────────────────────────────────────────
async function start() {
  let uri = process.env.MONGODB_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
    console.log('Using in-memory MongoDB:', uri);
  }
  await mongoose.connect(uri);
  console.log('MongoDB connected');

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}
start();
