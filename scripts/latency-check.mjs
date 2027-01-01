// Two isolated clients, real room and WebSockets. Advance both at 60 Hz.
// Delay delivery (in ticks) rather than sleeping between input events.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import {createGameServer} from '../server.mjs'

function wire(offset){
  let frame=0, raf=[], queue=[], profile=[1], index=0, cutoff=0
  const ms=1000/60+1e-6
  performance.now=()=>offset+frame*ms
  window.requestAnimationFrame=fn=>raf.push(fn)
  window.WebSocket=class extends WebSocket{
    constructor(url){
      super(url)
      window.link=this
      this.addEventListener('message',e=>{
        const m=JSON.parse(e.data)
        if(!e.isTrusted||!['state','input'].includes(m.type))return
        e.stopImmediatePropagation()
        const {sent,...payload}=m.data
        const due=Math.max(cutoff,sent+profile[index++%profile.length])
        if(m.type==='input'&&payload.kind==='control'&&frame>=due)throw Error('Missed the delivery frame')
        m.data=payload
        cutoff=due
        queue.push({due,deliver:()=>{
          if(m.type==='state')window.remote=m.data.trip
          this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(m)}))
        }})
      })
      this.addEventListener('close',()=>{queue=[];cutoff=0})
    }
    send(data){
      const m=JSON.parse(data)
      if(m.type==='state')window.remote=m.data.trip
      if(['state','input'].includes(m.type))m.data.sent=frame
      super.send(JSON.stringify(m))
    }
  }
  window.step=({keys,delays})=>{
    if(delays){profile=delays;index=0}
    frame++
    while(queue[0]?.due<=frame)queue.shift().deliver()
    for(const [code,on] of keys)document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
    for(const cb of raf.splice(0))cb(performance.now())
  }
}
const server=createGameServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/'
const errors=[]
let browser
try{
  browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:process.env.BROWSER_CHANNEL||'msedge'})
  const pages=await Promise.all([0,1].map(async i=>{
    const p=await browser.newPage({viewport:{width:1100,height:640}})
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(wire,1000+37000*i)
    await p.goto(url+'?trail=8')
    return p
  }))
  const [host,guest]=pages
  const both=fn=>Promise.all(pages.map(fn))
  const click=(p,k)=>p.evaluate(k=>document.querySelector('[data-do="'+k+'"]').click(),k)
  const tap=code=>[[code,true],[code,false]]
  async function run(frames,events=()=>[],profiles){
    for(let n=0;n<frames;n++){
      // Pace the real relay below its 35 state messages/s limit.
      await Promise.all([sleep(15),...pages.map((p,i)=>p.evaluate(args=>window.step(args),{
        keys:events(n,i)||[],delays:n===0?profiles?.[i]:null
      }))])
    }
  }
  const read=()=>both(p=>p.evaluate(()=>{
    const t=window.remote
    const score=+document.querySelector('.run-score b').textContent
    const lit=document.querySelectorAll(t.skip?'.skip-shell[fill*="shell-gold"]':'.rally-spent').length
    const keys=Array.from(document.querySelectorAll('.player-pin'),el=>el.classList.contains('got'))
    const chain=document.querySelector('.chain')
    return {score,lit,falls:t.falls,keys,combo:+chain.dataset.count,best:t.combo?.best,
      mask:t.rally?.mask,phase:document.querySelector('#trail').dataset.phase,
      held:t.duo.some(p=>Object.values(p.held).some(Boolean)),time:t.time}
  }))
  const pair=async (label,expected)=>{
    const states=await read()
    console.log(label,JSON.stringify(states))
    for(const s of states)assert.equal(s.score,s.lit,label+' artwork')
    for(const s of states)for(const [k,v] of Object.entries(expected))assert.deepEqual(s[k],v,label+' '+k)
  }
  // Pausing to join rotates the guest from id 1 to 2. Restart the host
  // once so its unstarted run also has id 2, but no shells.
  await click(host,'tr:reset')
  await run(35,(n,i)=>i&&n===0?[...tap('KeyW'),...tap('ArrowUp')]:[])
  assert.equal(await guest.locator('.skip-shell.full').count(),1)
  await click(host,'room');await click(host,'create')
  await host.waitForFunction(()=>document.querySelector('.code'),null,{polling:20})
  const code=await host.locator('.code').textContent()
  await click(guest,'room')
  await run(2)
  assert.equal(await guest.locator('.skip-shell[fill*="shell-gold"]').count(),1)
  await guest.evaluate(code=>{
    document.querySelector('#join input').value=code
    document.querySelector('#join').requestSubmit()
  },code)
  await run(22)
  await both(p=>p.locator('#trail.paired').waitFor({state:'attached',timeout:2000}))

  await pair('joining a different run with the same id',{score:0,falls:0})

  // First five beats have comfortable margins. The last one is only 100 ms early.
  const beat=(n,i,last=496)=>[0,124,227,322,407,last].includes(n)?tap(i?'ArrowUp':'KeyW'):[]
  const steady=[[5],[5]], jitter=[[2,6,4,3,5],[4,2,5,3,6]]
  await run(72,undefined,steady)
  await run(1,beat)
  const response=await both((p,i)=>p.evaluate(i=>document.querySelector('.runner.p'+i).classList.contains('air'),i))
  console.log('first frame airborne',response)
  await run(527,(n,i)=>beat(n+1,i))
  await pair('rope 83 ms each way',{score:6,falls:0,keys:[true,true],combo:6,best:6})
  assert.deepEqual(response,[true,true])
  await click(host,'tr:reset')
  await run(30,undefined,jitter)
  await run(530,(n,i)=>beat(n,i,493))
  await pair('rope 33–100 ms jitter',{score:6,falls:0})
  // Keep the jitter while finishing. Only the host may bank an award.
  const saves=()=>both(p=>p.evaluate(()=>localStorage.getItem('paw-days-v1')))
  const [before,personal]=await saves()
  await run(200,(n,i)=>n===0||n===(i?84:144)?[[i?'ArrowRight':'KeyD',n===0]]:[])
  await pair('shared finish',{phase:'won',score:6,falls:0,combo:6,best:6})
  for(const p of pages){
    assert.equal(await p.locator('.finish-pair>svg:not(.icon)').count(),2)
  }
  await click(guest,'cheer')
  await run(18)
  for(const p of pages)assert.ok(await p.locator('.cheer1').isVisible()&&!await p.locator('.cheer0').isVisible())
  await click(host,'cheer')
  await run(12)
  for(const p of pages)assert.equal(await p.locator('.finish-pair').getAttribute('data-cheers'),'3')
  const [after,isolated]=await saves()
  assert.equal(JSON.parse(after).coins,(JSON.parse(before)?.coins??120)+25)
  assert.equal(JSON.parse(after).memories[7].best,6)
  assert.equal(isolated,personal)
  await click(guest,'book:7')
  await run(4)
  await guest.locator('dialog.book a[href][download]').waitFor({state:'attached',timeout:5000})
  assert.equal(await host.locator('dialog[open]').count(),0)
  await click(guest,'close')
  await click(host,'tr:reset')
  await run(28)
  await run(53,(n,i)=>n===0&&!i||n===35&&i?tap(i?'ArrowUp':'KeyW'):[])
  await pair('late jump must miss',{score:0,falls:1,keys:[true,false]})

  // The guest's key-down arrives *after* the host has closed the room
  // panel and resumed. It must not move P2, even for a single physics step.
  await run(2,(n,i)=>!n&&i?[['ArrowRight',true]]:[],[[8],[3]])
  await click(host,'room')
  await run(1)
  await click(host,'close')
  await click(host,'tr:resume')
  await run(22)
  await pair('in-flight control retired at pause',{phase:'running',held:false})
  for(const p of pages)assert.equal(await p.locator('.runner.p1').getAttribute('data-x'),'690')
  await run(26,(n,i)=>i&&[0,3,11].includes(n)?[['ArrowRight',n===3]]:[])
  assert.ok(+await host.locator('.runner.p1').getAttribute('data-x')>690)
  await click(guest,'room')
  await run(19)
  await pair('guest opening a room pauses both screens',{phase:'paused',held:false})
  await click(guest,'close')
  await click(host,'tr:home')
  await run(14)
  await click(guest,'adventure')
  await run(19)
  await pair('guest returns from town to the same run',{phase:'paused',score:0,falls:1,held:false})

  async function interrupt(i){
    await pages[i].evaluate(()=>window.link.close(4000))
    await run(65)
    await both(p=>p.locator('#trail.paired').waitFor({state:'attached',timeout:2500}))
    await pair('resume seat '+i,{phase:'paused',held:false,falls:0})
    const [a,b]=await read()
    assert.equal(a.time,b.time)
    await run(10)
    assert.equal((await read())[0].time,a.time)
    await click(host,'tr:resume')
    await run(22)
    assert.ok((await read())[1].time>a.time)
  }
  await click(host,'tr:reset')
  await run(26)
  await run(17,(n,i)=>n===0?[[i?'ArrowLeft':'KeyD',true]]:[])
  await interrupt(1)

  await click(host,'tr:pause')
  await run(4)
  await click(host,'tr:level:6')
  await run(35,undefined,steady)
  // Keep the same volley and vary only the link. Check who contributed too.
  for(const spike of [false,true]){
    const trace=[[0,25,'KeyD'],[85,90,'KeyD'],[175,205,'KeyD']]
    await run(290,(n,i)=>{
      if(i)return n===270?[['ArrowLeft',true]]:[]
      return trace.flatMap(([a,b,k])=>n===a||n===b?[[k,n===a]]:[])
    },spike?[[3],[4,2,5,3]]:steady)
    await run(90,(n,i)=>i&&n===0?[['ArrowLeft',false]]:[],spike?[[8],[4,2,5,3]]:steady)
    await pair(spike?'rally release spike 50 → 133 ms':'rally 83 ms each way',
      {score:4,mask:81,falls:0,keys:[true,true]})
    await click(host,'tr:reset')
    await run(26)
  }
  await run(47,(n,i)=>n===0?[[i?'ArrowLeft':'KeyA',true]]:[])
  await interrupt(0)

  // Click at the actual visitor-side needle position, never at host time.
  const wallet=JSON.parse(after).coins
  await click(host,'tr:home')
  await run(22,undefined,steady)
  await click(host,'start:daily')
  await run(110)
  const aim=async food=>{
    await click(host,'pick:0:'+food)
    for(let frame=0;frame<90;frame++){
      await run(1)
      const shot=await guest.evaluate(()=>{
        const meter=document.querySelector('.bar em'),needle=document.querySelector('#needle')
        const diff=parseFloat(needle?.style.left)-parseFloat(meter?.style.left)
        if(!Number.isFinite(diff)||Math.abs(diff)>1.1)return
        document.querySelector('[data-do="pick:1:heat"]').click()
        return [needle.style.left,meter.style.left]
      })
      if(!shot)continue
      await run(18)
      const result=await both(p=>p.locator('.daily-progress b').textContent())
      console.log('kitchen',food,shot,result)
      return result
    }
    throw Error('Missed gold target '+food)
  }
  const hit=await aim('bread')
  assert.deepEqual(hit,['1 / 2','1 / 2'])
  await run(20,undefined,jitter)
  assert.deepEqual(await aim('tomato'),['2 / 2','2 / 2'])
  await aim('egg')
  for(const p of pages)assert.equal(await p.locator('#coins').textContent(),String(wallet+35))
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.shutdown()
}
