import test from 'node:test'
import assert from 'node:assert/strict'
import {makeGame,command,tick} from '../public/game.js'
import {validState} from '../public/validate.js'
import {levels,createTrail,STEP,unlocked} from '../public/trail.js'
import {makeRally,validRally,stepRally,rallyArt,drawRally} from '../public/rally.js'

const level=levels.findIndex(l=>l.mode==='rally')
const fixture=()=>createTrail(level,1)

test('rally snapshots round-trip over JSON, with bounded coordinates, roles and star masks',()=>{
  const r=makeRally()
  assert.ok(validRally(JSON.parse(JSON.stringify(r))))
  for(const value of [null,undefined,false,42,[],{},[r]])assert.equal(validRally(value),false)
  for(const patch of [{x:0},{y:Infinity},{vy:-1000},{vx:NaN},{last:2},{next:false},
    {mask:-1},{mask:r.mask+1},{mask:.5},{delay:.8},{lock:-1},{live:true},{relay:1}]){
    assert.equal(validRally({...r,...patch}),false,JSON.stringify(patch))
  }
  const s=makeGame()
  command(s,0,{kind:'adventure',level})
  assert.ok(validState(s))
  s.trip.rally.mask='all'
  assert.equal(validState(s),false)
  const art=rallyArt()
  assert.equal((art.match(/class="rally-block"/g)??[]).length,r.mask.toString(2).length)
  assert.doesNotMatch(art,/<(?:text|title|script|image)\b|https?:\/\//i)
})

test('misses serve again, preserve progress, and cannot clear the field for parked players',()=>{
  const t=fixture(),r=t.rally
  for(let n=0;n<120*60;n++){
    stepRally(t,STEP)
    assert.ok(validRally(r))
  }
  assert.ok(t.falls>30)
  assert.equal(t.latched,false)
  assert.deepEqual(t.keys,[false,false])
  assert.equal(r.mask,makeRally().mask)
  t.keys[0]=true
  Object.assign(r,{mask:11,y:558,vy:300,delay:0})
  const drops=t.falls
  stepRally(t,STEP)
  assert.equal(t.falls,drops+1)
  assert.deepEqual(t.keys,[true,false])
  assert.equal(r.mask,11)
  assert.ok(r.delay>0&&r.y<300)
  for(let n=0;n<64;n++)stepRally(t,STEP)
  assert.ok(r.delay===0&&r.y>300)
})

test('one header at a time, even when the dogs overlap, with no knockback',()=>{
  const t=fixture(),[a,b]=t.duo,r=t.rally
  a.x=b.x=580
  a.vx=200;b.vx=-210
  Object.assign(r,{x:580,y:434,vx:0,vy:240})
  stepRally(t,STEP)
  assert.deepEqual(t.keys,[true,false])
  assert.ok(r.vy<0&&r.live)
  assert.deepEqual([a.x,b.x,a.vx,b.vx],[580,580,200,-210])
  Object.assign(r,{x:580,y:434,vx:0,vy:240,lock:0})
  stepRally(t,STEP)
  assert.deepEqual(t.keys,[true,true])
  assert.ok(r.relay)
  assert.equal(t.latched,false)
})

test('crouching lowers the contact and jumping can intercept a high ball',()=>{
  const t=fixture(),[a,b]=t.duo,r=t.rally
  a.spring=true
  Object.assign(r,{x:a.x,y:434,vx:0,vy:240})
  stepRally(t,STEP)
  assert.equal(t.keys[0],false)
  for(let n=0;n<15;n++)stepRally(t,STEP)
  assert.ok(t.keys[0])
  b.y=405;b.vy=-355;b.stand=-1
  Object.assign(r,{x:b.x,y:303,vx:0,vy:240,lock:0})
  stepRally(t,STEP)
  assert.ok(r.vy<0&&t.keys[1])
  assert.deepEqual([b.y,b.vy],[405,-355])
})

test('ceiling and side contacts send the ball back into play, even at a corner',()=>{
  const t=fixture(),r=t.rally
  Object.assign(r,{x:23,y:109,vx:-275,vy:-55})
  stepRally(t,STEP)
  assert.ok(r.vx>0&&r.vy>0)
  for(let n=0;n<190;n++)stepRally(t,STEP)
  assert.ok(t.falls>0||t.keys.some(Boolean))
  assert.ok(validRally(r))
})

test('breaking the last star solo leaves the ball live until the other dog takes part',()=>{
  const t=fixture(),r=t.rally
  t.keys[0]=true
  Object.assign(r,{x:174,y:272,vx:0,vy:-365,last:0,live:true,mask:1})
  stepRally(t,STEP)
  assert.equal(r.mask,0)
  assert.equal(unlocked(t),false)
  Object.assign(r,{x:t.duo[1].x,y:434,vx:0,vy:240})
  stepRally(t,STEP)
  assert.equal(unlocked(t),true)
  const frozen=JSON.stringify(t)
  for(let n=0;n<600;n++)stepRally(t,STEP)
  assert.equal(JSON.stringify(t),frozen)
})

test('repeat renders and guest reconnects do not replay sounds or break effects',()=>{
  const node=()=>({classList:{active:new Set(),
    toggle(name,on){if(on)this.add(name);else this.remove(name)},
    add(name){this.active.add(name)},remove(name){this.active.delete(name)}
  },setAttribute(){}})
  const stage=()=>({blocks:Array.from({length:7},node),querySelector:node,querySelectorAll(){return this.blocks},
    parentElement:{querySelectorAll:()=>[node(),node()]}})
  const t=fixture(),sounds=[],screen=stage(),render=()=>drawRally(t,screen,s=>sounds.push(s))
  render()
  t.rally.mask&=~1
  render();render()
  assert.ok(screen.blocks[0].classList.active.has('rally-pop'))
  t.rally.relay=true;t.rally.mask&=~2
  render();render()
  t.falls++;t.rally.delay=.32
  render();render()
  t.rally.mask=0;t.latched=true
  render();render()
  const guest=stage()
  drawRally(t,guest,s=>sounds.push(s))
  assert.ok(guest.blocks.every(b=>b.classList.active.has('rally-spent')&&!b.classList.active.has('rally-pop')))
  assert.deepEqual(sounds,['pop','heart','miss','go'])
})

test('two-player replay breaks all stars, opens the door and walks both dogs home with three stars',()=>{
  const s=makeGame()
  command(s,0,{kind:'adventure',level})
  const t=s.trip
  // Intervals are [press, release, player, direction] at STEP. No position edits.
  const moves=[
    [0,50,0,'r'],[170,180,0,'r'],[350,422,0,'r'],
    [540,590,1,'l'],[740,810,1,'r'],[910,960,1,'r'],[1070,1110,1,'l'],
    [1310,1420,0,'l'],[1500,1590,1,'r'],[1500,1810,0,'r']
  ]
  let relayed=false
  for(let n=0;n<2000;n++){
    for(const [start,end,i,key] of moves){
      if(n===start||n===end)command(s,i,{kind:'control',id:t.id,key,on:n===start})
    }
    tick(s,STEP)
    if(n%15===0)assert.ok(validState(JSON.parse(JSON.stringify(s))))
    if(t.rally.relay)relayed=true
    if(n===1550){
      assert.equal(t.phase,'running')
      assert.equal(unlocked(t),true)
    }
  }
  assert.ok(relayed)
  assert.equal(t.rally.mask,0)
  assert.deepEqual(t.keys,[true,true])
  assert.deepEqual(t.ready,[true,true])
  assert.equal(t.falls,0)
  assert.equal(t.phase,'won')
  assert.equal(t.stars,3)
  assert.equal(s.records[level].stars,3)
})
