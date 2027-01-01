import test from 'node:test'
import assert from 'node:assert/strict'
import {command,dailyBonus,dailyTask,flightTime,makeGame,mailWindow,order,recipe,saveData,targetBand,tick} from '../public/game.js'
import {validState} from '../public/validate.js'

function day(n,data={}){
  const s=makeGame({v:1,day:n,...data})
  const check=()=>assert.ok(validState(JSON.parse(JSON.stringify(s))))
  const run=dt=>{tick(s,dt);check()}
  const send=(i,kind,value)=>{command(s,i,{kind,value,step:s.act?.step,id:s.act?.id});check()}
  const pick=(i,key)=>send(i,'pick',key)
  const start=(kind='daily')=>{send(0,'start',kind);run(5)}
  const serve=()=>{
    const step=s.act.step,owner=step%2
    pick(owner,'disc')
    run(.9*flightTime(step))
    pick(1-owner,'disc')
  }
  const mail=(delay,first=0)=>{
    const keys=order(s.day,s.act.step)
    pick(first,keys[first]);run(delay);pick(1-first,keys[1-first]);run(.5)
  }
  const cook=(offset=0)=>{
    const step=s.act.step
    pick(0,recipe(s)[step+1]);run(targetBand(step)+offset);pick(1,'heat')
  }
  return {s,run,send,pick,start,serve,mail,cook}
}

test('first-try ingredients and gold heat count separately from ordinary breakfast',()=>{
  const {s,start,pick,cook,send,run}=day(1)
  start()
  pick(0,'egg')
  cook()
  assert.equal(s.act.daily.score,0)
  cook(.14)
  assert.equal(s.act.daily.score,0)
  cook()
  assert.equal(s.act.phase,'reward')
  assert.equal(s.coins,140)
  assert.equal(s.bag[0],1)
  assert.equal(s.dailyDone,false)
  pick(1,'retry');run(5)
  cook();cook();cook(.13)
  assert.equal(s.dailyDone,true)
  assert.equal(s.coins,140+10+dailyBonus)
  const restored=makeGame(saveData(s))
  command(restored,0,{kind:'start',value:'daily'})
  assert.equal(restored.act,null)
  assert.equal(restored.coins,s.coins)
  pick(1,'retry')
  assert.equal(s.act.phase,'reward')
  send(1,'quit')
  start('sleep');run(3)
  assert.equal(s.dailyDone,false)
  assert.equal(makeGame(saveData(s)).diary[0].dailyDone,true)
  start()
  assert.equal(s.act.type,'work')
})

test('the mail window starts at the first dog’s stamp in either order; late mail is delivered',()=>{
  const {s,run,start,mail}=day(2)
  start()
  run(6)
  mail(mailWindow+.01,1)
  assert.equal(s.act.daily.score,0)
  mail(mailWindow,1);mail(.6);mail(.3,1)
  assert.equal(s.letters,1)
  assert.equal(s.coins,180+dailyBonus)
  assert.equal(s.dailyDone,true)
})

test('an early catch or a dropped disc breaks the chain, not the ordinary score',()=>{
  const {s,start,pick,run,serve}=day(3)
  start()
  serve()
  pick(1,'disc')
  run(.2);pick(0,'disc')
  assert.equal(s.act.daily.score,0)
  assert.equal(s.act.step,1)
  run(flightTime(1)*1.2)
  serve();serve()
  assert.equal(s.act.daily.score,2)
  pick(1,'disc');run(flightTime(3)*1.2)
  assert.equal(s.act.daily.score,0)
  serve()
  assert.equal(s.catches,4)
  assert.equal(s.coins,150)
  assert.equal(s.dailyDone,false)
  pick(1,'retry');run(4)
  serve();serve();serve()
  assert.equal(s.dailyDone,false)
  pick(1,'disc');run(flightTime(3)*1.2)
  serve()
  assert.equal(s.coins,160+dailyBonus)
  assert.equal(s.dailyDone,true)
})

test('hard days, quit before settlement, old saves and malformed challenge packets',()=>{
  assert.deepEqual([1,2,3,4,5,6,7].map(n=>dailyTask(n).target),[2,3,3,3,4,4,2])
  const {s,start,send,cook}=day(4)
  start();cook();cook()
  assert.equal(s.act.daily.score,2)
  const old=makeGame(saveData(s))
  assert.equal(old.act,null)
  assert.equal(old.dailyDone,false)
  delete old.dailyDone
  assert.ok(validState(old))
  assert.ok(!validState({...old,dailyDone:'true'}))
  assert.ok(!validState({...old,dailyDone:true}))
  const malformed={...old,diary:[{day:2,count:2,hugged:true,dailyDone:'yes'}]}
  assert.ok(!validState(malformed))
  assert.deepEqual(makeGame(saveData(malformed)).diary,[{day:2,count:2,hugged:true,dailyDone:false}])
  for(const daily of [null,{score:3,slip:false},{score:1.1,slip:false},{score:1,slip:1}]){
    assert.ok(!validState({...s,act:{...s.act,daily}}))
  }
  send(1,'quit')
  assert.equal(s.coins,120)
  start('cook');cook();cook();cook()
  assert.equal(s.dailyDone,false)
  assert.equal(s.coins,140)
  send(0,'quit')
  start()
  cook();cook();cook(.14)
  assert.equal(s.dailyDone,false)
  assert.equal(s.coins,150)
})

test('old saves with a full checklist can earn each challenge once, including harder days',()=>{
  for(let n=1;n<=6;n++){
    const {s,start,send,cook,serve,mail}=day(n,{done:['cook','work','play']})
    const {type}=dailyTask(n)
    const complete=()=>{
      if(type==='cook')for(let i=0;i<3;i++)cook()
      if(type==='work')for(let i=0;i<4;i++)mail(.2,i%2)
      if(type==='play')for(let i=0;i<4;i++)serve()
    }
    start();complete()
    assert.equal(s.dailyDone,true)
    assert.equal(s.coins,130+dailyBonus)
    send(0,'quit')
    start(type);complete()
    assert.equal(s.coins,140+dailyBonus)
    assert.equal(makeGame(saveData(s)).dailyDone,true)
  }
})
