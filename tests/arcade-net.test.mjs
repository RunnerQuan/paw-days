import test from 'node:test'
import assert from 'node:assert/strict'
import {ArcadeGuest,ArcadeHost} from '../public/arcade-net.js'
import {createTrail,driveTrail,tickTrail} from '../public/trail.js'

const control=(key,on,at,serial)=>({id:1,kind:'control',key,on,at,serial})
function run(level,hz){
  const net=new ArcadeHost(),t=createTrail(level,1)
  t.started=true
  let frame=0
  const now=()=>frame*1000/hz
  function input(i,m){
    if(!net.input(t,i,m,now())&&m.id===t.id)driveTrail(t,i,m)
  }
  function advance(end){
    for(;frame<end;frame++){
      net.record(t,now(),1/hz)
      tickTrail(t,1/hz)
    }
  }
  return {net,t,input,advance}
}

test('ordered packet bursts preserve the duration of a move and the other seat’s inputs',()=>{
  for(const hz of [30,60,90,120])for(const level of [6,7]){
    const play=lag=>{
      const {input,advance,t}=run(level,hz)
      const press=control('l',true,100,1),release=control('l',false,1000/6,2)
      advance(hz/10)
      if(!lag)input(1,press)
      advance(hz/10+1)
      input(0,control('jump',true))
      advance(hz/6)
      if(!lag)input(1,release)
      advance(hz/5)
      if(lag){input(1,press);input(1,release);input(1,press)}
      advance(hz/3)
      return t
    }
    assert.deepEqual(play(true),play(false),'level '+(level+1)+' at '+hz+' Hz')
  }
})

test('a late timestamp cannot revise a judged sweep or a header, or rewind beyond 150 ms',()=>{
  const rope=run(7,60)
  rope.advance(7)
  rope.input(0,control('jump',true))
  rope.advance(32)
  rope.input(1,control('jump',true,420,1))
  assert.equal(rope.t.falls,1)
  assert.equal(rope.t.skip.score,0)
  assert.deepEqual(rope.t.keys,[true,false])
  const ball=run(6,60)
  Object.assign(ball.t.rally,{x:270,y:434,vy:240})
  ball.advance(3)
  ball.input(1,control('l',true,0,1))
  assert.equal(ball.t.rally.last,0)
  assert.deepEqual(ball.t.keys,[true,false])
  const capped=run(6,60)
  capped.advance(15)
  capped.input(1,control('l',true,0,1))
  assert.ok(840-capped.t.duo[1].x<=300*.15)
})

test('offset accounts for host wait, guest prediction mutates neither snapshot nor rewards',()=>{
  const g=new ArcadeGuest(),t=createTrail(7,1)
  t.started=true
  t.skip.phase=.49
  const saved=structuredClone(t)
  g.receive(t,{stamp:50,ack:0},5000,()=>true)
  g.receive(t,{stamp:190,ack:0,start:5000,received:150},5140,()=>true)
  assert.equal(g.age(5140,0),.05)
  g.send(t,control('jump',true),5140,()=>true)
  assert.equal(g.body(t,5160,.07).stand,-1)
  assert.deepEqual(t,saved)
  g.receive(t,{stamp:220,ack:1},5170,()=>true)
  assert.equal(g.pending.length,0)
})

test('the guest needle estimates tap arrival without sending a client-selected score or time',()=>{
  const g=new ArcadeGuest(),host=new ArcadeHost(),act={type:'cook',phase:'heat',id:3}
  const send=m=>host.input(null,1,m,180)
  const read=(stamp,now)=>g.receive(null,host.snapshot({trip:null,act},stamp).sync,now,send,act)
  read(20,5000)
  assert.equal(g.stoveAge(5030,.03),.03)
  read(230,5210) // two 80ms legs and 50ms waiting for a snapshot
  assert.equal(g.stoveAge(5240,.03),.19)
  const pick={kind:'pick',value:'heat',step:0,id:3}
  g.send(null,pick,5240,m=>assert.deepEqual(m,pick))
  assert.ok(Math.abs(g.stoveAge(6000,.13)-.23)<1e-9)
  g.receive(null,null,6040,send)
  assert.equal(g.stoveAge(6050,.01),.01)
})
