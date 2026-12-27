import { create, update, remove } from '../models/dreamModel.js'

export function createDream(req, res) {
  const dream = create(req.body)
  res.status(201).json(dream)
}

export function updateDream(req, res) {
  const dream = update(Number(req.params.id), req.body)

  if (!dream) {
    return res.status(404).json({ message: 'Dream not found' })
  }

  res.status(200).json(dream)
}

export function deleteDream(req, res) {
  const removed = remove(Number(req.params.id))

  if (!removed) {
    return res.status(404).json({ message: 'Dream not found' })
  }

  res.status(204).end()
}
