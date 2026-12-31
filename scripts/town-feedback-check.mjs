// Play in two fresh profiles. No game state or synthetic network events are injected.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium,devices,webkit} from 'playwright-core'
import {createGameServer} from '../server.mjs'
import {catchWindow} from '../public/game.js'

const engine=process.env.MIXED_WEBKIT==='1'?webkit:chromium
const browser=await engine.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:
  engine===webkit?{}:{channel:process.env.BROWSER_CHANNEL||'msedge'})
const server=createGameServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const button=(p,id)=>p.locator('[data-do="'+id+'"]:visible').last()
const click=(p,id)=>button(p,id).click()
const errors=[]
async function open(profile){
  const p=await browser.newPage({...devices[profile],deviceScaleFactor:1})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:'+server.address().port+'/?home')
  await p.waitForSelector('#game[data-phase=free]')
  return p
}

try{
  const host=await open('Desktop Safari'),guest=await open('iPhone 13')
  const both=q=>Promise.all([host,guest].map(p=>p.waitForSelector(q)))
  await click(host,'room')
  await click(host,'create')
  await click(guest,'room')
  await guest.locator('#join input').fill(await host.locator('.code').textContent())
  await guest.locator('#join button').tap()
  await both('.connect.paired')

  await click(host,'dress')
  await click(guest,'dress')
  await button(guest,'dress:hat').tap()
  await both('[data-do="dress:bow"]:disabled')
  for(const p of [host,guest]){
    assert.match(await button(p,'dress:bow').textContent(),/还差 10 币/)
    assert.ok(await button(p,'dress:flower').isEnabled())
  }
  // An already owned item stays wearable even below its original price.
  await click(host,'dress:hat')
  await both('.worn[data-do="dress:hat"]')
  for(const p of [host,guest]){
    assert.equal(await p.locator('#coins').textContent(),'40')
    await click(p,'close')
    await click(p,'diary')
    assert.match(await button(p,'sleep').textContent(),p===host?/结束今天/:/今日小结/)
    await click(p,'sleep')
    assert.equal(await button(p,'start:sleep').count(),Number(p===host))
    if(p===guest)assert.match(await p.locator('dialog').innerText(),/房主/)
    await click(p,'close')
  }

  await click(host,'start:cook')
  await both('#game[data-phase=choose]')
  assert.equal(await guest.locator('.recipe .current').innerText(),'吐司')
  assert.equal(await button(guest,'pick:1:heat').innerText(),'等小白选食材')
  await click(host,'pick:0:bread')
  await both('#game[data-phase=heat]')
  assert.equal(await button(guest,'pick:1:heat').innerText(),'翻炒')
  assert.equal(await button(host,'pick:1:heat').innerText(),'等小鸡毛翻炒')
  await click(guest,'quit')
  await both('#game[data-phase=free]')

  await click(host,'toggle')
  await click(host,'start:play')
  for(const [step,sender,receiver] of [[0,host,guest],[1,guest,host]]){
    await both('#game[data-phase=serve]')
    await click(sender,'pick:'+step+':disc')
    const target=receiver.locator('.field-controls .catch:enabled')
    assert.match(await target.innerText(),/等飞盘/)
    const box=await target.boundingBox()
    // Read the label and position in the same animation frame, then tap where the waiting button was.
    const ready=await receiver.waitForFunction(()=>{
      const cue=document.querySelector('.catch.ready:enabled')
      return cue&&[cue.innerText,parseFloat(document.querySelector('#flying').style.left)]
    })
    const [label,x]=await ready.jsonValue()
    assert.match(label,/现在接/)
    assert.ok(Math.abs(x-(step?69:31))/38>=catchWindow.start-1e-5)
    if(receiver===guest)await receiver.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
    else await receiver.keyboard.press('Enter')
    await both('#game[data-phase=serve]')
    for(const p of [host,guest])assert.equal(await p.locator('.flight-score b').innerText(),(step+1)+' / 4')
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),'OK shared wardrobe, day summary, kitchen handoff and catch cues in both directions')
}finally{
  await browser.close()
  await server.shutdown()
}
