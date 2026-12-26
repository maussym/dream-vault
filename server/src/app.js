import express from 'express'
import path from 'node:path'
import { logger } from './middleware/logger.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'

const app = express()

app.use(logger)
app.use(express.json())
app.use(express.static(path.join(import.meta.dirname, '../../client')))

// Temporary until the dream modules are integrated.
try {
  const { default: dreamRoutes } = await import('./routes/dreamRoutes.js')
  app.use('/api/dreams', dreamRoutes)
} catch (error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error
  console.warn('Dream API disabled:', error.message)
}

app.use(notFound)
app.use(errorHandler)

export default app
