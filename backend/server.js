require('dotenv').config();
const User = require('./models/User');
const Post = require('./models/Post');
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');

const app = express();

// 1. connect to MongoDB
connectDB();

// 2. middleware
app.use(cors()); 
app.use(express.json({ limit: '1mb' })); // allow small profile photos 
// allow requests from the browser
// app.use(express.json());  // read JSON data from requests



// // 3. test route
// app.get('/api/health', (req, res) => {
//   res.json({ status: 'ok', app: 'RoktoBondhu Mini' });
// });

// // 4. serve the frontend folder
// app.use(express.static(path.join(__dirname, '../frontend')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'RoktoBondhu Mini' });
});

// public numbers for the landing page
app.get('/api/stats', async (req, res) => {
  try {
    const [donors, available, requests] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ available: true }),
      Post.countDocuments({ type: 'request' }),
    ]);
    res.json({ donors, available, requests });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// 3b. API routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/posts', require('./routes/posts'));

// 4. serve the frontend folder
app.use(express.static(path.join(__dirname, '../frontend')));


// 5. start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});