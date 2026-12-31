// End-to-end interactions driven entirely by keyboard, room UI and multi-touch.
import {chromium} from 'playwright-core'
import {createGameServer} from '../server.mjs'
import {strict as assert} from 'node:assert'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

const server=createGameServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url=process.env.GAME_URL||'http://127.0.0.1:'+server.address().port+'/'
const shots='.tmp/browser'
await mkdir(shots,{recursive:true})
const errors=[]
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
async function open(width,height,target=url,offline=false,touch=false){
  const p=await browser.newPage({viewport:{width,height},offline,hasTouch:touch})
  p.setDefaultTimeout(5400)
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  await p.goto(target)
  await p.waitForSelector('#trail[data-phase=running]')
  await p.waitForFunction(()=>document.querySelector('.sky').naturalWidth>500)
  return p
}
const click=(p,code)=>p.locator('[data-do="'+code+'"]:visible').last().click()
const screen=(p,phase)=>p.waitForSelector('#trail[data-phase="'+phase+'"]')
const shot=(p,name)=>p.screenshot({path:shots+'/'+name+'.png'})
const read=(p,i)=>p.locator('[data-runner="'+i+'"]').evaluate(el=>[+el.dataset.x,+el.dataset.y])
async function reach(p,i,x,dir=1){
  await p.waitForFunction(([i,x,d])=>d*(x-Number(document.querySelector('[data-runner="'+i+'"]').dataset.x))<=0,[i,x,dir])
}
async function go(p,i,x,dir=1){
  const key=i===0?(dir>0?'d':'a'):(dir>0?'ArrowRight':'ArrowLeft')
  await p.keyboard.down(key)
  await reach(p,i,x-dir*18,dir)
  await p.keyboard.up(key)
  await p.waitForTimeout(160)
}
async function bridge(a,b){
  await go(a,0,286)
  await b.waitForSelector('.plate0.on')
  await a.waitForFunction(()=>+document.querySelector('.reach').getAttribute('width')>415)
  await go(b,1,874)
  await b.keyboard.press('ArrowUp')
  await a.waitForSelector('.plate1.on')
  await a.waitForSelector('.t1.got')
  await shot(a,'bridge')
  await a.keyboard.press('w')
  await a.waitForTimeout(310)
  await a.keyboard.press('w')
  await go(a,0,476)
  await a.waitForSelector('.t0.got')
  await b.waitForSelector('.cleared')
  await shot(a,'unlocked')
  await go(a,0,1056)
  await a.waitForTimeout(600)
  await screen(a,'running')
  await go(b,1,1139)
  await Promise.all([screen(a,'won'),screen(b,'won')])
  assert.equal(await a.locator('.criteria .won-star').count(),3)
  await a.waitForTimeout(930)
  await shot(a,'together')
  await click(b,'tr:next')
  await a.waitForSelector('#trail[data-level="2"]')
  await b.waitForSelector('#trail[data-level="2"]')
  console.log('OK complete bridge using movement, two jump taps, both paws, both players and next stage')
}
let a,b
try{
  const file=pathToFileURL(resolve('dist/线条小狗的日常-同屏版.html')).href
  a=await open(1440,850,file+'?trail=1',true)
  await a.keyboard.down('d')
  await a.keyboard.down('ArrowRight')
  await reach(a,0,135)
  await a.keyboard.up('d')
  await a.keyboard.up('ArrowRight')
  assert((await read(a,1))[0]>200)
  await a.keyboard.press('Escape')
  await screen(a,'paused')
  const at=await read(a,1)
  await a.keyboard.press('Enter')
  await screen(a,'running')
  assert(Math.abs(at[0]-(await read(a,1))[0])<22)
  await a.keyboard.press('r')
  await a.waitForSelector('[data-runner="0"][data-x="76"]')
  await bridge(a,a)
  await click(a,'tr:home')
  await a.waitForSelector('#hud:not([hidden])')
  assert.equal(await a.locator('#coins').textContent(),'145')
  await click(a,'adventure')
  await screen(a,'running')
  await a.keyboard.press('Escape')
  await a.waitForSelector('.stages')
  assert.equal(await a.locator('.stages button:first-child .won-star').count(),3)
  // Input in the same turn as picking a stage must survive the first paint.
  await a.evaluate(()=>{
    document.querySelector('[data-do="tr:level:2"]').click()
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD',key:'d'}))
  })
  await reach(a,0,204)
  await a.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD',key:'d'})))
  await a.waitForTimeout(145)
  await a.keyboard.down('s')
  await a.keyboard.press('ArrowUp')
  await go(a,1,370)
  await a.keyboard.up('s')
  await a.waitForSelector('[data-runner="1"][data-y="313"]')
  await a.keyboard.press('Enter')
  await a.waitForSelector('.smashed')
  console.log('OK offline file, shared keyboard, pause, reset, coins, stage selection, crouch boost and dash')
  await a.close()
  a=await open(1440,850,url+'?trail=1')
  b=await open(844,390,url+'?trail=1',false,true)
  const touch=await b.context().newCDPSession(b)
  const pos=async key=>{
    const r=await b.locator('[data-hold="'+key+'"]').boundingBox()
    return {x:r.x+r.width/2,y:r.y+r.height/2}
  }
  const both=[await pos('0:r'),await pos('1:r')].map((xy,id)=>({...xy,id}))
  const hand=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  await hand('touchStart',both)
  await reach(b,0,120)
  await hand('touchEnd',[])
  await b.waitForTimeout(180)
  assert((await read(b,1))[0]>219)
  assert.equal(await b.locator('.pad-btn.pressed').count(),0)
  await click(b,'tr:reset')
  await b.waitForSelector('[data-runner="0"][data-x="76"]')
  await b.setViewportSize({width:390,height:844})
  await shot(b,'portrait')
  console.log('OK real multi-touch, simultaneous two-player motion and touch release')
  await click(a,'room')
  await click(a,'create')
  const code=await a.locator('.code').textContent()
  await click(b,'room')
  await b.locator('#join input').fill(code)
  await b.locator('#join button').click()
  for(const p of [a,b])await p.waitForSelector('#trail.paired')
  assert.equal(await b.locator('[data-pad="0"]').count(),0)
  assert.equal(await a.locator('[data-pad="1"]').count(),0)
  await b.keyboard.down('d')
  await reach(a,1,240)
  await b.keyboard.up('d')
  assert.equal((await read(a,0))[0],76)
  await b.keyboard.press('r')
  await a.waitForSelector('[data-runner="1"][data-x="182"]')
  await b.waitForSelector('[data-runner="1"][data-x="182"]')
  await bridge(a,b)
  await b.keyboard.press('Escape')
  await screen(a,'paused')
  await click(a,'tr:level:3')
  await b.waitForSelector('#trail[data-level="4"]')
  await go(b,1,322)
  await go(a,0,322)
  await a.keyboard.press('w')
  await a.waitForTimeout(305)
  await a.keyboard.press('w')
  await b.waitForSelector('[data-hold="1:use"][data-skill="pass"]')
  await b.keyboard.press('Enter')
  await a.waitForSelector('[data-runner="1"]:not(.rush)')
  await a.waitForTimeout(570)
  await a.waitForFunction(()=>document.querySelector('.parcel')?.transform.baseVal.getItem(0).matrix.f<300)
  assert.equal(await a.locator('.trail-tip,.trail-guide,.pad-marker,.spring-spot,.status-copy').count(),0)
  await a.keyboard.press('Escape')
  await click(a,'tr:level:5')
  await b.waitForSelector('#trail[data-level="6"]')
  await go(a,0,287)
  await a.keyboard.press('w')
  await a.keyboard.press('w')
  await go(a,0,373)
  await a.waitForSelector('[data-runner="0"][data-y="347"]')
  await a.keyboard.down('e')
  await b.waitForSelector('.ribbon.on')
  await shot(a,'hand')
  assert.equal((await read(b,1))[1],530)
  await b.keyboard.down('ArrowDown')
  await a.waitForSelector('[data-runner="1"][data-y="347"]')
  await a.keyboard.up('e')
  await b.keyboard.up('ArrowDown')
  await b.waitForSelector('[data-runner="1"][data-y="347"]')
  await go(a,0,452)
  await b.waitForSelector('.plate0.on')
  await shot(b,'cooperative')
  console.log('OK two browsers accept a linked rescue, simultaneous keypresses and fast double jump')
  await a.keyboard.press('Escape')
  await click(a,'tr:level:6')
  await b.waitForSelector('.rally-ball')
  for(const page of [a,b])await page.evaluate(()=>{
    const fixed=document.querySelector('.runner.p0 .runner-art')
    const pos=()=>{const r=fixed.getBoundingClientRect();return [r.left+r.width/2,r.bottom]}
    const origin=pos()
    const stats=window.crossing={drift:0,crossed:false}
    function sample(){
      if(!window.crossing)return
      const xy=pos()
      stats.drift=Math.max(stats.drift,Math.hypot(xy[0]-origin[0],xy[1]-origin[1]))
      stats.crossed ||= fixed.parentElement.classList.contains('passing-pup')
      requestAnimationFrame(sample)
    }
    sample()
  })
  await go(b,1,150,-1)
  for(const page of [a,b]){
    const sample=await page.evaluate(()=>{
      const stats=window.crossing
      delete window.crossing
      return stats
    })
    assert.ok(sample.crossed&&sample.drift<.05,JSON.stringify(sample))
    assert.equal((await read(page,0))[0],270)
    console.log('OK network crossing',page===a?'host':'guest',sample)
  }
  await b.keyboard.press('Escape')
  await screen(a,'paused')
  await click(a,'tr:level:7')
  await b.waitForSelector('.skip-shell')
  await Promise.all([a.keyboard.press('w'),b.keyboard.press('ArrowUp')])
  for(const page of [a,b]){
    await page.waitForSelector('.skip-shell.full')
    assert.equal(await page.locator('.run-score b').textContent(),'1')
  }
  console.log('OK synchronized jumps and shell scores in two browsers')
  await a.keyboard.press('Escape')
  await click(a,'tr:level:5')
  await b.waitForSelector('#trail[data-level="6"]')
  await click(b,'room')
  await click(b,'leave')
  await click(b,'close')
  await a.waitForSelector('[data-pad="1"]')
  await a.keyboard.press('r')
  await a.waitForTimeout(160)
  assert.equal((await read(a,1))[0],185)
  assert.deepEqual(errors,[])
  console.log('OK guest isolation, remote reset, both players in one room, pass parcel and disconnect recovery')
}catch(error){
  console.error(errors)
  for(const [name,p] of [['host',a],['guest',b]])if(p&&!p.isClosed()){
    console.error(name,await p.locator('.runner').evaluateAll(es=>es.map(e=>({...e.dataset}))),await p.locator('.trail-tip').allTextContents())
    await shot(p,'trail-error-'+name)
  }
  throw error
}finally{
  await browser.close()
  await server.shutdown()
}
