const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const cron = require('node-cron');
require('dotenv').config();

const database = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve static files
app.use(express.static(path.join(__dirname, '../public')));

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'Analytics & Reporting API',
    version: '1.0.0',
    endpoints: {
      events: '/api/events',
      analytics: '/api/analytics',
      reports: '/api/reports'
    }
  });
});

// TODO: Add route handlers
// app.use('/api/events', require('./routes/events'));
// app.use('/api/analytics', require('./routes/analytics'));
// app.use('/api/reports', require('./routes/reports'));

// Serve dashboard
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/dashboard.html'));
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint not found'
    }
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  res.status(err.status || 500).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
});

// Setup cron jobs
function setupCronJobs() {
  if (process.env.ENABLE_CRON_JOBS !== 'true') {
    console.log('⏸️  Cron jobs disabled');
    return;
  }

  // Update daily stats every hour
  const dailyStatsCron = process.env.DAILY_STATS_CRON || '0 * * * *';
  cron.schedule(dailyStatsCron, async () => {
    console.log('🔄 Running daily stats update...');
    // TODO: Implement updateDailyStats job
    // const { updateDailyStats } = require('./jobs/updateDailyStats');
    // await updateDailyStats();
  });

  // Clean old events daily at midnight
  const cleanEventsCron = process.env.CLEAN_OLD_EVENTS_CRON || '0 0 * * *';
  cron.schedule(cleanEventsCron, async () => {
    console.log('🧹 Running clean old events job...');
    // TODO: Implement cleanOldEvents job
    // const { cleanOldEvents } = require('./jobs/cleanOldEvents');
    // await cleanOldEvents();
  });

  console.log('✅ Cron jobs scheduled');
}

// Start server
async function start() {
  try {
    // Connect to MongoDB
    await database.connect();
    
    // Setup cron jobs
    setupCronJobs();
    
    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 API: http://localhost:${PORT}/api`);
      console.log(`📊 Dashboard: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  
  await database.close();
  
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  
  await database.close();
  
  process.exit(0);
});

// Start the server
start();

module.exports = app;

