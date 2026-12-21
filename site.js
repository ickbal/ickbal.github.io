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

function reveal() {
  const article = document.getElementById(location.hash.slice(1))
  const details = article?.querySelector(':scope > details')
  if (details) details.open = true
  if (article && !['home','safety-shift'].includes(article.id)) one('#shift').close()
}
window.addEventListener('hashchange',reveal)
document.querySelectorAll('.bio a').forEach(a=>a.onclick=()=>{one(a.hash+' details').open=true})
reveal()
const links = [...document.querySelectorAll('nav a[href^="#"]')]
function position() {
  const current = links.filter(a => one(a.hash).getBoundingClientRect().top < innerHeight*.4).pop() || links[0]
  links.forEach(a => a===current ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'))
}
addEventListener('scroll',position,{passive:true})
position()
