const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const compression = require('compression')
const rateLimit = require('express-rate-limit')
require('dotenv').config()

const database = require('./config/database')
const redisClient = require('./config/redis')
const cacheManager = require('./utils/cache')
const { metricsMiddleware, metrics } = require('./utils/metrics')
const logger = require('./utils/logger')

const app = express()
const PORT = process.env.PORT || 3000

// Security middleware
app.use(helmet())
app.use(cors())

// Compression
if (process.env.ENABLE_COMPRESSION === 'true') {
  app.use(compression())
}

// Body parsing
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false
})

app.use('/api/', limiter)

// Metrics middleware
if (process.env.ENABLE_METRICS === 'true') {
  app.use(metricsMiddleware)
}

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`)
  next()
})

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const dbHealth = await database.healthCheck()
    const redisHealth = await redisClient.healthCheck()
    const cacheStats = cacheManager.getStats()

    const health = {
      status: 'ok',
      timestamp: new Date(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      services: {
        database: dbHealth,
        redis: redisHealth,
        cache: cacheStats
      }
    }

    const isHealthy = dbHealth.status === 'healthy' && redisHealth.status === 'healthy'
    res.status(isHealthy ? 200 : 503).json(health)
  } catch (error) {
    res.status(503).json({
      status: 'error',
      error: error.message,
      timestamp: new Date()
    })
  }
})

// Metrics endpoint
if (process.env.ENABLE_METRICS === 'true') {
  app.get('/metrics', async (req, res) => {
    try {
      res.set('Content-Type', 'text/plain')
      res.send(await metrics.getMetrics())
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })

  app.get('/metrics/json', (req, res) => {
    try {
      res.json(metrics.getMetricsJSON())
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })
}

// API info endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'High-Traffic Platform API',
    version: process.env.API_VERSION || 'v1',
    description: 'High-performance API with caching and monitoring',
    features: [
      'Multi-level caching (Memory + Redis)',
      'Real-time metrics with Prometheus',
      'Rate limiting',
      'Query optimization',
      'Horizontal scaling support'
    ],
    endpoints: {
      health: '/health',
      metrics: '/metrics',
      users: '/api/users',
      posts: '/api/posts',
      feed: '/api/feed'
    }
  })
})

// Cache stats endpoint
app.get('/api/cache/stats', (req, res) => {
  try {
    const stats = cacheManager.getStats()
    res.json(stats)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Database stats endpoint
app.get('/api/database/stats', async (req, res) => {
  try {
    const stats = await database.getStats()
    res.json(stats)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Routes (will be implemented)
// app.use('/api/users', require('./routes/users'))
// app.use('/api/posts', require('./routes/posts'))
// app.use('/api/feed', require('./routes/feed'))
// app.use('/api/interactions', require('./routes/interactions'))

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.path}`,
    timestamp: new Date()
  })
})

// Error handler
app.use((err, req, res, next) => {
  logger.error('Error:', err)

  // Record error metric
  if (process.env.ENABLE_METRICS === 'true') {
    metrics.recordError(err.name || 'UnknownError', req.path)
  }

  const statusCode = err.statusCode || 500
  const message = err.message || 'Internal Server Error'

  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    timestamp: new Date()
  })
})

// Start server
async function start() {
  try {
    // Connect to MongoDB
    await database.connect()

    // Enable sharding
    await database.enableSharding()

    // Enable profiling if configured
    if (process.env.ENABLE_PROFILING === 'true') {
      const slowMs = parseInt(process.env.SLOW_QUERY_THRESHOLD_MS) || 100
      await database.enableProfiling(1, slowMs)
    }

    // Connect to Redis
    if (process.env.ENABLE_CACHE === 'true') {
      await redisClient.connect()
    }

    // Start HTTP server
    app.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`)
      logger.info(`📝 Environment: ${process.env.NODE_ENV}`)
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`)
      logger.info(`📊 Metrics: http://localhost:${PORT}/metrics`)
      logger.info(`📚 API info: http://localhost:${PORT}/api`)
      
      if (process.env.ENABLE_CACHE === 'true') {
        logger.info(`✅ Caching enabled (Memory + Redis)`)
      }
      
      if (process.env.ENABLE_METRICS === 'true') {
        logger.info(`✅ Metrics collection enabled`)
      }
    })

    // Start metrics server on separate port
    if (process.env.ENABLE_METRICS === 'true' && process.env.METRICS_PORT) {
      const metricsApp = express()
      metricsApp.get('/metrics', async (req, res) => {
        res.set('Content-Type', 'text/plain')
        res.send(await metrics.getMetrics())
      })
      
      metricsApp.listen(process.env.METRICS_PORT, () => {
        logger.info(`📊 Metrics server running on port ${process.env.METRICS_PORT}`)
      })
    }

  } catch (error) {
    logger.error('Failed to start server:', error)
    process.exit(1)
  }
}

// Graceful shutdown
async function shutdown(signal) {
  logger.info(`${signal} received, shutting down gracefully...`)
  
  try {
    await database.close()
    await redisClient.close()
    logger.info('✅ All connections closed')
    process.exit(0)
  } catch (error) {
    logger.error('Error during shutdown:', error)
    process.exit(1)
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error)
  process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason)
  process.exit(1)
})

// Start the application
start()

module.exports = app

