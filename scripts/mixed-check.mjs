// Real room and two isolated device profiles. No injected game state.
// Chromium exercises held touches and safe areas. MIXED_WEBKIT=1 runs the portable checks in WebKit.
import {chromium,webkit,devices} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {createGameServer} from '../server.mjs'

const engine=process.env.MIXED_WEBKIT==='1'?webkit:chromium
const browser=await engine.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:
  engine===webkit?{}:{channel:process.env.BROWSER_CHANNEL||'msedge'})
const server=createGameServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const errors=[]
const portrait={width:390,height:664},landscape={width:844,height:320}

async function layout(phone){
  const result=await phone.evaluate(()=>{
    const rect=q=>document.querySelector(q).getBoundingClientRect()
    const buttons=[...document.querySelectorAll('.pad-btn,.trail-tools button')]
    const blocked=buttons.filter(b=>{
      const r=b.getBoundingClientRect()
      return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })
    const shells=[...document.querySelectorAll('.skip-shell')]
    return {blocked:blocked.map(b=>b.getAttribute('aria-label')),
      visible:shells.every(el=>el.getBoundingClientRect().top>rect('.trail-meter').bottom),
      gap:rect('.trail-pads').top-Math.max(rect('.p0.runner').bottom,rect('.p1.runner').bottom),
      right:innerWidth-Math.max(...buttons.map(b=>b.getBoundingClientRect().right))}
  })
  assert.deepEqual(result.blocked,[])
  assert.ok(result.visible,'shells hidden by the score bar')
  assert.ok(result.gap>0,'controls overlap the players: '+JSON.stringify(result))
  return result
}

async function sharedPhone(){
  const phone=await browser.newPage({...devices['iPhone 13'],deviceScaleFactor:1,viewport:{...landscape,height:270}})
  phone.on('pageerror',e=>errors.push(e.message))
  if(engine===chromium){
    const cdp=await phone.context().newCDPSession(phone)
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:0,right:47,top:0,bottom:21}})
  }
  await phone.goto('http://127.0.0.1:'+server.address().port+'/?trail=1')
  let minimum=Infinity
  for(let level=1;level<=8;level++){
    if(level>1){
      await phone.keyboard.press('Escape')
      await phone.locator(`[data-do="tr:level:${level-1}"]`).click()
    }
    await phone.waitForSelector(`#trail[data-level="${level}"] [data-pad="1"]`)
    const {gap,right}=await layout(phone)
    minimum=Math.min(minimum,gap)
    if(engine===chromium)assert.ok(right>=47,'level '+level+' controls outside the safe area')
  }
  console.log(engine.name(),'shared phone levels 1–8 minimum clearance',minimum.toFixed(1),'px')
  await phone.close()
}

async function play(phoneHosts){
  const level=phoneHosts?8:7
  const open=async (profile,isHost)=>{
    const page=await browser.newPage({...devices[profile],deviceScaleFactor:1})
    page.setDefaultTimeout(12000)
    page.on('pageerror',e=>errors.push(e.message))
    // Start the guest elsewhere so its own local render cannot satisfy the paired checks.
    await page.goto('http://127.0.0.1:'+server.address().port+'/?trail='+(isHost?level:1))
    return page
  }
  const phone=await open('iPhone 13',phoneHosts),mac=await open('Desktop Safari',!phoneHosts)
  const [host,guest]=phoneHosts?[phone,mac]:[mac,phone]
  await host.locator('#trail .play-link').click()
  await host.locator('[data-do=create]').click()
  await guest.locator('#trail .play-link').click()
  await guest.locator('#join input').fill(await host.locator('.code').textContent())
  await guest.locator('#join button').click()
  await Promise.all([host,guest].map((p,i)=>p.waitForSelector(`#trail.paired[data-level="${level}"] [data-pad="${i}"]`)))
  await layout(phone)
  await phone.setViewportSize(landscape)
  const cdp=engine===chromium?await phone.context().newCDPSession(phone):null
  if(cdp)await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:0,right:47,top:0,bottom:21}})
  const {right,gap}=await layout(phone)
  if(cdp)assert.ok(right>=47,'pause button outside the safe area')
  if(level===7&&cdp){
    const touch=async type=>{
      const r=await phone.locator('.pad-l').boundingBox()
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[{id:1,x:r.x+r.width/2,y:r.y+r.height/2}]:[]})
    }
    await mac.keyboard.down('d')
    await touch('touchStart')
    await mac.waitForFunction(()=>+document.querySelector('.runner.p1').dataset.x<830)
    // A viewport switch need not dispatch pointercancel. The guest must release its old pad anyway.
    await phone.setViewportSize(portrait)
    await phone.waitForSelector('.pad-l.pressed',{state:'detached',timeout:2500})
    await mac.waitForFunction(()=>+document.querySelector('.runner.p0').dataset.x>360)
    const x=i=>mac.locator('.runner.p'+i).evaluate(el=>+el.dataset.x)
    const at=await x(1)
    await mac.waitForFunction(min=>+document.querySelector('.runner.p0').dataset.x>min,(await x(0))+110)
    assert.ok(at>100&&Math.abs(at-await x(1))<35,'guest kept moving after rotation')
    await mac.keyboard.up('d')
    await touch('touchCancel')
    await touch('touchStart')
    await phone.waitForSelector('.pad-l.pressed')
    await touch('touchCancel')
    await phone.waitForSelector('.pad-l.pressed',{state:'detached'})
  }else if(level===7){
    await phone.setViewportSize(portrait)
    await phone.locator('.pad-jump').tap()
    await mac.waitForSelector('.runner.p1.air')
  }else{
    await phone.setViewportSize({...landscape,height:270})
    await layout(phone)
    const r=await phone.locator('.pad-jump').boundingBox()
    await Promise.all([phone.touchscreen.tap(r.x+r.width/2,r.y+r.height/2),mac.keyboard.press('ArrowUp')])
    for(const p of [phone,mac])await p.waitForFunction(()=>document.querySelector('.run-score b').textContent==='1')
  }
  console.log(engine.name(),'level',level,phoneHosts?'phone host':'phone guest','landscape clearance',gap.toFixed(1),'px')
  await Promise.all([phone.close(),mac.close()])
}
try{
  await sharedPhone()
  await play(false)
  await play(true)
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.shutdown()
}
