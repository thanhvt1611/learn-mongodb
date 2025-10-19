const logger = require('../utils/logger')
const { metrics } = require('../utils/metrics')

class AppError extends Error {
  constructor(message, statusCode, isOperational = true) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = isOperational
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error'
    Error.captureStackTrace(this, this.constructor)
  }
}

const errorHandler = (err, req, res, next) => {
  let error = { ...err }
  error.message = err.message
  error.stack = err.stack

  // Log error
  logger.error('Error:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userId: req.user?.userId
  })

  // Record error metric
  metrics.recordError(error.name || 'UnknownError', req.path)

  // MongoDB CastError
  if (err.name === 'CastError') {
    const message = 'Resource not found'
    error = new AppError(message, 404)
  }

  // MongoDB Duplicate Key Error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0]
    const message = `Duplicate field value: ${field}. Please use another value`
    error = new AppError(message, 400)
  }

  // MongoDB Validation Error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message)
    const message = `Invalid input data. ${errors.join('. ')}`
    error = new AppError(message, 400)
  }

  // JWT Error
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token. Please log in again'
    error = new AppError(message, 401)
  }

  // JWT Expired Error
  if (err.name === 'TokenExpiredError') {
    const message = 'Your token has expired. Please log in again'
    error = new AppError(message, 401)
  }

  // Joi Validation Error
  if (err.name === 'ValidationError' && err.isJoi) {
    const message = err.details.map(d => d.message).join('. ')
    error = new AppError(message, 400)
  }

  // Send error response
  const statusCode = error.statusCode || 500
  const status = error.status || 'error'

  if (process.env.NODE_ENV === 'development') {
    res.status(statusCode).json({
      status,
      error: error.message,
      stack: error.stack,
      details: error
    })
  } else {
    // Production: don't leak error details
    if (error.isOperational) {
      res.status(statusCode).json({
        status,
        message: error.message
      })
    } else {
      // Programming or unknown error: don't leak details
      logger.error('CRITICAL ERROR:', error)
      res.status(500).json({
        status: 'error',
        message: 'Something went wrong'
      })
    }
  }
}

// Async error wrapper
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

module.exports = errorHandler
module.exports.AppError = AppError
module.exports.asyncHandler = asyncHandler

