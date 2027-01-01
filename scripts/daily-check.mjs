// Touch controls on a fixed clock, then two fresh clients connected by a real room.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium,devices,webkit} from 'playwright-core'
import {createGameServer} from '../server.mjs'
import {order,recipe,targetBand} from '../public/game.js'

const engine=process.env.MIXED_WEBKIT==='1'?webkit:chromium
const browser=await engine.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:
  engine===webkit?{}:{channel:process.env.BROWSER_CHANNEL||'msedge'})
const server=createGameServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/?home'
const errors=[]
const button=(p,id)=>p.locator('[data-do="'+id+'"]:visible').last()
const shot=async(p,id)=>{
  if(process.env.DAILY_SHOTS)await p.screenshot({path:process.env.DAILY_SHOTS+'-'+id+'.png',animations:'disabled'})
}
async function open(profile,viewport){
  const page=await browser.newPage({...devices[profile],deviceScaleFactor:1,...(viewport?{viewport}:{})})
  page.setDefaultTimeout(14000)
  page.on('pageerror',e=>errors.push(e.message))
  return page
}
async function kitchen(){
  const p=await open('iPhone 13',{width:320,height:568})
  await p.clock.install({time:new Date('2027-01-01T08:00:00Z')})
  await p.clock.pauseAt(new Date('2027-01-01T08:00:01Z'))
  const run=ms=>p.clock.runFor(ms)
  await p.goto(url)
  await run(96)
  await button(p,'toggle').tap()
  await run(112)
  await shot(p,'list')
  await button(p,'start:daily').tap()
  await run(1700)
  await shot(p,'cook')
  assert.ok(await p.locator('.bar em').isVisible())
  async function meal(fail){
    for(let step=0;step<3;step++){
      if(fail&&step<2){
        await button(p,'pick:0:'+(step?'milk':'tomato')).tap()
        await run(32)
        assert.ok(await p.locator('.daily-progress.miss').isVisible())
      }
      await button(p,'pick:0:'+recipe({day:1})[step+1]).tap()
      await run(targetBand(step)*1000)
      await button(p,'pick:1:heat').tap()
      await run(80)
    }
  }
  await meal(true)
  await shot(p,'retry')
  assert.equal(await p.locator('#coins').textContent(),'140')
  await button(p,'pick:0:retry').tap()
  await run(1700)
  await meal(false)
  await shot(p,'reward')
  assert.equal(await p.locator('#coins').textContent(),'165')
  assert.ok(await p.locator('.reward .daily-progress.success').isVisible())
  await p.reload()
  await run(160)
  await button(p,'toggle').tap()
  await run(80)
  assert.ok(await button(p,'start:daily').isDisabled())
  await button(p,'toggle').tap()
  await button(p,'diary').tap()
  assert.equal(await p.locator('.history small').innerText(),'金勺搭档')
  await shot(p,'stamp')
  await p.close()
  console.log(engine.name(),'OK compact kitchen, missed ingredients, retry and saved bonus')
}

async function paired(){
  const a=await open('Desktop Safari'),b=await open('iPhone 13')
  const both=fn=>Promise.all([a,b].map(fn))
  const seen=q=>both(p=>p.waitForSelector(q))
  const phase=name=>seen('#game[data-phase="'+name+'"]')
  const click=(p,id)=>button(p,id).click()
  await both(p=>p.goto(url))
  await phase('free')
  await click(a,'room')
  await click(a,'create')
  await click(b,'room')
  await b.locator('#join input').fill(await a.locator('.code').textContent())
  await b.locator('#join button').tap()
  await seen('.connect.paired')
  async function tomorrow(){
    await click(a,'sleep')
    await click(a,'start:sleep')
    await phase('sleeping')
    await phase('free')
    await click(b,'toggle')
    await button(b,'start:daily').tap()
  }
  async function verify(coins){
    await phase('reward')
    await seen('.reward .daily-progress.success')
    for(const p of [a,b])assert.equal(await p.locator('#coins').textContent(),String(coins))
    await click(b,'quit')
    await phase('free')
  }
  await tomorrow()
  await phase('sort')
  await shot(b,'work')
  await seen('.daily-progress b')
  assert.equal(await button(b,'pick:0:'+order(2,0)[0]).isEnabled(),false)
  assert.equal(await button(a,'pick:1:'+order(2,0)[1]).isEnabled(),false)
  for(let n=0;n<4;n++){
    await phase('sort')
    const [seal,addr]=order(2,n)
    await click(a,'pick:0:'+seal)
    if(n<3)await seen('.mail-timer')
    await button(b,'pick:1:'+addr).tap()
    if(n<3)await both(p=>p.waitForFunction(n=>document.querySelector('.daily-progress b')?.innerText===(n+1)+' / 3',n))
  }
  await verify(195)
  await click(a,'map')
  await click(a,'scene:home')
  await seen('[data-place="home"]')
  await tomorrow()
  await phase('serve')
  await shot(b,'play')
  for(let n=0;n<4;n++){
    await phase('serve')
    const [sender,receiver]=n%2?[b,a]:[a,b]
    await click(sender,'pick:'+n%2+':disc')
    const ready=receiver.locator('.catch.ready:enabled')
    if(receiver===b)await ready.tap()
    else {await ready.waitFor();await receiver.keyboard.press('Enter')}
    if(n<3)await both(p=>p.waitForFunction(n=>document.querySelector('.flight-score b')?.innerText===(n+1)+' / 4',n))
  }
  await verify(240)
  assert.equal(await b.evaluate(()=>JSON.parse(localStorage.getItem('paw-days-v1'))?.dailyDone??false),false)
  console.log(engine.name(),'OK host and guest completed the next two challenges with shared bonuses')
}
try{
  await kitchen()
  await paired()
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.shutdown()
}
