// Exercise slide gestures and interruptions through the actual buttons and socket.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium,devices} from 'playwright-core'
import {createGameServer} from '../server.mjs'

const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:process.env.BROWSER_CHANNEL||'msedge'})
const server=createGameServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const page=await browser.newPage({...devices['iPhone 13'],deviceScaleFactor:1})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(5000)
const next=ms=>page.clock.runFor(ms)
const click=id=>page.evaluate(id=>document.querySelector('[data-do="'+id+'"]').click(),id)
const state=()=>page.evaluate(()=>({
  level:document.querySelector('#trail').dataset.level,
  phase:document.querySelector('#trail').dataset.phase,
  clock:document.querySelector('.run-clock b').textContent,
  score:document.querySelector('.run-score b')?.textContent,
  pins:[...document.querySelectorAll('.player-pin')].map(e=>e.className),
  xy:[...document.querySelectorAll('.runner')].map(e=>[+e.dataset.x,+e.dataset.y]),
  held:[...document.querySelectorAll('.pad-btn.pressed')].map(e=>e.dataset.hold)
}))
try{
  await page.clock.install({time:new Date('2027-01-01T08:00:00Z')})
  await page.clock.pauseAt(new Date('2027-01-01T08:00:01Z'))
  await page.goto('http://127.0.0.1:'+server.address().port+'/?trail=1')
  await next(100)
  const cdp=await page.context().newCDPSession(page)
  // CDP may coalesce touch moves until the next compositor frame. Wait for
  // the primary pointer to arrive before advancing the virtual game clock.
  await page.evaluate(()=>document.addEventListener('pointermove',e=>{
    if(e.isPrimary)document.body.dataset.drag=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-hold]')?.dataset.hold
  }))
  const touch=async(type,...keys)=>{
    const touchPoints=await Promise.all(keys.map(async(k,id)=>{
      const b=await page.locator('[data-hold="'+k+'"]').boundingBox()
      return {id,x:b.x+b.width/2,y:b.y+b.height/2}
    }))
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    if(type==='touchMove')await page.locator('body[data-drag="'+keys[0]+'"]').waitFor({state:'attached'})
    await next(96)
  }
  await touch('touchStart','0:r','0:jump')
  await next(160)
  const right=await state()
  assert.ok(right.xy[0][0]>110&&right.xy[0][1]<520)
  await touch('touchMove','0:l','0:jump')
  assert.deepEqual((await state()).held,['0:l','0:jump'])
  await next(190)
  assert.ok((await state()).xy[0][0]<right.xy[0][0])
  // Leaving the pad must neither drop the second finger nor fire a skill.
  for(const target of ['0:use','1:r','1:jump']){
    await touch('touchMove',target,'0:jump')
    assert.deepEqual((await state()).held,['0:jump'])
  }
  await touch('touchMove','0:r','0:jump')
  assert.deepEqual((await state()).held,['0:r','0:jump'])
  await touch('touchCancel')
  assert.deepEqual((await state()).held,[])
  console.log('OK two fingers, reversal, action and seat boundaries, re-entry and cancellation')

  // Headless Chromium does not hide the page when another tab gains focus.
  // Simulate the browser notification, not OS suspension or a screen lock.
  await page.keyboard.down('d')
  await next(96)
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await next(48)
  const paused=await state()
  assert.equal(paused.phase,'paused')
  assert.deepEqual(paused.held,[])
  await page.keyboard.up('d')
  await next(1300)
  assert.deepEqual(await state(),paused)
  await click('tr:level:7')
  await next(64)
  await page.keyboard.press('w')
  await page.keyboard.press('ArrowUp')
  await next(580)
  assert.ok((await state()).pins.every(c=>c.includes('got')))
  await next(1450)
  await page.keyboard.press('w')
  await next(430)
  const miss=await state()
  assert.equal(miss.score,'1')
  assert.deepEqual(miss.pins,['player-pin got','player-pin missed'])
  await click('room')
  await next(2400)
  assert.deepEqual(await state(),{...miss,phase:'paused'})

  // An empty temporary server always rejects this well-formed code.
  await page.locator('#join input').evaluate(input=>{
    const data=new DataTransfer()
    data.setData('text/plain','999 998')
    input.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))
    input.form.requestSubmit()
  })
  await page.waitForSelector('#room-message:not(:empty)')
  assert.match(await page.locator('#room-message').textContent(),/找不到房间/)
  assert.equal(await page.locator('#join input').inputValue(),'999998')
  assert.ok(await page.locator('#join input').evaluate(el=>el===document.activeElement))
  await click('close')
  await next(64)
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'tr:resume')
  await click('tr:home')
  await next(120)
  assert.match(await page.locator('.trail-enter').textContent(),/回到第 8 关/)
  await click('adventure')
  await next(500)
  assert.deepEqual(await state(),{...miss,phase:'paused'})
  await page.keyboard.press('Enter')
  await next(850)
  assert.equal((await state()).phase,'running')
  assert.notEqual((await state()).clock,miss.clock)
  assert.deepEqual(errors,[])
  console.log('OK last beat, timed pause, room-code retry, focus and return from town')
}finally{
  await browser.close()
  await server.shutdown()
}
