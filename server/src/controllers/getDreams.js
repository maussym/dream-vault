import { findAll, findById } from '../models/dreamModel.js'

export function getAllDreams(req, res) {
  const search = req.query.search ?? ''

  if (typeof search !== 'string') {
    return res.status(400).json({ message: 'Search must be a string' })
  }

  res.json(findAll(search))
}

export function getDreamById(req, res) {
  const dream = findById(Number(req.params.id))

  if (!dream) {
    return res.status(404).json({ message: 'Dream not found' })
  }

  res.json(dream)
}
