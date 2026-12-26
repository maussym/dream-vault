const endpoint = '/api/dreams'

async function request(path, method = 'GET', body) {
  const options = { method }
  if (body) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }
  const response = await fetch(endpoint + path, options)
  if (response.status === 204) return
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || data.error || 'Request failed')
  return data
}

const api = {
  list: search => request(search ? '?search=' + encodeURIComponent(search) : ''),
  get: id => request('/' + id),
  create: dream => request('', 'POST', dream),
  update: (id, dream) => request('/' + id, 'PUT', dream),
  remove: id => request('/' + id, 'DELETE')
}
