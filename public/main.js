import {clock,command,catchWindow,flightTime,gauge,locations,mailWindow,makeGame,names,saveData,spots,stopPlayer,tick,week,clamp} from './game.js'
import {checklist,activity,panel,btn} from './views.js'
import {develop} from './scrapbook.js'
import {icon} from './icons.js'
import {paintDog} from './dogs.js'
import {arcade,cooking,ArcadeHost,ArcadeGuest} from './arcade-net.js'
import {Coop} from './coop.js'
import {validState} from './validate.js'
import {settings,sound,toggle,wake} from './audio.js'
import {asset,offline} from './assets.js'
import {releaseTrail,levelIndex} from './trail.js'
import {createView} from './trail-view.js'

const $=q=>document.querySelector(q)
const game=$('#game'), world=$('#world'), hud=$('#hud'), popup=$('#popup'), overlay=$('#activity')
const mobile=matchMedia('(max-aspect-ratio: 1/1)')
const compact=matchMedia('(max-aspect-ratio: 1/1), (max-height:520px), (max-width:900px)')
const SAVE='paw-days-v1'
let stored=''
function load(){
  try{stored=localStorage.getItem(SAVE)||'';return makeGame(JSON.parse(stored))}catch{return makeGame()}
}
let s=load(),myGame=s,selected=0,tab='',detail='',prevFocus=null,noticeTimer,saveFailed=false
let status={role:'local',peer:false},lastEvent=0,latest=0,lastSend=0,lastFrame=performance.now()
let bg='',hudKey='',actKey='',panelKey='',listOpen=false,justJoined=false,lastPacket=''
let pointerMode=false
const down=new Set(),directions=['','']
const trail=$('#trail'),view=createView(trail),held=new Map(),slides=new Map()
let seenTrip='',savedWin='',stageId=0
const self=()=>status.role==='guest'?1:0
const canPlay=i=>status.role==='guest'?i===1&&status.peer:(!status.peer||i===0)
const displayMoment=()=>status.role==='guest'&&status.peer?Math.min(.13,(performance.now()-latest)/1000):0

function save(){
  if(status.role==='guest'||saveFailed)return
  const data=JSON.stringify(saveData(s))
  if(data===stored)return
  try{localStorage.setItem(SAVE,data);stored=data}
  catch{saveFailed=true;notify('浏览器无法保存进度，请保持页面打开')}
}
function notify(message){
  const dest=popup.open&&($('#room-message')||$('#panel-message'))||$('#notice')
  dest.textContent=message
  if(dest.id==='notice'){
    clearTimeout(noticeTimer)
    dest.classList.add('show')
    noticeTimer=setTimeout(()=>dest.classList.remove('show'),2400)
  }
}
let hostPlay=new ArcadeHost(),guestPlay=new ArcadeGuest()
function playInput(i,m){
  if(status.peer&&(arcade(s.trip)||cooking(s.act))){
    if(hostPlay.input(s.trip,i,m,performance.now()))return
    if(m.kind==='sync'){lastPacket='';return}
  }
  command(s,i,m)
  // A background tab may not get another frame before the OS freezes it.
  if(status.peer&&m.kind==='trail'&&m.value==='pause'&&s.trip?.phase==='paused'){
    lastSend=performance.now()
    coop.sendState(hostPlay.snapshot(s,lastSend))
    lastPacket=JSON.stringify(s)
  }
}
const coop=new Coop({
  onStatus(next){
    const old=status
    if(old.role==='host'&&old.peer&&!next.peer&&s.trip?.started&&arcade(s.trip))
      command(s,0,{kind:'trail',id:s.trip.id,value:'pause'})
    if(old.peer!==next.peer||old.role!==next.role){
      hostPlay=new ArcadeHost();guestPlay=new ArcadeGuest()
      if(old.role==='guest'||next.role==='guest')view.invalidate()
    }
    status=next
    selected=self()
    if(old.role!=='guest'&&next.role==='guest'){myGame=s;justJoined=true}
    if(old.role==='guest'&&next.role!=='guest'){s=myGame;lastEvent=s.event?.id||0;justJoined=false}
    if(old.role==='host'&&old.peer&&next.role!=='host'){releaseTrail(s.trip,1);stopPlayer(s.players[1])}
    if(next.role==='host'){
      if(next.peer!==old.peer&&!s.act){stopPlayer(s.players[1]);releaseTrail(s.trip,1)}
      if(next.peer){coop.sendState(hostPlay.snapshot(s,performance.now()));lastPacket=''}
    }
    if(next.peer&&!old.peer){
      if(tab==='room')dismiss()
    }
    clearKeys()
    invalidate()
    if(tab)refreshPanel()
    if(next.reason)notify(next.reason)
    else if(old.peer&&!next.peer&&arcade(s.trip)&&s.trip.started&&s.trip.phase!=='won'&&next.role!=='local')
      notify('伙伴已离线，游戏暂停')
  },
  onInput(input){
    if(status.role==='host'&&status.peer)playInput(1,input)
  },
  onState(state){
    if(!validState(state))return
    latest=performance.now()
    const {sync,...gameState}=state
    s=gameState
    guestPlay.receive(s.trip,sync,latest,m=>coop.sendInput(m),s.act)
    if(justJoined){view.invalidate();lastEvent=s.event?.id||0;justJoined=false}
  }
})
function invalidate(){actKey=hudKey=panelKey=''}
function send(m,i=selected){
  if(!canPlay(i))return
  if(status.role==='guest')return guestPlay.send(s.trip,m,performance.now(),v=>coop.sendInput(v))
  playInput(i,m)
}
function actMessage(kind,value){return {kind,value,id:s.act?.id,step:s.act?.step}}
function closeActivity(){
  if(s.act?.phase==='reward')sound('ding')
  send(actMessage('quit'),self())
}
function clearKeys(keepTrip=null){
  for(const [source,v] of slides)if(v.id!==keepTrip)slides.delete(source)
  for(const [source,binding] of [...held]){
    if(binding.id!==keepTrip)release(source)
  }
  down.clear()
  for(const i of [0,1]){
    if(directions[i]&&directions[i]!=='0,0')send({kind:'dir',x:0,y:0},i)
    directions[i]=''
  }
}
function pauseRun(){
  const t=s.trip
  if(t?.started&&t.phase==='running')send({kind:'trail',id:t.id,value:'pause'},self())
}
function dismiss(){
  tab=''
  detail=''
  popup.close()
  const focus=s.trip?.phase==='paused'?trail.querySelector('.trail-mask .primary'):prevFocus
  if(focus?.isConnected)focus.focus({preventScroll:true})
  prevFocus=null
}
async function invite(el,code){
  try{
    const address=new URL(location.pathname,location.origin)
    const loopback=['localhost','127.0.0.1','[::1]'].includes(address.hostname)
    if(loopback){
      const response=await fetch('/lan.json')
      const [ip]=await response.json()
      if(!ip){el.textContent='请使用双方都能访问的游戏网址加入。';return}
      address.hostname=ip
    }
    address.hash='join='+code
    const {qrcode}=await import('./vendor/qrcode.mjs')
    const qr=qrcode(0,'M')
    qr.addData(address.href)
    qr.make()
    const image=new Image()
    image.src=qr.createDataURL(5)
    image.alt='扫码加入房间'
    const link=htmlElement(btn('link','复制邀请链接','action'))
    link.dataset.link=address.href
    const note=document.createElement('small')
    note.textContent=loopback?'两台设备需连同一个局域网。':'伙伴需要能访问同一游戏网址。'
    el.replaceChildren(image,note,link)
  }catch{el.textContent='请把房间码告诉伙伴。'}
}
async function copyValue(text,source){
  try{await navigator.clipboard.writeText(text);return true}catch{}
  const field=document.createElement('textarea')
  field.value=text
  field.style.cssText='position:absolute;top:0;left:0;width:1px;height:1px;opacity:0'
  popup.append(field)
  field.select()
  const copied=document.execCommand('copy')
  field.remove()
  if(!copied)source.textContent=text
  return copied
}
function refreshPanel(){
  const focus=popup.contains(document.activeElement)?document.activeElement.dataset?.do:null
  popup.className=tab==='emotes'?'emote-sheet':tab
  panelKey=panelSignature()
  popup.innerHTML=panel(tab,s,status,selected,detail)
  if(tab==='book')develop(popup,s)
  const join=$('#join input')
  if(join&&detail){
    join.value=detail
    if(status.reason)join.focus({preventScroll:true})
  }
  if($('#share'))invite($('#share'),status.code)
  if(focus&&!(join&&status.reason))Array.from(popup.querySelectorAll('button')).find(b=>b.dataset.do===focus)?.focus({preventScroll:true})
}
function panelSignature(){return [s.day,s.coins,s.hearts,s.wear,s.bag,s.letters,s.scene,s.done,s.hugged,s.photos,selected,status.peer,s.harvest,JSON.stringify(s.plots)].join(':')}
function show(which,data=''){
  if(s.act)return
  clearKeys()
  if(which==='room')pauseRun()
  if(!tab)prevFocus=document.activeElement
  tab=which;detail=data
  $('#notice').classList.remove('show')
  if(compact.matches)listOpen=false
  refreshPanel()
  if(!popup.open)popup.showModal()
  if(which==='book')popup.querySelector('[aria-current=true]')?.focus({preventScroll:true})
  popup.scrollTop=0
}
function doAction(code){
  const [key,val,extra]=code.split(':')
  if(key!=='pick'&&key!=='sound'&&key!=='audio')sound(key==='cheer'?'heart':'tap')
  if(key==='quit')return closeActivity()
  if(key==='pick')return send(actMessage('pick',extra),Number(val))
  if(s.act)return
  switch(key){
    case 'close':return dismiss()
    case 'cheer':{
      const pair=trail.querySelector('.finish-pair')
      if(!pair||s.trip?.phase!=='won')return
      const cheer={kind:'trail',value:'cheer',id:s.trip.id}
      if(!(s.trip.cheers&(1<<self())))send(cheer,self())
      if(!status.peer&&status.role!=='guest')send(cheer,1)
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
      for(const el of pair.querySelectorAll(':scope>svg:not(.cheer0,.cheer1)')){
        for(const a of el.getAnimations()){a.currentTime=0;a.play()}
      }
      return
    }
    case 'audio':toggle(val);if(tab)refreshPanel();sound();break
    case 'sound':toggle('music');sound();break
    case 'toggle':listOpen=!listOpen;break
    case 'adventure':
      if(tab)dismiss()
      clearKeys()
      send({kind:'adventure',level:levelIndex(+val)?+val:s.resumeLevel??stageId},self())
      break
    case 'tr':
      if(!s.trip)return
      clearKeys()
      send({kind:'trail',id:s.trip.id,value:val,level:+extra},val==='return'?+extra:self())
      break
    case 'full':
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('当前浏览器不支持全屏'))
      break
    case 'select':
      if(canPlay(+val)){
        selected=+val
        pointerMode=true
        if(tab)refreshPanel()
      }
      break
    case 'scene':case 'start':
      if(tab)dismiss()
      if(compact.matches)listOpen=false
      clearKeys()
      send({kind:key,value:val},val==='sleep'?self():selected)
      break
    case 'farm':
      if(val===undefined){if(s.scene==='garden')show('farm');break}
      send({kind:'farm',index:+val,value:extra},extra==='water'?1-s.plots[+val]?.sower:selected)
      break
    case 'eat':send({kind:'eat',value:+val});dismiss();break
    case 'dress':
      if(val===undefined)show('dress')
      else send({kind:'dress',value:val})
      break
    case 'emote':send({kind:'emote',value:val});dismiss();break
    case 'create':coop.create();break
    case 'leave':coop.leave();break
    case 'link':case 'copy':{
      const link=key==='link',source=link?$('#share [data-do="link"]'):$('.code')
      copyValue(link?source.dataset.link:status.code,source).then(ok=>notify(ok?(link?'邀请链接已复制':'房间码已复制'):'长按文字手动复制'))
      break
    }
    default:show(key,val)
  }
  hudKey=''
}

document.querySelectorAll('[data-icon]').forEach(el=>el.replaceWith(htmlElement(icon(el.dataset.icon))))
function htmlElement(html){
  const template=document.createElement('template')
  template.innerHTML=html
  return template.content.firstElementChild
}
const dock=[['map','map','地图'],['bag','bag','背包'],['start:hug','heart','贴贴'],['dress','dress','装扮'],['diary','diary','日记']]
$('#dock').innerHTML=dock.map(([key,k,t])=>btn(key,`<span>${icon(k)}</span>${t}`)).join('')
$('#actors').innerHTML=names.map((n,i)=>`<button class="dog p${i}" aria-label="${n}" data-do="select:${i}">
  <span class="tag"><b>${i+1}P</b>${n}</span><span class="shadow"></span><span class="puppy"></span><span class="speech"></span></button>`).join('')
const dogs=Array.from(document.querySelectorAll('.dog'))
const pups=dogs.map(d=>d.querySelector('.puppy'))
game.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]')
  if(b&&!b.disabled){doAction(b.dataset.do);return}
  if(s.act||tab||s.trip||!world.contains(e.target))return
  const {width,height,left,top}=world.getBoundingClientRect()
  const x=100*(e.clientX-left)/width,y=100*(e.clientY-top)/height
  if(s.scene==='garden'&&x>26&&x<74&&y>28&&y<51)return show('farm')
  if(compact.matches)listOpen=false
  const coords=sceneSpots()
  const spot=coords.find(([,sx,sy])=>Math.abs(x-sx)<(mobile.matches?8:6.4)&&y>=sy-7&&y<=(mobile.matches?48:50))
  if(spot)return interact(spot[0])
  pointerMode=true
  send({kind:'walk',x,y:mobile.matches&&s.scene==='home'?54+(y-54)/.84:y})
  if(y>=49)effect('ripple',x,Math.min(89,y),icon('paw'),670)
})
popup.addEventListener('paste',e=>{
  if(!e.target.matches('#join input'))return
  const code=e.clipboardData?.getData('text/plain').replace(/\s/g,'').toUpperCase()
  if(!code||code.length!==6)return
  e.preventDefault()
  e.target.value=code
})
popup.addEventListener('submit',e=>{
  e.preventDefault()
  // Keep the draft through the connecting screen, never across rooms.
  detail=popup.querySelector('input').value
  coop.join(detail)
})
popup.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
popup.addEventListener('click',e=>{
  if(e.target!==popup)return
  const r=popup.getBoundingClientRect()
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dismiss()
})
document.addEventListener('fullscreenchange',()=>{if(tab==='settings')refreshPanel()})
document.addEventListener('pointerdown',wake,{once:true})
document.addEventListener('keydown',wake,{once:true})
function interact(k){
  doAction(['cook','work','play','hug'].includes(k)?'start:'+k:k)
}
function nearestSpot(i){
  const p=s.players[i]
  return sceneSpots().find(([,x])=>Math.abs(x-p.x)<12&&p.y<66)
}
function use(i){
  const p=s.players[i],other=s.players[1-i]
  const nearest=nearestSpot(i)
  if(nearest)return interact(nearest[0])
  if(Math.hypot(other.x-p.x,(other.y-p.y)*.6)<19)return interact('hug')
}
const keys=[['KeyA','KeyS','KeyD','KeyW','KeyE'],['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','Enter']]
function press(source,i,key){
  if(!s.trip||s.trip.phase!=='running'||tab||!canPlay(i)||held.has(source))return
  const id=s.trip.id
  const same=[...held.values()].some(v=>v.i===i&&v.key===key)
  held.set(source,{id,i,key})
  if(!same)send({kind:'control',i,key,on:true,id},i)
}
function release(source){
  const v=held.get(source)
  if(!v)return
  held.delete(source)
  if(![...held.values()].some(b=>b.i===v.i&&b.key===v.key))
    send({kind:'control',key:v.key,on:false,id:v.id},v.i)
}
trail.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-hold]')
  if(!b||e.button!==0)return
  e.preventDefault()
  b.setPointerCapture(e.pointerId)
  const [i,key]=b.dataset.hold.split(':')
  press(e.pointerId,+i,key)
  const binding=held.get(e.pointerId)
  if(e.pointerType==='touch'&&binding&&(key==='l'||key==='r'))slides.set(e.pointerId,binding)
})
// Capture stays with the original button. Only a horizontal thumb may
// change lanes, and sliding off the pad must not fire an action or take over P2.
trail.addEventListener('pointermove',e=>{
  const v=slides.get(e.pointerId)
  if(!v||v.id!==s.trip?.id)return
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-hold]')
  const [i,key]=target?.dataset.hold.split(':')||[]
  const next=Number(i)===v.i&&(key==='l'||key==='r')?key:undefined
  if(held.get(e.pointerId)?.key===next)return
  release(e.pointerId)
  if(next)press(e.pointerId,v.i,next)
})
for(const ev of ['lostpointercapture','pointerup','pointercancel'])trail.addEventListener(ev,e=>{
  slides.delete(e.pointerId)
  release(e.pointerId)
})
trail.addEventListener('contextmenu',e=>e.preventDefault())
function trailKey(e){
  const code=e.code==='NumpadEnter'?'Enter':e.code
  if(code==='Escape'||code==='KeyR'){
    e.preventDefault()
    if(e.repeat)return
    if(code==='KeyR')doAction('tr:reset')
    else if(s.trip.phase!=='won')doAction('tr:'+(s.trip.phase==='paused'?'resume':'pause'))
    return
  }
  if(s.trip.phase!=='running')return
  const row=keys.findIndex(ks=>ks.includes(code))
  if(row<0)return
  const col=keys[row].indexOf(code),i=status.peer?self():row
  e.preventDefault()
  if(!e.repeat)press(e.code,i,['l','down','r','jump','use'][col])
}
function move(i){
  if(!canPlay(i)||s.act||tab)return
  pointerMode=false
  const [a,b,c,d]=keys[i].map(k=>Number(down.has(k)))
  const x=c-a,y=b-d
  const pair=[x,y].join(',')
  if(directions[i]!==pair){directions[i]=pair;send({kind:'dir',x,y},i)}
}
window.addEventListener('keydown',e=>{
  if(tab==='book'&&['ArrowLeft','ArrowRight'].includes(e.code)&&!e.altKey&&!e.metaKey){
    e.preventDefault()
    const pages=popup.querySelectorAll('.book-tabs button')
    const index=Number(popup.querySelector('[data-photo]').dataset.photo)
    pages[(index+pages.length+(e.code==='ArrowRight'?1:-1))%pages.length].click()
    return
  }
  if(tab||e.metaKey||e.ctrlKey||e.altKey)return
  if(s.trip)return trailKey(e)
  if(e.code==='Escape'){
    if(s.act)closeActivity()
    else show('settings')
    return
  }
  if(e.code==='Enter'&&e.target.closest('button:focus-visible')&&!s.act)return
  const row=keys.findIndex(ks=>ks.includes(e.code))
  if(row===-1){
    if(!s.act&&!e.repeat&&['KeyM','KeyB'].includes(e.code))doAction({KeyM:'map',KeyB:'bag'}[e.code])
    return
  }
  e.preventDefault()
  if(e.repeat)return
  const col=keys[row].indexOf(e.code),i=status.peer?self():row
  if(!canPlay(i))return
  if(s.act){
    if(s.act.phase==='reward'&&col===4)return closeActivity()
    if(col===4&&(s.act.type==='play'||(s.act.type==='cook'&&i===1)))overlay.querySelector('[data-player="'+i+'"]')?.click()
    else if(col<=2)overlay.querySelectorAll('.choices [data-player="'+i+'"]')[col]?.click()
    return
  }
  if(col===4)return use(i)
  down.add(keys[i][col]);move(i)
})
window.addEventListener('keyup',e=>{
  release(e.code)
  if(s.trip)return
  const row=keys.findIndex(ks=>ks.includes(e.code))
  if(row<0)return
  const i=status.peer?self():row
  const key=keys[i][keys[row].indexOf(e.code)]
  if(down.delete(key))move(i)
})
window.addEventListener('blur',clearKeys)
window.addEventListener('pagehide',save)
compact.addEventListener('change',()=>{if(compact.matches)listOpen=false})
mobile.addEventListener('change',()=>{
  slides.clear()
  for(const source of [...held.keys()])if(typeof source==='number')release(source)
  bg='';invalidate()
})

const mobileCoords={home:[[20,27],[65,31],[86,27]],post:[[14,33],[63,35],[85,30]],park:[[21,40],[61,40],[86,37]],garden:[[50,39],[85,35]]}
function sceneSpots(){
  return spots[s.scene].map(([k,x,y,ic,t],j)=>[k,...(mobile.matches?mobileCoords[s.scene][j]:[x,y]),ic,t])
}
function backdrop(){
  const scene=s.scene==='home'&&(clock(s)>='18:00'||s.act?.phase==='sleeping')?'night':s.scene
  const key=scene==='garden'?scene+JSON.stringify(s.plots):scene
  if(bg===key)return
  const changed=!bg.startsWith(scene)
  bg=key
  game.dataset.place=scene
  $('picture source').srcset=asset(scene+'Phone')
  $('#scene').src=asset(scene)
  $('#scene').alt=locations[s.scene]
  if(changed)$('#scene').animate?.([{opacity:.48},{opacity:1}],{duration:360})
  $('#spots').innerHTML=sceneSpots().map(([k,x,y,ic,t])=>
    btn(['cook','play','work','hug'].includes(k)?'start:'+k:k,icon(ic),'bubble',`style="left:${x}%;top:${y}%" aria-label="${t}"`)).join('')
  if(scene==='garden'){
    $('#spots .bubble').setAttribute('aria-label','小菜园')
    $('#spots').insertAdjacentHTML('beforeend',s.plots.map((v,n)=>v?
      `<div class="growing ${v.stage}" style="left:${50+(n-1)*14}%">${icon(v.stage==='ripe'?v.crop:'leaf')}</div>`:'').join(''))
  }
  $('#sparkles').innerHTML=Array.from({length:scene==='park'?17:13},(_,i)=>
    `<i style="left:${i*31%94+3}%;top:${(i*19%58)+23}%;animation-delay:-${i*1.73}s;animation-duration:${5+i%6}s"></i>`).join('')
}
function effect(cls,x,y,html,ms=1700){
  const el=htmlElement(`<div class="${cls}" style="left:${x}%;top:${y}%">${html}</div>`)
  $('#effects').append(el)
  setTimeout(()=>el.remove(),ms)
}
function receiveEvent(){
  const e=s.event
  if(!e||lastEvent===e.id)return
  lastEvent=e.id
  if(e.emote){
    const speech=dogs[e.emote[0]].querySelector('.speech')
    speech.innerHTML='<span>'+icon(e.emote[1])+'</span>'
    const el=speech.firstChild
    setTimeout(()=>el.remove(),2450)
  }
  sound(e.sound)
  if(e.sound==='heart'){
    const x=(s.players[0].x+s.players[1].x)/2
    effect('hearts',x,s.players[0].y,icon('heart')+icon('heart')+icon('heart'),2050)
  }
}
function drawHud(){
  const signature=[s.scene,s.day,s.done,s.dailyDone,s.coins,s.hearts,settings.music,listOpen,status.code,status.peer,status.connected,s.resumeLevel].join(':')
  if(hudKey===signature)return
  hudKey=signature
  $('.trail-enter span').textContent=levelIndex(s.resumeLevel)?`回到第 ${s.resumeLevel+1} 关`:'双人闯关'
  $('#weather').innerHTML=icon(clock(s)>='18:00'?'moon':'sun')
  $('#clock').textContent=clock(s)
  $('#day').textContent=`第 ${s.day} 天 · 周${week[(s.day-1)%7]}`
  $('#coins').textContent=s.coins
  $('#hearts').textContent=s.hearts
  $('#sound').innerHTML=icon(settings.music?'music':'mute')
  $('#sound').setAttribute('aria-pressed',String(settings.music))
  $('.connect span').textContent=offline?'同屏双人':status.peer?'已联机':status.connected?status.code:'双人联机'
  if(offline)$('.connect').setAttribute('aria-label','同屏双人')
  $('.connect').classList.toggle('paired',status.peer)
  $('#list').classList.toggle('folded',!listOpen)
  $('#list button').setAttribute('aria-expanded',String(listOpen))
  $('#count').textContent=s.done.length+'/3'
  $('#tasks').innerHTML=checklist(s)
}
function drawDogs(){
  const a=s.act,phase=a?.phase
  const scaleY=mobile.matches&&s.scene==='home'?.84:1
  // The second actor may affect occlusion and tags, never the first one's feet.
  // A guest can coast between snapshots, but a stationary player is never moved.
  const lag=Math.min(.066,displayMoment())
  const positions=s.players.map(p=>{
    let {x,y}=p
    if(p.walk&&lag){
      const dx=p.dest?p.dest[0]-x:p.dx,dy=p.dest?(p.dest[1]-y)*.63:p.dy
      const distance=Math.hypot(dx,dy)
      const travel=distance?Math.min(lag*28/distance,p.dest?1:Infinity):0
      y=clamp(y+dy*travel/.63,54,89)
      const edge=7+clamp((y-68)*1.12,0,19)
      x=clamp(x+dx*travel,edge,100-edge)
    }
    return [x/100,(54+(y-54)*scaleY)/100]
  })
  s.players.forEach((p,i)=>{
    const d=dogs[i]
    const [x,y]=positions[i],[ox,oy]=positions[1-i]
    d.style.left=x*100+'%'
    d.style.top=y*100+'%'
    d.classList.toggle('selected',selected===i&&(pointerMode||status.peer))
    const pose=p.walk?'walk':phase==='hugging'?'hug':phase==='sleeping'?'sleep':(phase==='reward'||phase==='serve'&&a.step>0&&a.t<.48&&a.step%2===i)?'happy':'idle'
    paintDog(pups[i],i,{
      x,y,ox,oy,pose,wear:s.wear[i],view:p.walk?p.view:'front',face:p.face,
      still:!p.walk&&!s.players[1-i].walk,embrace:phase==='hugging'
    })
  })
}
function drawActivity(){
  const a=s.act,phase=a?.phase
  const active=a&&!['approach','hugging','sleeping'].includes(phase)
  const sig=a?[a.id,a.step,phase,a.ready,a.daily?.slip,a.daily?.score,status.peer,status.role].join('-'):'none'
  if(sig!==actKey){
    actKey=sig
    game.dataset.phase=phase||'free'
    if(a){clearKeys();if(tab)dismiss()}
    hud.inert=!!a
    world.inert=!!a
    overlay.hidden=!active
    overlay.classList.toggle('clear',a?.type==='play'&&phase!=='reward')
    overlay.innerHTML=active?activity(s,canPlay):''
    if(active&&phase==='reward')overlay.querySelector('button')?.focus({preventScroll:true})
    save()
  }
  if(phase==='heat'){
    const lag=status.role==='guest'&&status.peer?guestPlay.stoveAge(performance.now(),displayMoment()):0
    $('#needle').style.left=gauge(a.t+lag)*100+'%'
  }
  if(phase==='sort'&&a.daily&&a.ready.includes(true)){
    const timer=$('.mail-timer')
    if(timer){
      const left=Math.max(0,1-(a.t+displayMoment())/mailWindow)
      timer.style.transform=`scaleX(${left})`
      if(!left&&!timer.hidden){
        timer.hidden=true
        timer.previousElementSibling.textContent='超时了，寄完这封再试'
      }
    }
  }
  if(phase==='serve'||phase==='fly'){
    const elapsed=phase==='serve'?0:(a.t+displayMoment())/flightTime(a.step)
    const progress=Math.min(1,elapsed)
    if(phase==='fly'){
      const receiver=$('.field-controls .catch')
      const ready=elapsed>=catchWindow.start&&elapsed<=catchWindow.end
      if(receiver.classList.contains('ready')!==ready){
        receiver.classList.toggle('ready',ready)
        receiver.querySelector('span').textContent=ready?'现在接！':'等飞盘'
      }
    }
    const f=$('#flying')
    f.style.left=(a.step%2?69-38*progress:31+38*progress)+'%'
    f.style.top=(68-24*4*progress*(1-progress))+'%'
  }
}
function update(time){
  const dt=Math.min(.087,Math.max(0,(time-lastFrame)/1000))
  lastFrame=time
  if(status.role==='host'&&status.peer&&arcade(s.trip))hostPlay.record(s.trip,time,dt)
  if(status.role!=='guest')tick(s,dt)
  if(status.role==='host'&&status.peer&&time-lastSend>(s.trip?36:66)){
    const packet=JSON.stringify(s)
    if(packet!==lastPacket||time-lastSend>1000){
      coop.sendState(hostPlay.snapshot(s,time))
      lastPacket=packet
      lastSend=time
    }
  }
}
function playTrail(){
  const t=s.trip
  if(tab&&tab!=='room'&&(tab!=='book'||t.phase==='running'))dismiss()
  const id=[status.role,t.id,t.phase,t.level].join('.')
  if(id!==seenTrip){
    if(!seenTrip){
      trail.hidden=false
      hud.hidden=world.hidden=overlay.hidden=true
      overlay.replaceChildren()
      invalidate()
    }
    // A new control can be pressed after the click/packet and before
    // the first paint. Keep inputs already intended for this run.
    clearKeys(t.phase==='running'?t.id:null)
    seenTrip=id
    stageId=t.level
    if(status.role!=='guest'){
      try{localStorage.setItem('paw-mode','trail'+stageId)}catch{}
      if(t.phase==='won'&&savedWin!==id){savedWin=id;save()}
    }
  }
  let lag=displayMoment(),body
  if(status.role==='guest'&&status.peer&&arcade(t)){
    const now=performance.now()
    lag=guestPlay.age(now,lag)
    body=guestPlay.body(t,now,lag)
  }
  view.draw(s,status,lag,body)
}
function playTown(){
  if(seenTrip){
    clearKeys()
    seenTrip=''
    trail.hidden=true
    view.remove()
    hud.hidden=world.hidden=false
    invalidate()
    if(status.role!=='guest')try{localStorage.setItem('paw-mode','home')}catch{}
  }
  backdrop()
  drawHud()
  drawDogs()
  drawActivity()
}
function frame(time){
  update(time)
  if(s.trip)playTrail()
  else playTown()
  if(tab==='farm'&&s.scene!=='garden')dismiss()
  if(tab&&panelSignature()!==panelKey)refreshPanel()
  receiveEvent()
  requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearKeys();pauseRun();save()}})
setInterval(()=>{
  if(document.hidden&&status.role==='host'&&status.peer)update(performance.now())
  save()
},250)
function entry(){
  const params=new URLSearchParams(location.search)
  let mode=''
  try{mode=localStorage.getItem('paw-mode')||''}catch{}
  const target=params.has('trail')?Number(params.get('trail'))-1:Number(mode.slice(5))
  stageId=levelIndex(target)?target:0
  if(params.has('home')||location.hash.includes('join=')||(!params.has('trail')&&mode==='home'))return
  command(s,0,{kind:'adventure',level:stageId})
  playTrail()
}
entry()
requestAnimationFrame(frame)
function acceptInvitation(){
  const code=new URLSearchParams(location.hash.slice(1)).get('join')
  if(!offline&&!s.act&&status.role==='local'&&code&&/^[A-HJ-NP-Z2-9]{6}$/.test(code)){
    show('room')
    $('#join input').value=code
    $('#join button').focus()
  }
}
acceptInvitation()
window.addEventListener('hashchange',acceptInvitation)
