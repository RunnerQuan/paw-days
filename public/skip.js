// One revolution per beat. The rope touches the deck at half a turn.
// Only the host advances the phase. Each guest draws the very same sweep.
const beats=[2,1.88,1.72,1.58,1.42,1.26]
const deck=535
export function makeSkip(){
  return {phase:.25,score:0,streak:0}
}
export function validSkip(r){
  return !!r&&Number.isFinite(r.phase)&&r.phase>=0&&r.phase<1&&
    Number.isInteger(r.score)&&r.score>=0&&r.score<=beats.length&&
    Number.isInteger(r.streak)&&r.streak>=0&&r.streak<=r.score&&
    (r.last===undefined||(Number.isInteger(r.last)&&r.last>=0&&r.last<=3))
}
export function stepSkip(t,dt){
  const r=t.skip
  if(t.latched){
    r.phase=Math.min(.999,r.phase+dt*.84)
    return
  }
  for(const p of t.duo){
    if(p.x<217||p.x>869){
      p.x=Math.max(217,Math.min(869,p.x))
      p.vx=0
    }
  }
  const before=r.phase
  r.phase=(before+dt/beats[r.score])%1
  if(before>=.5||r.phase<.5)return
  const clear=t.duo.map(p=>p.y<=deck-11)
  // The gate uses lifetime contributions. Pins report only this sweep.
  r.last=Number(clear[0])+2*Number(clear[1])
  clear.forEach((ok,i)=>{if(ok)t.keys[i]=true})
  if(clear.every(Boolean)){
    r.score++
    r.streak++
    t.latched=r.score===beats.length
  }else{
    t.falls++
    r.streak=0
  }
}

const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function crab(x,side,body,claw){
  return `<g transform="translate(${x} 496) scale(${side} 1)" stroke="#713f2a" stroke-width="3.2">
    <ellipse rx="59" ry="8" cy="38" stroke="none" fill="#804627" opacity=".23"/>
    <g fill="none">
      <path d="M-36-1Q-59-2-61-27M37-1Q61-3 62-31M-31 9Q-56 12-55 27M-27 17Q-43 24-40 34M31 9Q56 12 55 27M27 17Q43 24 40 34" stroke-width="12"/>
      <path d="M-36-1Q-59-2-61-27M37-1Q61-3 62-31M-31 9Q-56 12-55 27M-27 17Q-43 24-40 34M31 9Q56 12 55 27M27 17Q43 24 40 34" stroke="${body}" stroke-width="6"/>
    </g>
    <path d="M-37-16Q-26-30 0-28Q42-28 43 1Q42 27 0 28Q-48 27-37-16Z" fill="${body}"/>
    <path d="M-25 16Q-5 6 24 16Q21 24 0 25Q-20 25-25 16" fill="#fff0b6" stroke="none"/>
    <path d="M-58-17Q-89-18-80-49Q-77-55-65-40Q-60-63-51-53Q-36-35-58-17Z" fill="${claw}"/>
    <path d="M61-17Q42-28 49-53Q55-62 63-39Q77-56 81-47Q90-23 61-17Z" fill="${claw}"/>
    <path d="M-14-18L-20-35M14-18L20-35" fill="none" stroke-width="6"/>
    <g fill="#fffbed"><circle cx="-19" cy="-31" r="10"/><circle cx="19" cy="-31" r="10"/></g>
    <g fill="#47312a" stroke="none"><circle cx="-16" cy="-30" r="4.5"/><circle cx="22" cy="-30" r="4.5"/></g>
    <path d="M-6-8Q0 1 8-8" fill="none"/>
    <path d="M-23-5h6M19-5h6" stroke="#ffaba3" stroke-width="6"/>
    <path d="M-75-34l3 6M-54-43v2M53-38l1 5" fill="none" stroke="#fff4cb" stroke-width="4"/>
  </g>`
}
function bunting(){
  return `<g stroke="#7e5130">
    <path d="M-5 5Q600 225 1205 5" fill="none" stroke-width="4.6"/>
    <path d="M-5 5Q600 225 1205 5" fill="none" stroke="#ffde8e" stroke-dasharray="4 9" stroke-width="2.8"/>
    ${repeat(6,i=>{
      const x=290+i*124,u=(x+5)/1210,y=5+440*u*(1-u)
      return `<g transform="translate(${x} ${y.toFixed(2)}) rotate(${(i-2.5)*4})">
        <path d="M0 0v22" fill="none"/>
        <circle r="5.6" fill="${i%2?'#72dfce':'#ff8a78'}"/>
        <g transform="translate(0 43)">
          <g class="skip-shell" fill="#fff5da">
            <path d="M-14-18Q-26-18-24-7Q-33-1-25 8L-12 21Q0 26 12 21L25 8Q33-1 24-7Q26-18 14-18Q9-27 0-23Q-9-27-14-18Z"/>
            <path d="M-12 20l-2 5Q0 31 14 25l-2-5Z"/>
            <path d="M-17-11L-8 9M-6-16L-3 8M6-16L3 8M17-11L8 9" stroke-width="3.3" stroke="white" fill="none"/>
            <circle r="6" cy="15" fill="#fffcf0" stroke-width="2"/>
          </g>
        </g>
      </g>`
    })}
  </g>`
}

export function skipArt(){
  return `<g class="seaside">
    <defs>
      <linearGradient id="deck-face" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#fbc18a"/><stop offset="1" stop-color="#d18957"/>
      </linearGradient>
      <linearGradient id="shell-gold" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#fff597"/><stop offset="1" stop-color="#ff8a42"/>
      </linearGradient>
    </defs>
    ${bunting()}
    <path d="M-5 557H1205V668H-5Z" fill="url(#deck-face)"/>
    ${repeat(9,i=>`<path d="M${i*153-16} 564l-17 112h48l13-112" fill="#b76e48" stroke="#854c31"/>`)}
    <path d="M-5 563H1205" stroke="#ad6041" stroke-width="13"/>
    ${repeat(13,i=>`<g transform="translate(${i*96-24} 535)" stroke-width="3">
        <rect width="97" height="29" rx="5" fill="${i%2?'#eaa567':'#efa964'}"/>
        <rect width="97" height="16" rx="5" fill="${i%2?'#ffde98':'#ffcf82'}"/>
        <path d="M15 6h32m9 0h4" stroke="#fff5bd" stroke-width="4"/>
        <circle cx="84" cy="8" r="2.2" stroke="none" fill="#ac6d41"/>
      </g>`)}
    <ellipse class="rope-shadow" cx="543" cy="534" rx="328" ry="5" stroke="none" fill="#7b432f" opacity=".25"/>
    <path class="rope-glow" d="M222 540H864" stroke="#fffbd0" stroke-width="7" opacity="0"/>
    ${crab(99,1,'#ff9569','#ff6f5a')}
    ${crab(987,-1,'#76dacb','#45c6b9')}
    <g class="skip-line" fill="none" stroke-width="11" stroke="#723c2b">
      <path/><path stroke="#ff7b54" stroke-width="6.5"/><path stroke="#fff6cf" stroke-dasharray="8 12" stroke-width="6.5" stroke-linecap="butt"/>
      <circle cx="164" cy="457" r="7" stroke-width="3" fill="#ffc538"/>
      <circle cx="922" cy="457" r="7" stroke-width="3" fill="#ffc538"/>
    </g>
  </g>`
}

const cache=new WeakMap()
export function drawSkip(t,stage,sound,lag=0){
  const r=t.skip
  let v=cache.get(stage)
  if(!v){
    const back=stage.querySelector('.skip-line')
    const front=stage.ownerDocument.createElementNS(stage.namespaceURI,'svg')
    front.setAttribute('viewBox','0 0 1200 660')
    front.setAttribute('preserveAspectRatio','none')
    front.setAttribute('aria-hidden','true')
    front.classList.add('rope-front')
    front.append(back.cloneNode(true))
    stage.after(front)
    v={back,front,lines:[back,front].map(el=>[...el.querySelectorAll('path')]),
      shadow:stage.querySelector('.rope-shadow'),glow:stage.querySelector('.rope-glow'),
      shells:stage.querySelectorAll('.skip-shell'),score:r.score,falls:t.falls}
    v.shells.forEach((el,i)=>{if(i<r.score)el.setAttribute('fill','url(#shell-gold)')})
    cache.set(stage,v)
  }
  if(r.score!==v.score){
    for(let i=v.score;i<r.score;i++){
      v.shells[i].setAttribute('fill','url(#shell-gold)')
      v.shells[i].classList.add('full')
    }
    sound(t.latched?'win':'shell'+r.score)
    v.score=r.score
  }
  if(v.falls!==t.falls){
    sound('miss')
    v.falls=t.falls
  }
  const phase=t.latched?Math.min(.999,r.phase+lag*.84):(r.phase+lag/beats[r.score])%1
  const near=phase>.5&&!t.latched
  v.front.style.display=near?'block':'none'
  v.back.style.display=near?'none':'inline'
  const depth=(1-Math.cos(2*Math.PI*phase))*.5
  const y=(222+308*depth).toFixed(1)
  // The bottom is flat across both lanes. The rope passes in front on its
  // upward swing and behind the players as it comes back down.
  const span=depth*depth*123
  const edge=(345-span).toFixed(1)
  const d=`M164 457C178 457 189 ${y} ${edge} ${y}H${1086-edge}C897 ${y} 908 457 922 457`
  const paths=v.lines[Number(near)]
  for(const path of paths)path.setAttribute('d',d)
  paths[2].setAttribute('stroke-dashoffset',(-phase*80).toFixed(1))
  v.shadow.setAttribute('opacity',(depth*.28).toFixed(2))
  // Give the same lead time at every speed, including the final 1.26 s beat.
  const left=t.started&&!t.latched?(.5-phase)*beats[r.score]:0
  const light=Math.max(0,1-Math.abs(left-.22)/.22)
  v.glow.setAttribute('opacity',light.toFixed(2))
  if(t.latched)v.back.setAttribute('opacity',Math.max(0,1-(phase-.5)*2.2))
}
