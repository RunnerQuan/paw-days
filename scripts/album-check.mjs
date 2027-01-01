// A real six-stage save shape, with no new fields, is the migration fixture.
// The arcade and latency checks exercise newly earned photos from actual wins.
import assert from 'node:assert/strict'
import {chromium,devices,webkit} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
import {dogSVG} from '../public/dogs.js'
import {souvenirs} from '../public/scrapbook.js'
import {levels} from '../public/trail.js'

// Check the unadorned stickers before scenery can hide a gap in a moving ear.
for(const id of [0,1]){
  for(const pose of new Set(souvenirs.map(pair=>pair[id+1]))){
    const svg=dogSVG(id,pose).replace('width="100%" height="100%"','width="512" height="512"')
    const alpha=await sharp(Buffer.from(svg)).extractChannel('alpha').raw().toBuffer()
    // Across the cheeks (below the ears, above the paws) the fur must be opaque.
    for(let y=45*4;y<57*4;y++){
      const row=alpha.subarray(y*512,(y+1)*512)
      const left=row.findIndex(v=>v>245),right=row.findLastIndex(v=>v>245)
      assert.ok(right-left>160 && row.subarray(left,right).every(v=>v>175),
        `gap in pup ${id} ${pose} at y=${y/4}`)
    }
    const feet=alpha.findLastIndex(v=>v>230)/512/4
    assert.ok(Math.abs(feet-123)<3,`pup ${id} ${pose} off the ground at ${feet}`)
  }
}

const engine=process.env.MIXED_WEBKIT==='1'?webkit:chromium
const browser=await engine.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:
  engine===webkit?{}:{channel:process.env.BROWSER_CHANNEL||'msedge'})
const page=await browser.newPage({...devices['iPhone 13'],deviceScaleFactor:1,offline:true})
const errors=[]
const button=k=>page.locator('[data-do="'+k+'"]:visible').last()
const shot=async name=>{
  if(process.env.PHOTO_SHOTS)await page.screenshot({path:process.env.PHOTO_SHOTS+'-'+name+'.png',animations:'disabled'})
}
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(9000)
try{
  await page.addInitScript(()=>{
    if(!localStorage.getItem('paw-days-v1'))localStorage.setItem('paw-days-v1',JSON.stringify({
      v:1,day:4,coins:214,records:Array.from({length:6},(_,j)=>({stars:2,time:21+j}))
    }))
  })
  await page.goto(pathToFileURL(resolve('dist/线条小狗的日常-同屏版.html')).href+'?home')
  await button('diary').tap()
  await button('book').tap()
  assert.equal(await page.locator('.book-tabs .collected').count(),6)
  const save=page.locator('.book a[download][href]')
  const check=async n=>{
    await save.waitFor()
    assert.ok((await save.getAttribute('download')).includes(levels[n].name))
    await page.waitForFunction(()=>document.querySelector('.print-frame img')?.naturalWidth===1200)
    assert.equal(await page.locator('dialog').evaluate(d=>d.scrollWidth>d.clientWidth+1),false)
  }
  await check(0)
  await shot('portrait')
  const dl=page.waitForEvent('download')
  await save.tap()
  const file=await dl
  assert.equal(await file.failure(),null)
  const png=sharp(await file.path())
  const {width,height}=await png.metadata()
  assert.deepEqual([width,height],[1200,940])
  assert.ok((await png.stats()).channels[0].stdev>20)
  await page.keyboard.press('ArrowLeft')
  await page.locator('.unprinted').waitFor()
  assert.equal(await save.count(),0)
  await shot('locked')
  await page.setViewportSize({width:844,height:320})
  // A pending print must not replace a different page after a quick turn.
  await page.evaluate(()=>{
    for(const n of [0,2,4,5])document.querySelector('[data-do="book:'+n+'"]').click()
  })
  await check(5)
  await shot('landscape')
  assert.ok(await page.locator('dialog').evaluate(d=>d.scrollHeight<=d.clientHeight+2))
  await button('close').tap()
  assert.equal(await page.locator('#coins').innerText(),'214')
  await button('adventure').tap()
  await page.keyboard.press('Escape')
  await button('book:0').tap()
  await check(0)
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#trail').getAttribute('data-phase'),'paused')
  assert.deepEqual(errors,[])
  console.log(engine.name(),'OK six-stage migration, locked stamps, keyboard and rapid turns, PNG export and paused game')
}finally{await browser.close()}
