import test from 'node:test'
import assert from 'node:assert/strict'
import {makeGame,saveData,command,tick} from '../public/game.js'
import {validState} from '../public/validate.js'
import {levels,STEP,unlocked} from '../public/trail.js'
import {makeSkip,validSkip,skipArt} from '../public/skip.js'

const level=levels.findIndex(l=>l.mode==='skip')
function play(){
  const s=makeGame()
  command(s,0,{kind:'adventure',level})
  const t=s.trip, input=(i,key,on)=>command(s,i,{kind:'control',id:t.id,key,on})
  const press=(i,key='jump')=>{input(i,key,true);input(i,key,false)}
  const both=()=>{press(0);press(1)}
  const action=value=>command(s,0,{kind:'trail',id:t.id,value})
  const frames=n=>{
    for(let i=0;i<n;i++)tick(s,STEP)
    assert.ok(validState(JSON.parse(JSON.stringify(s))))
  }
  return {s,t,press,both,input,action,frames}
}
test('jump rope needs two players in the air at the same time, holding keys never repeats',()=>{
  const {t,input,frames}=play()
  frames(1200)
  assert.equal(t.time,0)
  input(0,'jump',true)
  frames(80)
  assert.deepEqual(t.keys,[true,false])
  assert.equal(t.skip.last,1)
  assert.equal(t.skip.score,0)
  assert.equal(t.falls,1)
  frames(180)
  input(1,'jump',true)
  frames(70)
  assert.deepEqual(t.keys,[true,true])
  assert.equal(t.skip.last,2)
  assert.equal(t.skip.score,0)
  frames(700)
  assert.ok(!unlocked(t))
  assert.equal(t.falls,5)
})
test('one miss costs one streak, keeps collected shells, and never bumps either dog',()=>{
  const {t,both,frames,action,input}=play()
  both()
  frames(104)
  assert.equal(t.skip.streak,1)
  action('pause')
  const frozen=JSON.stringify(t)
  frames(600)
  assert.equal(JSON.stringify(t),frozen)
  action('resume')
  frames(200)
  assert.equal(t.skip.score,1)
  assert.equal(t.falls,1)
  assert.equal(t.skip.streak,0)
  const parked=t.duo[1].x
  input(0,'r',true)
  frames(240)
  assert.ok(t.duo[0].x>parked)
  assert.equal(t.duo[1].x,parked)
  assert.equal(t.duo[0].x,869)
  action('reset')
})
test('six shared beats accelerate, release both players and award the eighth record once',()=>{
  const {s,t,both,input,frames}=play()
  const cheer=i=>command(s,i,{kind:'trail',id:t.id,value:'cheer'})
  cheer(0)
  assert.equal(t.cheers,undefined)
  let n=0
  for(const frame of [0,248,454,644,814,965]){
    frames(frame-n)
    both()
    n=frame
  }
  frames(86)
  assert.equal(t.skip.score,6)
  assert.equal(t.falls,0)
  assert.ok(unlocked(t))
  input(0,'r',true)
  input(1,'r',true)
  frames(180)
  input(1,'r',false)
  frames(88)
  input(0,'r',false)
  frames(75)
  assert.equal(t.phase,'won')
  assert.equal(t.stars,3)
  const before=structuredClone(saveData(s))
  cheer(1);cheer(1)
  assert.equal(t.cheers,2)
  cheer(0)
  assert.equal(t.cheers,3)
  assert.ok(validState(s))
  assert.deepEqual(saveData(s),before)
  assert.equal(s.coins,145)
  frames(240)
  assert.equal(s.coins,145)
  assert.deepEqual(makeGame(saveData(s)).records[level],{stars:3,time:t.time})
})
test('old six-stage saves keep scores, malformed or mismatched rope states are rejected',()=>{
  const old=Array.from({length:6},(_,j)=>({stars:2,time:j+11}))
  const game=makeGame({v:1,records:old,coins:901})
  assert.deepEqual(game.records.slice(0,6),old)
  assert.deepEqual(game.records.slice(6),[{stars:0,time:0},{stars:0,time:0}])
  assert.equal(game.coins,901)
  const {s,t}=play()
  for(const patch of [{phase:1},{phase:NaN},{score:7},{score:-1},{score:3.2},{streak:1},{streak:-1},{last:4},{last:-1},{last:1.5}]){
    assert.ok(!validSkip({...makeSkip(),...patch}))
  }
  t.skip=null
  assert.ok(!validState(s))
  t.skip=makeSkip()
  t.skip.score=6
  assert.ok(!validState(s))
  t.level=0
  assert.ok(!validState(s))
  assert.equal((skipArt().match(/class="skip-shell"/g)||[]).length,6)
  assert.doesNotMatch(skipArt(),/<(text|title|image|script)\b/)
})
