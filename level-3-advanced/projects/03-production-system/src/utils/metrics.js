const promClient = require('prom-client')

// Create a Registry
const register = new promClient.Registry()

// Add default metrics
promClient.collectDefaultMetrics({ register })

// Custom metrics
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_ms',
  help: 'Duration of HTTP requests in ms',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000]
})

const httpRequestTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
})

const httpRequestsInProgress = new promClient.Gauge({
  name: 'http_requests_in_progress',
  help: 'Number of HTTP requests in progress',
  labelNames: ['method', 'route']
})

const cacheHits = new promClient.Counter({
  name: 'cache_hits_total',
  help: 'Total number of cache hits',
  labelNames: ['cache_type']
})

const cacheMisses = new promClient.Counter({
  name: 'cache_misses_total',
  help: 'Total number of cache misses',
  labelNames: ['cache_type']
})

const databaseQueryDuration = new promClient.Histogram({
  name: 'database_query_duration_ms',
  help: 'Duration of database queries in ms',
  labelNames: ['collection', 'operation'],
  buckets: [1, 5, 10, 25, 50, 100, 250, 500, 1000]
})

const databaseQueryTotal = new promClient.Counter({
  name: 'database_queries_total',
  help: 'Total number of database queries',
  labelNames: ['collection', 'operation']
})

const businessMetrics = {
  ordersTotal: new promClient.Counter({
    name: 'orders_total',
    help: 'Total number of orders',
    labelNames: ['status']
  }),
  
  revenueTotal: new promClient.Counter({
    name: 'revenue_total',
    help: 'Total revenue in cents',
    labelNames: ['currency']
  }),
  
  activeUsers: new promClient.Gauge({
    name: 'active_users',
    help: 'Number of active users'
  }),
  
  cartAbandonment: new promClient.Counter({
    name: 'cart_abandonment_total',
    help: 'Total number of abandoned carts'
  })
}

const errorTotal = new promClient.Counter({
  name: 'errors_total',
  help: 'Total number of errors',
  labelNames: ['type', 'endpoint']
})

// Register metrics
register.registerMetric(httpRequestDuration)
register.registerMetric(httpRequestTotal)
register.registerMetric(httpRequestsInProgress)
register.registerMetric(cacheHits)
register.registerMetric(cacheMisses)
register.registerMetric(databaseQueryDuration)
register.registerMetric(databaseQueryTotal)
register.registerMetric(businessMetrics.ordersTotal)
register.registerMetric(businessMetrics.revenueTotal)
register.registerMetric(businessMetrics.activeUsers)
register.registerMetric(businessMetrics.cartAbandonment)
register.registerMetric(errorTotal)

// Metrics middleware
function metricsMiddleware(req, res, next) {
  const start = Date.now()
  const route = req.route?.path || req.path
  
  // Increment in-progress requests
  httpRequestsInProgress.inc({ method: req.method, route })

  // Track response
  res.on('finish', () => {
    const duration = Date.now() - start

    // Record metrics
    httpRequestDuration.observe(
      { method: req.method, route, status_code: res.statusCode },
      duration
    )

    httpRequestTotal.inc({
      method: req.method,
      route,
      status_code: res.statusCode
    })

    httpRequestsInProgress.dec({ method: req.method, route })
  })

  next()
}

// Metrics helper functions
const metrics = {
  // HTTP metrics
  recordRequest(method, route, statusCode, duration) {
    httpRequestDuration.observe({ method, route, status_code: statusCode }, duration)
    httpRequestTotal.inc({ method, route, status_code: statusCode })
  },

  // Cache metrics
  recordCacheHit(cacheType = 'default') {
    cacheHits.inc({ cache_type: cacheType })
  },

  recordCacheMiss(cacheType = 'default') {
    cacheMisses.inc({ cache_type: cacheType })
  },

  // Database metrics
  recordDatabaseQuery(collection, operation, duration) {
    databaseQueryDuration.observe({ collection, operation }, duration)
    databaseQueryTotal.inc({ collection, operation })
  },

  // Business metrics
  recordOrder(status = 'completed') {
    businessMetrics.ordersTotal.inc({ status })
  },

  recordRevenue(amount, currency = 'USD') {
    businessMetrics.revenueTotal.inc({ currency }, amount)
  },

  setActiveUsers(count) {
    businessMetrics.activeUsers.set(count)
  },

  recordCartAbandonment() {
    businessMetrics.cartAbandonment.inc()
  },

  // Error metrics
  recordError(type, endpoint) {
    errorTotal.inc({ type, endpoint })
  },

  // Get metrics
  async getMetrics() {
    return await register.metrics()
  },

  // Get metrics as JSON
  getMetricsJSON() {
    return register.getMetricsAsJSON()
  },

  // Reset metrics
  resetMetrics() {
    register.resetMetrics()
  }
}

module.exports = {
  register,
  metricsMiddleware,
  metrics
}

