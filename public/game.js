import {levels,levelIndex,comboLimit,emptyRecords,goodRecord,enterTrail,tickTrail,trailCommand} from './trail.js'
// All locations use the same percent-based floor. Only the host advances the simulation.
export const spots = {
  home: [['cook',21,21,'pot','做饭'],['sleep',69,25,'moon','休息'],['map',85,23,'map','出门']],
  post: [['work',28,24,'mail','上班'],['letter',71,17,'heart','读信'],['map',85,23,'map','出门']],
  park: [['play',25,26,'disc','接飞盘'],['hug',68,26,'heart','贴贴'],['map',86,26,'map','出发']],
  garden: [['farm',50,28,'leaf','种菜'],['map',85,24,'map','出发']]
}
export const locations = {home:'暖暖小屋',post:'邮局',park:'湖畔公园',garden:'小菜园'}
export const names = ['小白','小鸡毛']
export const tasks = [
  ['cook','一起做早餐','home','pot',20,2],
  ['work','去邮局上班','post','mail',60,2],
  ['play','去公园玩飞盘','park','disc',30,3]
]
export const dailyBonus=15, goldBand=.10, mailWindow=1.5
export function dailyTask(day){
  const type=tasks[(day-1)%3][0]
  const target=(type==='cook'?2:3)+Number((day-1)%6>=3)
  return {type,target,name:{cook:'黄金火候',work:'同步邮差',play:'飞盘连击'}[type]}
}
export const items = {flower:['小雏菊',30],bow:['莓果蝴蝶结',50],hat:['麦田草帽',80]}
export function validMemory(m,day,owned,level){
  return !!m&&Number.isSafeInteger(m.day)&&m.day>=1&&m.day<=day&&
    Number.isInteger(m.best)&&m.best>=0&&m.best<=comboLimit(level)&&
    Array.isArray(m.wear)&&m.wear.length===2&&m.wear.every(w=>w===''||owned.includes(w))
}
export const menus = [
  ['番茄厚蛋吐司','bread','tomato','egg'],
  ['蘑菇蔬菜汤','carrot','mushroom','tomato'],
  ['香煎蛋饼','milk','egg','carrot'],
  ['奶油蘑菇吐司','mushroom','milk','bread']
]
export const foods = {bread:'吐司',egg:'鸡蛋',tomato:'番茄',carrot:'胡萝卜',milk:'牛奶',mushroom:'蘑菇'}
export const seals = ['flower','leaf','sun']
export const addresses = ['home','park','cafe']
export const iconNames = {...foods,flower:'花朵',leaf:'叶子',sun:'太阳',home:'小屋',park:'公园',cafe:'咖啡馆'}
export const letters = [
  ['来自花店的信','今天你们送来的那包种子，已经种在窗台上啦。等第一朵花开了，就请你们来喝茶。'],
  ['来自咖啡馆的信','昨晚的雨把小路洗得亮晶晶的。我给你们留了最靠窗的两个座位，还有刚出炉的饼干。'],
  ['来自公园的明信片','湖边的鸭子又多了两只。你们下次来扔飞盘时，记得看看芦苇丛旁边！'],
  ['来自邻居的便条','谢谢你们帮我找回那顶草帽。要是明天有空，一起去山坡上看夕阳吧。']
]
export const crops = ['tomato','carrot']
export const validPlot = p => p===null || (p && crops.includes(p.crop) &&
  [0,1].includes(p.sower) && ['seed','watered','ripe'].includes(p.stage))
export const week = ['一','二','三','四','五','六','日']
export function clock(s) {
  const h = 8 + s.done.reduce((hours,k)=>hours+({cook:2,work:6,play:3}[k]||0),0)
  return String(h).padStart(2,'0')+':00'
}
export const recipe = s => menus[(s.day-1)%menus.length]
export function makeGame(data={}) {
  const p = (x,face)=>({x,y:75,face,view:'front',dx:0,dy:0,dest:null,walk:false})
  const s={day:1,coins:120,hearts:0,done:[],dailyDone:false,hugged:false,owned:[],wear:['',''],
    bag:[0,0,0,0],letters:0,catches:0,diary:[],photos:[],scene:'home',
    plots:[null,null,null],harvest:0,records:emptyRecords(),memories:levels.map(()=>null),trip:null,
    players:[p(42.8,1),p(57.2,-1)],act:null,event:null,seq:0}
  if (data?.v===1) {
    if(Array.isArray(data.records))s.records=s.records.map((v,i)=>goodRecord(data.records[i])?data.records[i]:v)
    for(const k of ['day','coins','hearts','letters','catches','harvest']) if(Number.isSafeInteger(data[k])&&data[k]>=+(k==='day'))s[k]=data[k]
    if(Array.isArray(data.plots))s.plots=s.plots.map((_,i)=>validPlot(data.plots[i])?data.plots[i]:null)
    for(const k of ['hugged'])s[k]=!!data[k]
    if (Array.isArray(data.done)) s.done=tasks.map(t=>t[0]).filter(t=>data.done.includes(t))
    s.dailyDone=data.dailyDone===true&&s.done.includes(dailyTask(s.day).type)
    if (Array.isArray(data.photos)) s.photos=tasks.map(t=>t[0]).filter(t=>data.photos.includes(t))
    if (Array.isArray(data.owned)) s.owned=Object.keys(items).filter(t=>data.owned.includes(t))
    s.wear=s.wear.map((_,i)=>s.owned.includes(data.wear?.[i])?data.wear[i]:'')
    if(Array.isArray(data.memories))s.memories=s.memories.map((_,i)=>{
      const m=data.memories[i]
      return s.records[i].stars&&validMemory(m,s.day,s.owned,i)?{day:m.day,wear:[...m.wear],best:m.best}:null
    })
    s.bag=s.bag.map((_,i)=>Number.isSafeInteger(data.bag?.[i])&&data.bag[i]>=0?data.bag[i]:0)
    if(Array.isArray(data.diary))s.diary=data.diary
      .filter(d=>Number.isSafeInteger(d?.day)&&d.day>0&&Number.isInteger(d.count)&&d.count>=0&&d.count<=3&&typeof d.hugged==='boolean')
      .slice(0,14).map(({day,count,hugged,dailyDone})=>({day,count,hugged,dailyDone:dailyDone===true}))
    if (typeof data.scene==='string'&&Object.hasOwn(locations,data.scene))s.scene=data.scene
  }
  return s
}
export function saveData(s) {
  const {players,act,event,seq,trip,resumeLevel,...rest}=s
  return {v:1,...rest}
}
export function stopPlayer(p) {
  p.dx=p.dy=0
  p.walk=false
  p.view='front'
  p.dest=null
}
export function stop(s){s.players.forEach(stopPlayer)}
function event(s,sound='tap') {
  s.event={id:++s.seq,text:'',sound}
}
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export function floor(x,y) {
  y=clamp(y,54,89)
  const edge=clamp((y-68)*1.12,0,19)
  return [clamp(x,7+edge,93-edge),y]
}
function resetPair(s) {
  stop(s)
  s.players.forEach((p,i)=>Object.assign(p,{x:i?57.2:42.8,y:75,face:i?-1:1}))
}
function go(s,to) {
  s.scene=to
  resetPair(s)
}
function begin(s,type) {
  const daily=type==='daily'
  if(daily){
    if(s.dailyDone)return
    type=dailyTask(s.day).type
  }
  const task=tasks.find(t=>t[0]===type)
  if(task&&s.scene!==task[2])go(s,task[2])
  stop(s)
  const x = type==='hug'?clamp((s.players[0].x+s.players[1].x)/2,22,78):
    type==='play'?50:type==='sleep'?68:type==='cook'?23:29
  const y = type==='hug'?clamp((s.players[0].y+s.players[1].y)/2,58,78):type==='play'?76:61
  const dist=type==='hug'?4.45:type==='play'?24:6
  s.players.forEach((p,i)=>p.dest=[x+(i?dist:-dist),y])
  s.act={type,phase:'approach',step:0,t:0,id:++s.seq}
  if(daily)s.act.daily={score:0,slip:false}
}
export function order(day,step) {
  const n=(day*7+step*11)%13
  return [seals[n%3],addresses[(n*2+Math.floor(n/3))%3]]
}
export function ingredients(s,step) {
  const keys=Object.keys(foods), target=recipe(s)[step+1]
  const ix=keys.indexOf(target), slots=[keys[(ix+1+s.day%2)%6],keys[(ix+4)%6]]
  slots.splice((s.day+step*2)%3,0,target)
  return slots
}
export function gauge(t) {return 1-Math.abs(t%2-1)}
export function targetBand(step) {return [.49,.66,.37][step]}
export function flightTime(step) {return 2.2-.16*step}
export const catchWindow={start:.72,end:1.18}
// A missed attempt never removes ordinary progress. Once earned, a streak
// stays banked for the rest of this round, but quitting won't pay the bonus.
function dailyMiss(s){
  const a=s.act
  if(a.daily&&a.daily.score<dailyTask(s.day).target){
    a.daily.slip=true
    if(a.type==='play')a.daily.score=0
  }
  event(s,'miss')
}
function dailyStep(s,precise=true){
  const d=s.act.daily
  if(!d)return
  if(!d.slip&&precise&&d.score<dailyTask(s.day).target)d.score++
  d.slip=false
}
function finish(s) {
  const a=s.act, [, , , ,coins,hearts]=tasks.find(t=>t[0]===a.type)
  const first=!s.done.includes(a.type)
  if(first)s.done.push(a.type)
  if(!s.photos.includes(a.type))s.photos.push(a.type)
  if(a.type==='cook')s.bag[(s.day-1)%4]++
  if(a.type==='work')s.letters++
  if(a.type==='play')s.catches+=4
  a.coins=first?coins:10
  a.hearts=first?hearts:1
  if(a.daily&&!s.dailyDone&&a.daily.score===dailyTask(s.day).target){
    s.dailyDone=true
    a.coins+=dailyBonus
  }
  if(a.type==='cook'&&s.harvest>0){s.harvest--;a.hearts+=2;a.fresh=true}
  s.coins+=a.coins
  s.hearts+=a.hearts
  a.phase='reward'
  a.t=0
  event(s,'win')
}
function completeTrail(s){
  const t=s.trip,record=s.records[t.level],l=levels[t.level]
  // Keep the outfits from the first photo, even when a later run sets a record.
  const photo=s.memories[t.level]??={day:s.day,wear:[...s.wear],best:0}
  photo.best=Math.max(photo.best,t.combo?.best||0)
  t.reward=record.stars===0?25:0
  t.hearts=Math.max(0,t.stars-record.stars)
  record.stars=Math.max(record.stars,t.stars)
  record.time=record.time?Math.min(record.time,t.time):t.time
  s.coins+=t.reward;s.hearts+=t.hearts
  if(l.daily&&!s.done.includes(l.daily)){
    t.bonus=true
    s.act={type:l.daily}
    finish(s)
    t.reward+=s.act.coins;t.hearts+=s.act.hearts
    s.act=null
  }else event(s,'win')
}
function gameAction(s,i,m) {
  const a=s.act
  if(!a||m.id!==a.id||m.step!==a.step)return
  if(m.kind==='quit') {
    if(a.phase==='sleeping'||a.type==='hug')return
    s.act=null
    stop(s)
    return
  }
  if(m.kind!=='pick')return
  if(a.phase==='reward'){
    if(a.daily&&!s.dailyDone&&m.value==='retry')begin(s,'daily')
    return
  }
  if(a.type==='cook') {
    if(!i&&a.phase==='choose') {
      if(m.value!==recipe(s)[a.step+1])return dailyMiss(s)
      a.phase='heat'
      a.t=0
      event(s,'ding')
    } else if(i&&a.phase==='heat'){
      const error=Math.abs(gauge(a.t)-targetBand(a.step))
      if(error>.174)return dailyMiss(s)
      dailyStep(s,error<=goldBand)
      a.step++
      if(a.step===3)return finish(s)
      a.phase='choose'
      event(s,'ding')
    }
  } else if(a.type==='work'&&a.phase==='sort'&&!a.ready[i]) {
    if(m.value!==order(s.day,a.step)[i])return dailyMiss(s)
    a.ready[i]=true
    if(a.ready.every(Boolean)){
      dailyStep(s,a.t<=mailWindow)
      a.phase='sent'
      a.t=0
    }else if(a.daily)a.t=0
    event(s,'ding')
  } else if(a.type==='play') {
    if(a.phase==='serve'&&i===a.step%2){
      if(a.daily)a.daily.slip=false
      a.phase='fly'
      a.t=0
      event(s,'throw')
    }else if(a.phase==='fly'&&i!==a.step%2){
      if(a.t/flightTime(a.step)<catchWindow.start)return dailyMiss(s)
      dailyStep(s)
      a.step++
      if(a.step===4)return finish(s)
      a.phase='serve'
      a.t=0
      event(s,'ding')
    }
  }
}
// Commands are also accepted from the network. Never take a player number from a guest.
export function command(s,i,m) {
  if(!m || (i!==0&&i!==1))return
  if(s.trip)return trailCommand(s,i,m)
  const p=s.players[i]
  if(m.kind==='dir'&&m.x===0&&m.y===0){p.dx=p.dy=0;return}
  if(s.act)return gameAction(s,i,m)
  switch(m.kind){
    case 'adventure':
      if(levelIndex(m.level)){stop(s);enterTrail(s,m.level)}
      break
    case 'dir':
      if([m.x,m.y].every(n=>[-1,0,1].includes(n))){
        p.dx=m.x;p.dy=m.y;p.dest=null
      }
      break
    case 'walk':
      if(Number.isFinite(m.x)&&Number.isFinite(m.y)){stopPlayer(p);p.dest=floor(m.x,m.y)}
      break
    case 'scene':
      if(typeof m.value==='string'&&Object.hasOwn(locations,m.value)&&s.scene!==m.value){
        go(s,m.value);event(s,'go')
      }
      break
    case 'start':
      if(['cook','work','play','hug','daily'].includes(m.value)||(m.value==='sleep'&&s.scene==='home'&&!i))begin(s,m.value)
      break
    case 'dress':
      if(m.value===''||typeof m.value==='string'&&Object.hasOwn(items,m.value)){
        if(m.value&&!s.owned.includes(m.value)){
          const [,cost]=items[m.value]
          if(s.coins<cost)return event(s,'miss')
          s.coins-=cost
          s.owned.push(m.value)
          event(s,'ding')
        }
        s.wear[i]=m.value
      }
      break
    case 'eat':
      if(Number.isInteger(m.value)&&s.bag[m.value]>0){
        s.bag[m.value]--
        s.hearts++
        event(s,'heart')
      }
      break
    case 'farm':{
      const n=m.index
      if(s.scene!=='garden'||!Number.isInteger(n)||n<0||n>2)break
      const bed=s.plots[n]
      if(!bed&&crops.includes(m.value)){
        s.plots[n]={crop:m.value,sower:i,stage:'seed'}
        event(s,'pop')
      }else if(bed?.stage==='seed'&&m.value==='water'&&i!==bed.sower){
        bed.stage='watered'
        event(s,'ding')
      }else if(bed?.stage==='ripe'&&m.value==='pick'){
        s.harvest++
        s.coins+=15
        event(s,'win')
        s.plots[n]=null
      }
      break
    }
    case 'emote':
      if(['heart','sun','music','flower','moon','paw'].includes(m.value)) {
        event(s,'pop')
        s.event.emote=[i,m.value]
      }
  }
}
function advance(p,dt) {
  let dx=p.dx,dy=p.dy,d=Infinity
  if(p.dest) {
    dx=p.dest[0]-p.x
    dy=(p.dest[1]-p.y)*.63
    d=Math.hypot(dx,dy)
  }
  const n=Math.hypot(dx,dy)
  if(!n){stopPlayer(p);return}
  const step=Math.min(dt*28,d)
  const [x,y]=floor(p.x+dx/n*step,p.y+dy/n*step/.63)
  if(Math.abs(dx)>.01)p.face=dx>0?1:-1
  p.view=Math.abs(dx)>.35*Math.abs(dy)?'side':dy<0?'back':'front'
  p.walk=Math.abs(p.x-x)+Math.abs(p.y-y)>.0001
  p.x=x;p.y=y
  if(d===step || (p.dest&&!p.walk))stopPlayer(p)
}
export function tick(s,dt) {
  if(s.trip){
    const playing=s.trip.phase==='running'
    tickTrail(s.trip,dt)
    if(playing&&s.trip.phase==='won')completeTrail(s)
    return
  }
  s.players.forEach(p=>advance(p,dt))
  const a=s.act
  if(!a)return
  a.t+=dt
  if(a.phase==='approach'&&!s.players.some(p=>p.dest)) {
    s.players.forEach((p,i)=>p.face=i?-1:1)
    a.t=0
    a.phase={cook:'choose',work:'sort',play:'serve',hug:'hugging',sleep:'sleeping'}[a.type]
    if(a.type==='work')a.ready=[false,false]
    if(a.type==='hug'){
      if(!s.hugged){s.hugged=true;s.hearts++;event(s,'heart')}
      else event(s,'heart')
    }
    if(a.type==='sleep')event(s,'sleep')
  }else if(a.phase==='hugging'&&a.t>2.1){
    s.act=null
    s.players.forEach((p,i)=>p.dest=[p.x+(i?3:-3),p.y])
  }else if(a.phase==='sleeping'&&a.t>2.25){
    s.diary.unshift({day:s.day,count:s.done.length,hugged:s.hugged,dailyDone:s.dailyDone})
    s.diary.length=Math.min(14,s.diary.length)
    s.day++;s.done=[];s.dailyDone=false;s.hugged=false
    for(const plot of s.plots)if(plot?.stage==='watered')plot.stage='ripe'
    s.act=null;resetPair(s)
    event(s,'go')
  }else if(a.phase==='sent'&&a.t>.48){
    a.step++
    if(a.step===4)return finish(s)
    a.phase='sort';a.ready=[false,false];a.t=0
  }else if(a.phase==='fly'&&a.t>flightTime(a.step)*catchWindow.end){
    a.phase='serve'
    a.t=0
    dailyMiss(s)
  }
}
