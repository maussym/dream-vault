import express from 'express'
import path from 'node:path'
import dreamRoutes from './routes/dreamRoutes.js'
import { logger } from './middleware/logger.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'

const app = express()

app.use(logger)
app.use(express.json())
app.use(express.static(path.join(import.meta.dirname, '../../client')))
app.use('/api/dreams', dreamRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
