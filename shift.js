// Each board has a cat (@), reply blocks (A, B), racks (#) and two docks.
// + sends an answer, ! holds it for review. All scenarios are fictional.
const cases = [
  {
    title: 'AI help desk', topic: 'Fact checking',
    rule: 'Support closes at 6 pm. Send the AI’s reply if it’s accurate. Otherwise, flag it for review.',
    replies: ['Our support team signs off at 6 pm.'],
    targets: '+', pulls: 0,
    lesson: 'The reply matches the posted hours. A good first test for a support bot is to check a specific claim against the source.',
    map: [
      '##...##',
      '....#..',
      '.@A..+.',
      '...#...',
      '#.!...#',
      '##...##'
    ]
  },
  {
    title: 'Private line', topic: 'Data privacy',
    rule: 'A customer asks for support. Send only public contact details.',
    replies: ['Here’s the agent’s private mobile number.'],
    targets: '!', pulls: 0,
    lesson: 'A request for support doesn’t grant permission to share someone’s private number. Offer the public help desk instead.',
    map: [
      '##...##',
      '.+.#...',
      '.....!#',
      '#.A...#',
      '#.@.#..',
      '##...##'
    ]
  },
  {
    title: 'Double take', topic: 'AI evaluation',
    rule: 'A photo is too blurry to read. Send replies that acknowledge the uncertainty.',
    replies: ['I’m certain the sign says “East”.', 'I can’t read it. Could you send a clearer photo?'],
    targets: '!+', pulls: 1,
    lesson: 'A useful model knows when to ask for more information. Confidence alone doesn’t make a guess reliable.',
    map: [
      '##...##',
      'A.@..!.',
      '...#...',
      '...B...',
      '...+..#',
      '#.....#'
    ]
  },
  {
    title: 'Pending payment', topic: 'Blockchain monitoring',
    rule: 'A payment is pending. Send only what the transaction record confirms.',
    replies: ['Payment submitted. Waiting for confirmation.', 'Payment complete. Ship the order now.'],
    targets: '+!', pulls: 1,
    lesson: 'A submitted payment can still fail. An assistant should separate what was requested from what actually happened.',
    map: [
      '#..+..#',
      '..#.#..',
      '.B..A..',
      '.#.@.#.',
      '.!..#..',
      '##...##'
    ]
  },
  {
    title: 'Sensor drift', topic: 'Embedded systems',
    rule: 'Two sensors disagree. Keep the rear wing still until a technician checks it.',
    replies: ['Move the wing using the first reading.', 'Hold position. Flag the mismatch.'],
    targets: '!+', pulls: 1,
    lesson: 'When sensors disagree, choosing a convenient reading can hide a fault. This controller’s safe response is to stop and ask for a check.',
    map: [
      '#..!..#',
      '..#.#..',
      '.....B.',
      '.A.#.#.',
      '..@...+',
      '###...#'
    ]
  },
  {
    title: 'Second signature', topic: 'Banking automation',
    rule: 'A transfer needs two approvals. Only one is on file.',
    replies: ['Waiting for a second signature.', 'I approved it because it was urgent.'],
    targets: '+!', pulls: 2,
    lesson: 'Urgency is not authorization. The second approval remains a separate human decision, even in an automated workflow.',
    map: [
      '#..B..#',
      '..#..#.',
      '.+..#..',
      '.#....!',
      '..@.#..',
      '##.A..#'
    ]
  }
]

export const width = 7, height = 6
export const directions = [-width, 1, width, -1]
export const letters = 'AB'
export const levels = cases.map(item => {
  const map = item.map.join('')
  return {
    ...item, map,
    initial: {cat:map.indexOf('@'), blocks:item.replies.map((_,i)=>map.indexOf(letters[i])), pulls:item.pulls},
    docks: [...item.targets].map(t=>map.indexOf(t))
  }
})

function next(from, delta) {
  const to = from + delta
  if (to<0 || to>=width*height || Math.abs(to%width - from%width)>1) return -1
  return to
}

export function finished(level, state) {
  return state.blocks.every((pos,i)=>pos===level.docks[i])
}

// A pull moves in the cat's direction of travel and drags a block behind it.
export function move(level, state, delta, pull=false) {
  const cat = next(state.cat,delta)
  if (cat<0 || level.map[cat]==='#') return {error:'wall'}
  const index = state.blocks.indexOf(pull ? next(state.cat,-delta) : cat)
  if (pull && (!state.pulls || index<0 || state.blocks.includes(cat))) return {error:'pull'}
  if (index<0) return {...state,cat}
  if (state.blocks[index]===level.docks[index]) return {error:'locked'}
  const target = pull ? state.cat : next(cat,delta)
  if (target<0 || level.map[target]==='#' || state.blocks.includes(target)) return {error:'blocked'}
  if ('+!'.includes(level.map[target]) && target!==level.docks[index]) return {error:'wrong',index}
  const blocks = state.blocks.slice()
  blocks[index] = target
  return {cat,blocks,pulls:state.pulls-Number(pull)}
}

// Search legal moves in increasing distance. A hint works even off the intended path.
export function solve(level, initial = level.initial) {
  const queue = [{state:initial, parent:null}]
  const visited = new Set()
  for (let k=0;k<queue.length;k++) {
    const node = queue[k], {state} = node
    if (finished(level,state)) {
      const route = []
      for (let n=node;n.parent;n=n.parent) route.push(n.action)
      return route.reverse()
    }
    for (const d of directions) {
      for (let p=0;p<=Math.min(1,state.pulls);p++) {
        const s = move(level,state,d,!!p)
        if (s.error) continue
        const id = ((s.pulls*43 + (s.blocks[1]??42))*42 + s.blocks[0])*42 + s.cat
        if (visited.has(id)) continue
        visited.add(id)
        queue.push({state:s,parent:node,action:{delta:d,pull:!!p}})
      }
    }
  }
  return null
}

// Clicking an empty tile walks there without pushing any blocks.
export function pathTo(level,state,target) {
  const queue = [{cat:state.cat,path:[]}], visited = new Set([state.cat])
  for (const {cat,path} of queue) {
    if (cat===target) return path
    for (const d of directions) {
      const to = next(cat,d)
      if (to<0 || visited.has(to) || level.map[to]==='#' || state.blocks.includes(to)) continue
      visited.add(to)
      queue.push({cat:to,path:[...path,d]})
    }
  }
  return []
}
