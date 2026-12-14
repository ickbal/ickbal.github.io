(() => {
  const get = sel => document.querySelector(sel)
  const game = get('.game'), stage = get('.stage'), play = get('#play')
  const ctx = get('canvas').getContext('2d')
  const sound = get('#sound'), expand = get('#expand-button')
  const prompt = get('#prompt'), score = get('#score')
  const initial = prompt.innerHTML
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let state = 'idle', height = 0, velocity = 0, distance = 0
  let points = 0, last = 0, next = 0, elapsed = 0, cones = [], best = 0
  let audio, audible = false
  try { best = Number(localStorage.skylineBest) || 0 } catch {}
  const label = (button, text) => {
    button.title = text
    button.setAttribute('aria-label',text)
  }
  function tone(freq, end, duration) {
    if (!audible) return
    const o = audio.createOscillator(), gain = audio.createGain()
    const t = audio.currentTime
    o.type = 'square'
    o.frequency.setValueAtTime(freq,t)
    o.frequency.exponentialRampToValueAtTime(end,t+duration)
    gain.gain.setValueAtTime(.035,t)
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
    o.connect(gain).connect(audio.destination)
    o.start(t)
    o.stop(t+duration)
  }
  sound.onclick = () => {
    audio ||= new AudioContext()
    audio.resume()
    audible = !audible
    label(sound, audible ? 'Mute sound' : 'Turn sound on')
    get('#waves').setAttribute('d', audible ? 'M16 9q3 3 0 6m3-9q6 6 0 12' : 'm16 10 5 5m0-5-5 5')
    tone(440,720,.12)
  }
  function resize(big) {
    game.classList.toggle('big',big)
    label(expand,big ? 'Exit expanded view' : 'Expand game')
    expand.querySelector('use').setAttribute('href',big ? '#shrink' : '#expand')
    document.querySelectorAll('header,footer,.bio,.socials,#intro').forEach(el => el.inert = big)
  }
  expand.onclick = () => resize(!game.classList.contains('big'))
  function change(mode) {
    state = mode
    game.dataset.state = mode
    const running = mode === 'running'
    if (mode === 'idle') prompt.innerHTML = initial
    else prompt.textContent = {running:'Pause',paused:'Resume',over:'Play again'}[mode]
    score.textContent = mode === 'idle' ? '' : points + ' · Best ' + Math.max(best,points)
    label(stage, running ? 'Jump over the cones' : mode === 'paused' ? 'Resume game' :
      mode === 'over' ? 'Game over. Play again' : 'Play Skyline Run. Tap or press Space to jump over cones. P to pause.')
    draw()
  }
  function action() {
    if (state === 'running') {
      if (height === 0) {
        velocity = 235
        tone(340,890,.16)
      }
    } else {
      if (state !== 'paused') {
        velocity = height = points = distance = 0
        cones = [280]
        next = 105
        tone(410,620,.12)
      }
      last = performance.now()
      change('running')
    }
  }
  stage.onclick = action
  play.onclick = () => state === 'running' ? change('paused') : action()
  window.parkGame = () => {
    if (game.classList.contains('big')) resize(false)
    change('idle')
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'running') change('paused')
  })
  window.addEventListener('keydown',e => {
    if (get('#home').hidden || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code === 'Escape') {
      if (game.classList.contains('big')) resize(false)
      else window.parkGame()
    }
    if (e.code === 'KeyP' && ['paused','running'].includes(state)) {
      if (!e.repeat) play.click()
      return
    }
    if (!['Space','ArrowUp'].includes(e.code)) return
    if (e.code === 'Space' && e.target.closest('a,button') && e.target !== stage && state !== 'running') return
    if (e.code === 'ArrowUp' && state === 'idle') return
    e.preventDefault()
    if (e.repeat) return
    stage.focus({preventScroll:true})
    action()
  })
  function step(dt) {
    const dx = Math.min(217,117 + points*5)*dt
    distance += dx
    next -= dx
    if (next < 0) {
      cones.push(410)
      next = 208 + Math.random()*98
    }
    velocity -= 650*dt
    height = Math.max(0, height + dt*velocity)
    if (height === 0) velocity = 0
    for (let i=0; i<cones.length; i++) {
      const prev = cones[i], x = cones[i] -= dx
      if (Math.abs(x-78) < 12 && height < 16) {
        best = Math.max(best,points)
        try { localStorage.skylineBest = best } catch {}
        tone(210,55,.28)
        change('over')
        return
      }
      if (x < 65 && prev >= 65) {
        points++
        score.textContent = points + ' · Best ' + Math.max(best,points)
        tone(650,990,.1)
      }
    }
    if (cones[0] < -15) cones.shift()
  }
  const ink = '#171426', orange = '#ff7343', light = '#fff3cb'
  function box(x,y,w,h,c=ink) {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x),Math.round(y),w,h)
  }
  function cat(t) {
    const running = state === 'running'
    const walking = running && height === 0
    const stride = Math.floor(distance / 11)%2
    const shift = walking ? stride : height>0 ? 1 : 0
    const sit = state === 'idle'
    ctx.save()
    ctx.translate(78,125-Math.round(height))
    // Tail
    for(let i=0;i<14;i++){
      const y = sit ? -4 - Math.max(0,i-7)**1.45*.86 : -7 - i*.43
      box(-8-i,y+Math.sin(t*3+i*.25)*i*.15,4,4)
    }
    box(-9,-9,16,8)
    box(-7,-13,14,12)
    if (sit) box(-11,-7,7,7)
    const offset = walking ? (stride ? 2 : -1) : 0
    box(-7-offset,-3,5,3)
    box(3+offset,-3,4,3)
    if (!sit) ctx.translate(2,2+shift)
    else if (t%4 > 2) ctx.translate(0,1)
    // Scarf
    box(-7,-14,15,4)
    box(-8,-13,15,2,orange)
    box(-12,-12,6,2,orange)
    box(-15,-11,4,2,orange)
    // Head and ears
    box(-9,-23,19,9)
    box(-8,-24,17,11)
    for (let j=0;j<4;j++) {
      box(-8,-28+j,2+j,1)
      box(7-j,-28+j,2+j,1)
    }
    box(-9,-18,2,2)
    const blink = t%4.7 > 4.52
    for (const x of [-3,5]) box(x,blink?-18:-20,2,blink?1:3,light)
    box(1,-17,2,1,'#ff9980')
    ctx.restore()
  }
  function cone(x) {
    x = Math.round(x)
    box(x-10,121,20,4)
    box(x-8,122,16,2,orange)
    for(let i=0;i<16;i++){
      const w=2+Math.floor(i/3)
      box(x-w,105+i,2*w,1)
      if (i) box(x-w+1,105+i,2*w-2,1,i>=7&&i<=10 ? light : orange)
    }
  }
  function draw() {
    ctx.clearRect(0,0,400,144)
    const t = reduced.matches && state === 'idle' ? 0 : elapsed
    for(const [x,y,k] of [[173,30,0],[184,25,1],[196,31,2],[160,36,1]]){
      const a = Math.sin(t*2.8+k)>0 ? -1 : 1
      box(x-2,y+a,2,1,'#534469')
      box(x,y,1,1,'#534469')
      box(x+1,y+a,2,1,'#534469')
    }
    if (state !== 'idle') {
      for(let i=0;i<17;i++) box(i*26-distance%26,126,2,3,'#403056')
      cones.forEach(cone)
    }
    cat(t)
    if (state === 'paused' || state === 'over') {
      const center = Math.round(200 * stage.clientWidth / ctx.canvas.clientWidth)
      box(center-51,49,102,31,'#171426ed')
      ctx.fillStyle = light
      ctx.textAlign = 'center'
      ctx.font = 'bold 13px monospace'
      ctx.fillText(state === 'paused'?'Paused':'Game over',center,69)
    }
  }
  function tick(time) {
    const dt = Math.max(0,Math.min((time-last)/1000,.04))
    last = time
    if (!get('#home').hidden && (state === 'running' || state === 'idle' && !reduced.matches)) {
      elapsed += dt
      if (state === 'running') step(dt)
      if (state !== "idle" || Math.floor(elapsed * 12) !== Math.floor((elapsed - dt) * 12)) draw()
    }
    requestAnimationFrame(tick)
  }
  new ResizeObserver(draw).observe(stage)
  change('idle')
  requestAnimationFrame(tick)
})()
