// Session-only timing for the two reaction games and the kitchen needle. Never added to a save.
import {driveTrail,tickTrail,STEP} from './trail.js'

export const arcade=t=>!!(t?.rally||t?.skip)
export const cooking=a=>a?.type==='cook'&&a.phase!=='reward'
const windowMs=150
const active=t=>arcade(t)&&t.phase==='running'&&!t.latched
const settled=(a,b)=>a.id!==b.id||a.falls!==b.falls||a.skip?.score!==b.skip?.score||
  a.rally?.mask!==b.rally?.mask||b.rally?.lock>a.rally?.lock

// Keep at most 150 ms of *unsettled* play. Replaying driveTrail/tickTrail
// preserves the same acceleration, jumps and collision checks for both seats.
// No rewind across a hit, score, miss, pause, respawn or change of run.
export class ArcadeHost {
  frames=[]
  local=[]
  ack=0
  echo=null

  snapshot(s,stamp){
    return arcade(s.trip)||cooking(s.act)?{...s,sync:{stamp,ack:this.ack,...this.echo}}:s
  }
  record(t,stamp,dt){
    if(!active(t)||!t.started){this.frames=[];this.local=[];return}
    const prev=this.frames.at(-1)?.before
    if(prev&&settled(prev,t))this.frames=[]
    this.frames.push({before:structuredClone(t),stamp,dt,local:this.local})
    this.local=[]
    while(this.frames[0].stamp<stamp-windowMs)this.frames.shift()
  }
  input(t,i,m,now){
    if(m.kind==='sync'&&Number.isFinite(m.start)){
      this.echo={start:m.start,received:now}
      return
    }
    if(!t||m.id!==t.id)return
    if(m.kind==='trail'){this.frames=[];this.local=[];return}
    if(m.kind!=='control'||!active(t))return
    if(i===0){this.local.push(m);return}
    if(!Number.isSafeInteger(m.serial)){this.frames=[];return}
    if(m.serial<=this.ack)return true
    this.ack=m.serial
    if(!Number.isFinite(m.at)||m.at>now||m.at<now-2*windowMs){this.frames=[];return}
    // Never cross an earlier guest input. Ordered packets may arrive together.
    const frames=this.frames
    if(!frames.length)return
    if(settled(frames.at(-1).before,t)){this.frames=[];return}
    const start=frames.findIndex(f=>f.before.id===t.id&&f.stamp>=Math.max(m.at-STEP*500,now-windowMs))
    if(start<0){this.frames=[];return}
    frames.splice(0,start)
    const replay=structuredClone(frames[0].before)
    driveTrail(replay,1,m)
    for(let j=0;j<frames.length;j++){
      const f=frames[j]
      if(j)for(const key of f.local)driveTrail(replay,0,key)
      f.before=structuredClone(replay)
      tickTrail(replay,f.dt)
    }
    for(const key of this.local)driveTrail(replay,0,key)
    Object.assign(t,replay)
    if(settled(frames[0].before,t))this.frames=[]
    return true
  }
}

// The clocks have different origins. Subtract the time spent waiting for
// the next host frame and prefer the least queued of the last four samples.
export class ArcadeGuest {
  samples=[]
  pending=[]
  serial=0
  ping=-Infinity
  receive(t,sync,now,send,act){
    if((!active(t)&&!cooking(act))||!Number.isFinite(sync?.stamp)){
      this.pending=[];this.stamp=undefined
      return
    }
    this.stamp=sync.stamp
    this.pending=this.pending.filter(m=>m.id===t?.id&&m.serial>sync.ack)
    if(sync.start===this.ping&&Number.isFinite(sync.received)&&this.samples.at(-1)?.start!==sync.start){
      const rtt=now-sync.start-(sync.stamp-sync.received)
      if(rtt>=0&&rtt<1000){
        this.samples.push({start:sync.start,rtt,offset:sync.stamp+rtt/2-now})
        if(this.samples.length>4)this.samples.shift()
        const best=this.samples.reduce((a,b)=>a.rtt<=b.rtt?a:b)
        this.offset=best.offset
        this.oneWay=Math.min(windowMs,best.rtt/2)
      }
    }
    if(now-this.ping>=1000){
      this.ping=now
      send({kind:'sync',start:now})
    }
  }
  send(t,m,now,send){
    if(!active(t)||m.kind!=='control'||this.stamp===undefined)return send(m)
    const input={...m,serial:++this.serial,at:this.offset===undefined?undefined:now+this.offset}
    if(send(input))this.pending.push({...input,local:now})
  }
  age(now,elapsed){
    if(this.stamp===undefined||this.offset===undefined)return elapsed
    return Math.max(0,Math.min(windowMs/1000,(now+this.offset-this.stamp)/1000))
  }
  // Show where the needle should be when the tap reaches the stove.
  // No timestamps on picks, wider scoring bands or replay of settled tasks.
  stoveAge(now,elapsed){
    if(this.stamp===undefined||this.oneWay===undefined)return elapsed
    return this.age(now,elapsed)+this.oneWay/1000
  }
  // Predict only the local body. Never publish predicted points, FX or awards.
  body(t,now,age){
    if(!active(t)||this.stamp===undefined||(!t.started&&!this.pending.length))return
    const copy=structuredClone(t)
    let cursor=now-age*1000
    for(const m of this.pending){
      if(m.id!==t.id)continue
      tickTrail(copy,Math.max(0,m.local-cursor)/1000)
      driveTrail(copy,1,m)
      cursor=Math.max(m.local,cursor)
    }
    tickTrail(copy,Math.max(this.pending.length?STEP:0,(now-cursor)/1000))
    return copy.duo[1]
  }
}
