// The skyline remains interactive before the puzzle opens.
export function skyline(stage,dialog) {
  const ctx = stage.querySelector('canvas').getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const heroX = 78
  let elapsed = 0, aim = 1, greeting = -2
  stage.addEventListener('pointermove', e => {
    if (reduced.matches || e.pointerType === 'touch') return
    const bounds = ctx.canvas.getBoundingClientRect()
    const x = (e.clientX - bounds.left) * 400 / bounds.width - heroX
    const y = (e.clientY - bounds.top) * 144 / bounds.height - 105
    aim = Math.abs(x) < 15 ? 0 : Math.sign(x)
    if (Math.hypot(x,y) < 16 && elapsed - greeting > 1.5) greeting = elapsed
  })
  stage.onpointerleave = () => { aim = 1 }
  const ink = '#171426', orange = '#ff7343', light = '#fff3cb'
  function box(x,y,w,h,c=ink) {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x),Math.round(y),w,h)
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
    const bob = Math.round(Math.sin(t*2.3)*.8)
    const hello = t-greeting < 1
    box(64,124,27,2,'#180f3688')
    ctx.save()
    ctx.translate(heroX,125)
    for (let i=0;i<17;i++) {
      const bend = Math.max(0,i-8)**1.35*(.64+.16*Math.sin(t*2))
      const y = -4 - bend + Math.sin(t*3+i*.22)*i*.1
      box(-8-i,y,4,4)
      if (i>9) box(-8-i,y,2,1,'#403150')
    }
    box(-12,-7,8,7)
    box(-11,-9,8,6)
    box(-10,-11,8,6)
    box(-8,-15,16,15)
    box(-2,-6,1,6,palette.b)
    box(3,-6,1,6,palette.b)
    box(-11,-7,1,3,palette.b)
    ctx.translate(0,bob)
    const wave = t*3
    for (let i=0;i<15;i++) {
      const y = -16 + i*.4 + Math.sin(wave-i*.43)*1.4
      box(-6-i,y,2,4)
      box(-6-i,y+1,2,2,i===11?'#ffc182':orange)
    }
    box(-9,-16,17,4,'#bb3943')
    box(-9,-16,17,3,orange)
    box(-9,-15,4,4,'#e54c36')
    box(-9,-15,3,2,'#ff995d')
    sprite(head,-11,-32)
    const gaze = aim
    for (const x of [-5+gaze*2,3+gaze*2]) {
      if (hello) {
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
  }
  let timer
  function paint() {
    clearTimeout(timer)
    if (dialog.open || document.hidden) return
    ctx.clearRect(0,0,400,144)
    sky(elapsed)
    cat(elapsed)
    if (!reduced.matches) {
      elapsed+=1/12
      timer=setTimeout(paint,1000/12)
    }
  }
  document.addEventListener('visibilitychange',paint)
  dialog.addEventListener('close',paint)
  reduced.addEventListener('change',paint)
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  paint()
}
