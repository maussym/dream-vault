// The original controls keep the form values. Only their visible UI changes.
function setupPickers() {
  let active = null
  const updates = []
  const panel = element('div', '', 'flyout')
  panel.id = 'pickerPanel'
  panel.hidden = true
  if (panel.showPopover) panel.popover = 'manual'

  function button(text, style, action) {
    const item = element('button', text, style)
    item.type = 'button'
    item.onclick = action
    return item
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
    const field = active.getBoundingClientRect()
    const view = window.visualViewport
    const top = view?.offsetTop || 0
    const bottom = top + (view?.height || innerHeight)
    const width = document.documentElement.clientWidth
    if (field.bottom < top || field.top > bottom) return close(false)

    const calendar = panel.classList.contains('calendar')
    let desired = Math.max(168, field.width)
    if (calendar) desired = Math.min(322, Math.max(276, field.width))
    panel.style.width = Math.min(width - 24, desired) + 'px'

    const spaceBelow = bottom - field.bottom - 20
    const spaceAbove = field.top - top - 20
    const above = spaceBelow < panel.scrollHeight + 2 && spaceAbove > spaceBelow
    const space = above ? spaceAbove : spaceBelow
    const centered = space < (calendar ? 268 : 115)
    const maxHeight = centered ? bottom - top - 24 : space
    panel.style.maxHeight = Math.max(0, maxHeight) + 'px'

    let left = field.left
    if (calendar && panel.offsetWidth > field.width) left -= (panel.offsetWidth - field.width) / 2
    let y = field.bottom + 8
    if (above) y = field.top - panel.offsetHeight - 8
    if (centered) y = (top + bottom - panel.offsetHeight) / 2
    panel.style.left = Math.max(12, Math.min(left, width - panel.offsetWidth - 12)) + 'px'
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
    focusItem(panel.querySelector('[tabindex="0"]'))
  }

  function focusItem(item) {
    item.focus({ preventScroll: true })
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
      const index = items.indexOf(event.target)
      const key = event.key
      let next
      if (key === 'ArrowDown') next = (index + 1) % items.length
      else if (key === 'ArrowUp') next = (index + items.length - 1) % items.length
      else if (key === 'Home') next = 0
      else if (key === 'End') next = items.length - 1
      else if (key.length === 1 && key !== ' ') {
        next = items.findIndex(item => item.textContent.toLowerCase().startsWith(key.toLowerCase()))
      }
      if (next === undefined || next < 0) return
      event.preventDefault()
      items[index].tabIndex = -1
      items[next].tabIndex = 0
      focusItem(items[next])
    }
  }

  function calendarView(field) {
    const current = dateValue()
    let cursor = new Date((field.value || current) + 'T12:00:00')
    let months = false
    const head = element('div', '', 'cal-head')
    const prev = button('', 'cal-nav', () => step(-1))
    const next = button('', 'cal-nav', () => step(1))
    const title = button('', 'cal-title', () => {
      months = !months
      draw()
    })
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

    function draw(focus = false) {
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
      if (months) drawMonths(year, month)
      else drawDays(year, month)
      if (focus) focusItem(grid.querySelector('[tabindex="0"]'))
    }

    function drawMonths(year, month) {
      for (let index = 0; index < 12; index++) {
        const date = new Date(year, index, 1)
        const label = date.toLocaleDateString('en-US', { month: 'short' })
        const cell = button(label, 'month', () => {
          cursor = date
          months = false
          draw(true)
        })
        cell.tabIndex = index === month ? 0 : -1
        cell.setAttribute('aria-pressed', field.value.startsWith(dateValue(date).slice(0, 7)))
        grid.append(cell)
      }
    }

    function drawDays(year, month) {
      for (const day of ['Mo','Tu','We','Th','Fr','Sa','Su']) grid.append(element('span', day))
      const offset = (new Date(year, month, 1).getDay() + 6) % 7
      for (let day = 1 - offset; day <= 42 - offset; day++) {
        const date = new Date(year, month, day)
        const value = dateValue(date)
        const cell = button(date.getDate(), 'day', () => choose(field, value))
        if (date.getMonth() !== month) cell.classList.add('adjacent')
        if (value === current) cell.setAttribute('aria-current','date')
        cell.disabled = date.getFullYear() < 100 || date.getFullYear() > 9999
        cell.setAttribute('aria-label', formatDate(value))
        cell.setAttribute('aria-pressed', value === field.value)
        cell.tabIndex = day === cursor.getDate() ? 0 : -1
        grid.append(cell)
      }
    }

    panel.onkeydown = event => {
      if (!grid.contains(event.target)) return
      const row = months ? 3 : 7
      const moves = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-row, ArrowDown:row}
      const amount = moves[event.key]
      if (!amount) return
      event.preventDefault()
      const date = new Date(cursor)
      if (months) date.setMonth(date.getMonth() + amount, 1)
      else date.setDate(date.getDate() + amount)
      if (date.getFullYear() < 100 || date.getFullYear() > 9999) return
      cursor = date
      draw(true)
    }
    draw()
  }

  for (const field of document.querySelectorAll('select, input[type=date]')) {
    const label = field.getAttribute('aria-label') || field.closest('.field').querySelector('label').textContent
    const isDate = field.type === 'date'
    const trigger = button('', 'trigger', () => open(trigger, field, label))
    trigger.id = (field.id || field.name) + 'Button'
    trigger.setAttribute('aria-expanded','false')
    trigger.setAttribute('aria-haspopup', isDate ? 'dialog' : 'listbox')
    trigger.onkeydown = event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        open(trigger, field, label)
      }
    }
    function update() {
      let value
      if (isDate) value = field.value ? formatDate(field.value) : 'Choose date'
      else value = field.selectedOptions[0].text
      trigger.textContent = value
      trigger.setAttribute('aria-label', label + ', ' + value)
      if (isDate) trigger.append(icon('calendar-days'))
      if (field.id === 'sort') {
        const arrow = field.value === 'new' ? 'arrow-down-wide-narrow' : 'arrow-up-narrow-wide'
        field.parentElement.querySelector('svg').replaceWith(icon(arrow))
      }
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
