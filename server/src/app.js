import express from 'express'
import path from 'node:path'
import { existsSync } from 'node:fs'
import { logger } from './middleware/logger.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'

const app = express()

app.use(logger)
app.use(express.json())
app.use(express.static(path.join(import.meta.dirname, '../../client')))

// Keep the journal page available until the dream modules are integrated.
const requiredFiles = [
  'models/dreamModel.js',
  'controllers/manageDreams.js',
  'middleware/validateId.js',
  'middleware/validateDream.js'
]

if (requiredFiles.every(file => existsSync(path.join(import.meta.dirname, file)))) {
  const { default: dreamRoutes } = await import('./routes/dreamRoutes.js')
  app.use('/api/dreams', dreamRoutes)
} else {
  console.warn('Dream API disabled: missing dream modules.')
}

app.use(notFound)
app.use(errorHandler)

export default app
