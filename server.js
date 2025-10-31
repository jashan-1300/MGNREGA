// backend/server.js
// Main Express server setup with scheduled jobs and routes

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
const districtRoutes = require('./routes/districtRoutes');
const { dailySyncJob } = require('./scripts/fetchMGNREGAData');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP'
});
app.use('/api/', limiter);

// Routes
app.use('/api/v1', districtRoutes);

// Health check endpoint
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Schedule daily data sync at 2 AM IST (8:30 PM UTC previous day)
cron.schedule('30 20 * * *', () => {
  console.log('Triggering scheduled daily MGNREGA data sync...');
  dailySyncJob().catch(err => console.error('Cron job failed:', err));
});

module.exports = app;