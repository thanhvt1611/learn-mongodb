const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const compression = require('compression')
const mongoSanitize = require('express-mongo-sanitize')
const rateLimit = require('express-rate-limit')
require('dotenv').config()

const logger = require('./utils/logger')
const { metricsMiddleware, metrics } = require('./utils/metrics')
const errorHandler = require('./middleware/errorHandler')

// Import routes (will be created)
// const authRoutes = require('./routes/auth')
// const userRoutes = require('./routes/users')
// const productRoutes = require('./routes/products')
// const orderRoutes = require('./routes/orders')
// const adminRoutes = require('./routes/admin')

const app = express()

// Trust proxy
app.set('trust proxy', 1)

// Security middleware
app.use(helmet())

// CORS
const corsOptions = {
  origin: process.env.CORS_ORIGIN?.split(',') || '*',
  credentials: process.env.CORS_CREDENTIALS === 'true',
  optionsSuccessStatus: 200
}
app.use(cors(corsOptions))

// Body parsing
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Compression
app.use(compression())

// Sanitize data
app.use(mongoSanitize())

// Request logging
if (process.env.NODE_ENV === 'development') {
  const morgan = require('morgan')
  app.use(morgan('dev'))
} else {
  const morgan = require('morgan')
  app.use(morgan('combined', { 
    stream: { write: (message) => logger.info(message.trim()) }
  }))
}

// Metrics middleware
if (process.env.ENABLE_METRICS === 'true') {
  app.use(metricsMiddleware)
}

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false
})

app.use('/api/', limiter)

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const database = require('./config/database')
    const redis = require('./config/redis')
    
    const dbHealth = await database.healthCheck()
    const redisHealth = await redis.healthCheck()
    
    const health = {
      status: 'ok',
      timestamp: new Date(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      services: {
        database: dbHealth,
        redis: redisHealth
      },
      memory: process.memoryUsage(),
      cpu: process.cpuUsage()
    }

    const isHealthy = dbHealth.status === 'healthy' && redisHealth.status === 'healthy'
    res.status(isHealthy ? 200 : 503).json(health)
  } catch (error) {
    logger.error('Health check failed:', error)
    res.status(503).json({
      status: 'error',
      error: error.message,
      timestamp: new Date()
    })
  }
})

// Readiness check (for Kubernetes)
app.get('/ready', async (req, res) => {
  try {
    const database = require('./config/database')
    const redis = require('./config/redis')
    
    const dbReady = await database.isReady()
    const redisReady = await redis.isReady()
    
    if (dbReady && redisReady) {
      res.status(200).json({ status: 'ready' })
    } else {
      res.status(503).json({ status: 'not ready' })
    }
  } catch (error) {
    res.status(503).json({ status: 'not ready', error: error.message })
  }
})

// Liveness check (for Kubernetes)
app.get('/live', (req, res) => {
  res.status(200).json({ status: 'alive' })
})

// Metrics endpoint
if (process.env.ENABLE_METRICS === 'true') {
  app.get('/metrics', async (req, res) => {
    try {
      res.set('Content-Type', 'text/plain')
      res.send(await metrics.getMetrics())
    } catch (error) {
      logger.error('Metrics error:', error)
      res.status(500).json({ error: error.message })
    }
  })

  app.get('/metrics/json', (req, res) => {
    try {
      res.json(metrics.getMetricsJSON())
    } catch (error) {
      logger.error('Metrics JSON error:', error)
      res.status(500).json({ error: error.message })
    }
  })
}

// API info endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'E-Commerce API',
    version: process.env.API_VERSION || 'v1',
    description: 'Production-ready e-commerce system with MongoDB sharding',
    environment: process.env.NODE_ENV,
    endpoints: {
      health: '/health',
      ready: '/ready',
      live: '/live',
      metrics: '/metrics',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        logout: 'POST /api/auth/logout',
        refresh: 'POST /api/auth/refresh'
      },
      users: {
        profile: 'GET /api/users/profile',
        update: 'PUT /api/users/profile',
        addresses: 'GET /api/users/addresses'
      },
      products: {
        list: 'GET /api/products',
        details: 'GET /api/products/:id',
        search: 'GET /api/products/search'
      },
      cart: {
        get: 'GET /api/cart',
        add: 'POST /api/cart/items',
        update: 'PUT /api/cart/items/:id',
        remove: 'DELETE /api/cart/items/:id'
      },
      orders: {
        create: 'POST /api/orders',
        list: 'GET /api/orders',
        details: 'GET /api/orders/:id'
      },
      admin: {
        products: 'GET /api/admin/products',
        orders: 'GET /api/admin/orders',
        users: 'GET /api/admin/users',
        analytics: 'GET /api/admin/analytics'
      }
    },
    documentation: '/api/docs'
  })
})

// API Routes (uncomment when implemented)
// app.use('/api/auth', authRoutes)
// app.use('/api/users', userRoutes)
// app.use('/api/products', productRoutes)
// app.use('/api/orders', orderRoutes)
// app.use('/api/admin', adminRoutes)

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.path}`,
    timestamp: new Date()
  })
})

// Error handler (must be last)
app.use(errorHandler)

module.exports = app

