const emotions = ['Peaceful', 'Joyful', 'Anxious', 'Curious', 'Nostalgic', 'Sad']
const categories = ['Adventure', 'Fantasy', 'Everyday', 'Lucid', 'Recurring', 'Nightmare']

function isEmptyText(value) {
  return typeof value !== 'string' || value.trim() === ''
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  // JavaScript turns 2026-02-30 into March 2, so compare the result with the input.
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

function getError(data) {
  const { title, description, emotion, category, date } = data

  if (isEmptyText(title)) return 'Title is required'
  if (title.length > 90) return 'Title must be 90 characters or less'
  if (isEmptyText(description)) return 'Description is required'
  if (description.length > 5000) return 'Description must be 5000 characters or less'
  if (!emotions.includes(emotion)) return 'Invalid emotion'
  if (!categories.includes(category)) return 'Invalid category'
  if (!isValidDate(date)) return 'Invalid date'
}

export function validateDream(req, res, next) {
  const message = getError(req.body || {})

  if (message) {
    return res.status(400).json({ message })
  }

  next()
}
