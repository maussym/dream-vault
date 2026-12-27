// Lucide symbols are bundled in index.html for offline use.
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('class', 'lucide lucide-' + name)
  const use = document.createElementNS(ns, 'use')
  use.setAttribute('href', '#lucide-' + name)
  svg.append(use)
  return svg
}

for (const el of document.querySelectorAll('[data-icon]')) {
  el.replaceWith(icon(el.dataset.icon))
}
