#!/usr/bin/env node

const http = require('http')

const PORT = process.env.PORT || 3000
const HOST = process.env.HOST || 'localhost'
const TIMEOUT = 5000

function checkHealth() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: HOST,
      port: PORT,
      path: '/health',
      method: 'GET',
      timeout: TIMEOUT
    }

    const req = http.request(options, (res) => {
      let data = ''

      res.on('data', (chunk) => {
        data += chunk
      })

      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const health = JSON.parse(data)
            resolve(health)
          } catch (error) {
            reject(new Error('Invalid JSON response'))
          }
        } else {
          reject(new Error(`Health check failed with status ${res.statusCode}`))
        }
      })
    })

    req.on('error', (error) => {
      reject(error)
    })

    req.on('timeout', () => {
      req.destroy()
      reject(new Error('Health check timeout'))
    })

    req.end()
  })
}

async function main() {
  try {
    const health = await checkHealth()
    
    // Check if all services are healthy
    const isHealthy = health.status === 'ok' &&
                     health.services?.database?.status === 'healthy' &&
                     health.services?.redis?.status === 'healthy'

    if (isHealthy) {
      console.log('✅ Health check passed')
      process.exit(0)
    } else {
      console.error('❌ Health check failed:', health)
      process.exit(1)
    }
  } catch (error) {
    console.error('❌ Health check error:', error.message)
    process.exit(1)
  }
}

main()

