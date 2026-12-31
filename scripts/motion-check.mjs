// Exercise the public controls and sample real layout on each animation frame.
// No test hooks in the game, fixtures in the save file or hosted server needed.
import {strict as assert} from 'node:assert'
import {once} from 'node:events'
import {chromium} from 'playwright-core'
import {createGameServer} from '../server.mjs'

const server=createGameServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/'
const errors=[]
let browser

async function cross(page,trail,mover){
  const root=trail?'.runner':'.dog'
  const key=mover?'ArrowLeft':'d'
  const sign=mover?-1:1
  await page.evaluate(({root,mover})=>{
    const players=[...document.querySelectorAll(root)]
    const fixed=players[1-mover]
    const moving=players[mover]
    const body=fixed.querySelector('.puppy,.runner-art')
    const tags=players.map(p=>p.querySelector('.tag,.player-pin'))
    const point=node=>{
      const r=node.getBoundingClientRect()
      return [r.x+r.width/2,r.y+r.height/2]
    }
    const anchor=()=>[...point(fixed),...point(body),...point(body.firstElementChild)]
    const origin=anchor()
    const run=window.pupCheck={frames:0,drift:0,overlap:0,progress:0,passing:false,poses:[]}
    const sample=()=>{
      if(!window.pupCheck)return
      run.frames++
      const coords=anchor()
      run.drift=Math.max(run.drift,...coords.map((v,i)=>Math.abs(v-origin[i])))
      const [a,b]=tags.map(t=>t.getBoundingClientRect())
      const x=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))
      const y=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))
      run.overlap=Math.max(run.overlap,x*y)
      run.passing ||= moving.classList.contains('passing-pup')
      const pose=moving.dataset.pose
      if(run.poses.at(-1)!==pose)run.poses.push(pose)
      run.progress=(point(moving)[0]-coords[0])/moving.offsetWidth
      requestAnimationFrame(sample)
    }
    sample()
  },{root,mover})
  await page.keyboard.down(key)
  await page.waitForFunction(sign=>window.pupCheck.progress*sign>.30,sign)
  await page.keyboard.up(key)
  await page.waitForTimeout(285)
  const stats=await page.evaluate(()=>{
    const result=window.pupCheck
    delete window.pupCheck
    return result
  })
  const label=(trail?'trail':'town')+' '+page.viewportSize().width+'px '+(mover+1)+'P'
  assert(stats.frames>5&&stats.passing&&stats.progress*sign>.28,label+' did not pass the other player')
  assert(stats.drift<.05,label+' moved the stationary player by '+stats.drift+'px')
  assert(stats.overlap<1,label+' player tags overlapped by '+stats.overlap+'px²')
  assert(stats.poses.includes(trail?'run':'walk'),label+' missing gait')
  console.log('OK',label,stats.frames+' frames, '+stats.drift.toFixed(2)+'px drift, '+stats.overlap.toFixed(2)+'px² label overlap')
}

async function stack(page,trail){
  const root=trail?'.runner':'.dog'
  // Both players walk to the same world boundary so they have identical feet.
  await page.keyboard.down('a')
  await page.keyboard.down('ArrowLeft')
  await page.waitForFunction(({root,edge})=>[...document.querySelectorAll(root)].every(
    el=>parseFloat(el.style.left)<=edge),{root,edge:trail?2.09:14.85})
  await page.keyboard.up('a')
  await page.keyboard.up('ArrowLeft')
  await page.waitForSelector(root+'.p0[data-pose="peek"]')
  await page.waitForSelector(root+'.p1[data-pose="peek"]')
  const info=await page.evaluate(root=>{
    const [a,b]=document.querySelectorAll(root)
    const x=el=>el.getBoundingClientRect().left
    const tag=el=>el.querySelector('.player-pin,.tag').getBoundingClientRect()
    const paint=el=>getComputedStyle(el.querySelector('.runner-art,.puppy'))
    return {gap:Math.abs(x(a)-x(b)),badges:tag(b).left-tag(a).right,
      left:tag(a).left,right:innerWidth-tag(b).right,veil:paint(b).maskImage}
  },root)
  assert(info.gap<.05&&info.badges>0&&info.left>=0&&info.right>=0,JSON.stringify(info))
  assert.notEqual(info.veil,'none')
}

async function device(width,height,reduce){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<600,
    reducedMotion:reduce?'reduce':'no-preference'})
  page.setDefaultTimeout(9000)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  try{
    for(const trail of [false,true]){
      for(const mover of [0,1]){
        await page.goto(url+(trail?'?trail=1':'?home'))
        await page.waitForSelector(trail?'.runner-art>svg':'.puppy>svg')
        await page.evaluate(()=>document.fonts.ready)
        await cross(page,trail,mover)
      }
      await stack(page,trail)
      if(reduce)assert.equal(await page.locator('.puppy animateTransform,.runner-art animateTransform').count(),0)
    }
    await page.keyboard.down('s')
    await page.waitForSelector('.runner.p0[data-pose="brace"]')
    await page.keyboard.up('s')
    await page.keyboard.press('w')
    await page.waitForSelector('.runner.p0.air[data-pose="leap"]')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.runner.p1.rush[data-pose="dash"]')
    await page.waitForSelector('.runner.p0:not(.air)')
    console.log('OK',width+'px exact overlap, crouch, takeoff, dash and landing'+(reduce?' with reduced motion':''))
  }finally{await page.close()}
}

try{
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
  await Promise.all([device(1280,760,false),device(390,844,true)])
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  server.close()
}
