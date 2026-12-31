import test from 'node:test'
import assert from 'node:assert/strict'
import {makeGame,saveData,tick,command} from '../public/game.js'
import {validState} from '../public/validate.js'
import {levels,STEP,platforms,unlocked} from '../public/trail.js'

// Replay with the same actions the keyboard sends. No warps or writing to player state.
function game(level){
  const s=makeGame()
  command(s,0,{kind:'adventure',level})
  const t=s.trip, [a,b]=t.duo
  function advance(seconds){
    for(let j=0;j<Math.round(seconds/STEP);j++)tick(s,STEP)
    assert.ok(validState(s),'invalid snapshot')
  }
  const press=(i,key,on)=>command(s,i,{kind:'control',id:t.id,key,on})
  const tap=(i,key)=>{press(i,key,true);press(i,key,false)}
  const wait=(fn,limit=5)=>{
    for(let n=0;n<limit/STEP;n++){if(fn())return;tick(s,STEP)}
    assert.fail('timed out '+JSON.stringify(t))
  }
  const go=(i,x)=>{
    const p=t.duo[i],dir=x>p.x?1:-1,k=dir===1?'r':'l'
    press(i,k,true)
    wait(()=>dir*(x-p.x)<15)
    press(i,k,false)
    advance(.13)
  }
  const jump=i=>tap(i,'jump')
  const dash=()=>tap(1,'use')
  const twice=()=>{jump(0);advance(.32);jump(0)}
  const park=()=>{
    advance(.56)
    assert.equal(t.phase,'won',JSON.stringify(t))
    assert.ok(unlocked(t))
    assert.equal(t.stars,3,'both dogs should be able to finish without a fall under par')
  }
  return {s,t,a,b,advance,press,tap,wait,go,jump,dash,twice,park}
}

test('bridge stays closed without a partner, wrong dog cannot open it, falls recover individually',()=>{
  const {a,b,t,go,advance,press,jump,dash}=game(0)
  go(1,286)
  assert.equal(t.advance,0)
  press(1,'r',true);advance(.16);jump(1);advance(.22);dash();advance(1)
  assert.equal(t.falls,1)
  assert.equal(a.x,76);assert.ok(b.x<351)
  go(0,286);advance(.7)
  assert.equal(t.advance,1)
  go(0,143);advance(.7)
  assert.equal(t.advance,0)
})

test('1. One dog holds the bridge, the other secures it, both collect and finish',()=>{
  const {t,s,a,go,advance,jump,twice,park}=game(0)
  go(0,286);advance(.72)
  go(1,872)
  jump(1);advance(.63)
  assert(t.latched&&t.keys[1])
  twice();go(0,471);advance(.22)
  assert.equal(a.stand,2)
  go(0,1050)
  advance(.55)
  assert.equal(t.phase,'running')
  go(1,1131)
  park()
  assert.equal(t.stars,3)
  const saved=makeGame(saveData(s))
  assert.equal(saved.trip,null)
  assert.equal(saved.records[0].stars,3)
  assert.equal(s.coins,145)
  advance(.55)
  assert.equal(s.coins,145)
})
test('2. Board a lift, trigger from the high ledge, smash through planks, open the low trail',()=>{
  const {t,a,b,go,twice,advance,dash,park,jump}=game(1)
  go(1,552)
  go(0,264)
  twice();go(0,308);advance(1.55)
  assert(t.lit&&a.stand===2)
  assert.equal(b.y,272)
  jump(1);go(1,788);advance(.25)
  dash();advance(.22)
  go(1,963);advance(.85)
  assert(t.latched&&t.broken)
  go(0,1050);go(1,1130);park()
})
test('3. A crouching partner launches the other up the orchard, then they board the ferry',()=>{
  const {t,s,b,go,advance,jump,press,dash,wait,twice,park}=game(2)
  go(0,225);go(1,281)
  press(0,'down',true);jump(1);go(1,396);advance(.68)
  assert(t.boosted&&b.stand===2)
  press(0,'down',false)
  dash();advance(.2)
  go(1,563)
  wait(()=>t.latched)
  go(0,404)
  wait(()=>platforms(t).at(-1)[0]<490)
  jump(0);go(0,536);advance(.49)
  wait(()=>t.duo[0].x>636)
  twice();go(0,745);advance(.75)
  assert(t.keys[0],JSON.stringify(t))
  go(0,790);jump(0);go(0,1050)
  go(1,718);advance(.4)
  go(1,789);jump(1);advance(.06);dash();advance(.2);go(1,1125);park()
  assert(s.done.includes('cook'))
})
test('4. Pass the parcel up, then use two different routes',()=>{
  const {t,s,go,advance,twice,dash,park}=game(3)
  go(1,326);go(0,315);twice();go(0,425);advance(.34)
  assert.equal(t.parcel,1);assert(!t.lit)
  dash();advance(.8);assert.equal(t.parcel,0)
  go(1,640);dash();advance(.21);go(1,955)
  assert(t.latched)
  twice();go(0,697);advance(.34)
  assert(t.keys[0],JSON.stringify(t))
  go(0,1050);go(1,1133);park()
  assert(s.done.includes('work'))
})
test('5. Swap the spring and passenger, time the swinging hazard and meet by the cabin',()=>{
  const {t,s,b,go,press,jump,advance,wait,dash,twice,park}=game(4)
  go(0,226)
  press(1,'down',true);jump(0);go(0,300);advance(.5)
  assert(t.boosted&&!t.lit)
  press(1,'down',false)
  go(1,437)
  go(0,389)
  press(1,'down',true)
  wait(()=>b.x>761)
  press(1,'down',false)
  jump(1);advance(.11);dash();advance(.22)
  go(1,993);advance(.44)
  assert(t.broken&&t.keys[1])
  go(1,948);jump(1);advance(.66);assert(t.latched)
  go(0,451);jump(0);go(0,627);advance(.42)
  assert(t.keys[0],JSON.stringify(t))
  go(0,679);press(0,'r',true);jump(0);advance(.3);jump(0)
  go(0,1050);advance(.45)
  go(1,1142);park()
  assert(s.done.includes('play'))
})


test('6. Both dogs consent to the lift, one holds the pink switch while the other crosses',()=>{
  const {t,a,b,go,advance,twice,dash,park,press,jump}=game(5)
  go(0,281);twice();go(0,384);advance(.37)
  assert.equal(a.stand,2)
  press(0,'use',true);advance(.57)
  assert.equal(b.stand,0);assert.equal(t.hook,null)
  press(1,'down',true);advance(.19)
  assert.ok(t.hook);assert.ok(b.y<480)
  press(0,'use',false);press(1,'down',false);advance(.42)
  assert.equal(b.stand,2);assert(t.linked)
  go(0,455);advance(.7)
  go(1,694);dash();advance(.2);go(1,903)
  assert(t.broken&&t.latched&&t.keys[1])
  twice();go(0,646);advance(.5)
  assert(t.keys[0])
  go(0,1057);go(1,1134);park()
  assert.equal(t.stars,3)
})
test('pause freezes physics, checkpoints are individual and old inputs never affect a retry',()=>{
  const {t,s,a,b,go,advance,twice,press,jump}=game(1)
  go(0,262);twice();advance(.8)
  assert.equal(a.stand,2)
  press(0,'down',true);jump(0);advance(.54);press(0,'down',false)
  assert.equal(a.stand,0)
  go(1,300)
  const cmd=(value,i=0)=>command(s,i,{kind:'trail',id:t.id,value})
  press(0,'r',true)
  cmd('pause');const before=JSON.stringify(t);advance(.5)
  assert.equal(JSON.stringify(t),before)
  cmd('return');advance(.5)
  assert.equal(t.falls,1)
  assert.equal(a.x,levels[1].start[0]);assert(b.x>275)
  cmd('reset')
  press(1,'r',true);advance(.4)
  assert(!s.trip.started);assert.equal(s.trip.falls,0)
  assert.equal(s.trip.duo[1].x,levels[1].start[1])
})


test('early double jump taps keep enough lift, while a held jump alone stays below the high ledge',()=>{
  for(const delay of [0,.04,.1,.2,.31]){
    const {a,go,jump,advance}=game(1)
    go(0,300);jump(0);advance(delay);jump(0);advance(1.05)
    assert.equal(a.stand,2,'delay '+delay)
  }
  const {a,go,press,advance}=game(1)
  go(0,300);press(0,'jump',true);advance(1.2)
  assert.equal(a.stand,0)
})

test('a town visit preserves only the current page’s unfinished run and retires stale controls',()=>{
  for(const level of [0,6,7]){
    const {s,t,press,advance}=game(level)
    const move={kind:'control',id:t.id,key:'r',on:true}
    press(0,'r',true);advance(.18)
    const before=t.duo.map(p=>[p.x,p.y]),time=t.time
    command(s,0,{kind:'trail',id:t.id,value:'home'})
    advance(2)
    assert.equal(s.resumeLevel,level)
    assert.equal(s.trip,null)
    const saved=saveData(s)
    assert.ok(!('resumeLevel' in saved))
    const reloaded=makeGame(saved)
    command(reloaded,0,{kind:'adventure',level})
    assert.equal(reloaded.trip.time,0)
    command(s,1,{kind:'adventure',level})
    advance(1)
    assert.equal(s.trip.phase,'paused')
    assert.equal(s.trip.time,time)
    assert.deepEqual(s.trip.duo.map(p=>[p.x,p.y]),before)
    command(s,0,{kind:'trail',id:s.trip.id,value:'resume'})
    command(s,1,move)
    assert.ok(s.trip.duo.every(p=>!p.held.r))
    command(s,1,{...move,id:s.trip.id})
    assert.ok(s.trip.duo[1].held.r)
  }
})
