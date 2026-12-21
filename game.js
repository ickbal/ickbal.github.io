import {levels, width, height, letters, directions, move, pathTo, solve, finished} from './shift.js'
import {makeBoard} from './art.js'
import {skyline} from './skyline.js'

const get = selector => document.querySelector(selector)
const dialog = get('#shift'), stage = get('.stage'), board = get('#board')
const renderer = makeBoard(get('#floor'))
const numbering = n => String(n+1).padStart(2,'0')
const storageKey = 'safety-shift-v1'
const defaultTip = 'Push each AI reply to Send or Review. Use arrows, WASD or tap a tile.'
const names = ['up','right','down','left']
const label = (button,text) => {
  button.title = text
  button.setAttribute('aria-label',text)
}
skyline(stage,dialog)

let audio, audible=false
function note(start,end,duration=.12,delay=0) {
  if (!audible) return
  const osc = audio.createOscillator(), gain = audio.createGain()
  const time = audio.currentTime + delay
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(start,time)
  osc.frequency.exponentialRampToValueAtTime(end,time+duration)
  gain.gain.setValueAtTime(.13,time)
  gain.gain.exponentialRampToValueAtTime(.0001,time+duration)
  osc.connect(gain).connect(audio.destination)
  osc.start(time)
  osc.stop(time+duration)
}
function sound() {
  audio ||= new AudioContext()
  audio.resume()
  audible=!audible
  for (const id of ['#sound','#volume']) {
    const button=get(id)
    label(button,audible?'Mute sound':'Turn sound on')
    button.querySelector('path').setAttribute('d',audible?'M16 9q3 3 0 6m3-9q6 6 0 12':'m16 10 5 5m0-5-5 5')
  }
  note(440,680)
}
get('#sound').onclick=get('#volume').onclick=sound

let records=[]
try {
  const best=JSON.parse(localStorage.getItem(storageKey))
  if (Array.isArray(best)) records=levels.map((_,i)=>Number.isSafeInteger(best[i]) && best[i]>0 ? best[i] : null)
} catch {}
const completed = () => records.filter(Boolean).length
let index=Math.min(completed(),levels.length-1), level=levels[index]
let state=level.initial, history=[], armed=false, mode='board', queue=[], walking, transition
const say = (message,kind='')=>{
  if (matchMedia('(pointer: coarse)').matches) {
    message = message.replace('Move the cat with arrows, WASD or a tap.', 'Tap a tile to move the cat.').replace('Use arrows, WASD or tap a tile.', 'Tap a tile to move.')
  }
  get('#status').textContent=message
  get('#status').dataset.kind=kind
}
function stopWalk() {
  clearTimeout(walking)
  queue=[]
}
function instructions() {
  if (armed) return 'Move away from an adjacent block to pull it with you. Tap Pull again to cancel.'
  if (index===2 && state.pulls && state.blocks[0]===level.initial.blocks[0]) return 'Stand next to A, select Pull, then step away to bring A off the wall.'
  if (index===0) return 'Move the cat with arrows, WASD or a tap. Push A onto ✓ Send or ! Review.'
  return defaultTip
}
function togglePull(value) {
  armed=value
  get('#tether').setAttribute('aria-pressed',String(armed))
  say(instructions())
}
function display(view) {
  mode=view
  stopWalk()
  clearTimeout(transition)
  dialog.dataset.screen=view
  get('#atlas').hidden=view!=='menu'
  get('#mission').hidden=view==='menu'
  get('#result').hidden=view!=='won'
  get('.guide').hidden=get('.brief').hidden=view==='won'
  get('.actions').inert=board.inert=view!=='board'
  get('#missions span').textContent=view==='menu'?'Back':'Levels'
  if(view==='menu') renderer.stop()
}
function labelFor(p) {
  const b=state.blocks.indexOf(p)
  const position='row '+(Math.floor(p/width)+1)+', column '+(p%width+1)
  const dock=level.map[p]==='+'?'Send':level.map[p]==='!'?'Review':''
  const thing=state.cat===p?'Cat':b>=0?'Reply '+letters[b]:level.map[p]==='#'?'Rack':''
  return [thing,dock,position].filter(Boolean).join(', ')
}
const tiles = Array.from({length:width*height},(_,i)=>{
  const node=document.createElement('button')
  node.tabIndex=-1
  node.onclick=()=>visit(i)
  get('#tiles').append(node)
  return node
})
function paint(previous=null,marker=null) {
  renderer.paint(level,state,previous,marker)
  tiles.forEach((el,p)=>{
    el.setAttribute('aria-label',labelFor(p))
    el.disabled=level.map[p]==='#'
    el.className=p===state.cat?'player':''
  })
  get('#moves').textContent=history.length+' move'+(history.length===1?'':'s')
  get('#best').textContent=records[index]?'Best '+records[index]:''
  get('#undo').disabled=get('#reset').disabled=!history.length
  get('#tether').hidden=!level.pulls
  get('#tether').disabled=!state.pulls
  get('#tether span').textContent=state.pulls
  state.blocks.forEach((p,i)=>{
    get('#replies').children[i].classList.toggle('routed',p===level.docks[i])
  })
  board.setAttribute('aria-label',[
    'Move with arrow keys or WASD.',labelFor(state.cat),
    ...state.blocks.map(labelFor),
    ...['+','!'].map(c=>labelFor(level.map.indexOf(c)))
  ].join('. '))
}
function start(n) {
  display('board')
  index=n
  level=levels[n]
  state=level.initial
  history=[]
  get('#category').textContent=numbering(index)+' / '+numbering(levels.length-1)+'  ·  '+level.topic
  get('#case-name').textContent=level.title
  get('#rule').textContent=level.rule
  get('#replies').replaceChildren(...level.replies.map((text,i)=>{
    const row=document.createElement('div'), tag=document.createElement('b')
    tag.textContent=letters[i]
    row.append(tag,document.createTextNode('“'+text+'”'))
    return row
  }))
  togglePull(false)
  paint()
  dialog.scrollTop=0
  board.focus({preventScroll:true})
}
function menu() {
  display('menu')
  get('#cases').replaceChildren(...levels.map((l,i)=>{
    const button=document.createElement('button')
    button.disabled=i>completed()
    button.className=records[i]?'done':button.disabled?'locked':'ready'
    const n=document.createElement('span'),name=document.createElement('strong'),status=document.createElement('small')
    n.textContent=numbering(i)
    name.textContent=l.title
    status.textContent=records[i]?'✓  Best '+records[i]:button.disabled?'Locked':'Play →'
    button.append(n,name,status)
    button.onclick=()=>start(i)
    return button
  }))
  get('#progress').textContent=completed()+' / '+levels.length+' complete · Best scores saved on this device'
  get('#menu-heading').focus({preventScroll:true})
  dialog.scrollTop=0
}
function resume() {
  if (finished(level,state)) return result()
  display('board')
  paint()
  say(instructions())
  board.focus({preventScroll:true})
}
function result() {
  display('won')
  const last=index===levels.length-1
  get('#award').textContent=last?'✓  All six levels complete':'✓  Level '+numbering(index)+' complete'
  get('#outcome').textContent=last?'Shift complete!':'Safely routed.'
  get('#lesson').textContent=level.lesson
  get('#stats').textContent=history.length+' moves   ·   Best '+records[index]
  get('#next span').textContent=last?'View levels':'Next level'
  get('#outcome').focus({preventScroll:true})
  dialog.scrollTop=0
}
function complete() {
  display('finishing')
  records[index]=Math.min(history.length,records[index]||Infinity)
  try {localStorage.setItem(storageKey,JSON.stringify(records))} catch {}
  const chord = [440,554,659,880]
  chord.forEach((n,i)=>note(n,n,.28,i*.085))
  say('All replies routed!','success')
  transition=setTimeout(result,470)
}
function act(delta) {
  if (mode!=='board') return
  const previous=state
  const changed=move(level,state,delta,armed)
  if(changed.error) {
    const errors={
      wall:'A server rack or the edge of the roof blocks that way.',
      locked:'This reply has already been routed. Use Undo to take it back.',
      pull:'Stand next to the block, then move away from it into an empty tile.',
      blocked:'No space behind this block. Try another side, Undo or Hint.',
      wrong:'Check the rule again. Reply '+letters[changed.index]+' belongs at the other dock.'
    }
    say(errors[changed.error],'error')
    note(196,125)
    stopWalk()
    return
  }
  history.push(previous)
  state=changed
  togglePull(false)
  paint(previous)
  const delivered=state.blocks.findIndex((p,i)=>p===level.docks[i] && p!==previous.blocks[i])
  if (finished(level,state)) return complete()
  if(delivered>=0) {
    say('Reply '+letters[delivered]+' routed. Now move the other block.','success')
    note(520,780,.2)
  } else if (state.blocks!==previous.blocks) note(230,350)
  else note(143,192,.07)
}
function walk() {
  if(!queue.length || mode!=='board') return
  act(queue.shift())
  if(queue.length) walking=setTimeout(walk,125)
}
function visit(p) {
  if(mode!=='board') return
  board.focus({preventScroll:true})
  stopWalk()
  const delta=p-state.cat
  if(delta===0) return say(instructions())
  if(directions.includes(delta) && (Math.abs(delta)!==1 || Math.floor(p/width)===Math.floor(state.cat/width))) {
    return act(armed && state.blocks.includes(p)?-delta:delta)
  }
  if(armed) return say(instructions())
  if(state.blocks.includes(p)) return say('Walk next to the block, then tap it to push.')
  queue=pathTo(level,state,p)
  if(queue.length) walk()
  else say('No clear path. Move the block first.')
}
function undo() {
  if (!history.length) return
  stopWalk()
  const previous=state
  state=history.pop()
  togglePull(false)
  paint(previous)
  note(350,220)
}
function hint() {
  stopWalk()
  const route=solve(level,state)
  if(!route?.length) {
    togglePull(false)
    return say('That route is blocked. Undo a move or reset this level.','error')
  }
  const {delta,pull}=route[0]
  togglePull(pull)
  const verb=pull?'Pull':state.blocks.includes(state.cat+delta)?'Push':'Move'
  say(verb+' '+names[directions.indexOf(delta)]+'. Follow the highlighted tile.','success')
  paint(null,state.cat+delta)
}
function resize(large) {
  dialog.classList.toggle('large',large)
  label(get('#resize'),large?'Exit expanded view':'Expand game')
  get('#resize use').setAttribute('href',large?'#shrink':'#expand')
}
function openGame(large=false) {
  if(dialog.open) return
  resize(large)
  dialog.showModal()
  if (!get('#replies').childElementCount) start(index)
  else if (finished(level,state) && completed()===levels.length) menu()
  else resume()
  note(390,560)
}
stage.onclick=get('#play').onclick=()=>openGame()
get('#expand-button').onclick=()=>openGame(true)
get('#resize').onclick=()=>resize(!dialog.classList.contains('large'))
get('#undo').onclick=undo
get('#reset').onclick=get('#replay').onclick=()=>start(index)
get('#tether').onclick=()=>{
  stopWalk()
  togglePull(!armed)
  board.focus({preventScroll:true})
}
get('#hint').onclick=()=>{
  hint()
  board.focus({preventScroll:true})
}
get('#next').onclick=()=>index===levels.length-1?menu():start(index+1)
get('#missions').onclick=()=>mode==='menu'?resume():menu()
get('#exit').onclick=()=>dialog.close()
dialog.addEventListener('close',()=>{
  stopWalk()
  clearTimeout(transition)
  renderer.stop()
  if (location.hash==='#safety-shift') window.history.replaceState(null,'',location.pathname+location.search)
})
dialog.addEventListener('cancel',e=>{
  if(mode==='menu') return
  e.preventDefault()
  menu()
})
dialog.addEventListener('click',e=>{
  if(e.target!==dialog) return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close()
})
window.addEventListener('keydown',e=>{
  if(e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return
  if(!dialog.open) {
    const rect=stage.getBoundingClientRect()
    if(e.code==='Space' && !e.repeat && e.target===document.body && rect.top>=0 && rect.bottom<=innerHeight) {
      e.preventDefault()
      openGame()
    }
    return
  }
  if(mode==='menu' && /^Digit[1-6]$/.test(e.code)) {
    get('#cases').children[Number(e.code.slice(-1))-1].click()
    return
  }
  if(mode==='won' && e.code==='Enter' && !e.repeat && !e.target.closest('button')){
    e.preventDefault()
    get('#next').click()
    return
  }
  if(mode!=='board') return
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-width,ArrowDown:width,KeyW:-width,KeyA:-1,KeyS:width,KeyD:1}[e.code]
  if(delta) {
    e.preventDefault()
    if(e.repeat) return
    stopWalk()
    act(delta)
    board.focus({preventScroll:true})
    return
  }
  if(e.code==='Space' && e.target.closest('button')) return
  const shortcut={KeyZ:'#undo',KeyR:'#reset',KeyH:'#hint',Space:'#tether'}[e.code]
  if(shortcut) {
    e.preventDefault()
    if(!e.repeat && !get(shortcut).hidden) get(shortcut).click()
  }
})

function linkedGame() {
  if (location.hash==='#safety-shift') openGame()
}
window.addEventListener('hashchange',linkedGame)
linkedGame()
