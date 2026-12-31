// Scenery is drawn in the same coordinate system as the solid surfaces in trail.js.
import {icon} from './icons.js'

const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const round=n=>Math.round(n*10)/10
const g=(x,y,art,s=1)=>`<g transform="translate(${round(x)} ${round(y)}) scale(${s})">${art}</g>`
const use=(id,x,y,s=1)=>g(x,y,`<use href="#land-${id}"/>`,s)
function inset(name,x,y,size){
  return g(x-size/2,y-size/2,icon(name).replace('class="icon "', 'width="48" height="48"'),size/48)
}
const gradients=[
  ['soil','#ffca79','#d38a56'],['tip','#efce8b','#d78c4a'],
  ['grass','#d9f06d','#79bb52'],['petal','#ffcf9c','#ff7c7b'],
  ['leaf','#c7f593','#58cfa8'],['river','#82e2e2','#369dd3'],
  ['roof','#ffae77','#ed5f47'],['door','#ffe789','#fffce2'],
  ['wood','#ffd292','#d48749']
]
function definitions(){
  return `<defs>
    ${gradients.map(([id,a,b])=>`<linearGradient id="land-${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}
    <g id="land-stone" stroke="#ae6a41" stroke-width="1.6">
      <path fill="#d98e50" d="M-12 2Q-5-8 6-4L12 1Q9 8-6 6Q-13 5-12 2"/>
      <path d="M-7 0Q-1-4 5-2" fill="none" stroke="#ffcd8e"/>
    </g>
    <g id="land-sprig" stroke="#507f3e" stroke-width="1.8">
      <path fill="#a6d961" d="M-8 0Q-21-18-3-8Q-5-24 2-19Q6-15 5-8Q22-19 11-1"/>
      <path fill="none" d="M-2-3L-6-7M4-4L6-7" stroke="#70ac3b"/>
    </g>
    <g id="land-bush" stroke="#557944" stroke-width="2.3">
      <path fill="#88bc59" d="M-55 0Q-65-27-38-24Q-31-43-20-34Q-12-59 12-50Q28-46 26-31Q54-35 48-18Q64-20 62 0Z"/>
      <path fill="#b7d96c" stroke="none" d="M-54-10Q-58-25-37-21Q-34-37-20-32Q-7-57 11-47Q26-39 22-28Q47-34 45-16Q22-23 17-12Q4-30-11-15Q-27-26-35-13Z"/>
      <path d="M-8-39L-2-42M23-21L26-23M-32-14L-28-17" stroke="#e7ef89" stroke-width="4"/>
    </g>
    <g id="land-daisy" stroke="#776237" stroke-width="1.6">
      <path d="M0 0L1-15M1-6Q-14-18-9-9L0-3Q9-15 10-10Q10-4 1-4" fill="#91cb54"/>
      <path fill="#ffffe6" d="M1-23C-4-34-12-23-6-20C-18-18-10-10-5-14C-9-3 3-3 2-13C10-6 15-17 7-18C17-25 4-30 1-23Z"/>
      <circle cx="1" cy="-18" r="3.7" fill="#ffc13d"/>
    </g>
    <g id="land-mush" stroke="#754623" stroke-width="2">
      <path fill="#fff3c9" d="M-8 0L-6-16H5L8 0Z"/>
      <path fill="#ff8362" d="M-17-15Q-10-36 2-33Q11-34 17-16Q19-9 2-10Q-21-8-17-15Z"/>
      <g fill="#fff8d6" stroke="none"><circle cx="0" cy="-25" r="5"/><circle cx="-11" cy="-17" r="3"/><circle cx="10" cy="-18" r="3"/></g>
    </g>
    <path id="land-spark" d="M0-11Q2-2 9 0Q1 1 0 11Q-2 1-9 0Q-2-1 0-11" fill="#fff7aa" stroke="#d68a37" stroke-width="1.7"/>
    <g id="land-post" stroke-width="2.5">
      <path fill="url(#land-wood)" d="M-10 12L-10-49Q-9-57 1-56Q10-56 10-49L10 13Z"/>
      <ellipse cx="0" cy="-50" rx="10" ry="5" fill="#ffe2ab"/>
      <path d="M-9-36L9-39M-9-31L9-34M-9-26L9-29" stroke="#744731" stroke-width="4.7"/>
      <path d="M-9-36L9-39M-9-31L9-34M-9-26L9-29" stroke="#f6c976" stroke-width="2"/>
      <circle cy="4" r="2.75" fill="#915838"/>
    </g>
    <g id="land-lock" stroke-width="2.8">
      <path d="M-10 0V-10A10 10 0 0 1 10-10V0" fill="none" stroke-width="7"/>
      <path d="M-10 0V-10A10 10 0 0 1 10-10V0" fill="none" stroke="#fff5cc" stroke-width="2.5"/>
      <rect x="-17" y="-5" width="34" height="26" rx="7" fill="#ffd15c"/>
      <path d="M-12 1H6" stroke="#fff4ab"/>
      <circle cy="7" r="3.4" fill="#704631"/><path d="M0 8v5" stroke-width="4"/>
    </g>
  </defs>`
}

function hill([x,w,y],i){
  const island=i>1,h=island?57:696-y
  let seed=32+i*945+y
  const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  const n=Math.round(w/24)
  const scallop=repeat(n,j=>`q${round(w/n*.47)} ${round(7+rand()*13)} ${round(w/n)} 0`)
  const base=island?
    `M3 8H${w-3}V27Q${w-8} 43 ${w-33} 48L${w-63} 53Q${w*.4} 65 41 50Q9 45 4 26Z`:
    `M0 9H${w}V54l-6 9 6 11V143l-5 8 5 6V${h}H0V113l6-7-6-10V9Z`
  const detail=repeat(Math.floor(w*h/1570),()=>{
    const x=22+(w-44)*rand(),y=island?35+rand()*6:41+rand()*(h-56)
    return rand()<.42?use('stone',x,y,+(.45+rand()*.38).toFixed(2)):
      `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${2+Math.floor(rand()*4)}" ry="2.3" fill="${rand()>.5?'#bf7947':'#ffe19a'}" stroke="none"/>`
  })
  const little=repeat(Math.round(w/38),j=>`<path d="M${round(14+rand()*(w-28))} ${round(10+rand()*8)}l3-3 3 3 3-3" stroke="${j%2?'#7cb54a':'#e7f58a'}" stroke-width="2" fill="none"/>`)
  const tufts=(island?'':use('bush',i===0?6:w-24,6,1.35)+use('bush',i===0?57:w-69,7,.7))+
    use('sprig',13,3,.8)+use('daisy',26,3,.84)+use('sprig',w-22,3,.92)+
    (i===1?use('mush',w-29,3)+use('mush',w-50,4,.73):use('daisy',w-13,2,.67))+
    (i===0?use('mush',w-33,3,.73)+use('daisy',39,4,.59):'')
  return g(x,y,`${tufts}
    <path fill="url(#land-soil)" d="${base}"/>
    <path d="M4 12H${w-4}V24Q${w*.8} 38 ${w*.55} 35Q53 42 6 27Z" stroke="none" fill="#965128" opacity=".25"/>
    ${detail}
    <path fill="url(#land-grass)" stroke="#577038" d="M0 20${scallop}q7-19-5-20H5Q-6 1 0 20Z"/>
    <path d="M4 6H${w-4}" stroke="#edfa96" stroke-width="5"/>
    <path d="M4 .4H${w-4}" stroke="#628035" stroke-width="2.7"/>
    ${little}`)
}

function stream(night){
  const wave=repeat(31,()=>`q10-7 22 0t22 0`)
  return `<g class="water" opacity="${night?.84:1}">
    <path fill="url(#land-river)" d="M-40 581${wave}V680H-40Z" stroke="#2581a3" stroke-width="2.4"/>
    <g class="tide" fill="none" stroke="#e6fff5" stroke-width="3"><path d="M-40 588${wave}"/>
    ${repeat(21,i=>`<path opacity="${i%2?.6:.98}" d="M${321+(i*167)%656} ${602+i*7%51}h${6+i*9%25}m10 0h4"/>`)}
    </g></g>`
}
function house([x,y]){
  return g(x,y,`
    <ellipse cy="0" rx="86" ry="8" fill="#875834" opacity=".26" stroke="none"/>
    <path d="M38-103v-46h25v68" fill="#dd8867"/>
    <rect x="33" y="-153" width="35" height="11" rx="4" fill="#ffae7d"/>
    <path fill="#f9c16c" d="M-69-74L0-136L69-74V-7Q69 0 62 0H-62Q-69 0-69-7Z"/>
    <path fill="#ffe3a5" d="M-61-68L0-124L61-68V-9H-61Z" stroke="none"/>
    ${repeat(4,i=>`<path d="M-67 ${i*17-62}h134" stroke="#dea560" stroke-width="2"/>`)}
    <path fill="#b3563b" d="M-82-73Q-90-77-81-86L-9-141Q-1-147 7-142L84-85Q92-72 78-65L2-120L-73-65Q-81-61-82-73Z"/>
    <path fill="url(#land-roof)" stroke-width="3.5" d="M-86-81Q-94-90-81-99L-11-151Q-1-158 10-152L82-99Q97-88 84-78Q76-72 67-78L0-128L-68-77Q-79-70-86-81Z"/>
    <path fill="none" d="M-78-92L-28-130M-19-137L-12-142M17-139L54-111" stroke="#ffd28f" stroke-width="4.5"/>
    <path d="M-41 0V-33a41 41 0 0 1 82 0V0Z" fill="#bc7642"/>
    <path class="cabin-inside" d="M-34 0V-33a34 34 0 0 1 68 0V0Z" fill="#623d2a"/>
    <g class="gate-closed">
      <path d="M-31-2V-33a31 31 0 0 1 62 0V-2Z" fill="#ab6940"/>
      <path d="M-20-3V-54M-8-3V-60M6-3V-60M20-3V-54" stroke="#84502f" stroke-width="2"/>
      ${use('lock',0,-28,1)}
    </g>
    <g class="gate-open">${use('spark',-19,-33,.78)}${use('spark',16,-44,.6)}</g>
    <path d="M-16-100C-27-113-38-102-32-94C-39-83-24-77-16-88H16C26-77 39-83 32-94C38-103 24-113 16-100Z" fill="#fffbdb"/>
    ${inset('heart',0,-94,20)}
    ${use('sprig',-63,3,1.2)}${use('daisy',-55,3,.92)}${use('sprig',62,2,1.2)}
  `)
}


function plate([x,y],i){
  const color=i?'#60dcb7':'#ff8e84',edge=i?'#42a980':'#d65552'
  return g(x,y,`<g class="plate plate${i}">
    <ellipse class="pad-light" cy="-12" rx="49" ry="29" stroke="none" fill="${color}" opacity=".44"/>
    <g class="pressure">
      <rect x="-38" y="-16" width="76" height="22" rx="8" fill="${edge}"/>
      <rect x="-38" y="-16" width="76" height="12" rx="6" fill="${color}"/>
      <path d="M-29-12H-9M-3-12H1" stroke-width="3" stroke="#fff7e4"/>
    </g>
    <rect x="-45" y="0" width="90" height="9" rx="4.5" fill="#fdd482"/>
    <circle cy="5" r="14" fill="${color}"/>
    <text text-anchor="middle" y="10" font-size="14" fill="#52301c" stroke="none">${i+1}P</text>
    <g class="pad-marker"><path d="M-12-45Q-13-48-8-48H8Q13-48 12-45L3-34Q0-30-3-34Z" fill="${color}"/></g>
    <g class="pings">${use('spark',-43,-24,.83)}${use('spark',44,-15,.56)}</g>
  </g>`)
}
export function charm(i){
  return `<g stroke="#663c28" stroke-width="2.4">
    <circle r="22" cy="2" fill="${i?'#35a891':'#e66559'}"/>
    <circle r="22" cy="-1" fill="url(#land-${i?'leaf':'petal'})"/>
    <circle r="17" cy="-1" stroke="#fffbe4" stroke-width="2" fill="none"/>
    ${inset('paw',0,-2,31)}
    <path d="M-18-12L-14-16" stroke-width="3" stroke="#fff"/>
  </g>`
}
function token([x,y],i){
  return g(x,y,`<g class="collect collect${i}">
    <g class="bob">
      <circle r="34" fill="#fffbcc" opacity=".42" stroke="none"/>
      ${charm(i)}
      ${use('spark',-28,-14,.79)}${use('spark',26,13,.66)}
    </g>
  </g>`)
}
function barrier([x,y]){
  return g(x,y,`<g class="fence">
    ${repeat(3,i=>g(-17+i*17,0,`
      <path fill="url(#land-wood)" d="M-9-1L-9-133L0-${145+i%2*8}L9-133V0Z"/>
      <path d="M-3-124v22m0 11v12M4-24v18" stroke="#9a6038" stroke-width="1.7"/>
    `))}
    ${[-115,-36].map(y=>g(0,y,`<rect x="-30" y="-8" width="60" height="16" rx="3" fill="#dfa063"/><circle cx="-20" r="2.4"/><circle cx="20" r="2.4"/>`)).join('')}
    <path d="M6-135L1-110L9-101L-6-73L3-50L-5-12" fill="none" stroke-width="3.6"/>
    <circle cy="-74" r="21" fill="#76d9b4"/>
    <path fill="#ffe574" d="M3-91L-12-71H-2L-5-58L12-78H3Z"/>
  </g>`)
}
function crossing([x,w,y]){
  const n=Math.floor(w/32)
  return g(x,y,`
    <path d="M5 1H${w-5}" fill="none" stroke="#744124" stroke-width="3" stroke-dasharray="6 11" opacity=".45"/>
    <path d="M-2-30Q${w/2} 91 ${w+4}-30" fill="none" stroke="#95582c" stroke-width="4.5"/>
    <path d="M-2-29Q${w/2} 92 ${w+4}-29" fill="none" stroke="#facb7d" stroke-width="1.5"/>
    ${use('post',1,1,.88)}${use('post',w-1,1,.88)}
    <clipPath id="reach"><rect class="reach" x="-1" y="-45" height="90" width="0"/></clipPath>
    <g clip-path="url(#reach)">
      <path d="M1-29Q${w/2} 9 ${w-1}-29" fill="none" stroke="#92532c" stroke-width="4.5"/>
      ${repeat(n,j=>g(j*w/n,0,`
        <rect y="1" rx="4" width="${w/n-1}" height="18" fill="url(#land-wood)"/>
        <path d="M5 6H${w/n-7}" stroke="#ffe8ac" stroke-width="3"/>
        <circle cx="${w/n/2}" cy="13" r="1.8" stroke="none"/>
      `))}
    </g>`)
}
function transport([x,w,y,end],lift){
  const axle=lift?`<path d="M${x+16} ${end}V${y}M${x+w-16} ${end}V${y}" fill="none" stroke-width="5" stroke="#89502f"/>
    <path d="M${x+16} ${end}V${y}M${x+w-16} ${end}V${y}" stroke-width="2" stroke="#ffd688"/>
    <path d="M${x+16} ${end}h${w-32}" stroke="#815a38" stroke-dasharray="5 11" opacity=".5"/>`:
    `<path d="M${x} ${y+15}H${end+w}" stroke-dasharray="4 13" stroke-width="3" stroke="#955b34" opacity=".61"/>`
  return axle+`<g class="vehicle" transform="translate(${x} ${y})">
    <rect x="4" y="7" width="${w-8}" height="24" rx="12" fill="${lift?'#d27844':'#cf7741'}"/>
    <rect width="${w}" height="19" rx="9.5" fill="url(#land-wood)"/>
    <path d="M8 5H${w-8}" stroke="#ffeaaf" stroke-width="4"/>
    ${[14,w-14].map(x=>g(x,12,'<circle r="9" fill="#ffce83"/><circle r="3" fill="#bc8457"/>')).join('')}
    ${g(w/2,15,`<rect x="-27" y="-15" width="54" height="31" rx="12" fill="${lift?'#ffae98':'#fff4c9'}"/>
      <path fill="none" stroke-width="4" d="${lift?'M-11 4L0-5L11 4':'M-8-6L-15 0L-8 6M8-6L15 0L8 6'}"/>`)}
  </g>`
}
function swing(){
  const thorns=repeat(10,j=>`<path d="M-8-20L0-32L8-20Z" transform="rotate(${j*36})" fill="#f0bb76"/>`)
  return `<path class="cord" d="M751 244L751 459" stroke-width="5" stroke="#745027"/>
    <circle cx="751" cy="244" r="14" fill="#eda155"/>
    <circle cx="751" cy="244" r="6" fill="#ffdd85"/>
    <g class="swing">${thorns}<circle r="22" fill="#b56447"/>
      <path d="M-15-8L-6-4M15-8L6-4M-6 9Q0 4 6 9" stroke-width="3.6" fill="none"/>
      <circle r="2" cx="-8"/><circle r="2" cx="8"/>
    </g>`
}
function gift(){
  return `<g class="parcel" stroke="#693c24" stroke-width="2.5">
    <rect x="-21" y="-15" width="42" height="34" rx="4" fill="#f8c678"/>
    <path d="M-19-12L0 4L19-12" stroke="#b68145" fill="none"/>
    <path d="M-21-6L21-6M0-13V17" stroke="#f37e60" stroke-width="4"/>
    ${inset('heart',0,1,24)}
  </g>`
}
function springSpot(l){
  return g(l.mark,l.ground[0][2],`<g class="spring-spot">
    <ellipse rx="52" ry="8" fill="#fff4bc" stroke="#db8646" stroke-dasharray="6 5"/>
    <path fill="none" d="M-13-25L0-35L13-25M-13-10L0-20L13-10" stroke-width="8" stroke="#905435"/>
    <path fill="none" d="M-13-25L0-35L13-25M-13-10L0-20L13-10" stroke-width="4" stroke="#ffe36f"/>
  </g>`)
}
export function landscape(l){
  const night=l.mode==='night'
  return `<svg class="landscape" viewBox="0 0 1200 660" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7" stroke="#653f27" fill="#653f27" aria-hidden="true">
    ${definitions()}
    ${l.mode==='tether'?'':stream(night)}
    ${l.lift?transport(l.lift,true):''}
    ${l.ferry?transport(l.ferry,false):''}
    ${l.ground.map(hill).join('')}
    ${house(l.goal)}
    ${l.bridge?crossing(l.bridge):''}
    ${l.fence?barrier(l.fence):''}
    ${l.pads.map((pad,i)=>pad?plate(pad,i):'').join('')}
    ${l.keys.map(token).join('')}
    ${l.mark?springSpot(l):''}
    ${night?swing():''}
    ${l.mode==='parcel'?gift():''}
    <g class="ribbon" fill="none"><path class="string" stroke="#874633" stroke-width="6"/><path class="string" stroke="#ff9281" stroke-width="3.6" stroke-dasharray="5 3"/><g class="knot">${inset('heart',0,0,31)}</g></g>
  </svg>`
}
