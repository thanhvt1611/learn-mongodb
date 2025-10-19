const promClient = require('prom-client')

// Create a Registry
const register = new promClient.Registry()

// Add default metrics
promClient.collectDefaultMetrics({ register })

// Custom metrics
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_ms',
  help: 'Duration of HTTP requests in ms',
  labelNames: ['method', 'route', 'status_code', 'orgId'],
  buckets: [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000]
})

const httpRequestTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code', 'orgId']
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
  labelNames: ['collection', 'operation', 'orgId'],
  buckets: [1, 5, 10, 25, 50, 100, 250, 500, 1000]
})

const databaseQueryTotal = new promClient.Counter({
  name: 'database_queries_total',
  help: 'Total number of database queries',
  labelNames: ['collection', 'operation', 'orgId']
})

const transactionDuration = new promClient.Histogram({
  name: 'transaction_duration_ms',
  help: 'Duration of database transactions in ms',
  labelNames: ['operation', 'orgId'],
  buckets: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000]
})

const transactionTotal = new promClient.Counter({
  name: 'transactions_total',
  help: 'Total number of transactions',
  labelNames: ['operation', 'status', 'orgId']
})

const activeOrganizations = new promClient.Gauge({
  name: 'active_organizations',
  help: 'Number of active organizations'
})

const activeUsers = new promClient.Gauge({
  name: 'active_users',
  help: 'Number of active users',
  labelNames: ['orgId']
})

const errorTotal = new promClient.Counter({
  name: 'errors_total',
  help: 'Total number of errors',
  labelNames: ['type', 'endpoint', 'orgId']
})

// Register metrics
register.registerMetric(httpRequestDuration)
register.registerMetric(httpRequestTotal)
register.registerMetric(httpRequestsInProgress)
register.registerMetric(cacheHits)
register.registerMetric(cacheMisses)
register.registerMetric(databaseQueryDuration)
register.registerMetric(databaseQueryTotal)
register.registerMetric(transactionDuration)
register.registerMetric(transactionTotal)
register.registerMetric(activeOrganizations)
register.registerMetric(activeUsers)
register.registerMetric(errorTotal)

// Metrics middleware
function metricsMiddleware(req, res, next) {
  const start = Date.now()
  const route = req.route?.path || req.path
  const orgId = req.headers['x-org-id'] || 'unknown'

  // Increment in-progress requests
  httpRequestsInProgress.inc({ method: req.method, route })

  // Track response
  res.on('finish', () => {
    const duration = Date.now() - start

    // Record metrics
    httpRequestDuration.observe(
      { method: req.method, route, status_code: res.statusCode, orgId },
      duration
    )

    httpRequestTotal.inc({
      method: req.method,
      route,
      status_code: res.statusCode,
      orgId
    })

    httpRequestsInProgress.dec({ method: req.method, route })

    // Log slow requests
    if (duration > 1000) {
      console.warn(`⚠️  Slow request: ${req.method} ${route} - ${duration}ms (org: ${orgId})`)
    }
  })

  next()
}

// Metrics helper functions
const metrics = {
  // HTTP metrics
  recordRequest(method, route, statusCode, duration, orgId = 'unknown') {
    httpRequestDuration.observe({ method, route, status_code: statusCode, orgId }, duration)
    httpRequestTotal.inc({ method, route, status_code: statusCode, orgId })
  },

  // Cache metrics
  recordCacheHit(cacheType = 'default') {
    cacheHits.inc({ cache_type: cacheType })
  },

  recordCacheMiss(cacheType = 'default') {
    cacheMisses.inc({ cache_type: cacheType })
  },

  // Database metrics
  recordDatabaseQuery(collection, operation, duration, orgId = 'unknown') {
    databaseQueryDuration.observe({ collection, operation, orgId }, duration)
    databaseQueryTotal.inc({ collection, operation, orgId })
  },

  // Transaction metrics
  recordTransaction(operation, status, duration, orgId = 'unknown') {
    transactionDuration.observe({ operation, orgId }, duration)
    transactionTotal.inc({ operation, status, orgId })
  },

  // Organization metrics
  setActiveOrganizations(count) {
    activeOrganizations.set(count)
  },

  setActiveUsers(count, orgId = 'unknown') {
    activeUsers.set({ orgId }, count)
  },

  // Error metrics
  recordError(type, endpoint, orgId = 'unknown') {
    errorTotal.inc({ type, endpoint, orgId })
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

