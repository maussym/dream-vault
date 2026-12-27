const dreams = []
let nextId = 1

function getFields(data) {
  const { title, description, emotion, category, date } = data
  return { title, description, emotion, category, date }
}

export function findAll(search) {
  if (!search) return dreams

  const text = search.toLowerCase()
  return dreams.filter(dream =>
    dream.title.toLowerCase().includes(text) ||
    dream.description.toLowerCase().includes(text)
  )
}

export function findById(id) {
  return dreams.find(dream => dream.id === id)
}

export function create(data) {
  const dream = { id: nextId++, ...getFields(data) }
  dreams.push(dream)
  return dream
}

export function update(id, data) {
  const dream = findById(id)
  if (!dream) return undefined

  Object.assign(dream, getFields(data))
  return dream
}

export function remove(id) {
  const index = dreams.findIndex(dream => dream.id === id)
  if (index === -1) return false

  dreams.splice(index, 1)
  return true
}
