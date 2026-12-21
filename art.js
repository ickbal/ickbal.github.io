import {width} from './shift.js'

const ink = '#110f29', cream = '#fff7d6'
const crates = [
  ['#473192','#7959e8','#b59bff','#f2e2ff'],
  ['#164785','#237dd9','#68c8ff','#dbfaff']
]
const letters = [
  ['01110','11011','11011','11111','11011','11011'],
  ['11110','11011','11110','11011','11011','11110']
]
const check = ['.......11','......111','.....111.','11..111..','111111...','.1111....','..11.....']
const warning = ['111','111','111','111','...','111','111']
const xOf = p => p%width*32
const yOf = p => Math.floor(p/width)*32

export function makeBoard(canvas) {
  const ctx = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let level, state, before, start, facing = 1, hint = null, flash = -1, timer
  function box(x,y,w,h,c) {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x),Math.round(y),w,h)
  }
  function sprite(rows,x,y,c,scale=1) {
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++) if(row[i]==='1') box(x+i*scale,y+j*scale,scale,scale,c)
    })
  }
  function panel(x,y,w,h,c,inset=2) {
    box(x+inset,y,w-inset*2,h,c)
    box(x,y+inset,w,h-inset*2,c)
  }
  function halo(x,y,r,color) {
    const fill = ctx.createRadialGradient(x,y,0,x,y,r)
    fill.addColorStop(0,color)
    fill.addColorStop(1,'transparent')
    box(x-r,y-r,r*2,r*2,fill)
  }
  function tile(i) {
    const x=xOf(i), y=yOf(i)
    const alt = (i + Math.floor(i/7)*2)%2
    panel(x,y,32,32,'#272444')
    panel(x+1,y,30,30,alt?'#615982':'#58537e')
    box(x+3,y,26,1,'#8984ad')
    box(x+1,y+2,1,26,'#77719b')
    box(x+3,y+29,26,1,'#40375e')
    box(x+29,y+2,2,26,'#49446c')
    for(const k of [4,26]) {
      box(x+k,y+3,1,1,'#a19bc3')
      box(x+k,y+26,1,1,'#373454')
    }
    if(i%6===2) {
      for(let n=0;n<3;n++) box(x+8+n*4,y+23,2,1,'#aba6d44d')
    }
  }
  function rack(i,t) {
    const x=xOf(i),y=yOf(i),blink=Math.sin(t*2+i*11)>0
    panel(x,y,32,32,ink)
    panel(x+1,y+1,30,29,'#2c2649')
    panel(x+1,y+1,30,14,'#474262')
    box(x+3,y+1,26,1,'#827b9a')
    box(x+3,y+13,26,1,'#8881a8')
    for(let k=0;k<5;k++) {
      box(x+7+k*4,y+5,2,5,'#292543')
      box(x+7+k*4,y+10,2,1,'#706486')
    }
    for(let j=0;j<2;j++) {
      const v=y+16+j*7
      box(x+3,v,26,6,'#191731')
      box(x+4,v+1,24,1,'#433d60')
      box(x+6,v+3,9,1,'#3d375e')
      box(x+20,v+2,2,2,blink!==!!j?'#ff926b':'#5b405f')
      box(x+24,v+2,2,2,'#ada2ff')
    }
    if (blink) halo(x+21,y+18,6,'#ff6e4944')
  }
  function dock(i,isSend,t) {
    const x=xOf(i),y=yOf(i)
    const color = isSend?'#65ffcf':'#ffc36d'
    const fill = isSend?'#104644':'#643345'
    panel(x+1,y,30,30,ink,4)
    panel(x+2,y+1,28,28,color,4)
    panel(x+3,y+2,26,26,fill,4)
    for (let k=0;k<4;k++) {
      const a=x+4+18*(k%2), b=y+3+18*Math.floor(k/2)
      box(a,b+(k>1?4:0),5,1,color)
      box(a+(k%2?4:0),b,1,5,color)
    }
    halo(x+16,y+15,19+Math.sin(t*3)*4,isSend?'#00ffc955':'#fc993f73')
    sprite(isSend?check:warning,x+(isSend?7:13),y+8,color,2)
    box(x+11,y+29,10,1,color)
  }
  function block(i,x,y,locked,t) {
    const c=locked?['#195152','#24866f','#63f9ba','#d8ffef']:crates[i]
    const bob=locked?0:Math.round(Math.sin(t*3+i)*.7)
    panel(x+2,y+20,28,11,'#17143099')
    y+=bob
    panel(x+2,y+1,28,28,ink,3)
    panel(x+3,y+2,26,26,c[0],3)
    panel(x+3,y+2,26,22,c[2],3)
    panel(x+5,y+4,22,18,c[1],2)
    box(x+6,y+2,20,1,c[3])
    box(x+6,y+5,20,1,c[0])
    box(x+6,y+6,1,14,c[0])
    box(x+6,y+26,5,1,c[1])
    box(x+21,y+26,5,1,c[1])
    if(locked) sprite(check,x+7,y+6,ink,2)
    else {
      sprite(letters[i],x+11,y+9,c[0],2)
      sprite(letters[i],x+11,y+8,'#fff',2)
    }
  }
  function cat(x,y,t,walk) {
    const bob = walk?Math.round(Math.sin(walk*Math.PI)*2):Math.round(Math.sin(t*2)*.55)
    panel(x+4,y+25,24,6,'#12112a82',2)
    ctx.save()
    ctx.translate(x+16,y+29-bob)
    ctx.scale(facing,1)
    for(let i=0;i<10;i++) {
      const v = -3-i*i*.09+Math.sin(t*4+i*.3)*i*.15
      box(-6-i,v,3,3,ink)
      if (i===9) box(-6-i,v,2,1,'#fa8052')
    }
    box(-8,-11,15,9,ink)
    box(-7,-3,5,3+Math.round(walk*2),ink)
    box(2,-3,5,3-Math.round(walk),ink)
    box(-4,-6,1,3,'#413b5a')
    box(-8,-11,16,4,'#ee503a')
    box(-9,-11,17,2,'#ff955f')
    box(-11,-10,5,3,'#ff703d')
    box(-14,-9+Math.sin(t*4),4,2,'#ff9959')
    for (let j=0;j<6;j++) {
      box(-9,-28+j,2+j,1,ink)
      box(8-j,-28+j,2+j,1,ink)
    }
    box(-8,-25,2,3,'#f68b81')
    box(7,-25,2,3,'#f68b81')
    panel(-10,-23,21,13,ink)
    box(-8,-23,17,1,'#3b3156')
    box(-9,-22,3,2,'#3b3156')
    for(const u of [-5,4]) {
      if(t%5>4.76) box(u,-15,3,1,cream)
      else {
        box(u,-18,3,4,cream)
        box(u,-15,3,1,'#ffcd7b')
      }
    }
    box(0,-13,2,1,'#ff9784')
    ctx.restore()
  }
  function draw() {
    const now=performance.now()
    const f=reduced.matches?1:Math.min(1,(now-start)/120)
    const t=reduced.matches?0:now/1000
    ctx.clearRect(0,0,224,192)
    for(let i=0;i<level.map.length;i++) {
      const cell=level.map[i]
      if(cell==='#') rack(i,t)
      else if(cell==='!' || cell==='+') dock(i,cell==='+',t)
      else tile(i)
    }
    const mix=(fn,a,b)=>Math.round(fn(a)+(fn(b)-fn(a))*(1-(1-f)**2))
    state.blocks.forEach((p,i)=>{
      block(i, mix(xOf,before.blocks[i],p),mix(yOf,before.blocks[i],p),level.docks[i]===p && f===1,t)
    })
    cat(mix(xOf,before.cat,state.cat),mix(yOf,before.cat,state.cat),t,f===1?0:f)
    if(hint!==null) {
      const x=xOf(hint),y=yOf(hint)
      ctx.strokeStyle=cream
      ctx.lineWidth=2
      ctx.strokeRect(x+1,y+1,30,29)
      const tip=y+3+Math.round(1.5*Math.sin(t*5))
      for(let i=0;i<4;i++) box(x+12+i,tip+i,8-i*2,1,cream)
    }
    if (flash>=0 && !reduced.matches) {
      const r=(now-start)/530
      if (r<1) {
        const cx=xOf(flash)+16,cy=yOf(flash)+16
        for (let i=0;i<13;i++) {
          const a=i*2.4, d=10+r*(15+i%4*5)
          box(cx+Math.cos(a)*d,cy+Math.sin(a)*d,2,2,i%2?'#69ffca':cream)
        }
      }
    }
    clearTimeout(timer)
    if (!reduced.matches) timer=setTimeout(draw, f<1 ? 16 : 70)
  }
  return {
    paint(map,current,previous=null,marker=null) {
      level=map
      state=current
      before=previous||current
      hint=marker
      flash=current.blocks.find((p,i)=>level.docks[i]===p && before.blocks[i]!==p)??-1
      if(Math.abs(current.cat-before.cat)===1) facing=Math.sign(current.cat-before.cat)
      if (!previous) facing=current.cat%width>4?-1:1
      start=performance.now()
      draw()
    },
    stop(){clearTimeout(timer)}
  }
}
