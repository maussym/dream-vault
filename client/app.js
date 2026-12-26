const $ = id => document.getElementById(id)
const moodIcons = {
  Peaceful: 'leaf', Joyful: 'sun', Anxious: 'cloud-lightning',
  Curious: 'compass', Nostalgic: 'heart', Sad: 'frown'
}
const emotions = Object.keys(moodIcons)
const categories = ['Adventure', 'Fantasy', 'Everyday', 'Lucid', 'Recurring', 'Nightmare']
const form = $('form')
const fields = form.elements
const journal = $('journal')
const search = $('search')
const emotionFilter = $('emotionFilter')
const categoryFilter = $('categoryFilter')
const sort = $('sort')
let dreams = null
let selected = null
let latestRequest = 0
let searchTimer

function addOptions(values, field, filter) {
  for (const value of values) {
    field.add(new Option(value))
    filter.add(new Option(value))
  }
}

addOptions(emotions, fields.emotion, emotionFilter)
addOptions(categories, fields.category, categoryFilter)
const syncPickers = setupPickers()

function element(tag, text, className) {
  const el = document.createElement(tag)
  el.textContent = text
  if (className) el.className = className
  return el
}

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

function dateValue(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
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

function showEntries() {
  if (dreams === null) return

  const emotion = emotionFilter.value
  const category = categoryFilter.value
  let filtered = dreams
  if (emotion) filtered = filtered.filter(dream => dream.emotion === emotion)
  if (category) filtered = filtered.filter(dream => dream.category === category)

  if (sort.value === 'new') filtered = filtered.slice().reverse()

  const count = filtered.length
  $('count').textContent = count === 1 ? '1 dream' : count + ' dreams'
  $('entries').replaceChildren(...filtered.map(card))
  const hasFilters = Boolean(search.value.trim() || category || emotion)
  $('emptyJournal').hidden = count > 0 || hasFilters
  $('noMatches').hidden = count > 0 || !hasFilters
}

function showInsights(data) {
  const box = $('stats')
  box.replaceChildren()
  $('noStats').hidden = data.length > 0
  if (!data.length) return
  const counts = []
  for (const name of emotions) {
    const count = data.filter(dream => dream.emotion === name).length
    counts.push({ name, count })
  }
  counts.sort((a, b) => b.count - a.count)
  for (const {name, count} of counts) {
    const row = element('div', '', 'stat')
    row.dataset.mood = name
    const track = element('div', '', 'track')
    const bar = element('div', '', 'bar')
    const percent = Math.round(count * 100 / data.length)
    bar.style.width = percent + '%'
    track.append(bar)
    const label = `${count} / ${data.length}  ·  ${percent}%`
    row.append(mood(name), track, element('span', label))
    box.append(row)
  }
}

function reportError(error) {
  let message = error.message
  if (message === 'Failed to fetch') {
    message = 'Cannot reach the server. Check the connection and try again.'
  }
  const dialog = document.querySelector('dialog[open]')
  if (dialog) {
    const errorBox = dialog.querySelector('.error')
    errorBox.textContent = message
    errorBox.scrollIntoView({ block: 'nearest' })
  } else {
    $('message').textContent = message
    $('notice').hidden = false
  }
}

async function refresh() {
  clearTimeout(searchTimer)
  const requestId = ++latestRequest
  const query = journal.hidden ? '' : search.value.trim()
  $('notice').hidden = true
  try {
    const data = await api.list(query)
    if (requestId !== latestRequest) return
    if (journal.hidden) return showInsights(data)
    dreams = data.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
    showEntries()
  } catch (error) {
    if (requestId === latestRequest) reportError(error)
  }
}

function reset() {
  search.value = ''
  emotionFilter.value = ''
  categoryFilter.value = ''
  sort.value = 'new'
  syncPickers()
  switchMode('journal')
}

function switchMode(page) {
  const showJournal = page === 'journal'
  journal.hidden = !showJournal
  $('insights').hidden = showJournal
  $('journalTab').setAttribute('aria-pressed', showJournal)
  $('insightsTab').setAttribute('aria-pressed', !showJournal)
  $('title').querySelector('em').textContent = page
  $('subtitle').textContent = showJournal
    ? 'What do you remember from last night?'
    : 'Which feelings keep returning in your dreams?'
  refresh()
}

function openModal(id) {
  const dialog = $(id)
  dialog.querySelector('.error').textContent = ''
  dialog.showModal()
  dialog.scrollTop = 0
}

async function openDream(id) {
  try {
    const dream = await api.get(id)
    if (document.querySelector('dialog[open]')) return
    selected = dream
    $('readMood').replaceChildren(mood(dream.emotion))
    $('readTitle').textContent = dream.title
    $('readMeta').textContent = `${formatDate(dream.date)}  ·  ${dream.category}`
    $('story').textContent = dream.description
    openModal('reader')
  } catch (error) {
    reportError(error)
  }
}

function editDream(dream = null) {
  selected = dream
  form.reset()
  $('editHeading').textContent = dream ? 'Edit dream' : 'New dream'
  fields.date.value = dateValue()
  if (dream) {
    for (const key of ['title', 'description', 'date', 'emotion', 'category']) {
      fields[key].value = dream[key]
    }
  }
  syncPickers()
  openModal('editor')
  fields.title.focus()
}

function setBusy(dialog, busy) {
  for (const button of dialog.querySelectorAll('button')) {
    button.disabled = busy
  }
  dialog.oncancel = busy ? event => event.preventDefault() : null
}

async function submit(dialog, request) {
  setBusy(dialog, true)
  try {
    await request
    dialog.close()
    return true
  } catch (error) {
    reportError(error)
    return false
  } finally {
    setBusy(dialog, false)
  }
}

form.onsubmit = async event => {
  event.preventDefault()
  const data = Object.fromEntries(new FormData(form))
  data.title = data.title.trim()
  data.description = data.description.trim()
  const request = selected ? api.update(selected.id, data) : api.create(data)
  if (await submit($('editor'), request)) reset()
}

$('edit').onclick = () => {
  $('reader').close()
  editDream(selected)
}
$('remove').onclick = () => {
  $('reader').close()
  $('warning').textContent = `“${selected.title}” will be removed from your journal.`
  openModal('confirm')
}
$('destroy').onclick = async () => {
  const request = api.remove(selected.id)
  if (await submit($('confirm'), request)) refresh()
}
for (const button of document.querySelectorAll('[data-close]')) {
  button.onclick = () => button.closest('dialog').close()
}
$('journalTab').onclick = () => switchMode('journal')
$('insightsTab').onclick = () => switchMode('insights')
$('add').onclick = () => editDream()
$('firstDream').onclick = () => editDream()
$('clearFilters').onclick = reset
$('reload').onclick = refresh
search.oninput = () => {
  clearTimeout(searchTimer)
  latestRequest++
  searchTimer = setTimeout(refresh, 200)
}
sort.onchange = showEntries
emotionFilter.onchange = showEntries
categoryFilter.onchange = showEntries

refresh()
