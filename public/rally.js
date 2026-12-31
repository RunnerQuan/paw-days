// A one-row arch leaves the lower two thirds of the court free for the dogs.
// Only the bit mask and the ball travel over the wire, never the artwork.
const stars=[[174,222],[316,185],[458,162],[600,154],[742,162],[884,185],[1026,222]]
const all=(1<<stars.length)-1
const radius=23, gravity=330, ceiling=109, ground=536, reach=63
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const between=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b

export function makeRally(){
  return {x:426,y:287,vx:-50,vy:34,mask:all,last:-1,next:1,delay:0,lock:0,live:false,relay:false}
}

export function validRally(r){
  return !!r&&typeof r==='object'&&!Array.isArray(r)
    &&between(r.x,radius,1200-radius)&&between(r.y,ceiling,ground+radius)
    &&between(r.vx,-410,410)&&between(r.vy,-550,820)
    &&Number.isInteger(r.mask)&&between(r.mask,0,all)
    &&[-1,0,1].includes(r.last)&&[0,1].includes(r.next)
    &&between(r.delay,0,.4)&&between(r.lock,0,.24)&&typeof r.live==='boolean'&&typeof r.relay==='boolean'
    &&(!r.live||r.last!==-1)&&(!r.relay||r.last!==-1)
}

function closest(mask,x){
  let target=null
  for(let j=0;j<stars.length;j++){
    if((mask&(1<<j))&&(!target||Math.abs(x-stars[j][0])<Math.abs(x-target[0])))target=stars[j]
  }
  return target
}

// Give the next serve to a dog who has yet to play. Leave a short run-up on
// either side, so two parked players cannot farm a level through re-serves.
function serve(t){
  const r=t.rally,i=t.keys[0]===t.keys[1]?r.next:Number(t.keys[0])
  const anchor=t.duo[i].x,other=t.duo[1-i].x
  const aim=closest(r.mask,anchor)?.[0]??600
  const side=aim>anchor?1:-1
  const step=[110,-110,199,-199,288,-288].find(d=>{
    const x=anchor+side*d
    return x>48&&x<1152&&Math.abs(x-other)>84
  })
  const dx=side*step
  r.vx=48*Math.sign(dx)
  r.x=anchor+dx-r.vx*.85
  r.y=287;r.vy=34;r.next=1-i;r.last=-1;r.delay=.32;r.lock=0;r.live=false;r.relay=false
  t.falls++
}

function head(t){
  const r=t.rally
  let best=Infinity,index=-1
  for(let i=0;i<2;i++){
    const p=t.duo[i],dx=Math.abs(r.x-p.x)
    if(p.hit||dx>reach)continue
    const contact=p.y-(p.spring?50:78)-radius+12*(dx/reach)**2
    // A rising dog and a falling ball can cover 14 pixels in the same tick.
    if(r.y<contact||r.y>contact+23)continue
    const score=dx+(r.last===i?1:0)
    if(score<best){index=i;best=score}
  }
  return index
}

function volley(t,i){
  const r=t.rally,p=t.duo[i]
  const dx=r.x-p.x
  const natural=clamp(dx*3.6+p.vx*.41+r.vx*.23,-305,305)
  r.relay=r.last>=0&&r.last!==i
  r.last=i;r.live=true;r.lock=.2
  r.vy=-Math.sqrt(2*gravity*(r.y-ceiling)+80**2)
  // Estimate where this shot will cross the arch. A clean hand-off to the
  // partner gives a stronger assist, particularly on the last isolated star.
  const target=closest(r.mask,r.x+natural*.56)
  r.vx=natural
  if(target){
    const distance=Math.max(0,r.y-target[1]-23-radius)
    const eta=2*distance/(-r.vy+Math.sqrt(r.vy*r.vy-2*gravity*distance))
    const ideal=(target[0]-r.x)/Math.max(.31,eta)
    const power=r.relay?390:310,help=r.relay?1:.62
    r.vx=clamp(natural+(ideal-natural)*help,-power,power)
  }else r.vx=clamp((t.duo[1-i].x-r.x)*.42,-252,252)
  t.keys[i]=true
  p.move='spark';p.fx++
}

function hitBrick(r){
  for(let j=0;j<stars.length;j++){
    const bit=1<<j
    if(!(r.mask&bit))continue
    const [x,y]=stars[j]
    // Circle against a rectangle with 14px corners. Motion at 120Hz is
    // less than the bevel thickness, even during a fast relay.
    const dx=Math.max(0,Math.abs(r.x-x)-43),dy=Math.max(0,Math.abs(r.y-y)-11)
    if(dx*dx+dy*dy>(radius+14)**2)continue
    r.mask&=~bit
    r.live=false
    const next=closest(r.mask,r.x)?.[0]??600
    r.vx=clamp(r.vx*.38+132*Math.sign(next-r.x),-188,188)
    r.vy=82
    return
  }
}

export function stepRally(t,dt){
  if(t.latched)return
  const r=t.rally
  if(r.delay>0){r.delay=Math.max(0,r.delay-dt);return}
  r.lock=Math.max(0,r.lock-dt)
  r.vy+=gravity*dt
  r.x+=r.vx*dt;r.y+=r.vy*dt
  if(r.x<radius||r.x>1200-radius){
    r.x=clamp(r.x,radius,1200-radius)
    r.vx=-r.vx
  }
  if(r.y<ceiling){
    r.y=ceiling;r.vy=87
    r.vx=clamp(r.vx,-206,206)
  }
  if(r.y>ground+radius)return serve(t)
  if(r.vy>0&&!r.lock){
    const i=head(t)
    if(i>=0)volley(t,i)
  }
  if(r.live)hitBrick(r)
  if(!r.mask&&t.keys[0]&&t.keys[1])t.latched=true
}

const flavors=[
  ['#ffdfde','#ff959e','#ed6875'],
  ['#ddfff2','#71e4c5','#3bb795'],
  ['#fff8d4','#ffda75','#f8a84e']
]

function brick([x,y],i){
  const flavor=[0,1,0,2,1,0,1][i]
  const flecks=Array.from({length:8},(_,j)=>{
    const a=(j+.15)*Math.PI/4
    return `<use href="#rally-glint" fill="${['#fff6bc','#ffb2bf','#f9cf6a','#adffe2'][j%4]}"
      style="--rx:${Math.round(84*Math.cos(a))}px;--ry:${Math.round(64*Math.sin(a))}px;--turn:${j%2?105:-120}deg"/>`
  }).join('')
  return `<g class="rally-block" transform="translate(${x} ${y})">
    <g class="rally-cookie">
      <rect x="-56" y="-19" width="112" height="45" rx="15" fill="${flavors[flavor][2]}"/>
      <path fill="url(#rally-sugar${flavor})" d="M-39-25Q-55-25-56-10L-56 3Q-56 17-39 18H40Q56 17 56 3L56-10Q55-24 40-25Z"/>
      <path d="M-48-11Q-46-18-37-18H-27M32-18H40" stroke="#fffef7" stroke-width="4.3" fill="none"/>
      <path d="M-45 11L-32 11M32 11H45" stroke="#fff4dd" stroke-width="2" opacity=".6"/>
      <g fill="#fffadc" stroke="none">
        <use href="#rally-glint" transform="translate(-35 -2) scale(.77)"/>
        <use href="#rally-glint" transform="translate(35 -2) scale(.77)"/>
        <circle cx="44" cy="2" r="2.2"/><circle cx="-44" cy="2" r="2.2"/>
      </g>
      <g transform="rotate(${(i-3)*2.5})">
        <use href="#rally-starfish"/>
        ${i%3===1?'<path d="M-9-4L-4-2L-9 0" stroke-width="2.2" fill="none"/>':'<ellipse cx="-6" cy="-2" rx="1.72" ry="2.6" stroke="none"/>'}
        <ellipse cx="6" cy="-2" rx="1.72" ry="2.6" stroke="none"/>
        <path d="M-3 2Q0 6 3 2" stroke-width="2" fill="none"/>
      </g>
    </g>
    <g class="rally-flare" stroke-width="1.5">${flecks}</g>
  </g>`
}

export function rallyArt(){
  return `<g class="rally-game" fill="#65391f" stroke="#65391f" stroke-linejoin="round" stroke-linecap="round" stroke-width="3">
    <style>
      .runner.near-ball .player-pin{opacity:.06}
      .rally-game .rally-flare,.rally-game .rally-spent .rally-cookie{display:none}
      .rally-game .rally-pop .rally-flare{display:inline}
      .rally-game .rally-pop .rally-flare use{animation:rally-burst .5s cubic-bezier(.2,.65,.39,1) both}
      @keyframes rally-burst{
        from{opacity:1;transform:scale(.75)}
        42%{opacity:1}
        to{opacity:0;transform:translate(var(--rx),var(--ry)) rotate(var(--turn)) scale(.42)}
      }
      .rally-game .rally-hot .rally-stream{fill:#fff8ad;opacity:1}
      .rally-game .rally-done{opacity:0;transition:opacity .16s}
    </style>
    <defs>
      ${flavors.map(([a,b],i)=>`<linearGradient id="rally-sugar${i}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}
      <linearGradient id="rally-caramel" x2=".1" y2="1"><stop stop-color="#fff6a8"/><stop offset=".51" stop-color="#ffdf57"/><stop offset="1" stop-color="#ffa841"/></linearGradient>
      <radialGradient id="rally-light"><stop stop-color="#fffacd" stop-opacity=".95"/><stop offset=".45" stop-color="#fff8bc" stop-opacity=".67"/><stop offset="1" stop-color="#fff9cf" stop-opacity="0"/></radialGradient>
      <path id="rally-glint" d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9Z"/>
      <g id="rally-starfish" stroke-width="2.65">
        <path fill="url(#rally-caramel)" d="M-6-18Q0-34 6-18L10-10L19-9Q34-8 22 3L15 9L16 17Q18 30 6 23L0 19L-9 24Q-20 29-16 13L-15 9L-23 1Q-32-9-18-9L-10-10Z"/>
        <path d="M-5-14L-2-19M-17-4H-13" fill="none" stroke="#fffde5" stroke-width="3.2"/>
        <path d="M-13 3L-10 3M10 3H13" stroke="#ff9679" stroke-width="3"/>
      </g>
    </defs>
    ${stars.map(brick).join('')}
    <g class="rally-flight">
      <ellipse class="rally-shadow" cy="535" rx="24" ry="5" fill="#5f3925" stroke="#fff6ae" stroke-width="3" opacity=".34"/>
      <g class="rally-ball" transform="translate(426 287)">
        <circle r="51" fill="url(#rally-light)" stroke="none"/>
        <g class="rally-stream" fill="#fff9d8" stroke="none" opacity=".83">
          <path d="M-12-14Q-31-8-62 0Q-34 6-12 13Z" opacity=".54"/>
          <use href="#rally-glint" transform="translate(-42 -9) scale(.82)"/>
          <use href="#rally-glint" transform="translate(-71 2) scale(.52)"/>
          <circle cx="-35" cy="8" r="3.4" fill="#ffacac"/><circle cx="-58" cy="8" r="2.4"/>
        </g>
        <g class="rally-turn">
          <circle r="23" fill="#fffdeb"/>
          <path d="M-5-22Q-15-11-2 0Q0-16 16-16A23 23 0 0 0-5-22" stroke="none" fill="#ff8596"/>
          <path d="M21 9Q17-4 0 0Q15 6 5 22Q16 20 21 9" stroke="none" fill="#50dcb9"/>
          <path d="M-17 15Q-3 14 0 0Q-13 6-21-9A23 23 0 0 0-17 15" stroke="none" fill="#ffc557"/>
          <circle r="23" stroke-width="3.4" fill="none"/>
          <circle r="5" stroke-width="2" fill="#ffdd60"/>
        </g>
        <path d="M-15-7Q-13-13-6-15M-1-16H0" stroke-width="3.75" stroke="#fff" fill="none"/>
      </g>
    </g>
  </g>`
}

const cache=new WeakMap()
export function drawRally(t,stage,sound,lag=0){
  let v=cache.get(stage)
  if(!v){
    const one=name=>stage.querySelector('.rally-'+name)
    v={blocks:stage.querySelectorAll('.rally-block'),runners:stage.parentElement.querySelectorAll('.runner'),
      flight:one('flight'),ball:one('ball'),turn:one('turn'),stream:one('stream'),shadow:one('shadow')}
    cache.set(stage,v)
  }
  const r=t.rally
  // A reconnect paints a fresh stage. Sound only changes seen since then.
  if(v.mask!==undefined){
    if(t.latched&&!v.latched)sound?.('go')
    else if(v.mask&~r.mask)sound?.(r.relay?'heart':'pop')
    else if(t.falls>v.falls&&r.delay>0)sound?.('miss')
  }
  v.latched=t.latched;v.falls=t.falls
  if(v.mask!==r.mask){
    v.blocks.forEach((el,j)=>{
      const spent=!(r.mask&(1<<j))
      el.classList.toggle('rally-spent',spent)
      if(!spent)el.classList.remove('rally-pop')
      else if(v.mask&(1<<j))el.classList.add('rally-pop')
    })
    v.mask=r.mask
  }
  v.runners.forEach((el,i)=>{
    const p=t.duo[i]
    el.classList.toggle('near-ball',!t.latched&&Math.abs(p.x-r.x)<70&&Math.abs(p.y-105-r.y)<65)
  })
  v.flight.classList.toggle('rally-done',t.latched)
  if(t.latched)return
  // Fill the short gaps between room snapshots without predicting any hits.
  const flight=Math.max(0,lag-r.delay)
  const x=clamp(r.x+r.vx*flight,radius,1200-radius).toFixed(1)
  const y=clamp(r.y+r.vy*flight+.5*gravity*flight*flight,ceiling,ground+radius).toFixed(1)
  const scale=clamp(1-(r.delay-lag)/.32,.02,1)
  v.ball.classList.toggle('rally-hot',r.relay)
  v.ball.setAttribute('transform',`translate(${x} ${y}) scale(${scale})`)
  // Keep the shadow directly under the ball and brighten it on descent.
  const falling=r.vy+gravity*flight>0?clamp((y-205)/230,0,1):0
  v.shadow.setAttribute('transform',`translate(${x} 0) scale(${scale*(.4+y/700+.58*falling)} 1)`)
  v.shadow.setAttribute('opacity',(.34+.52*falling).toFixed(2))
  v.turn.setAttribute('transform',`rotate(${Math.round((t.time+lag)*169)%360})`)
  const angle=Math.round(Math.atan2(r.vy,r.vx)*180/Math.PI)
  const length=Math.min(1.34,Math.hypot(r.vx,r.vy)/412)*(r.relay?1.25:1)
  v.stream.setAttribute('transform',`rotate(${angle}) scale(${length.toFixed(2)} 1)`)
}
