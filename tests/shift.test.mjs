// Run with node --test tests/shift.test.mjs on Node 22.12 or newer.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {levels,width,height,move,solve,finished,pathTo} from '../shift.js'

for (const level of levels) {
  test(level.title+' is solvable with its available pulls',()=>{
    assert.equal(level.map.length,width*height)
    assert.equal(level.replies.length,level.targets.length)
    const path=solve(level)
    assert.ok(path?.length)
    let state=level.initial
    for(const action of path) {
      state=move(level,state,action.delta,action.pull)
      assert.ok(!state.error)
      assert.ok(state.pulls>=0)
      assert.equal(new Set([state.cat,...state.blocks]).size,level.replies.length+1)
    }
    assert.ok(finished(level,state))
  })
}

test('the cat cannot wrap around or walk through racks and replies',()=>{
  const l=levels[0]
  const start={...l.initial,cat:2*width}
  assert.equal(move(l,start,-1).error,'wall')
  assert.equal(move(l,start,-width).error,undefined)
  assert.equal(move(l,{...start,cat:width},-width).error,'wall')
  assert.deepEqual(pathTo(l,start,start.blocks[0]),[])
  assert.deepEqual(pathTo(l,start,start.cat+1),[1])
})

test('incorrect destinations are rejected without losing the block',()=>{
  const l=levels[0]
  const state=[-width,1,width].reduce((s,d)=>move(l,s,d),l.initial)
  assert.equal(move(l,state,width).error,'wrong')
  assert.equal(state.blocks[0],3*width+2)
})

test('pull charges are required and spent only on a successful pull',()=>{
  const l=levels[2]
  assert.equal(solve(l,{...l.initial,pulls:0}),null)
  const s=move(l,l.initial,-1)
  assert.equal(move(l,s,1,true).pulls,0)
  assert.equal(move(l,s,width,true).error,'pull')
  assert.equal(s.pulls,1)
  const finale=levels.at(-1)
  assert.equal(solve(finale,{...finale.initial,pulls:1}),null)
})
