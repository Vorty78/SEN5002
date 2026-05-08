// Import required modules
const express = require('express');
const path = require('path');
const bcrypt = require('bcrypt');
const app = express();
const port = process.env.PORT || 3000;
const saltRounds = 10;

// Middleware: Parse incoming JSON requests and serve static files from the public directory
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Sample room data: ID, name, number of occupants, and display color for charts
const rooms = [
  { id: 'room1', name: 'Room A', occupants: 2, color: '#4f46e5' },
  { id: 'room2', name: 'Room B', occupants: 3, color: '#f59e0b' },
  { id: 'room3', name: 'Room C', occupants: 1, color: '#10b981' },
  { id: 'room4', name: 'Commons', occupants: 5, color: '#ef4444' },
];

// Sample user credentials for demo login (stored as bcrypt hashes)
const users = [
  { email: 'st48392017@outlook.cardiffmet.ac.uk', passwordHash: bcrypt.hashSync('12345', saltRounds), name: 'Alex Evans', roomId: 'room1', role: 'user' },
  { email: 'st15739204@outlook.cardiffmet.ac.uk', passwordHash: bcrypt.hashSync('12345', saltRounds), name: 'Beth Morgan', roomId: 'room2', role: 'user' },
  { email: 'st90283471@outlook.cardiffmet.ac.uk', passwordHash: bcrypt.hashSync('12345', saltRounds), name: 'Chris Patel', roomId: 'room3', role: 'user' },
  { email: 'st31028567@outlook.cardiffmet.ac.uk', passwordHash: bcrypt.hashSync('12345', saltRounds), name: 'Dana Hughes', roomId: 'room4', role: 'user' },
  { email: 'admin@outlook.cardiffmet.ac.uk', passwordHash: bcrypt.hashSync('admin123', saltRounds), name: 'Administrator', roomId: null, role: 'admin' },
];

// Storage for all energy usage records (in-memory; resets on server restart)
const usageRecords = [];
const warnings = [];

// PURPOSE: Add a new energy usage record for a room
function addUsage(roomId, kwh, timestamp = Date.now(), source = 'manual') {
  const room = rooms.find((item) => item.id === roomId);
  if (!room) return false;

  usageRecords.push({
    id: `rec_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    roomId,
    kwh: Number(kwh),
    timestamp,
    source,
  });

  return true;
}

// PURPOSE: Generate daily energy totals for each room over the past N days for chart visualization
function buildDailyTotals(days = 7) {
  const msPerDay = 24 * 60 * 60 * 1000;
  const today = new Date();
  const labels = [];
  const series = rooms.map((room) => ({ roomId: room.id, data: [] }));

  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(today.getTime() - i * msPerDay);
    const dayKey = date.toISOString().slice(0, 10);
    labels.push(dayKey);

    rooms.forEach((room, index) => {
      const total = usageRecords
        .filter((record) => record.roomId === room.id)
        .filter((record) => new Date(record.timestamp).toISOString().slice(0, 10) === dayKey)
        .reduce((sum, record) => sum + record.kwh, 0);
      series[index].data.push(Number(total.toFixed(2)));
    });
  }

  return { labels, series };
}

// PURPOSE: Calculate overall analytics including total usage, highest/lowest contributors, and energy-saving suggestions
function summarizeAnalytics() {
  const totals = rooms.map((room) => {
    const total = usageRecords
      .filter((record) => record.roomId === room.id)
      .reduce((sum, record) => sum + record.kwh, 0);
    return {
      roomId: room.id,
      name: room.name,
      occupants: room.occupants,
      total: Number(total.toFixed(2)),
      averagePerPerson: room.occupants > 0 ? Number((total / room.occupants).toFixed(2)) : 0,
    };
  });

  const overall = totals.reduce((sum, item) => sum + item.total, 0);
  const sorted = [...totals].sort((a, b) => b.total - a.total);

  const suggestions = [
    'Encourage shorter showers and shared laundry schedules to reduce peak usage.',
    'Use energy-efficient lighting and switch off appliances when not in use.',
    'Schedule heating and cooling around occupancy patterns instead of constant runtime.',
  ];

  return {
    totals,
    overall: Number(overall.toFixed(2)),
    highestContributor: sorted[0] || null,
    lowestContributor: sorted[sorted.length - 1] || null,
    suggestions,
  };
}

// PURPOSE: Populate the database with simulated IoT energy data for the past 7 days on server startup
function initializeSampleData() {
  const now = Date.now();
  const msPerDay = 24 * 60 * 60 * 1000;

  for (let dayOffset = 7; dayOffset >= 0; dayOffset -= 1) {
    rooms.forEach((room) => {
      const base = room.id === 'room4' ? 14 : 6 + room.occupants * 1.5;
      const variation = Math.random() * 3;
      const kwh = Number((base + variation).toFixed(2));
      const timestamp = now - dayOffset * msPerDay - Math.floor(Math.random() * 2 * 60 * 60 * 1000);
      addUsage(room.id, kwh, timestamp, 'iot');
    });
  }
}

// Initialize sample data on server startup
initializeSampleData();

// ENDPOINT: Authenticate user login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = users.find((item) => item.email === email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const { passwordHash, ...userData } = user;
  res.json({ user: userData });
});

// ENDPOINT: Retrieve room list, recent usage records, and historical daily totals for chart
app.get('/api/usage', (req, res) => {
  const history = buildDailyTotals(8);
  res.json({ rooms, usageRecords: usageRecords.slice(-100), history });
});

// ENDPOINT: Retrieve analytics summary (total usage, top/lowest contributors, suggestions)
app.get('/api/analytics', (req, res) => {
  res.json(summarizeAnalytics());
});

// ENDPOINT: Retrieve all active warnings for admins
app.get('/api/warnings', (req, res) => {
  res.json({ warnings });
});

// ENDPOINT: Send a warning to a room or tenant (admin use only)
app.post('/api/warnings', (req, res) => {
  const { targetRoomId, message, senderName, senderRole } = req.body;
  if (senderRole !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges are required to send warnings.' });
  }

  if (!targetRoomId || !message || typeof message !== 'string') {
    return res.status(400).json({ error: 'targetRoomId and message are required.' });
  }

  const room = rooms.find((item) => item.id === targetRoomId);
  if (!room) {
    return res.status(404).json({ error: 'Room not found.' });
  }

  warnings.unshift({
    id: `warn_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    roomId: targetRoomId,
    roomName: room.name,
    message: message.trim(),
    sender: senderName || 'Administrator',
    timestamp: Date.now(),
  });

  if (warnings.length > 25) {
    warnings.pop();
  }

  res.status(201).json({ message: 'Warning sent successfully.', warning: warnings[0] });
});

// ENDPOINT: Record a new manual energy usage entry for a room
app.post('/api/usage', (req, res) => {
  const { roomId, kwh, source } = req.body;
  if (!roomId || typeof kwh !== 'number' || Number.isNaN(kwh) || kwh <= 0) {
    return res.status(400).json({ error: 'roomId and positive numeric kwh are required.' });
  }

  const success = addUsage(roomId, kwh, Date.now(), source || 'manual');
  if (!success) {
    return res.status(404).json({ error: 'Room not found.' });
  }

  res.status(201).json({ message: 'Usage entry saved.' });
});

// ROUTE: Serve index.html for all unmatched routes (single-page app)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server and log the listening URL
app.listen(port, () => {
  console.log(`Energy Usage Tracker server listening on http://localhost:${port}`);
});
