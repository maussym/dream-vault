import { findAll, findById } from '../models/dreamModel.js'

export function getAllDreams(req, res) {
  const { search = '' } = req.query

  if (typeof search !== 'string') {
    return res.status(400).json({ message: 'Search must be a string' })
  }

  const dreams = findAll(search)
  res.status(200).json(dreams)
}

export function getDreamById(req, res) {
  const dream = findById(Number(req.params.id))

  if (!dream) {
    return res.status(404).json({ message: 'Dream not found' })
  }

  res.status(200).json(dream)
}
