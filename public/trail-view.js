import {levels,platforms,nearForPass,pendulum,unlocked,canPull,W,H} from './trail.js'
import {landscape,charm} from './trail-art.js'
import {drawRally} from './rally.js'
import {drawSkip} from './skip.js'
import {paintDog,dogFace,dogSVG} from './dogs.js'
import {names} from './game.js'
import {icon} from './icons.js'
import {btn} from './views.js'
import {souvenirs} from './scrapbook.js'
import {asset,offline} from './assets.js'
import {sound,settings} from './audio.js'

const n2=n=>String(Math.floor(n)).padStart(2,'0')
const reading=n=>n2(n/60)+':'+n2(n%60)
const record=n=>n.toFixed(2)+' 秒'
const art={
  pause:'<rect x="11" y="8" width="9" height="32" rx="4" fill="#ffae61"/><rect x="28" y="8" width="9" height="32" rx="4" fill="#ffae61"/>',
  retry:'<path d="M10 23a15 15 0 1 1 3 12M4 15l5 10 11-4" fill="none" stroke-width="5"/>',
  time:'<circle cx="24" cy="26" r="17" fill="#ffda79"/><path d="M24 15v12l7 4M21 4h6m-3 0v5M38 8l-3 4" fill="none" stroke-width="3.4"/>',
  flag:'<path d="M11 41V6Q20 1 29 6T44 6V28Q38 32 29 28T11 28" fill="#ff8d7b"/><path d="M4 43Q5 36 12 36Q20 36 21 43Z" fill="#9bdd8b"/><path d="M19 14l4 5 9-7" stroke="#fffcec" stroke-width="4" fill="none"/>',
  bolt:'<path d="M28 3L7 29h14l-3 15 23-28H26Z" fill="#ffda66"/>',
}
const symbol=name=>`<svg class="icon" viewBox="0 0 48 48" stroke="#633920" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.1" fill="none" aria-hidden="true">${art[name]}</svg>`
const keyRows=[
  [['l','A','左'],['r','D','右'],['down','S','蹲下'],['jump','W','二段跳'],['use','E','牵爪']],
  [['l','ArrowLeft','左'],['r','ArrowRight','右'],['down','ArrowDown','蹲下'],['jump','ArrowUp','跳跃'],['use','Enter','冲刺']]
]
function controls(s,i,paired){
  return `<div class="pad-set paper p${i}" data-pad="${i}">
    <div class="pad-user"><span>${dogFace(i,s.wear[i])}</span><strong>${paired?'我 · ':''}${names[i]}</strong></div>
    ${keyRows[i].map(([key,k,v])=>`<button class="pad-btn pad-${key}" data-hold="${i}:${key}" aria-keyshortcuts="${k}" aria-label="${names[i]}${v}">
      <b class="touch-icon">${({l:'←',r:'→',down:'↓',jump:'↑'})[key]||(i?symbol('bolt'):icon('heart'))}</b><span>${v}</span></button>`).join('')}
  </div>`
}
function keysUI(s,status){
  const paired=status.peer
  return [0,1].map(i=>paired&&i!==Number(status.role==='guest')?'':controls(s,i,paired)).join('')
}
const contests={rally:{name:'星星',max:7,icon:icon('star')},skip:{name:'贝壳',max:6,icon:icon('shell')}}
function score(t){
  if(t.skip)return t.skip.score
  if(!t.rally)return t.keys.filter(Boolean).length
  let earned=contests.rally.max
  for(let bits=t.rally.mask;bits;bits&=bits-1)earned--
  return earned
}
function topper(l,index,status){
  const contest=contests[l.mode]
  const mode=offline?'同屏双人':status.peer?'已联机':status.connected?status.code:'双人联机'
  return `<header class="trail-tools">
    ${btn('tr:pause',symbol('flag')+`<span><small>第 ${index+1} / ${levels.length} 关</small>${l.name}</span>`+icon('down'),'paper trail-name','aria-label="选择关卡"')}
    <div class="trail-meter paper">
      <span class="run-clock">${symbol('time')}<b>00:00</b></span>
      ${contest?`<span class="run-score" role="group" aria-label="${contest.name}">${contest.icon}<b>0</b>/${contest.max}</span>`:
        [0,1].map(i=>`<svg class="tracker t${i}" viewBox="-26 -26 52 52" aria-label="${names[i]}的爪印">${charm(i)}</svg>`).join('')}
      <span class="chain" hidden>${icon('heart')}<b></b></span>
    </div>
    <div class="trail-nav">
      ${btn('tr:home',icon('home')+'<span>回小镇</span>','paper town-link','aria-label="回小镇"')}
      ${btn('room',icon('invite')+'<span>'+mode+'</span>','paper play-link','aria-label="'+mode+'"')}
      ${btn('tr:reset',symbol('retry'),'paper','aria-keyshortcuts="R" aria-label="重新挑战"')}
      ${btn('tr:pause',symbol('pause'),'paper','aria-keyshortcuts="Escape" aria-label="暂停和选关"')}
    </div>
  </header>`
}
function starbar(n){
  return `<div class="stars" aria-label="${n} 颗星">${[1,2,3].map(j=>icon('star',n>=j?'won-star':'dim')).join('')}</div>`
}
const again=()=>btn('tr:reset',symbol('retry')+'重新挑战','action')
const town=()=>btn('tr:home',icon('home')+'回小镇','action')
const book=t=>btn('book:'+t.level,icon('diary')+'纪念册','mini-tr open-book','aria-label="打开冒险纪念册"')
function takeBreak(t,s,status){
  const best=s.records[t.level].time
  const total=s.records.reduce((sum,r)=>sum+r.stars,0)
  return `<div class="paper adventure-card">
    <div class="trail-heading"><h2>${symbol('flag')}双人闯关</h2>
     ${btn('sound',icon(settings.music?'music':'mute'),'mini-tr','aria-label="切换音乐"')}
     ${btn('audio:effects',settings.effects?'音效开':'音效关','mini-tr')}
     ${document.fullscreenEnabled?btn('full',document.fullscreenElement?'退出全屏':'全屏','mini-tr'):''}
    </div>
    <div class="stages" style="--columns:${Math.min(4,Math.ceil(levels.length/2))}">${levels.map((v,i)=>btn('tr:level:'+i,`<span>${n2(i+1)}</span>${starbar(s.records[i].stars)}<b>${v.name}</b>`,t.level===i?'current':'',t.level===i?'aria-current="true"':'')).join('')}</div>
    <div class="best-time">
      <span>${icon('star')}${total} / ${levels.length*3}</span>
      <span>本关目标 ${levels[t.level].par} 秒</span>
      ${best?`<span>最快 ${record(best)}</span>`:''}
      ${book(t)}
    </div>
    ${t.hook?'':`<div class="restart-one">${names.map((n,i)=>status.peer&&i!==Number(status.role==='guest')?'':btn('tr:return:'+i,n+'回起点','mini-tr')).join('')}</div>`}
    <div class="trail-choices">${town()}${again()}${btn('tr:resume','继续玩'+icon('arrow'),'action primary')}</div>
  </div>`
}
function result(t,s){
  const l=levels[t.level],last=t.level===levels.length-1
  const [gift,left,right]=souvenirs[t.level]
  const best=s.records[t.level].time
  const pace=t.time<=l.par?`目标 ${l.par} 秒`:`超时 ${record(t.time-l.par)}`
  const contest=contests[l.mode]||{name:'爪印',max:2}
  const stats=[contest.name+' '+score(t)+' / '+contest.max,(l.keys.length?'跌落 ':'失误 ')+t.falls+' 次','用时 '+record(t.time)]
  return `<div class="paper adventure-card finished-card">
    <div class="finish-photo">
      ${starbar(t.stars)}
      <button class="finish-pair" data-do="cheer" data-finale="${l.mode}" aria-label="和小狗一起庆祝">
        ${dogSVG(0,left,s.wear[0])}${dogSVG(1,right,s.wear[1])}
        ${icon(gift,'souvenir')}${icon('heart','cheer0')}${icon('heart','cheer1')}
      </button>
    </div>
    <h2>${l.name} · 过关啦！</h2>
    <div class="finished-time">${best===t.time?'本关最佳':'最快 '+record(best)} · ${pace} · 最高连击 × ${t.combo?.best??0}</div>
    <div class="criteria">
    ${stats.map((v,i)=>`<div>${icon('star',(!i||(i===1?!t.falls:t.time<=l.par))?'won-star':'dim')}${v}</div>`).join('')}
    </div>
    <p class="prize">${t.reward?icon('coin')+' +'+t.reward:''}${t.hearts?icon('heart')+' +'+t.hearts:''}${t.bonus?icon('check')+({cook:'做饭',work:'上班',play:'娱乐'})[l.daily]:''}${book(t)}</p>
    <div class="trail-choices">${town()}${again()}${last?btn('tr:level:0','再玩一轮'+icon('arrow'),'action primary'):btn('tr:next','下一关'+icon('arrow'),'action primary')}</div>
  </div>`
}


function frameHTML(s,status){
  const t=s.trip,l=levels[t.level]
  return `<div class="trail-frame">
    <img class="sky" draggable="false" src="${asset(l.sky)}" alt="">
    <div class="course">
      ${landscape(l)}
      ${names.map((n,i)=>`<div class="runner p${i}" data-runner="${i}" aria-label="${n}">
        <i class="walker-shadow"></i><i class="whoosh"></i><div class="runner-art"></div>
        <b class="player-pin">${i+1}P${contests[l.mode]?icon('check','contribution'):''}</b></div>`).join('')}
      <div class="trail-fx"></div>
    </div>
    <div class="trail-top">${topper(l,t.level,status)}</div>
    <div class="trail-pads">${keysUI(s,status)}</div>
  </div>
  <div class="trail-mask" hidden></div>`
}
function burst(parent,x,y,type,face=1){
  const n=type==='land'?4:type==='dash'?5:8
  const el=document.createElement('div')
  el.className='poof '+type
  el.style.left=x*100/W+'%';el.style.top=y*100/H+'%'
  el.innerHTML=Array.from({length:n},(_,j)=>{
    const theta=(j+.5)/n*Math.PI*2
    const dx=type==='dash'?-face*(.38+j*.16):Math.sin(theta)*(.32+j%3*.22)
    const dy=type==='land'?-.15:Math.cos(theta)*.47-.16
    const sparkle=['boost','spark','break','flip','latch'].includes(type)
    return `<i style="--dx:${dx.toFixed(2)}em;--dy:${dy.toFixed(2)}em;--d:${j*10}ms">${sparkle?icon('star'):''}</i>`
  }).join('')
  parent.append(el)
  setTimeout(()=>el.remove(),720)
}
function runner(el,idx,t,wear,lag,container){
  const p=t.duo[idx],other=t.duo[1-idx]
  const active=Math.abs(p.vx)>5&&!(p.x<=25&&p.vx<0||p.x>=W-25&&p.vx>0)
  const air=p.stand<0, dash=p.dash>0
  const reaching=t.hook||(!idx&&p.held.use&&p.stand>=0)
  const side=dash||air||active||reaching
  const braking=active&&Number(p.held.r)-Number(p.held.l)!==Math.sign(p.vx)
  const speed=Math.min(1,Math.abs(p.vx)/300)
  const flight=Math.min(1,Math.max(-1,p.vy/680))
  const stretch=p.spring?.86:dash?.84:air?.96+.115*Math.abs(flight):1-1.37*p.land
  const lean=dash?18:air?flight*9+speed*3:active?speed*6:0
  const pose=t.ready[idx]&&unlocked(t)?'happy':reaching?'hug':dash?'dash':air?'leap':p.spring?'brace':active?(braking?'brake':'run'):'idle'
  const view=side&&pose!=='happy'?'side':'front'
  const sprite=el.querySelector('.runner-art')
  const x=Math.max(25,Math.min(W-25,p.x+lag*p.vx)),y=p.y+p.vy*lag
  const ox=Math.max(25,Math.min(W-25,other.x+lag*other.vx)),oy=other.y+other.vy*lag
  const nextX=(100*x/W).toFixed(3)+'%',nextY=(100*y/H).toFixed(3)+'%'
  if(el.style.left!==nextX)el.style.left=nextX
  if(el.style.top!==nextY)el.style.top=nextY
  if(el.dataset.x!==String(Math.round(p.x)))el.dataset.x=String(Math.round(p.x))
  if(el.dataset.y!==String(Math.round(p.y)))el.dataset.y=String(Math.round(p.y))
  el.classList.toggle('air',air)
  el.classList.toggle('duck',p.spring)
  el.classList.toggle('rush',dash)
  el.classList.toggle('leftward',p.face<0)
  el.classList.toggle('recover',p.flash>0)
  el.classList.toggle('high',y<188)
  el.classList.toggle('near-door',t.ready[idx]&&unlocked(t))
  const face=reaching?(other.x<p.x?-1:1):braking&&!air?Math.sign(p.vx):p.face
  paintDog(sprite,idx,{
    x:x/W,y:y/H,ox:ox/W,oy:oy/H,pose,view,wear,face,lean,stretch,speed,
    still:!active&&Math.abs(other.vx)<=5&&other.stand>=0,paused:t.phase!=='running'
  })
  if(el.dataset.fx&&el.dataset.fx!==String(p.fx)){
    const act=p.move
    if(act!=='land'||Math.abs(other.y-p.y)>6||other.land===0){
      burst(container,x,y-(['dash','break','spark'].includes(act)?38:3),act,p.face)
      if(act!=='land'&&!(act==='boost'&&p.spring)&&!(act==='pull'&&idx))sound(({jump:idx?'jump2':'jump',flip:'flip',boost:'boost',dash:'dash',break:'break',spark:'ding',fall:'miss',pass:'throw',pull:'heart',drop:'jump2'})[act]||'tap')
    }
  }
  if(el.dataset.fx!==String(p.fx))el.dataset.fx=String(p.fx)
}
function mechanisms(t,l,stage,fx,lag){
  const tiles=platforms(t),one=q=>stage.querySelector(q)
  const [a,b]=t.duo,stretch=!!t.hook||(a.held.use&&canPull(t))
  const ribbon=one('.ribbon')
  ribbon.classList.toggle('on',stretch)
  if(stretch){
    const x=(a.x+b.x)/2,y=(a.y+b.y)/2
    const d=`M${a.x} ${a.y-32}Q${x} ${y-66} ${b.x} ${b.y-32}`
    ribbon.querySelectorAll('path.string').forEach(path=>path.setAttribute('d',d))
    one('.knot').setAttribute('transform',`translate(${x} ${y-49})`)
  }
  if(l.bridge){
    const w=tiles.find(v=>v[3]==='bridge')[1]
    one('.reach').setAttribute('width',w?String(w+2):'0')
  }
  if(l.ferry||l.lift){
    const [x,,y]=tiles[l.ground.length]
    one('.vehicle').setAttribute('transform',`translate(${x} ${y})`)
  }
  if(l.mode==='night'){
    const [x,y]=pendulum(t)
    one('.swing').setAttribute('transform',`translate(${x} ${y})`)
    one('.cord').setAttribute('d',`M751 244L${x} ${y}`)
  }
  if(l.mode==='parcel'){
    const dest=t.duo[t.parcel],a=t.flight*2
    const x=t.from[0]*a+dest.x*(1-a),y=t.from[1]*a+(dest.y-73)*(1-a)-270*a*(1-a)
    one('.parcel').setAttribute('transform',`translate(${x+30*dest.face*(1-a)} ${y}) rotate(${a*360+8})`)
  }
  const lit=t.lit||t.latched
  if(l.pads[0]){
    const plate=one('.plate0')
    if(lit&&!plate.classList.contains('on')&&t.time>0)sound('pad')
    plate.classList.toggle('on',lit)
  }
  if(l.pads[1]){
    const latch=one('.plate1')
    if(t.latched&&!latch.classList.contains('on')){
      sound('go')
      burst(fx,l.pads[1][0],l.pads[1][1]-8,'latch')
    }
    latch.classList.toggle('on',t.latched)
  }
  if(l.keys.length)t.keys.forEach((v,i)=>one('.collect'+i).classList.toggle('taken',v))
  if(t.rally)drawRally(t,stage,sound,lag)
  if(t.skip)drawSkip(t,stage,sound,lag)
  stage.classList.toggle('cleared',unlocked(t))
  stage.classList.toggle('smashed',t.broken)
}

// The DOM is retained through a run. A new level, a room change or a pause only
// rebuilds the parts whose contents have actually changed.
export function createView(root){
  let stamp='',phase='',header='',clock='',stage,runners,fx,keys,cover,lastDraw=''
  let timer,points,marks,chain
  function draw(s,status,lag,body){
    const t=s.trip,l=levels[t.level]
    const code=[status.role,status.code,status.peer,status.connected].join('-')
    const id=[t.id,t.level,s.wear].join('/')
    const reset=id!==stamp
    if(reset){
      stamp=id;phase='';clock='';lastDraw=''
      root.innerHTML=frameHTML(s,status)
      root.dataset.sky=l.sky
      stage=root.querySelector('.landscape')
      runners=root.querySelectorAll('.runner')
      fx=root.querySelector('.trail-fx')
      cover=root.querySelector('.trail-mask')
    }
    if(reset||header!==code){
      if(!reset){
        root.querySelector('.trail-top').innerHTML=topper(l,t.level,status)
        root.querySelector('.trail-pads').innerHTML=keysUI(s,status)
      }
      header=code;clock='';lastDraw=''
      root.classList.toggle('paired',!!status.peer)
      keys=Array.from(root.querySelectorAll('[data-hold]'),b=>[b,...b.dataset.hold.split(':')])
      timer=root.querySelector('.run-clock b')
      chain=root.querySelector('.chain')
      points=root.querySelector('.run-score b')
      marks=root.querySelectorAll(points?'.player-pin':'.tracker')
    }
    const modal=t.phase+'-'+settings.music+'-'+settings.effects+'-'+!!document.fullscreenElement+'-'+code
    if(phase!==modal){
      phase=modal
      root.dataset.phase=t.phase
      root.dataset.level=String(t.level+1)
      root.querySelector('.trail-frame').inert=t.phase!=='running'
      cover.hidden=t.phase==='running'
      cover.innerHTML=cover.hidden?'':t.phase==='paused'?takeBreak(t,s,status):result(t,s)
      if(!cover.hidden)cover.querySelector('.primary')?.focus({preventScroll:true})
    }
    if(t.cheers){
      const pair=cover.querySelector('.finish-pair')
      if(pair.dataset.cheers!==String(t.cheers)){
        pair.dataset.cheers=t.cheers
        pair.setAttribute('aria-label',t.cheers===3?'两只小狗都送出了爱心':names[t.cheers-1]+'送出了爱心')
      }
    }
    const moment=t.time+'|'+t.phase+'|'+lag+'|'+t.started
    if(!body&&lastDraw===moment)return
    lastDraw=moment
    const time=reading(t.time)
    if(clock!==time){timer.textContent=time;clock=time}
    // Like the score, only show confirmed actions, never local predictions.
    const count=t.combo?.current||0
    if(chain.dataset.count!==String(count)){
      const previous=Number(chain.dataset.count)
      chain.dataset.count=count
      chain.hidden=!count
      chain.querySelector('b').textContent='默契连击 × '+count
      if(count>previous&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        chain.animate([{scale:'1'},{scale:'1.14'},{scale:'1'}],{duration:320})
    }
    if(points){
      const earned=String(score(t))
      if(points.textContent!==earned)points.textContent=earned
    }
    const extrapolate=t.phase==='running'&&t.started?Math.min(.05,lag):0
    mechanisms(t,l,stage,fx,body&&t.started?lag:extrapolate)
    const predicted=body?{...t,duo:[t.duo[0],{...body,fx:t.duo[1].fx,move:t.duo[1].move}]}:t
    t.duo.forEach((p,i)=>{
      runner(runners[i],i,predicted,s.wear[i],body&&i?0:extrapolate,fx)
      const last=t.skip?.last
      const showBeat=last!==undefined&&t.skip.phase>=.5
      const got=last===undefined?t.keys[i]:showBeat&&!!(last&(1<<i))
      marks[i].classList.toggle('got',got)
      marks[i].classList.toggle('missed',showBeat&&!got)
    })
    for(const [button,i,key] of keys){
      button.classList.toggle('pressed',predicted.duo[i].held[key])
      if(key==='use'&&i==='1'){
        const pass=nearForPass(t),skill=pass?'pass':'dash'
        if(button.dataset.skill!==skill){
          const label=pass?'传包裹':'冲刺'
          button.dataset.skill=skill
          button.querySelector('span').textContent=label
          button.querySelector('.touch-icon').innerHTML=pass?icon('mail'):symbol('bolt')
          button.setAttribute('aria-label',names[i]+label)
        }
        button.classList.toggle('cool',!pass&&t.duo[i].used)
      }
    }
  }
  return {draw,invalidate(){stamp=''},remove(){stamp='';root.replaceChildren()}}
}
