import { test } from 'node:test'
import assert from 'node:assert/strict'
import {command, makeGame, saveData, tick, clock, recipe, targetBand, ingredients, order, flightTime} from '../public/game.js'
import {validState} from '../public/validate.js'
import {lanAddresses} from '../server.mjs'

function setup(game=makeGame()){
  const send=(id,kind,value,extra={})=>{
    command(game,id,{kind,value,step:game.act?.step,id:game.act?.id,...extra})
    assert.ok(validState(game))
  }
  const run=(seconds=3)=>{for(let i=0;i<seconds*60;i++)tick(game,1/60)}
  const enter=name=>{send(0,'start',name);run()}
  const sleep=()=>{
    send(0,'scene','home')
    enter('sleep')
    run(3)
  }
  return {game,send,run,enter,sleep}
}

test('both dogs move independently, stop at the scene bounds, and switch views',()=>{
  const {game:s,send,run}=setup()
  send(0,'dir',null,{x:0,y:-1})
  send(1,'dir',null,{x:1,y:0})
  run(.2)
  assert.equal(s.players[0].view,'back')
  assert.equal(s.players[1].view,'side')
  run()
  assert.equal(s.players[0].y,54)
  assert(s.players[1].x<94)
  send(0,'walk',null,{x:-300,y:1000})
  send(1,'walk',null,{x:44,y:70})
  run()
  assert(s.players[0].x>20)
  assert.equal(s.players[1].walk,false)
  assert.equal(s.players[1].x,44)
  assert.equal(s.players[1].y,70)
})

test('the two roles must cooperate and old inputs cannot finish another round',()=>{
  const {game:s,send,enter}=setup()
  enter('cook')
  send(1,'pick',recipe(s)[1])
  assert.equal(s.act.phase,'choose')
  send(0,'pick',recipe(s)[1])
  tick(s,targetBand(0))
  send(0,'pick')
  assert.equal(s.act.phase,'heat')
  send(1,'pick')
  send(0,'pick',recipe(s)[2],{step:0})
  assert.equal(s.act.step,1)
  assert.equal(s.act.phase,'choose')
  send(1,'quit')
  assert.equal(s.done.length,0)
  enter('work')
  send(0,'pick',order(1,0)[0])
  send(0,'pick',order(1,0)[1])
  assert.deepEqual(s.act.ready,[true,false])
})

test('missed frisbees can be retried without skipping the catch or losing previous points',()=>{
  const {game:s,send,enter}=setup()
  enter('play')
  send(0,'pick')
  send(1,'pick')
  assert.equal(s.act.step,0)
  tick(s,flightTime(0)*.9)
  send(1,'pick')
  send(1,'pick')
  tick(s,flightTime(1)*1.2)
  assert.equal(s.act.phase,'serve')
  assert.equal(s.act.step,1)
  assert.equal(s.coins,120)
  assert.equal(clock(s),'08:00')
})

test('farm needs opposite roles, stores overnight, yields once and enhances the next meal',()=>{
  const {game:s,send,sleep}=setup()
  send(0,'farm','carrot',{index:0})
  assert.equal(s.plots[0],null)
  send(0,'scene','garden')
  send(0,'farm','carrot',{index:0})
  send(1,'farm','tomato',{index:1})
  send(0,'farm','water',{index:0})
  send(1,'farm','water',{index:0})
  send(0,'farm','pick',{index:0})
  assert.equal(s.plots[0].stage,'watered')
  sleep()
  assert.equal(s.day,2)
  const restored=setup(makeGame(saveData(s)))
  const x=restored.game
  assert.equal(x.plots[1].stage,'seed')
  assert.equal(x.plots[0].stage,'ripe')
  restored.send(1,'scene','garden')
  restored.send(1,'farm','pick',{index:0})
  restored.send(1,'farm','pick',{index:0})
  assert.equal(x.coins,135)
  assert.equal(x.harvest,1)
  restored.enter('cook')
  for(let j=0;j<3;j++){
    restored.send(0,'pick',recipe(x)[j+1])
    tick(x,targetBand(j))
    restored.send(1,'pick')
  }
  assert.equal(x.hearts,4)
  assert.equal(x.harvest,0)
  assert.equal(x.bag[1],1)
  restored.send(0,'quit')
  restored.send(1,'eat',1)
  restored.send(1,'eat',1)
  assert.equal(x.hearts,5)
  assert.equal(x.bag[1],0)
  assert.deepEqual(x.photos,['cook'])
})

test('daily hugs, journal history, shared wardrobe, and all future recipes remain playable',()=>{
  const {game:s,send,sleep,enter,run}=setup()
  send(0,'dress','hat')
  send(1,'dress','hat')
  assert.equal(s.coins,40)
  send(1,'dress','bow')
  assert.deepEqual(s.wear,['hat','hat'])
  send(1,'start','sleep')
  assert.equal(s.act,null)
  for(let day=1;day<=22;day++){
    for(let j=0;j<3;j++){
      const choices=ingredients(s,j)
      assert.equal(new Set(choices).size,3)
      assert(choices.includes(recipe(s)[j+1]))
    }
    for(let i=0;i<2;i++){enter('hug');run(3)}
    assert.equal(s.hearts,day)
    sleep()
    assert.equal(s.day,day+1)
    assert.equal(s.diary[0].day,day)
    assert.equal(s.diary.length,Math.min(day,14))
    assert.equal(clock(s),'08:00')
  }
})

test('corrupted data and invalid guest garden actions stay out of state',()=>{
  const state=makeGame({v:1,day:-8,coins:false,owned:['constructor'],scene:['park'],plots:[{},1,{stage:'ripe',crop:'bad',sower:0}]})
  assert.ok(validState(state))
  const {send}=setup(state)
  send(1,'scene','garden')
  for(const index of [null,'0',-1,6,1.5])send(1,'farm','carrot',{index})
  send(1,'farm','constructor',{index:0})
  assert.deepEqual(state.plots,[null,null,null])
  state.plots[1]={crop:'carrot',sower:'0',stage:'watered'}
  assert.equal(validState(state),false)
})

test('LAN invitations avoid virtual adapters and public network addresses',()=>{
  const net=address=>({family:'IPv4',address,internal:false})
  assert.deepEqual(lanAddresses({
    'vEthernet (WSL)':[net('172.17.1.2')],wired:[net('198.18.0.1')],
    wlan:[net('172.19.20.7'),net('192.168.1.4'),net('172.32.4.1')]
  }),['172.19.20.7','192.168.1.4'])
})
