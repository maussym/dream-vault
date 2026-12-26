// The original controls keep the form values. Only their visible UI changes.
function setupPickers() {
  let active = null
  const updates = []
  const panel = element('div', '', 'flyout')
  panel.id = 'pickerPanel'
  panel.hidden = true
  if (panel.showPopover) panel.popover = 'manual'

  function button(text, style, action) {
    const b = element('button', text, style)
    b.type = 'button'
    b.onclick = action
    return b
  }

  function close(restore = true) {
    if (!active) return
    const trigger = active
    active = null
    trigger.setAttribute('aria-expanded', 'false')
    trigger.removeAttribute('aria-controls')
    if (panel.hidePopover) panel.hidePopover()
    panel.hidden = true
    if (restore) trigger.focus({ preventScroll: true })
  }

  // Fit above or below the field without pushing the journal down.
  function position() {
    if (!active) return
    const r = active.getBoundingClientRect()
    const view = window.visualViewport
    const top = view?.offsetTop || 0
    const bottom = top + (view?.height || innerHeight)
    const width = document.documentElement.clientWidth
    if (r.bottom < top || r.top > bottom) return close(false)
    const calendar = panel.classList.contains('calendar')
    const desired = calendar ? Math.min(322, Math.max(276, r.width)) : Math.max(168, r.width)
    panel.style.width = Math.min(width - 24, desired) + 'px'
    const spaceBelow = bottom - r.bottom - 20
    const spaceAbove = r.top - top - 20
    const above = spaceBelow < panel.scrollHeight + 2 && spaceAbove > spaceBelow
    const space = above ? spaceAbove : spaceBelow
    const centered = space < (calendar ? 268 : 115)
    panel.style.maxHeight = Math.max(0, centered ? bottom - top - 24 : space) + 'px'
    const centeredDate = calendar && panel.offsetWidth > r.width
    const start = centeredDate ? r.left + (r.width - panel.offsetWidth) / 2 : r.left
    const left = Math.min(start, width - panel.offsetWidth - 12)
    const y = centered ? (top + bottom - panel.offsetHeight) / 2 :
      above ? r.top - panel.offsetHeight - 8 : r.bottom + 8
    panel.style.left = Math.max(12, left) + 'px'
    panel.style.top = y + 'px'
    panel.style.transformOrigin = above ? 'bottom' : 'top'
  }

  function open(trigger, field, label) {
    if (active === trigger) return close()
    close(false)
    active = trigger
    trigger.setAttribute('aria-expanded', 'true')
    trigger.setAttribute('aria-controls', panel.id)
    const calendar = field.type === 'date'
    panel.className = calendar ? 'flyout calendar' : 'flyout options'
    panel.setAttribute('role', calendar ? 'dialog' : 'listbox')
    panel.setAttribute('aria-label', label)
    panel.replaceChildren()
    trigger.after(panel)
    if (calendar) calendarView(field)
    else optionList(field)
    panel.hidden = false
    if (panel.showPopover) panel.showPopover()
    panel.scrollTop = 0
    position()
    const target = panel.querySelector('[tabindex="0"]')
    target.focus({preventScroll:true})
    reveal(target)
  }

  function reveal(item) {
    const bounds = panel.getBoundingClientRect()
    const rect = item.getBoundingClientRect()
    if (rect.top < bounds.top + 6) panel.scrollTop += rect.top - bounds.top - 6
    if (rect.bottom > bounds.bottom - 6) panel.scrollTop += rect.bottom - bounds.bottom + 6
  }

  function choose(field, value) {
    field.value = value
    field.dispatchEvent(new Event('change', {bubbles:true}))
    close()
  }

  function optionList(field) {
    const isMood = field.name === 'emotion' || field.id === 'emotionFilter'
    const items = Array.from(field.options, option => {
      const item = button(option.text, 'option', () => choose(field, option.value))
      item.setAttribute('role', 'option')
      item.setAttribute('aria-selected', option.selected)
      item.tabIndex = option.selected ? 0 : -1
      if (isMood) {
        item.dataset.mood = option.value
        item.prepend(icon(moodIcons[option.value] || 'smile'))
      }
      if (option.selected) item.append(icon('check'))
      panel.append(item)
      return item
    })
    panel.onkeydown = event => {
      const i = items.indexOf(event.target)
      const key = event.key
      let next
      if (key === 'ArrowDown') next = (i + 1) % items.length
      else if (key === 'ArrowUp') next = (i + items.length - 1) % items.length
      else if (key === 'Home') next = 0
      else if (key === 'End') next = items.length - 1
      else if (key.length === 1 && key !== ' ') {
        next = items.findIndex(item => item.textContent.toLowerCase().startsWith(key.toLowerCase()))
      }
      if (next === undefined || next < 0) return
      event.preventDefault()
      items[i].tabIndex = -1
      items[next].tabIndex = 0
      items[next].focus({preventScroll:true})
      reveal(items[next])
    }
  }

  function calendarView(field) {
    const current = today()
    let cursor = new Date((field.value || current) + 'T12:00:00')
    let months = false
    const iso = d => [String(d.getFullYear()).padStart(4,'0'),
      String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
    const head = element('div', '', 'cal-head')
    const prev = button('', 'cal-nav', () => step(-1))
    const next = button('', 'cal-nav', () => step(1))
    const title = button('', 'cal-title', () => { months = !months; draw() })
    prev.append(icon('chevron-left'))
    next.append(icon('chevron-right'))
    head.append(prev, title, next)
    const grid = element('div')
    const now = button('Today', 'cal-today', () => choose(field, current))
    panel.append(head, grid, now)

    function step(amount) {
      const day = cursor.getDate()
      cursor.setDate(1)
      cursor.setMonth(cursor.getMonth() + amount * (months ? 12 : 1))
      const last = new Date(cursor.getFullYear(), cursor.getMonth()+1, 0).getDate()
      cursor.setDate(Math.min(day, last))
      draw()
    }

    function draw() {
      const year = cursor.getFullYear()
      const month = cursor.getMonth()
      title.textContent = months ? year : cursor.toLocaleDateString('en-US',{month:'long',year:'numeric'})
      title.setAttribute('aria-label', title.textContent + (months ? ', show days' : ', choose month and year'))
      prev.setAttribute('aria-label', months ? 'Previous year' : 'Previous month')
      next.setAttribute('aria-label', months ? 'Next year' : 'Next month')
      prev.disabled = year <= 100 && (months || month === 0)
      next.disabled = year >= 9999 && (months || month === 11)
      grid.replaceChildren()
      grid.className = months ? 'months' : 'days'
      if (months) {
        for (let m = 0; m < 12; m++) {
          const date = new Date(year, m, 1)
          const cell = button(date.toLocaleDateString('en-US',{month:'short'}), 'month', () => {
            cursor = date
            months = false
            draw()
            focusCursor()
          })
          cell.tabIndex = m === month ? 0 : -1
          cell.setAttribute('aria-pressed', iso(date).slice(0,7) === field.value.slice(0,7))
          grid.append(cell)
        }
        return
      }
      for (const day of ['Mo','Tu','We','Th','Fr','Sa','Su']) grid.append(element('span', day))
      const offset = (new Date(year, month, 1).getDay() + 6) % 7
      for (let i = 1 - offset; i <= 42 - offset; i++) {
        const d = new Date(year, month, i)
        const value = iso(d)
        const cell = button(d.getDate(), 'day', () => choose(field, value))
        if (d.getMonth() !== month) cell.classList.add('adjacent')
        if (value === current) cell.setAttribute('aria-current','date')
        cell.disabled = d.getFullYear() < 100 || d.getFullYear() > 9999
        cell.setAttribute('aria-label', formatDate(value))
        cell.setAttribute('aria-pressed', value === field.value)
        cell.tabIndex = i === cursor.getDate() ? 0 : -1
        grid.append(cell)
      }
    }

    function focusCursor() {
      const item = grid.querySelector('[tabindex="0"]')
      item.focus({preventScroll:true})
      reveal(item)
    }
    panel.onkeydown = event => {
      if (!grid.contains(event.target)) return
      const row = months ? 3 : 7
      const moves = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-row, ArrowDown:row}
      const amount = moves[event.key]
      if (!amount) return
      event.preventDefault()
      const d = new Date(cursor)
      if (months) d.setMonth(d.getMonth() + amount, 1)
      else d.setDate(d.getDate() + amount)
      if (d.getFullYear() < 100 || d.getFullYear() > 9999) return
      cursor = d
      draw()
      focusCursor()
    }
    draw()
  }

  for (const field of document.querySelectorAll('select, input[type=date]')) {
    const label = field.getAttribute('aria-label') || field.parentElement.closest('.field').querySelector('label').textContent
    const trigger = button('', 'trigger', () => open(trigger, field, label))
    trigger.id = (field.id || field.name) + 'Button'
    trigger.setAttribute('aria-expanded','false')
    trigger.setAttribute('aria-haspopup',field.type === 'date' ? 'dialog' : 'listbox')
    trigger.onkeydown = event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        open(trigger, field, label)
      }
    }
    const update = () => {
      const date = field.type === 'date'
      const value = date ? (field.value ? formatDate(field.value) : 'Choose date') : field.selectedOptions[0].text
      trigger.textContent = value
      trigger.setAttribute('aria-label', label + ', ' + value)
      if (date) trigger.append(icon('calendar-days'))
    }
    field.hidden = true
    field.after(trigger)
    field.addEventListener('change',update)
    updates.push(update)
    update()
  }

  function outside(event) {
    if (active && !active.contains(event.target) && !panel.contains(event.target)) close(false)
  }
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('focusin', outside)
  document.addEventListener('keydown', event => {
    if (active && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }, true)
  document.addEventListener('scroll', event => {
    if (event.target !== panel) position()
  }, true)
  window.addEventListener('resize', position)
  window.visualViewport?.addEventListener('resize', position)
  window.visualViewport?.addEventListener('scroll', position)
  $('editor').addEventListener('close', () => {
    if (active && $('editor').contains(active)) close(false)
  })
  return () => updates.forEach(update => update())
}
