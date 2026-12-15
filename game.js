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
  let jumpBuffer = 0, landed = 0, scored = -1, aim = 1, greeting = -2
  const motes = []
  const heroX = 78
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
    document.querySelectorAll('header,footer,.bio,.socials,#intro,#work,#projects').forEach(el => el.inert = big)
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
  function jump() {
    velocity = 235
    jumpBuffer = 0
    puff(65,123,6,false)
    tone(340,890,.16)
  }
  function action() {
    if (state === 'running') {
      if (height === 0 && velocity === 0) jump()
      else if (velocity < 0) jumpBuffer = .10
    } else {
      if (state !== 'paused') {
        jumpBuffer = landed = velocity = height = points = distance = 0
        motes.length = 0
        scored = -1
        cones = [280]
        next = 105
        tone(410,620,.12)
      }
      last = performance.now()
      change('running')
    }
  }
  stage.addEventListener('pointermove', e => {
    if (state !== 'idle' || reduced.matches || e.pointerType === 'touch') return
    const bounds = ctx.canvas.getBoundingClientRect()
    const x = (e.clientX - bounds.left) * 400 / bounds.width - heroX
    const y = (e.clientY - bounds.top) * 144 / bounds.height - 105
    aim = Math.abs(x) < 15 ? 0 : Math.sign(x)
    if (Math.hypot(x,y) < 16 && elapsed - greeting > 1.5) greeting = elapsed
  })
  stage.onpointerleave = () => { aim = 1 }
  // Jump on the downbeat, without waiting for a touch release.
  let handledJump = false
  stage.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    handledJump = state === 'running'
    if (handledJump) action()
  }
  stage.onclick = e => {
    if (!handledJump || !e.detail) action()
    handledJump = false
  }
  play.onclick = () => state === 'running' ? change('paused') : action()
  window.parkGame = () => {
    if (game.classList.contains('big')) resize(false)
    height = 0
    motes.length = 0
    change('idle')
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'running') change('paused')
  })
  window.addEventListener('keydown',e => {
    if (!visible || e.target.closest('summary') || e.altKey || e.ctrlKey || e.metaKey) return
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
    jumpBuffer = Math.max(0,jumpBuffer-dt)
    landed = Math.max(0,landed-dt)
    const airborne = height > 0
    velocity -= 650*dt
    height = Math.max(0, height + dt*velocity)
    if (height === 0) {
      velocity = 0
      if (airborne) {
        landed = .09
        puff(70,123,7,false)
        if (jumpBuffer) jump()
      }
    }
    for (let i=motes.length-1;i>=0;i--) {
      const m = motes[i]
      m.x += m.dx*dt
      m.y += m.dy*dt
      m.dy += dt*124
      m.life -= dt
      if (m.life <= 0) motes.splice(i,1)
    }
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
        scored = elapsed
        puff(heroX,100-height,11,true)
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
  function puff(x,y,n,spark) {
    if (reduced.matches) return
    for (let i=0;i<n;i++) {
      const dx = spark ? Math.random()*102-51 : -24-Math.random()*58
      const dy = -Math.random()*(spark ? 70 : 35)
      motes.push({x,y,dx,dy,life:.12+Math.random()*(spark ? .4 : .18),spark})
    }
  }
  function sky(t) {
    for (const [x,y,k] of [[173,30,0],[184,25,1],[196,31,2],[160,36,1]]) {
      const u = (x + t*5)%440 - 20, v = y + Math.sin(t*.72+k)*2
      const a = Math.round(Math.sin(t*4+k))
      const bird = document.documentElement.dataset.theme === 'night' ? '#131128' : '#534469'
      box(u-3,v+a,2,1,bird)
      box(u-1,v,3,1,bird)
      box(u+2,v+a,2,1,bird)
    }
    for (let i=0;i<21;i++) {
      const glow = Math.sin(t*2+i*5)
      if (glow<.55) continue
      const x = 88+i*37%244, y = 89+i*7%17
      box(x,y,glow>.88?4:2,1,'#fff7ccc0')
      if (glow>.98) box(x+1,y-1,1,3,light)
    }
  }
  const palette = { X:ink, b:'#332945', a:'#685075', p:'#f68b81', r:'#ffaa85' }
  function sprite(rows,x,y) {
    rows.forEach((row,j) => {
      for (let i=0;i<row.length;i++) {
        if (row[i] !== '.') box(x+i,y+j,1,1,palette[row[i]])
      }
    })
  }
  const head = [
    '..XX..............XX..',
    '..XbX............XbX..',
    '..XpXX..........XXpX..',
    '..XppXX........XXppX..',
    '..XppbXXXXXXXXXXbppX..',
    '..XbbbbbbbbbbbbbbbbX..',
    '..XbbbbXXXXXXXbbbbXX..',
    '.XbbbXXXXXXXXXXXXbbXX.',
    '.XbbXXXXXXXXXXXXXXXbX.',
    'XbbXXXXXXXXXXXXXXXXXXX',
    'XbXXXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXXXXXXXXX',
    '.XXXXXXXXXXXXXXXXXXXX.',
    '.XXXXXXXXXXXXXXXXXXXX.',
    '..XXXXXXXXXXXXXXXXXX..',
    '....XXXXXXXXXXXXXX....',
  ]
  function cat(t) {
    const sit = state === 'idle'
    const air = height > 0
    const frame = Math.floor(distance / 8)%4
    const bob = sit ? Math.round(Math.sin(t*2.3)*.8) :
      air ? 0 : landed>0 ? 2 : frame%2
    const hello = sit && t-greeting < 1
    box(64,124,27,2,'#180f3688')
    for (const m of motes) {
      box(m.x,m.y,m.life<.12?1:2,2,m.spark?light:'#ffd6be9c')
    }
    ctx.save()
    ctx.translate(heroX,125-Math.round(height))
    for (let i=0;i<17;i++) {
      const bend = sit ? Math.max(0,i-8)**1.35*(.64+.16*Math.sin(t*2)) : i*.3
      const y = (sit?-4:-9) - bend + Math.sin(t*3+i*.22)*i*.1
      box(-8-i,y,4,4)
      if (i>9) box(-8-i,y,2,1,'#403150')
    }
    if (sit) {
      box(-12,-7,8,7)
      box(-11,-9,8,6)
      box(-10,-11,8,6)
      box(-8,-15,16,15)
      box(-2,-6,1,6,palette.b)
      box(3,-6,1,6,palette.b)
      box(-11,-7,1,3,palette.b)
    } else {
      box(-11,-12+bob,20,8)
      box(-9,-11+bob,18,9)
      const legs = air ? [3,5] : [[2,3],[0,1],[-4,-3],[0,0]][frame]
      box(-9-legs[0],-6,5,air?4:6)
      box(4+legs[1],-6,5,air?5:6)
      box(-3+legs[0],-6,4,air?4:5,palette.b)
    }
    ctx.translate(sit ? 0 : 4,(sit ? 0 : 3)+bob)
    const wave = sit ? t*3 : t*18
    for (let i=0;i<15;i++) {
      const y = -16 + (sit ? i*.4 : -i*.22) + Math.sin(wave-i*.43)*1.4
      box(-6-i,y,2,4)
      box(-6-i,y+1,2,2,i===11?'#ffc182':orange)
    }
    box(-9,-16,17,4,'#bb3943')
    box(-9,-16,17,3,orange)
    box(-9,-15,4,4,'#e54c36')
    box(-9,-15,3,2,'#ff995d')
    sprite(head,-11,-32)
    const gaze = sit ? aim : 1
    for (const x of [-5+gaze*2,3+gaze*2]) {
      if (hello || state === 'over') {
        box(x-1,-20,4,1,light)
        box(x,-21,2,1,light)
      } else if (t%4.7>4.52) box(x,-19,3,1,light)
      else {
        box(x,-22,3,4,light)
        box(x,-19,3,1,'#ffcf84')
      }
    }
    box(-1+gaze*2,-18,2,1,palette.p)
    if (hello) {
      sprite(['.pp.pp.','prppppp','ppppppp','.ppppp.','..ppp..','...p...'],7,-40-Math.round((t-greeting)*7))
    }
    ctx.restore()
    if (state==='running' && t-scored<.42 && !reduced.matches) {
      ctx.font = 'bold 10px monospace'
      ctx.fillStyle = ink
      ctx.fillText('+1',73,Math.round(52-(t-scored)*24))
      ctx.fillStyle = light
      ctx.fillText('+1',73,Math.round(51-(t-scored)*24))
    }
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
    sky(t)
    if (state !== 'idle') {
      for(let i=0;i<17;i++) box(i*26-distance%26,126,2,3,'#403056')
      cones.forEach(cone)
    }
    cat(t)
    if (state === 'paused' || state === 'over') {
      const center = Math.round(200 * stage.clientWidth / ctx.canvas.clientWidth)
      const paused = state === 'paused'
      ctx.save()
      ctx.translate(center,65)
      box(-center,-65,400,144,'#16122f57')
      box(-61,-21,122,48)
      box(-63,-19,126,44)
      box(-60,-21,120,45,light)
      box(-62,-19,124,41,light)
      box(-59,-20,118,43)
      box(-61,-18,122,39)
      ctx.textAlign = 'center'
      ctx.font = 'bold 13px monospace'
      ctx.fillStyle = light
      ctx.fillText(paused?'Paused':'Game over',0,-2)
      ctx.font = 'bold 9px monospace'
      ctx.fillStyle = '#ffac80'
      ctx.fillText('Score ' + points + '  Best ' + Math.max(points,best),0,13)
      ctx.restore()
    }
  }
  let visible = true
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .5
    if (!visible && state === 'running') change('paused')
  },{threshold:[0,.5]}).observe(stage)
  function tick(time) {
    const dt = Math.max(0,Math.min((time-last)/1000,.04))
    last = time
    if (visible && (state === 'running' || state === 'idle' && !reduced.matches)) {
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
