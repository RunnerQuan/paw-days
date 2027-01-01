// Shared world, expressed in design pixels. The room host runs fixed 120 Hz physics.
import {makeRally,validRally,stepRally} from './rally.js'
import {makeSkip,validSkip,stepSkip} from './skip.js'
export const W=1200, H=660, STEP=1/120
export const PULL_TIME=.48
export const levels=[
  {
    name:'溪谷吊桥',sky:'valley',par:35,
    ground:[[0,350,520],[776,424,520],[390,177,345],[788,172,426]],
    start:[76,182],goal:[1096,520],
    pads:[[286,520],[873,426]],keys:[[475,294],[641,472]],
    bridge:[350,426,520],mode:'bridge'
  },{
    name:'树屋升降梯',sky:'grove',par:43,
    ground:[[0,465,529],[893,307,529],[210,192,345],[700,338,272]],
    start:[74,179],goal:[1106,529],
    pads:[[307,345],[961,272]],keys:[[760,479],[777,226]],
    lift:[465,184,529,272],bridge:[465,428,529],fence:[869,272],mode:'lift'
  },{
    name:'苹果树上的早餐',sky:'orchard',par:49,daily:'cook',
    ground:[[0,450,527],[941,259,488],[296,337,313],[673,140,393]],
    start:[74,176],goal:[1092,488],
    pads:[null,[552,313]],keys:[[742,348],[396,265]],
    ferry:[450,162,527,784,5.4],fence:[473,313],boost:1,mode:'spring'
  },{
    name:'山谷快递员',sky:'valley',par:48,daily:'work',
    ground:[[0,470,526],[869,331,526],[272,222,335],[609,165,282],[896,114,350]],
    start:[83,183],goal:[1103,526],
    pads:[[427,335],[953,526]],keys:[[690,234],[805,479]],
    fence:[710,526],bridge:[470,399,526],mode:'parcel'
  },{
    name:'星光回家路',sky:'moonlit',par:63,daily:'play',
    ground:[[0,368,533],[869,331,513],[221,248,270],[560,140,231],[874,142,420]],
    start:[81,188],goal:[1110,513],
    pads:[[390,270],[949,420]],keys:[[627,184],[995,470]],
    ferry:[368,158,533,714,6],fence:[896,513],boost:0,mode:'night'
  },{
    name:'云端牵爪',sky:'dawn',par:54,
    ground:[[0,333,530],[896,304,520],[305,212,347],[750,206,347]],
    start:[84,185],goal:[1103,520],
    pads:[[456,347],[900,347]],keys:[[641,191],[844,302]],
    bridge:[517,233,347],fence:[783,347],mode:'tether'
  },{
    name:'星星接力',mode:'rally',sky:'moonlit',par:36,
    ground:[[0,1200,536]],start:[270,840],goal:[1100,536],pads:[null,null],keys:[]
  },{
    name:'海风跳绳',mode:'skip',sky:'sea',par:23,
    ground:[[0,1200,535]],start:[385,690],goal:[1102,535],pads:[null,null],keys:[]
  }
]
const bound=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const approach=(x,dest,step)=>x+bound(dest-x,-step,step)
const bool=x=>typeof x==='boolean'
export const levelIndex=n=>Number.isInteger(n)&&n>=0&&n<levels.length
export const comboLimit=level=>[3,3,4,4,4,4,7,6][level]
export const emptyRecords=()=>levels.map(()=>({stars:0,time:0}))
export const goodRecord=v=>!!v&&Number.isInteger(v.stars)&&v.stars>=0&&v.stars<=3&&Number.isFinite(v.time)&&v.time>=0
const blank=()=>({l:false,r:false,down:false,jump:false,use:false})
function pup(x,y) {
  return {x,y,vx:0,vy:0,face:1,stand:0,air:0,dash:0,cool:0,used:false,coyote:.1,buffer:0,
    held:blank(),spring:false,hit:0,flash:0,land:0,safe:[x,y,0],fx:0,move:'idle'}
}
export function createTrail(level,id){
  const l=levels[level]
  return {id,level,phase:'running',time:0,sub:0,started:false,falls:0,lit:false,latched:false,
    combo:{current:0,best:0},
    rally:l.mode==='rally'?makeRally():null,skip:l.mode==='skip'?makeSkip():null,
    advance:0,drive:0,boosted:false,broken:false,keys:[false,false],parcel:l.mode==='parcel'?1:-1,
    flight:0,from:[0,0],ready:[false,false],wait:0,duo:l.start.map(x=>pup(x,l.ground[0][2])),
    reward:0,stars:0,hearts:0,bonus:false,hook:null,linked:false}
}
export function releaseTrail(t,i){
  if(!t)return
  t.duo.forEach((p,j)=>{
    if(i===undefined||i===j){p.held=blank();p.buffer=0;p.spring=false}
  })
}
const validVector=(o,n)=>Array.isArray(o)&&o.length===n&&o.every(x=>Number.isFinite(x)&&Math.abs(x)<1e5)
const validTwo=(o,test)=>Array.isArray(o)&&o.length===2&&test(o[0])&&test(o[1])
export function validTrail(t){
  if(t===null)return true
  if(!t||!levelIndex(t.level)||!Number.isSafeInteger(t.id)||!['running','won','paused'].includes(t.phase))return false
  if(t.combo!==undefined){
    const c=t.combo,limit=comboLimit(t.level)
    if(!c||!Number.isInteger(c.current)||!Number.isInteger(c.best)||c.current<0||c.current>c.best||c.best>limit)return false
  }
  if(levels[t.level].mode==='rally'?!validRally(t.rally):t.rally!=null)return false
  if(levels[t.level].mode==='skip'?!validSkip(t.skip):t.skip!=null)return false
  if(t.skip&&(t.skip.score===6)!==t.latched)return false
  if(t.cheers!==undefined&&(t.phase!=='won'||![1,2,3].includes(t.cheers)))return false
  const numbers=['time','sub','falls','advance','drive','flight','wait','reward','stars','hearts']
  return numbers.every(k=>Number.isFinite(t[k])&&t[k]>=0&&t[k]<1e8)
    && ['started','lit','latched','boosted','broken','bonus','linked'].every(k=>bool(t[k]))
    && (t.hook===null||(t.hook&&Number.isFinite(t.hook.left)&&t.hook.left>0&&t.hook.left<=PULL_TIME&&validVector(t.hook.from,2)&&validVector(t.hook.to,3)))
    && [-1,0,1].includes(t.parcel)&&validTwo(t.keys,bool)&&validTwo(t.ready,bool)&&validVector(t.from,2)
    && validTwo(t.duo,p=>!!p&&validVector(p.safe,3)&&[1,-1].includes(p.face)&&Number.isInteger(p.stand)
      && ['x','y','vx','vy','dash','cool','hit','fx','flash','land','air','coyote','buffer'].every(k=>Number.isFinite(p[k])&&Math.abs(p[k])<1e6)
      && ['idle','run','jump','flip','dash','boost','pass','fall','land','break','spark','pull','drop'].includes(p.move)
      && bool(p.spring)&&bool(p.used)&&p.held&&Object.keys(blank()).every(k=>bool(p.held[k])))
}
function fx(p,move){p.move=move;p.fx++}
export function platforms(t){
  const l=levels[t.level],out=[...l.ground]
  if(l.lift){
    const [x,w,y,top]=l.lift
    out.push([x,w,y+(top-y)*t.advance,'lift'])
  }
  if(l.bridge){
    const [x,w,y]=l.bridge
    const on=l.mode==='lift'?t.drive:t.advance
    out.push([x,w*on,y,'bridge'])
  }
  if(l.ferry){
    const [x,w,y,end,duration]=l.ferry
    out.push([x+(end-x)*(.5-.5*Math.cos(2*Math.PI*t.drive/duration)),w,y,'ferry'])
  }
  return out
}
export function nearForPass(t){
  const [a,b]=t.duo
  return t.parcel===1&&a.stand===2&&b.stand===0&&Math.abs(a.x-b.x)<=209
}
export function nearForJump(t){
  const [a,b]=t.duo
  return a.stand>=0&&b.stand>=0&&Math.abs(a.x-b.x)<=90&&Math.abs(a.y-b.y)<16
}
// White must be on solid ground above Gold. Gold accepts by holding down.
// Reaching across a closed gate is never a shortcut through the barrier.
export function canPull(t){
  const [a,b]=t.duo,l=levels[t.level]
  if(t.hook||a.hit||b.hit||b.dash||a.stand<0||a.stand>=l.ground.length)return false
  if(Math.abs(a.x-b.x)>245||b.y-a.y<48||b.y-a.y>248)return false
  if(l.fence&&!t.broken&&(a.x-l.fence[0])*(b.x-l.fence[0])<0)return false
  return true
}
function pull(t,dt){
  const [a,b]=t.duo,l=levels[t.level]
  if(!t.hook){
    if(!a.held.use||!b.held.down||!canPull(t))return false
    const [x,w,y]=l.ground[a.stand]
    const target=bound(a.x+(b.x<a.x?-56:56),x+27,x+w-27)
    t.hook={left:PULL_TIME,from:[b.x,b.y],to:[target,y,a.stand]}
    a.face=b.x<a.x?-1:1
    b.face=-a.face
    a.vx=a.vy=b.vx=b.vy=0
    a.buffer=b.buffer=0
    b.stand=-1
    a.spring=b.spring=false
    fx(a,'pull');fx(b,'pull')
  }
  const hook=t.hook
  hook.left=Math.max(0,hook.left-dt)
  const u=1-hook.left/PULL_TIME,ease=u*u*(3-2*u)
  b.x=hook.from[0]+(hook.to[0]-hook.from[0])*ease
  b.y=hook.from[1]+(hook.to[1]-hook.from[1])*ease-Math.sin(u*Math.PI)*72
  if(hook.left===0){
    b.stand=hook.to[2];b.safe=[...hook.to];b.land=.11;b.used=false;b.cool=0
    t.hook=null
    if(l.mode!=='tether'||a.stand===2)t.linked=true
    fx(b,'spark')
  }
  return true
}
function respawn(t,p,restart){
  let [x,y,index]=restart?[levels[t.level].start[t.duo.indexOf(p)],levels[t.level].ground[0][2],0]:p.safe
  const stamp=p.fx
  const held=restart?blank():p.held
  Object.assign(p,pup(x,y),{fx:stamp,stand:index,safe:[x,y,index],hit:.36,flash:.95,held})
  fx(p,'fall')
  t.falls++
  if(t.combo)t.combo.current=0
}
export function driveTrail(t,i,input){
  if(!t||t.phase!=='running'||!input||typeof input.key!=='string'||!Object.hasOwn(blank(),input.key)||!bool(input.on))return
  const p=t.duo[i],{key,on}=input
  if(!p||p.held[key]===on)return
  p.held[key]=on
  if(!on||p.hit>0||t.hook)return
  t.started=true
  // A fast pair of presses can arrive between two frames, including over LAN.
  if(key==='jump')p.buffer=i===0&&p.buffer>0&&p.stand>=0?.27:.135
  if(key==='use'&&i===1){
    if(nearForPass(t)){
      t.parcel=0;t.flight=.5;t.from=[p.x,p.y-60]
      fx(p,'pass')
    }else if(p.cool<=0&&!p.used){
      if(p.held.r!==p.held.l)p.face=p.held.r?1:-1
      p.used=true;p.cool=.54;p.dash=.162;p.vy=0
      fx(p,'dash')
    }
  }
}
function jumps(t,p,i){
  if(p.buffer<=0||p.dash>0)return
  const queuedFlip=p.buffer>.14
  const friend=t.duo[1-i]
  if(p.stand>=2&&p.stand<levels[t.level].ground.length&&p.held.down){
    p.y+=3;p.vy=120
    fx(p,'drop')
  }else if(p.stand>=0||p.coyote>0){
    if(friend.held.down&&nearForJump(t)){
      p.vy=-1010
      if(levels[t.level].boost===i)t.boosted=true
      fx(friend,'boost');fx(p,'boost')
    }else{
      p.vy=-625
      fx(p,'jump')
    }
  }else if(i===0&&!p.used){
    // Preserve the upward energy of a quick first jump. A late second
    // press still gives the regular impulse when already descending.
    p.vy=-Math.hypot(590,Math.max(0,-p.vy));p.used=true
    fx(p,'flip')
  }else return
  p.stand=-1;p.coyote=0;p.buffer=queuedFlip?.1:0;p.spring=false
}
export function pendulum(t){
  const theta=Math.sin(2.15*t.time)*.68
  return [751+215*Math.sin(theta),244+215*Math.cos(theta)]
}
function motion(t,i,prev,tiles,dt){
  const l=levels[t.level],p=t.duo[i]
  for(const k of ['hit','flash','land','cool','buffer','coyote'])p[k]=Math.max(0,p[k]-dt)
  if(p.hit>0)return
  const floor=tiles[p.stand]
  if(floor){
    p.x+=floor[0]-prev[p.stand][0]
    p.y=floor[2]
    p.coyote=.105;p.air=0
    if(p.cool<=0)p.used=false
  }else p.air+=dt
  p.spring=!!floor&&p.held.down&&p.dash<=0
  const dir=Number(p.held.r)-Number(p.held.l)
  if(dir&&p.dash<=0&&!p.spring)p.face=dir
  jumps(t,p,i)
  const dash=p.dash>0
  if(dash){p.vx=850*p.face;p.vy=0}
  else {
    const accel=floor?2850:2020
    p.vx=approach(p.vx,(p.spring?0:dir)*300,accel*dt)
    if(p.spring)p.vx=0
    p.vy=Math.min(910,p.vy+1780*dt)
  }
  const x0=p.x,y0=p.y
  p.x=bound(p.x+p.vx*dt,25,W-25)
  p.y+=p.vy*dt
  if(p.y<110){p.y=110;p.vy=Math.max(0,p.vy)}
  if(l.fence&&!t.broken){
    const [x,y]=l.fence
    if(Math.abs(p.x-x)<41&&p.y>y-152&&p.y<y+53){
      if(i===1&&dash){t.broken=true;fx(p,'break')}
      else {p.x=x+(x0<x?-41:41);p.vx=0}
    }
  }
  let stand=-1,at=Infinity
  if(p.vy>=0){
    tiles.forEach(([x,w,y],index)=>{
      const oldY=prev[index][2]
      if(w>4&&p.x>x-12&&p.x<x+w+12&&y0<=Math.max(y,oldY)+.7&&p.y>=y-.3&&y<at){
        at=y;stand=index
      }
    })
  }
  if(stand>=0){
    if(p.stand<0&&p.air>.12){
      p.land=.12
      if(p.move!=='break')fx(p,'land')
    }
    p.y=at;p.vy=0;p.air=0
    if(stand<l.ground.length){
      const [x,w,y]=tiles[stand]
      if(p.x>x+16&&p.x<x+w-16)p.safe=[bound(p.x,x+34,x+w-34),y,stand]
    }
  }
  p.stand=stand
  if(dash){
    p.dash=Math.max(0,p.dash-dt)
    if(!p.dash)p.vx=dir*300
  }
  if(p.y>634)return respawn(t,p,false)
  if(l.mode==='night'&&p.flash<=0){
    const [x,y]=pendulum(t)
    if(Math.hypot(p.x-x,p.y-(p.spring?19:43)-y)<43)return respawn(t,p,false)
  }
  if(l.keys[i]&&!t.keys[i]){
    const [x,y]=l.keys[i]
    if(Math.abs(p.x-x)<39&&Math.abs(p.y-34-y)<48){t.keys[i]=true;fx(p,'spark')}
  }
}
function onPad(p,pad){
  return !!pad&&p.stand>=0&&Math.abs(p.y-pad[1])<4&&Math.abs(p.x-pad[0])<43
}
export function unlocked(t) {
  const l=levels[t.level]
  return t.latched&&t.keys.every(Boolean)&&(!l.fence||t.broken)
    &&(l.boost===undefined||t.boosted)&&(t.parcel!==1)&&t.flight===0&&(l.mode!=='tether'||t.linked)
}
// Each platform milestone is permanent for the run, even after a fall.
// Compare fixed steps so repeated pad presses or jumps cannot farm a streak.
function milestones(t,l){
  const teamwork=t.boosted||(t.parcel===0&&!t.flight)||(l.mode==='tether'&&t.linked)
  return Number(teamwork)+Number(t.latched)+Number(t.keys[0]&&t.keys[1])+Number(t.phase==='won')
}
function physics(t,dt){
  const l=levels[t.level]
  const falls=t.falls,before=t.rally?.mask??t.skip?.score??milestones(t,l)
  t.time+=dt
  t.flight=Math.max(0,t.flight-dt)
  const prev=platforms(t)
  const [white,gold]=t.duo
  t.lit=onPad(white,l.pads[0])&&(l.mode!=='parcel'||t.parcel===0)&&(l.mode!=='night'||t.boosted)&&(l.mode!=='tether'||t.linked)
  if(onPad(gold,l.pads[1])&&(!l.fence||t.broken)&&(l.boost===undefined||t.boosted)&&t.parcel!==1&&(l.mode!=='tether'||t.lit))t.latched=true
  t.advance=approach(t.advance,t.lit||t.latched?1:0,dt*(l.lift?.80:1.52))
  if(l.mode==='lift')t.drive=approach(t.drive,t.latched?1:0,dt*1.5)
  if(l.ferry&&(t.latched||t.lit))t.drive+=dt
  const tiles=platforms(t)
  if(!pull(t,dt)){
    motion(t,0,prev,tiles,dt)
    motion(t,1,prev,tiles,dt)
  }
  if(t.rally)stepRally(t,dt)
  if(t.skip)stepSkip(t,dt)
  const [x,y]=l.goal
  t.ready=t.duo.map(p=>p.stand>=0&&Math.abs(p.x-x)<=78&&Math.abs(p.y-y)<6)
  t.wait=unlocked(t)&&t.ready.every(Boolean)?t.wait+dt:0
  if(t.wait>.33){
    t.phase='won';releaseTrail(t)
    t.stars=1+Number(t.falls===0)+Number(t.time<=l.par)
  }
  // Only settled relay bricks and shared sweeps count in arcade play.
  // The guest may predict movement, but the displayed counters come from the host.
  const c=t.combo
  if(!c)return
  if(t.falls!==falls){c.current=0;return}
  const added=t.rally?Number(t.rally.relay&&t.rally.mask!==before):
    t.skip?t.skip.score-before:milestones(t,l)-before
  if(added>0){c.current+=added;c.best=Math.max(c.current,c.best)}
}
export function tickTrail(t,dt){
  if(!t.started||t.phase!=='running')return
  t.sub+=Math.min(dt,.25)
  while(t.sub>=STEP&&t.phase==='running'){t.sub-=STEP;physics(t,STEP)}
}
// Only the host keeps the suspended physics. The town sends a level number.
const suspended=new WeakMap()
export function enterTrail(s,level){
  const parked=suspended.get(s)
  suspended.delete(s)
  delete s.resumeLevel
  s.trip=parked?.level===level?parked:createTrail(level,++s.seq)
}
export function trailCommand(s,i,m){
  const t=s.trip
  if(!t||m.id!==t.id)return
  if(m.kind==='control')return driveTrail(t,i,m)
  if(m.kind!=='trail')return
  switch(m.value){
    case 'cheer':
      if(t.phase==='won')t.cheers=(t.cheers||0)|(1<<i)
      break
    case 'pause':
      if(t.phase==='running'){
        // Retire controls still in flight, even if we resume before they arrive.
        t.id=++s.seq
        t.phase='paused'
        releaseTrail(t)
      }
      break
    case 'resume':
      if(t.phase==='paused')t.phase='running'
      break
    case 'home':
      if(t.started&&t.phase!=='won'){
        releaseTrail(t)
        t.id=++s.seq
        t.phase='paused'
        suspended.set(s,t)
        s.resumeLevel=t.level
      }
      s.trip=null
      break
    case 'reset':s.trip=createTrail(t.level,++s.seq);break
    case 'next':
      if(t.phase==='won'&&levelIndex(t.level+1))s.trip=createTrail(t.level+1,++s.seq)
      break
    case 'level':
      if(levelIndex(m.level))s.trip=createTrail(m.level,++s.seq)
      break
    case 'return':
      if(t.phase!=='won'&&!t.hook){respawn(t,t.duo[i],true);t.started=true;t.phase='running'}
  }
}
