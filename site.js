const one = selector => document.querySelector(selector)
const theme = one('#theme')
function setTheme(night) {
  document.documentElement.dataset.theme = night ? 'night' : 'day'
  theme.querySelector('use').setAttribute('href', night ? '#sun' : '#moon')
  theme.setAttribute('aria-label', night ? 'Switch to light mode' : 'Switch to dark mode')
  try { localStorage.theme = document.documentElement.dataset.theme } catch {}
}
setTheme(document.documentElement.dataset.theme === 'night')
theme.onclick = () => setTheme(document.documentElement.dataset.theme !== 'night')

function route() {
  const target = document.getElementById(location.hash.slice(1))
  const page = target?.closest('section') || one('#home')
  document.querySelectorAll('section').forEach(s => s.hidden = s !== page)
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + page.id) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
  document.title = page.id === 'home' ? 'Iqbal Halizam — Software & Security Engineer' :
    page.querySelector('h1').textContent + ' — Iqbal Halizam'
  if (page.id !== 'home') window.parkGame()
  window.scrollTo(0,0)
  if (target?.matches('article')) target.scrollIntoView({block:'nearest'})
}
window.addEventListener('hashchange', route)
route()
