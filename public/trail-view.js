import {levels,platforms,nearForPass,nearForJump,pendulum,unlocked,canPull,W,H} from './trail.js'
import {landscape,charm} from './trail-art.js'
import {dogSVG,dogFace} from './dogs.js'
import {names} from './game.js'
import {icon} from './icons.js'
import {btn} from './views.js'
import {asset,offline} from './assets.js'
import {sound,settings} from './audio.js'

const n2=n=>String(Math.floor(n)).padStart(2,'0')
const reading=n=>n2(n/60)+':'+n2(n%60)
const record=(n)=>n.toFixed(1)+' 秒'
const touch=matchMedia('(pointer:coarse), (max-aspect-ratio:1/1) and (min-height:640px)')
function forInput(str){
  return touch.matches?str.replaceAll('按住 E 伸爪','按住「牵爪」').replaceAll('按住 E','按住「牵爪」')
    .replaceAll('按住 ↓ 蹲下','按住「蹲下」').replaceAll('按住 S 蹲下','按住「蹲下」')
    .replaceAll('按住 ↓ ','按住「蹲下」').replaceAll('按回车传包裹','点「传包裹」')
    .replaceAll('按回车，','点「传包裹」，').replaceAll('按回车冲破它','点「冲刺」破障')
    .replaceAll('再按一次 W','再点一次「二段跳」'):str
}
let hints=true
try{hints=localStorage.getItem('paw-hints')!=='off'}catch{}
export function toggleHints(){
  hints=!hints
  try{localStorage.setItem('paw-hints',hints?'on':'off')}catch{}
}
const art={
  pause:'<rect x="11" y="8" width="9" height="32" rx="4" fill="#ffae61"/><rect x="28" y="8" width="9" height="32" rx="4" fill="#ffae61"/>',
  retry:'<path d="M10 23a15 15 0 1 1 3 12M4 15l5 10 11-4" fill="none" stroke-width="5"/>',
  time:'<circle cx="24" cy="26" r="17" fill="#ffda79"/><path d="M24 15v12l7 4M21 4h6m-3 0v5M38 8l-3 4" fill="none" stroke-width="3.4"/>',
  flag:'<path d="M11 41V6Q20 1 29 6T44 6V28Q38 32 29 28T11 28" fill="#ff8d7b"/><path d="M4 43Q5 36 12 36Q20 36 21 43Z" fill="#9bdd8b"/><path d="M19 14l4 5 9-7" stroke="#fffcec" stroke-width="4" fill="none"/>',
  bolt:'<path d="M28 3L7 29h14l-3 15 23-28H26Z" fill="#ffda66"/>',
  tip:'<path d="M17 33C17 27 9 27 9 17A15 15 0 0 1 39 17C39 27 31 27 31 33Z" fill="#ffe471"/><path d="M18 35h12v3q0 7-6 7t-6-7Z" fill="#76d1ab"/><path d="M15 17q0-6 6-8" fill="none" stroke="#fff" stroke-width="4"/>'
}
const symbol=name=>`<svg class="icon" viewBox="0 0 48 48" stroke="#633920" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.1" fill="none" aria-hidden="true">${art[name]}</svg>`
function hint(t){
  const l=levels[t.level],[white,gold]=t.duo
  if(t.ready.every(Boolean)&&unlocked(t))return '两只小狗都到家啦！'
  if(white.hit||gold.hit)return (white.hit?'小白':'小鸡毛')+'回到安全点了，伙伴可以继续'
  if(t.hook)return '抓紧啦，一起上去！'
  if(white.held.use&&canPull(t))return '小白伸出了爪子！小鸡毛按住 ↓ 接住'
  if(l.mode==='tether'&&!t.linked){
    if(white.stand!==2)return '小白先走到岸边，再二段跳上左边高台'
    if(!canPull(t))return '小鸡毛靠近高台下方，小白在上面等你'
    return '小白按住 E 伸爪，小鸡毛按住 ↓ 牵手上台'
  }
  if(unlocked(t))return t.ready[0]?'小白在等你，小鸡毛快进小屋！':t.ready[1]?'小鸡毛到家了，小白快跟上！':'门开啦！一起走进右边的小屋'
  if(l.boost!==undefined&&!t.boosted){
    const i=l.boost,friend=t.duo[1-i]
    if(!nearForJump(t))return '两只小狗先靠近，站在黄色箭头旁'
    if(!friend.spring)return names[1-i]+'按住'+(i?' S ':' ↓ ')+'蹲下，给伙伴当跳板'
    return names[i]+'贴着伙伴起跳，往右飞上高台'
  }
  if(t.parcel===1){
    if(nearForPass(t))return '小鸡毛按回车，向上抛出包裹'
    if(white.stand!==2)return '小白跳到左上层，准备接包裹'
    return '小鸡毛走到小白下方，再按回车传包裹'
  }
  if(!t.latched){
    if(l.mode==='lift'&&gold.stand===0&&t.advance>.06)return '小白先离开粉色踏板，让木梯降下来'
    if(l.mode==='lift'&&!t.lit){
      if(gold.stand===0)return '小鸡毛先走上中间的木梯，等小白踩开关'
      return '小白在空中再按一次 W，跳上粉色踏板'
    }
    if(l.mode==='night'&&!t.lit){
      if(gold.stand===0)return '小鸡毛走上渡船，小白去踩粉色踏板'
      return '小白踩住粉色踏板，渡船就能动起来'
    }
    if(l.mode==='night'&&gold.stand===0)return '等渡船靠岸再走上去，按住 ↓ 蹲下避开摆锤'
    if(!t.lit&&l.pads[0])return l.mode==='bridge'?'小白向右走，踩住粉色踏板让吊桥伸出来':'小白踩住粉色踏板，帮小鸡毛开路'
    if(l.mode==='lift'&&gold.stand===l.ground.length)return '木梯升到顶后，小鸡毛向右跳上高台'
    if(l.mode==='night'&&gold.x<711)return '小鸡毛蹲下躲摆锤，靠岸再跳起冲刺'
    if(l.fence&&!t.broken)return '小鸡毛面朝木栅栏，按回车冲破它'
    if(l.mode==='bridge'&&gold.x<770)return '小白停在踏板上，小鸡毛过桥拿薄荷色爪印'
    return '小鸡毛跳到薄荷色踏板上，锁定机关'
  }
  if(!t.keys[0]){
    if(white.x>l.keys[0][0]+66){
      if(l.mode==='lift')return '小白往左回到下层桥，拿粉色爪印'
      if(l.mode==='tether')return white.stand===1?'小白还差高空爪印，二段跳回左边草台':'小白往左回到桥中间，原地二段跳拿粉色爪印'
      return '小白往左回到粉色爪印下方，再二段跳'
    }
    if(l.mode==='tether')return '小白走到桥中间，在粉色爪印下面二段跳'
    if(l.mode==='lift')return '小白往右走下高台，在下层桥上捡粉色爪印'
    if(l.mode==='spring')return '小白搭渡船到中间，再二段跳拿粉色爪印'
    return '小白向右跳，空中再跳一次拿粉色爪印'
  }
  if(!t.keys[1])return '小鸡毛还差一枚薄荷色爪印，在'+(gold.x>l.keys[1][0]?'左边':'右边')
  return '一起走进亮灯的小屋'
}
const tips=[
  '小白踩住粉色踏板，小鸡毛先过河。小鸡毛站上右边的薄荷色踏板，就能把桥固定住。小白再用二段跳拿高处的爪印。',
  '小鸡毛先走到木梯上，小白再用二段跳踩上方的开关。小鸡毛跳到右边，冲破木栏、踩下踏板，给小白打开下层通道。',
  '两只小狗在黄色箭头旁靠近。小白按住蹲下，小鸡毛借力跳上树，冲破木栏开船。小白坐船到中间，往上跳两次。',
  '小白二段跳上左边的草台，小鸡毛走到下方按回车传包裹。小白接件后踩开关，小鸡毛走下层冲破栅栏，小白从上层通过。',
  '这次换小鸡毛蹲下，让小白借力上高台。小鸡毛上船后，小白再踩住开关。小鸡毛蹲下躲过摆锤，在右岸跳起冲破木栏。',
  '小白跳上左边高台，按住 E 伸爪。小鸡毛走到下方，按住 ↓ 接力。两只小狗分别踩住两块踏板，再去拿高空爪印。'
]
const keyRows=[
  [['l','A','左'],['r','D','右'],['down','S','蹲下'],['jump','W','二段跳'],['use','E','牵爪']],
  [['l','←','左'],['r','→','右'],['down','↓','蹲下'],['jump','↑','跳跃'],['use','Enter','冲刺']]
]
function controls(s,i,paired){
  return `<div class="pad-set paper p${i}" data-pad="${i}">
    <div class="pad-user"><span>${dogFace(i,s.wear[i])}</span><strong>${paired?'我 · ':''}${names[i]}</strong><small class="status-copy"></small></div>
    ${keyRows[i].map(([key,k,v])=>`<button class="pad-btn pad-${key}" data-hold="${i}:${key}" aria-label="${names[i]}${v}" title="${names[i]}${v}">
      <kbd>${k}</kbd><b class="touch-icon">${({l:'←',r:'→',down:'↓',jump:'↑'})[key]||(i?symbol('bolt'):icon('heart'))}</b><span>${v}</span></button>`).join('')}
  </div>`
}
function keysUI(s,status){
  const paired=status.peer
  return [0,1].map(i=>paired&&i!==Number(status.role==='guest')?'':controls(s,i,paired)).join('')
}
function topper(l,index,status){
  const mode=offline?'同屏双人':status.peer?'已联机':status.connected?status.code:'双人联机'
  return `<header class="trail-tools">
    ${btn('tr:pause',symbol('flag')+`<span><small>第 ${index+1} / ${levels.length} 关</small>${l.name}</span>`+icon('down'),'paper trail-name','aria-label="选择关卡"')}
    <div class="trail-meter paper">
      <span class="run-clock">${symbol('time')}<b>00:00</b></span>
      ${[0,1].map(i=>`<svg class="tracker t${i}" viewBox="-26 -26 52 52" aria-label="${names[i]}的爪印">${charm(i)}</svg>`).join('')}
    </div>
    <div class="trail-nav">
      ${btn('tr:home',icon('home')+'<span>回小镇</span>','paper town-link','aria-label="回小镇" title="回小镇"')}
      ${btn('room',icon('invite')+'<span>'+mode+'</span>','paper play-link','aria-label="'+mode+'" title="'+mode+'"')}
      ${btn('tr:reset',symbol('retry'),'paper','title="重新挑战 (R)" aria-label="重新挑战"')}
      ${btn('tr:pause',symbol('pause'),'paper','title="暂停和选关 (Esc)" aria-label="暂停和选关"')}
    </div>
  </header>
  <button class="trail-tip" data-do="tr:pause" title="点击查看完整玩法">${symbol('tip')}<span aria-live="polite"></span></button>`
}
function starbar(n){
  return `<div class="stars" aria-label="${n} 颗星">${[1,2,3].map(j=>icon('star',n>=j?'won-star':'dim')).join('')}</div>`
}
const again=()=>btn('tr:reset',symbol('retry')+'重新挑战','action')
const town=()=>btn('tr:home',icon('home')+'回小镇','action')
function takeBreak(t,s,status){
  const l=levels[t.level]
  return `<div class="paper adventure-card">
    <div class="trail-heading"><h2>${symbol('flag')}双人闯关</h2>
     ${btn('hints',hints?'提示开':'提示关','mini-tr','aria-pressed="'+hints+'" title="切换闯关提示"')}
     ${btn('sound',icon(settings.music?'music':'mute'),'mini-tr','aria-label="切换音乐"')}
     ${btn('audio:effects',settings.effects?'音效开':'音效关','mini-tr')}
     ${document.fullscreenEnabled?btn('full',document.fullscreenElement?'退出全屏':'全屏','mini-tr'):''}
    </div>
    <div class="stages">${levels.map((v,i)=>btn('tr:level:'+i,`<span>${n2(i+1)}</span>${starbar(s.records[i].stars)}<b>${v.name}</b>`,t.level===i?'current':'')).join('')}</div>
    ${hints?`<p class="lesson">${symbol('tip')}<span>${forInput(tips[t.level])}</span></p>`:''}
    <div class="trail-guide"><p>${dogFace(0)}<span>小白　A、D 移动，S 蹲下，W 二段跳，E 伸爪。</span></p>
    <p>${dogFace(1)}<span>小鸡毛　← → 移动，↓ 蹲下，↑ 跳跃，回车冲刺或传包裹。</span></p>
    <p>${icon('heart')}<span>在高处按住 E，下方的小鸡毛按住 ↓ 就能被拉起。蹲下再跳可从浮台落下。</span></p></div>
    <p class="goal-text">同色爪印都拿到后一起进屋。无跌落、${l.par} 秒内过关各加一星。${s.records[t.level].time?'最快 '+record(s.records[t.level].time):''}</p>
    ${t.hook?'':`<div class="restart-one">${names.map((n,i)=>status.peer&&i!==Number(status.role==='guest')?'':btn('tr:return:'+i,n+'回起点','mini-tr')).join('')}<small>单独返回记一次跌落</small></div>`}
    <div class="trail-choices">${town()}${again()}${btn('tr:resume','继续玩'+icon('arrow'),'action primary')}</div>
  </div>`
}
function result(t,s){
  const l=levels[t.level],last=t.level===levels.length-1
  return `<div class="paper adventure-card finished-card">
    ${starbar(t.stars)}
    <h2>${last?'牵着爪，一起到家啦！':l.name+' · 过关啦！'}</h2>
    <div class="finished-time">用时 ${record(t.time)}　·　最快 ${record(s.records[t.level].time)}</div>
    <div class="criteria">
    ${['两只小狗一起到家','全程不掉落','用时不超过 '+l.par+' 秒'].map((v,i)=>`<div>${icon('star',(!i||(i===1?!t.falls:t.time<=l.par))?'won-star':'dim')}${v}</div>`).join('')}
    </div>
    <p class="prize">${t.reward?icon('coin')+' +'+t.reward:''}${t.hearts?icon('heart')+' +'+t.hearts:''}${t.bonus?'　已完成今天的'+({cook:'做饭',work:'上班',play:'娱乐'})[l.daily]:' '}</p>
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
        <b class="player-pin">${i+1}P</b></div>`).join('')}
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
  const active=Math.abs(p.vx)>5
  const air=p.stand<0, dash=p.dash>0
  const reaching=t.hook||(!idx&&p.held.use&&p.stand>=0)
  const side=dash||air||active||reaching
  const squish=p.spring?.61:p.land>0?1-p.land*1.2:dash?.82:air&&p.vy<-250?1.07:1
  const pose=t.ready[idx]&&unlocked(t)?'happy':reaching?'hug':air||dash?'leap':active?'walk':'idle'
  const view=side?'side':'front'
  const sprite=el.querySelector('.runner-art')
  const stamp=pose+view+wear
  if(el.dataset.s!==stamp){
    el.dataset.s=stamp
    sprite.innerHTML=dogSVG(idx,pose,wear,view)
  }
  const gap=Math.abs(p.x-other.x),dy=Math.abs(p.y-other.y)
  const apart=gap<51&&dy<40?(51-gap)*.46*(1-dy/40)*(p.x===other.x?(idx?1:-1):p.x>other.x?1:-1):0
  const x=Math.max(24,Math.min(W-24,p.x+lag*p.vx+apart)),y=p.y+p.vy*lag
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
  const flip=reaching?(other.x<p.x?-1:1):side?p.face:1
  sprite.style.transform=`scale(${flip*(1+(1-squish)*.53)},${squish}) rotate(${dash?26:air?Math.max(-12,Math.min(15,p.vy/40)):0}deg)`
  if(el.dataset.fx&&el.dataset.fx!==String(p.fx)){
    const act=p.move
    if(act!=='land'||Math.abs(other.y-p.y)>6||other.land===0){
      burst(container,x,y-(['dash','break','spark'].includes(act)?38:3),act,p.face)
      if(act!=='land'&&!(act==='boost'&&p.spring)&&!(act==='pull'&&idx))sound(({jump:idx?'jump2':'jump',flip:'flip',boost:'boost',dash:'dash',break:'break',spark:'ding',fall:'miss',pass:'throw',pull:'heart',drop:'jump2'})[act]||'tap')
    }
  }
  if(el.dataset.fx!==String(p.fx))el.dataset.fx=String(p.fx)
}
function mechanisms(t,l,stage,fx){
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
  const latch=one('.plate1')
  if(t.latched&&!latch.classList.contains('on')){
    sound('go')
    burst(fx,l.pads[1][0],l.pads[1][1]-8,'latch')
  }
  latch.classList.toggle('on',t.latched)
  t.keys.forEach((v,i)=>one('.collect'+i).classList.toggle('taken',v))
  stage.classList.toggle('cleared',unlocked(t))
  stage.classList.toggle('smashed',t.broken)
  stage.classList.toggle('boosted',t.boosted)
}

// The DOM is retained through a run. A new level, a room change or a pause only
// rebuilds the parts whose contents have actually changed.
export function createView(root){
  let stamp='',phase='',header='',clock='',caption='',stage,runners,fx,keys,cover,lastDraw=''
  function draw(s,status,lag){
    const t=s.trip,l=levels[t.level]
    const code=[status.role,status.code,status.peer,status.connected].join('-')
    const id=[t.id,t.level,s.wear].join('/')
    const reset=id!==stamp
    if(reset){
      stamp=id;phase='';caption='';clock='';lastDraw=''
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
      header=code;clock='';caption='';lastDraw=''
      root.classList.toggle('paired',!!status.peer)
      keys=Array.from(root.querySelectorAll('[data-hold]'),b=>[b,...b.dataset.hold.split(':')])
    }
    const modal=t.phase+'-'+settings.music+'-'+settings.effects+'-'+!!document.fullscreenElement+'-'+code+'-'+hints
    if(phase!==modal){
      phase=modal
      root.querySelector('.trail-tip').hidden=!hints||t.phase!=='running'
      root.dataset.phase=t.phase
      root.dataset.level=String(t.level+1)
      root.querySelector('.trail-frame').inert=t.phase!=='running'
      cover.hidden=t.phase==='running'
      cover.innerHTML=cover.hidden?'':t.phase==='paused'?takeBreak(t,s,status):result(t,s)
      if(!cover.hidden)cover.querySelector('.primary')?.focus({preventScroll:true})
    }
    const moment=t.time+'|'+t.phase+'|'+lag+'|'+t.started+'|'+touch.matches
    if(lastDraw===moment)return
    lastDraw=moment
    const time=reading(t.time)
    if(clock!==time){root.querySelector('.run-clock b').textContent=time;clock=time}
    const next=forInput(hint(t))
    root.classList.toggle('headroom',t.duo.some(p=>p.y<238&&p.x>312&&p.x<888))
    if(caption!==next){root.querySelector('.trail-tip span').textContent=next;caption=next}
    const extrapolate=t.phase==='running'?Math.min(.05,lag):0
    mechanisms(t,l,stage,fx)
    t.duo.forEach((p,i)=>{
      runner(runners[i],i,t,s.wear[i],extrapolate,fx)
      root.querySelector('.t'+i).classList.toggle('got',t.keys[i])
      const label=root.querySelector('[data-pad="'+i+'"] .status-copy')
      const copy=t.ready[i]&&unlocked(t)?'到家啦':t.keys[i]?'已收集爪印':i?'找薄荷色爪印':'找粉色爪印'
      if(label&&label.textContent!==copy)label.textContent=copy
    })
    for(const [button,i,key] of keys){
      button.classList.toggle('pressed',t.duo[i].held[key])
      if(key==='use'&&i==='0')button.classList.toggle('passing',canPull(t))
      if(key==='down'&&i==='1')button.classList.toggle('passing',canPull(t)&&t.duo[0].held.use)
      if(key==='use'&&i==='1'){
        const pass=nearForPass(t)
        const info=button.querySelector('span'),txt=pass?'传包裹':'冲刺'
        if(info.textContent!==txt){
          info.textContent=txt
          button.setAttribute('aria-label','小鸡毛'+txt)
          button.title='小鸡毛'+txt
        }
        button.classList.toggle('passing',pass)
        button.classList.toggle('cool',!pass&&t.duo[i].used)
      }
    }
  }
  return {draw,remove(){stamp='';root.replaceChildren()}}
}
