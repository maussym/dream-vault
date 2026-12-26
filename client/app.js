const $ = id => document.getElementById(id)
const emotions = ['Peaceful', 'Joyful', 'Anxious', 'Curious', 'Nostalgic', 'Sad']
const categories = ['Adventure', 'Fantasy', 'Everyday', 'Lucid', 'Recurring', 'Nightmare']
const form = $('form')
let selected = null
let mode = 'journal'
let version = 0
let timer

for (const emotion of emotions) {
  form.elements.emotion.add(new Option(emotion))
  $('emotionFilter').add(new Option(emotion))
}
for (const category of categories) {
  form.elements.category.add(new Option(category))
  $('categoryFilter').add(new Option(category))
}

function element(tag, text, className) {
  const el = document.createElement(tag)
  el.textContent = text
  if (className) el.className = className
  return el
}

const moodIcons = {
  Peaceful: 'leaf', Joyful: 'sun', Anxious: 'cloud-lightning',
  Curious: 'compass', Nostalgic: 'heart', Sad: 'frown'
}

const syncPickers = setupPickers()

function mood(emotion) {
  const badge = element('span', emotion, 'badge')
  badge.dataset.mood = emotion
  badge.prepend(icon(moodIcons[emotion] || 'smile'))
  return badge
}

function formatDate(date) {
  return new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
    day: 'numeric', month: 'short', year: 'numeric'
  })
}

function today() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function card(dream) {
  const button = element('button', '', 'card')
  const top = element('span', '', 'top')
  top.append(mood(dream.emotion), element('span', formatDate(dream.date)))
  const bottom = element('span', '', 'bottom')
  bottom.append(dream.category, icon('arrow-right'))
  button.append(top, element('span', dream.title, 'name'),
    element('span', dream.description, 'excerpt'), bottom)
  button.onclick = () => openDream(dream.id)
  return button
}

function showEntries(data) {
  const emotion = $('emotionFilter').value
  const category = $('categoryFilter').value
  const filtered = data.filter(d => (!emotion || d.emotion === emotion) &&
    (!category || d.category === category))
  const direction = $('sort').value === 'new' ? -1 : 1
  filtered.sort((a, b) => direction * (a.date.localeCompare(b.date) || a.id - b.id))
  $('count').textContent = filtered.length + (filtered.length === 1 ? ' dream' : ' dreams')
  $('entries').replaceChildren(...filtered.map(card))
  if (filtered.length === 0) {
    const active = $('search').value || category || emotion
    const empty = element('div', '', 'empty')
    const action = element('button', active ? 'Clear filters' : 'New dream', 'primary')
    action.onclick = active ? reset : () => editDream(null)
    empty.append(element('h2', active ? 'No matching dreams' : 'Your journal is empty'), action)
    $('entries').append(empty)
  }
}

function showInsights(data) {
  const box = $('insights')
  box.replaceChildren(element('h2', 'Emotion breakdown'))
  if (!data.length) {
    box.append(element('p', 'Record your first dream to see your emotions here.'))
    return
  }
  const counts = emotions.map(name => ({
    name, count: data.filter(d => d.emotion === name).length
  }))
  counts.sort((a, b) => b.count - a.count)
  for (const {name, count} of counts) {
    const row = element('div', '', 'stat')
    row.dataset.mood = name
    const track = element('div', '', 'track')
    const bar = element('div', '', 'bar')
    const percent = Math.round(count * 100 / data.length)
    bar.style.width = percent + '%'
    track.append(bar)
    row.append(mood(name), track, element('span', count + ' / ' + data.length + '  ·  ' + percent + '%'))
    box.append(row)
  }
}

function reportError(error) {
  const message = error.message === 'Failed to fetch' ? 'Cannot reach the server. Check the connection and try again.' : error.message
  const dialog = document.querySelector('dialog[open]')
  if (dialog) {
    const errorBox = dialog.querySelector('.error')
    errorBox.textContent = message
    errorBox.scrollIntoView({ block: 'nearest' })
  } else {
    $('notice').hidden = false
    const retry = element('button', 'Reload')
    retry.onclick = refresh
    $('notice').replaceChildren(message, retry)
  }
}

async function refresh() {
  const current = ++version
  $('notice').hidden = true
  try {
    const data = await api.list(mode === 'journal' ? $('search').value.trim() : '')
    if (current !== version) return
    if (mode === 'journal') showEntries(data)
    else showInsights(data)
  } catch (error) {
    if (current === version) reportError(error)
  }
}

function reset() {
  $('search').value = $('emotionFilter').value = $('categoryFilter').value = ''
  $('sort').value = 'new'
  document.querySelector('.sort>svg').replaceWith(icon('arrow-down-wide-narrow'))
  syncPickers()
  switchMode('journal')
}

function switchMode(page) {
  mode = page
  const journal = mode === 'journal'
  $('journal').hidden = !journal
  $('insights').hidden = journal
  $('journalTab').setAttribute('aria-pressed', journal)
  $('insightsTab').setAttribute('aria-pressed', !journal)
  $('title').querySelector('em').textContent = journal ? 'journal' : 'insights'
  $('subtitle').textContent = journal ? 'What do you remember from last night?' : 'Which feelings keep returning in your dreams?'
  refresh()
}

function openModal(id) {
  $(id).querySelector('.error').textContent = ''
  $(id).showModal()
  $(id).scrollTop = 0
}

async function openDream(id) {
  try {
    const dream = await api.get(id)
    if (document.querySelector('dialog[open]')) return
    selected = dream
    $('readMood').replaceChildren(mood(dream.emotion))
    $('readTitle').textContent = dream.title
    $('readMeta').textContent = formatDate(dream.date) + '  ·  ' + dream.category
    $('story').textContent = dream.description
    openModal('reader')
  } catch (error) {
    reportError(error)
  }
}

function editDream(dream) {
  selected = dream
  form.reset()
  $('editHeading').textContent = dream ? 'Edit dream' : 'New dream'
  form.elements.date.value = today()
  if (dream) {
    for (const key of ['title', 'description', 'date', 'emotion', 'category']) {
      form.elements[key].value = dream[key]
    }
  }
  syncPickers()
  openModal('editor')
  form.elements.title.focus()
}

async function submit(id, operation, done) {
  const dialog = $(id)
  const buttons = dialog.querySelectorAll('button')
  buttons.forEach(b => b.disabled = true)
  dialog.oncancel = event => event.preventDefault()
  try {
    await operation()
    dialog.close()
    done()
  } catch (error) {
    reportError(error)
  } finally {
    buttons.forEach(b => b.disabled = false)
    dialog.oncancel = null
  }
}

form.onsubmit = event => {
  event.preventDefault()
  const data = Object.fromEntries(new FormData(form))
  data.title = data.title.trim()
  data.description = data.description.trim()
  submit('editor', () => selected ? api.update(selected.id, data) : api.create(data), reset)
}

$('edit').onclick = () => {
  $('reader').close()
  editDream(selected)
}
$('remove').onclick = () => {
  $('reader').close()
  $('warning').textContent = '“' + selected.title + '” will be removed from your journal.'
  openModal('confirm')
}
$('destroy').onclick = () => submit('confirm', () => api.remove(selected.id), refresh)
for (const button of document.querySelectorAll('[data-close]')) {
  button.onclick = () => button.closest('dialog').close()
}
$('journalTab').onclick = () => switchMode('journal')
$('insightsTab').onclick = () => switchMode('insights')
$('add').onclick = () => editDream(null)
$('search').oninput = () => {
  clearTimeout(timer)
  version++
  timer = setTimeout(refresh, 200)
}
$('sort').onchange = () => {
  const name = $('sort').value === 'new' ? 'arrow-down-wide-narrow' : 'arrow-up-narrow-wide'
  document.querySelector('.sort>svg').replaceWith(icon(name))
  refresh()
}
for (const key of ['emotionFilter', 'categoryFilter']) $(key).onchange = refresh
refresh()
