import { STATUS_CODES } from 'node:http'

export function notFound(req, res) {
  res.status(404).json({ message: 'Route not found' })
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON' })
  }

  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: STATUS_CODES[err.status] || 'Bad request' })
  }

  res.status(500).json({ message: 'Internal server error' })
}
