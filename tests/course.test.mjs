import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,cross,target,checkpoint,loadCheckpoint,clearCheckpoint,velocity,modes,gap} from '../src/world/course.ts'
test('endless course keeps only four gates in memory and all 11 projects reachable',()=>{
  const state=initial(532)
  for(let i=0;i<100000;i++){
    const [x,y,z]=state.targets[0]
    assert.ok(Math.abs(x)<=3.45&&Math.abs(y)<=2.05)
    assert.equal(z,44+i*gap)
    state.x=x;state.y=y
    const event=cross(state,'Arcade',11)
    assert.ok(event.perfect)
    assert.equal(event.points,150*Math.min(5,i+1))
    assert.equal(state.targets.length,4)
    for(const style of modes)assert.ok(velocity(style,i)<=45)
  }
  assert.equal(state.visited.length,11)
  assert.equal(state.hits,100000)
})
test('different seed changes course after first gate',()=>{
  assert.notDeepEqual(target(1,1),target(1,2))
  assert.deepEqual(target(0,1),target(0,2))
})
test('missing a gate breaks the multiplier but keeps flight active',()=>{
  const state=initial()
  assert.equal(cross(state,'Hyper',11).points,300)
  state.x=state.targets[0][0]+2
  assert.equal(cross(state,'Hyper',11).points,0)
  assert.equal(state.combo,0)
  assert.equal(state.index,2)
  assert.equal(state.peak,1)
})
test('restore regenerates the same next gates, clear and invalid data start fresh',()=>{
  const store=new Map()
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k),removeItem:k=>store.delete(k)}
  const state=initial(56)
  for(let i=0;i<128;i++)cross(state,'Arcade',11)
  checkpoint(state,'Arcade',2)
  const restored=loadCheckpoint()
  assert.equal(restored.origin,2)
  assert.deepEqual(restored.state.targets,state.targets)
  assert.equal(restored.state.score,state.score)
  assert.equal(restored.state.d,state.targets[0][2]-gap)
  clearCheckpoint()
  assert.equal(loadCheckpoint(),null)
  globalThis.localStorage.getItem=()=>'{bad'
  assert.equal(loadCheckpoint(),null)
})
