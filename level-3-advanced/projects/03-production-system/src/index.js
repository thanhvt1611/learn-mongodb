const app = require('./app')
const database = require('./config/database')
const redis = require('./config/redis')
const logger = require('./utils/logger')

const PORT = process.env.PORT || 3000

let server

async function startServer() {
  try {
    // Connect to MongoDB
    logger.info('Connecting to MongoDB...')
    await database.connect()
    logger.info('✅ MongoDB connected')

    // Connect to Redis
    logger.info('Connecting to Redis...')
    await redis.connect()
    logger.info('✅ Redis connected')

    // Start HTTP server
    server = app.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`)
      logger.info(`Environment: ${process.env.NODE_ENV}`)
      
      // Signal PM2 that app is ready
      if (process.send) {
        process.send('ready')
      }
    })

    // Handle server errors
    server.on('error', (error) => {
      logger.error('Server error:', error)
      process.exit(1)
    })

  } catch (error) {
    logger.error('Failed to start server:', error)
    process.exit(1)
  }
}

async function gracefulShutdown(signal) {
  logger.info(`${signal} received. Starting graceful shutdown...`)

  // Stop accepting new connections
  if (server) {
    server.close(async () => {
      logger.info('HTTP server closed')

      try {
        // Close database connections
        await database.disconnect()
        logger.info('MongoDB disconnected')

        // Close Redis connection
        await redis.disconnect()
        logger.info('Redis disconnected')

        logger.info('Graceful shutdown completed')
        process.exit(0)
      } catch (error) {
        logger.error('Error during shutdown:', error)
        process.exit(1)
      }
    })

    // Force shutdown after 30 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout')
      process.exit(1)
    }, 30000)
  } else {
    process.exit(0)
  }
}

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
process.on('SIGINT', () => gracefulShutdown('SIGINT'))

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error)
  gracefulShutdown('uncaughtException')
})

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason)
  gracefulShutdown('unhandledRejection')
})

// Handle PM2 shutdown message
process.on('message', (msg) => {
  if (msg === 'shutdown') {
    gracefulShutdown('PM2 shutdown')
  }
})

// Start the server
startServer()

module.exports = { server }

