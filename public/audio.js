// A small music box. All sounds are synthesized locally after a user gesture.
let ctx,channel,timer,bar=0
const tunes = [
  [76,79,81,0,79,76,74,0,72,0,76,74,0,0,0,0],
  [72,74,76,0,79,0,76,74,72,0,69,67,0,0,0,0],
  [72,0,74,76,79,0,81,79,76,0,74,72,0,0,0,0],
  [69,72,74,0,76,74,72,0,67,0,72,0,0,0,0,0]
]
const chimes = {tap:[78],go:[72,76,79],miss:[64,60],pop:[79,83],win:[72,76,79,84,88],ding:[81,86],throw:[72,79],heart:[76,79,83,84],sleep:[76,72,67]}
Object.assign(chimes,{jump:[72,77],jump2:[67,72],boost:[72,79,86],flip:[80,87],dash:[72,64],pad:[64,71],break:[52,60,67]})
Object.assign(chimes,{shell1:[72,76],shell2:[74,77],shell3:[76,79],shell4:[79,83],shell5:[81,84]})
function tone(k,when,len,vol,type='sine') {
  const o=ctx.createOscillator(),g=ctx.createGain()
  o.type=type
  o.frequency.value=440*2**((k-69)/12)
  g.gain.setValueAtTime(.00001,when)
  g.gain.exponentialRampToValueAtTime(vol,when+.018)
  g.gain.exponentialRampToValueAtTime(.00001,when+len)
  o.connect(g).connect(channel)
  o.start(when)
  o.stop(when+len+.06)
}
function tune() {
  if(!ctx||!settings.music||document.hidden)return
  const t=ctx.currentTime+.05,idx=bar++%4
  const root=[48,45,41,43][idx]
  for(let i=0;i<8;i++)tone(root+[0,7,12,7][i%4],t+i*.58,1.34,.031,'triangle')
  tunes[idx].forEach((k,i)=>{if(k)tone(k,t+i*.29,1.06,.033)})
}
export const settings={music:true,effects:true}
try{Object.assign(settings,JSON.parse(localStorage.getItem('paw-audio')))}catch{}
export function wake(){
  try{
    if(!ctx){
      ctx=new AudioContext()
      channel=ctx.createGain()
      channel.connect(ctx.destination)
      tune()
      timer=setInterval(tune,4640)
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }catch{}
}
export function sound(key='tap') {
  if(!ctx||!settings.effects||document.hidden)return
  const notes=chimes[key]||chimes.tap
  const fast=['jump','jump2','boost','dash','flip','break','pad'].includes(key)
  notes.forEach((n,i)=>tone(n,ctx.currentTime+i*(key==='sleep'?.28:fast?.052:.088),fast?.19:key==='tap'?.14:.55,fast?.039:.068,fast?'triangle':'sine'))
}
export function toggle(key){
  settings[key]=!settings[key]
  if(key==='music'&&ctx){
    channel.disconnect()
    channel=ctx.createGain()
    channel.connect(ctx.destination)
    clearInterval(timer)
    tune()
    timer=setInterval(tune,4640)
  }
  try{localStorage.setItem('paw-audio',JSON.stringify(settings))}catch{}
}
document.addEventListener('visibilitychange',()=>{
  if(!ctx)return
  if(document.hidden)ctx.suspend().catch(()=>{})
  else wake()
})
