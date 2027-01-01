// Exercise the public offline build using only keyboard events and menu buttons.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
const advance=ms=>page.clock.runFor(ms)
const click=action=>page.evaluate(k=>document.querySelector('[data-do="'+k+'"]').click(),action)
const score=async()=>Number(await page.locator('.run-score b').textContent())
const hints='.trail-tip,.lesson,.trail-guide,.goal-text,.pad-marker,.spring-spot,.helper,.status-copy,[data-do="hints"],[data-key],[title],kbd'
const noHints=async()=>assert.equal(await page.locator(hints).count(),0)
async function replay(intervals,msPerFrame=1000/120){
  let elapsed=0
  for(const [frame,key,on] of intervals.flatMap(([start,end,key])=>[[start,key,true],[end,key,false]]).sort((a,b)=>a[0]-b[0])){
    const time=Math.round(frame*msPerFrame)
    if(time>elapsed)await advance(time-elapsed)
    elapsed=time
    if(on)await page.keyboard.down(key)
    else await page.keyboard.up(key)
  }
  await advance(960)
}
async function won(n){
  const state=await page.locator('#trail').getAttribute('data-phase')
  const actors=await page.locator('.runner').evaluateAll(es=>es.map(e=>[e.dataset.x,e.dataset.y]))
  console.log('Score',await score(),'players',actors,state,await page.locator('.criteria').allTextContents())
  assert.equal(await score(),n)
  assert.equal(state,'won')
  assert.equal(await page.locator('.criteria .won-star').count(),3)
  await noHints()
}
try{
  await page.clock.install({time:new Date('2026-01-01T08:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T08:00:01Z'))
  await page.goto(pathToFileURL(resolve('dist/线条小狗的日常-同屏版.html')).href+'?trail=7')
  await advance(96)
  await noHints()
  assert.equal(await page.locator('.rally-block').count(),7)
  // Keep the short taps in step with the browser's 16 ms animation frames.
  await replay([[0,25,'d'],[90,95,'d'],[180,225,'d'],[280,310,'ArrowLeft'],
    [385,425,'ArrowRight'],[475,500,'ArrowRight'],[555,580,'ArrowLeft'],
    [680,735,'a'],[780,830,'ArrowRight'],[780,930,'d']],16)
  await won(7)
  await click('tr:next')
  await advance(80)
  await page.keyboard.press('w')
  await advance(900)
  assert.equal(await score(),0)
  await page.keyboard.press('Escape')
  await advance(45)
  await noHints()
  assert.equal(await page.locator('.stages button').count(),8)
  const rope=()=>page.locator('.skip-line path').first().getAttribute('d')
  const atPause=await rope()
  await advance(655)
  assert.equal(await rope(),atPause)
  await click('tr:reset')
  await advance(90)
  const beats=[0,248,454,644,814,965].flatMap(n=>[[n,n+9,'w'],[n+6,n+15,'ArrowUp']])
  await replay([...beats,[1051,1231,'ArrowRight'],[1051,1319,'d']])
  await won(6)
  assert.equal(await page.locator('.skip-shell.full').count(),6)
  await click('tr:home')
  await advance(200)
  await noHints()
  assert.equal(await page.locator('#coins').textContent(),'170')
  await page.reload()
  await advance(200)
  const {records,memories}=await page.evaluate(()=>JSON.parse(localStorage.getItem('paw-days-v1')))
  assert.equal(memories.filter(Boolean).length,2)
  assert.ok(memories[6].best>0)
  assert.deepEqual(memories[7],{day:1,wear:['',''],best:6})
  assert.deepEqual(records.map(r=>r.stars),[0,0,0,0,0,0,3,3])
  assert.deepEqual(errors,[])
  console.log('OK both arcade levels, shared jumps, misses, pause, restart, no guides and saved rewards')
}finally{await browser.close()}
