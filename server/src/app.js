import express from 'express'
import path from 'node:path'
import { logger } from './middleware/logger.js'

const app = express()

app.use(logger)
app.use(express.json())
app.use(express.static(path.join(import.meta.dirname, '../../client')))

export default app
