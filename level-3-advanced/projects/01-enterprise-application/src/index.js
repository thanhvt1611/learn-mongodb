const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const compression = require('compression')
const morgan = require('morgan')
require('dotenv').config()

const database = require('./config/database')
const cacheManager = require('./utils/cache')
const { metricsMiddleware, metrics } = require('./utils/metrics')
const logger = require('./utils/logger')

// Import routes (will be created)
// const organizationRoutes = require('./routes/organizations')
// const userRoutes = require('./routes/users')
// const projectRoutes = require('./routes/projects')
// const taskRoutes = require('./routes/tasks')
// const auditRoutes = require('./routes/audit')

const app = express()
const PORT = process.env.PORT || 3000

// Middleware
app.use(helmet())
app.use(cors())
app.use(compression())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'))
} else {
  app.use(morgan('combined', { stream: logger.stream }))
}

// Metrics middleware
if (process.env.ENABLE_METRICS === 'true') {
  app.use(metricsMiddleware)
}

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const dbHealth = await database.healthCheck()
    const cacheStats = cacheManager.getStats()

    const health = {
      status: 'ok',
      timestamp: new Date(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      services: {
        database: dbHealth,
        cache: cacheStats
      }
    }

    res.status(dbHealth.status === 'healthy' ? 200 : 503).json(health)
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

// API info endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'Enterprise Multi-Tenant API',
    version: process.env.API_VERSION || 'v1',
    description: 'Enterprise application with multi-tenant support',
    endpoints: {
      health: '/health',
      organizations: '/api/organizations',
      users: '/api/:orgId/users',
      projects: '/api/:orgId/projects',
      tasks: '/api/:orgId/tasks',
      audit: '/api/:orgId/audit-logs'
    }
  })
})

// Routes (uncomment when implemented)
// app.use('/api/organizations', organizationRoutes)
// app.use('/api/:orgId/users', userRoutes)
// app.use('/api/:orgId/projects', projectRoutes)
// app.use('/api/:orgId/tasks', taskRoutes)
// app.use('/api/:orgId/audit-logs', auditRoutes)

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
    // Connect to database
    await database.connect()

    // Enable sharding (if available)
    await database.enableSharding()

    // Check sharding status
    await database.checkShardingStatus()

    // Start server
    app.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`)
      logger.info(`📝 Environment: ${process.env.NODE_ENV}`)
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`)
      logger.info(`📚 API info: http://localhost:${PORT}/api`)
    })
  } catch (error) {
    logger.error('Failed to start server:', error)
    process.exit(1)
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully...')
  await database.close()
  process.exit(0)
})

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully...')
  await database.close()
  process.exit(0)
})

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

