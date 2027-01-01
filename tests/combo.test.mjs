import test from 'node:test'
import assert from 'node:assert/strict'
import {createTrail,driveTrail,levels,STEP,tickTrail,trailCommand,validTrail} from '../public/trail.js'
import {ArcadeHost} from '../public/arcade-net.js'

function play(level){
  const t=createTrail(level,1),s={seq:1,trip:t}
  const key=(i,key,on)=>driveTrail(t,i,{key,on})
  const jump=i=>{key(i,'jump',true);key(i,'jump',false)}
  const action=value=>trailCommand(s,0,{kind:'trail',id:t.id,value})
  const run=frames=>{
    for(let n=0;n<frames;n++)tickTrail(t,STEP)
    assert.ok(validTrail(t))
  }
  return {t,key,jump,action,run}
}

test('a co-op boost counts once, and repeating it after a fall cannot farm another link',()=>{
  const {t,key,jump,run,action}=play(2)
  jump(1);run(111)
  assert.equal(t.combo.current,0)
  key(0,'r',true);run(16);key(0,'r',false)
  key(0,'down',true)
  for(let j=0;j<2;j++){jump(1);run(150)}
  assert.deepEqual(t.combo,{current:1,best:1})
  key(1,'r',true);run(241);key(1,'r',false)
  assert.equal(t.falls,1)
  assert.deepEqual(t.combo,{current:0,best:1})
  key(1,'l',true);run(128);key(1,'l',false);run(20)
  jump(1);run(2)
  assert.equal(t.duo[1].move,'boost')
  assert.equal(t.combo.current,0)
  action('pause');run(25)
  assert.equal(t.combo.best,1)
})

test('an alternating volley needs a new brick, a drop clears only the current chain',()=>{
  const {t,key,run}=play(6)
  key(0,'r',true);key(1,'l',true);run(35)
  key(0,'r',false);run(155);key(1,'l',false)
  const first=t.rally.mask
  assert.notEqual(first,127)
  assert.equal(t.combo.current,0)
  run(116)
  assert.ok(t.rally.relay)
  assert.equal(t.rally.mask,first)
  assert.equal(t.combo.current,0)
  run(80)
  assert.notEqual(t.rally.mask,first)
  assert.deepEqual(t.combo,{current:1,best:1})
  run(130)
  assert.equal(t.falls,1)
  assert.deepEqual(t.combo,{current:0,best:1})
})

test('a missed beat and a manual return each break the chain without taking shells away',()=>{
  const {t,jump,run,action}=play(7)
  const both=()=>{jump(0);jump(1)}
  both();run(248);both();run(70)
  assert.deepEqual(t.combo,{current:2,best:2})
  action('pause');run(200);action('resume')
  assert.equal(t.combo.current,2)
  run(338)
  assert.equal(t.falls,1)
  assert.deepEqual(t.combo,{current:0,best:2})
  both();run(64)
  assert.equal(t.combo.current,1)
  action('return')
  assert.deepEqual(t.combo,{current:0,best:2})
  assert.equal(t.skip.score,3)
})

test('replaying a delayed guest jump never counts a settled sweep twice',()=>{
  const {t,jump}=play(7),host=new ArcadeHost()
  const msg={id:t.id,kind:'control',serial:1,at:380,key:'jump',on:true}
  jump(0)
  for(let n=0;n<72;n++){
    const now=n*STEP*1000
    if(n===59||n===63)assert.ok(host.input(t,1,msg,now))
    host.record(t,now,STEP)
    tickTrail(t,STEP)
  }
  assert.equal(t.skip.score,1)
  assert.deepEqual(host.snapshot({trip:t},600).trip.combo,{current:1,best:1})
})

test('snapshots accept older runs, reject invalid streaks and never predict into a missing counter',()=>{
  for(const level of levels.keys()){
    const {t,jump,run}=play(level)
    for(const [current,best] of [[-1,1],[1,0],[.5,1],[2,2.5],[0,8]])
      assert.ok(!validTrail({...t,combo:{current,best}}))
    delete t.combo
    jump(0);jump(1);run(100)
    assert.equal(t.combo,undefined)
  }
})
