import { dailyTask, items, locations, menus, tasks, validPlot, validMemory } from './game.js'
import {levels,levelIndex,validTrail,goodRecord} from './trail.js'

const taskKeys = tasks.map(task => task[0])
const accessories = Object.keys(items)
const scenes = Object.keys(locations)
const sounds = ['tap', 'win', 'miss', 'ding', 'throw', 'go', 'heart', 'pop', 'sleep']
const emotes = ['heart', 'sun', 'music', 'flower', 'moon', 'paw']
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const count = value => Number.isSafeInteger(value) && value >= 0
const flag = value => typeof value === 'boolean'
const percent = value => Number.isFinite(value) && value >= 0 && value <= 100
const pair = (value, test) => Array.isArray(value) && value.length === 2 && test(value[0]) && test(value[1])

function entries(value, limit, check) {
  if (!Array.isArray(value) || value.length > limit) return false
  for (const entry of value) if (!check(entry)) return false
  return true
}

function validPlayer(p) {
  return record(p) && percent(p.x) && percent(p.y) && (p.face === 1 || p.face === -1) &&
    ['front', 'side', 'back'].includes(p.view) &&
    [-1, 0, 1].includes(p.dx) && [-1, 0, 1].includes(p.dy) && flag(p.walk) &&
    (p.dest === null || pair(p.dest, percent))
}

function validEvent(e) {
  if (e === null) return true
  if (!record(e) || !count(e.id) || typeof e.text !== 'string' || !sounds.includes(e.sound)) return false
  if (e.emote === undefined) return true
  return Array.isArray(e.emote) && e.emote.length === 2 &&
    [0, 1].includes(e.emote[0]) && emotes.includes(e.emote[1])
}

function validActivity(a) {
  if (a === null) return true
  if (!record(a) || !count(a.id) || !count(a.step) || !Number.isFinite(a.t) || a.t < 0) return false
  if (a.type === 'sleep') return a.step === 0 && ['approach', 'sleeping'].includes(a.phase)
  if (a.type === 'hug') return a.step === 0 && ['approach', 'hugging'].includes(a.phase)
  if (!taskKeys.includes(a.type)) return false
  if (a.phase === 'approach') return a.step === 0
  // Only the reward screen uses the completed count instead of a zero-based index.
  const rounds = a.type === 'cook' ? 3 : 4
  if (a.phase === 'reward') return a.step === rounds && count(a.coins) && count(a.hearts)
  if (a.step >= rounds) return false
  if (a.type === 'cook') return a.phase === 'choose' || a.phase === 'heat'
  if (a.type === 'work') return (a.phase === 'sort' || a.phase === 'sent') && pair(a.ready, flag)
  return a.type === 'play' && (a.phase === 'serve' || a.phase === 'fly')
}

function validDiaryEntry(entry) {
  return record(entry) && count(entry.day) && entry.day > 0 &&
    count(entry.count) && entry.count <= taskKeys.length && flag(entry.hugged) &&
    (entry.dailyDone === undefined || flag(entry.dailyDone))
}

function validDaily(s){
  const {type,target}=dailyTask(s.day)
  if(s.dailyDone!==undefined&&!flag(s.dailyDone))return false
  if(s.dailyDone&&!s.done.includes(type))return false
  const a=s.act,d=a?.daily
  if(d===undefined)return true
  if(!record(d)||a.type!==type||!count(d.score)||!flag(d.slip))return false
  if(d.score>target||d.score>a.step+Number(a.phase==='sent'))return false
  return !!s.dailyDone===(a.phase==='reward'&&d.score===target)
}

// Validate the wire snapshot before publishing it to the guest's renderer.
export function validState(s) {
  return record(s) && count(s.day) && s.day > 0 && count(s.seq) && count(s.coins) &&
    count(s.hearts) && count(s.letters) && count(s.catches) && flag(s.hugged) &&
    validTrail(s.trip) && (!s.trip||s.act===null) &&
    (s.resumeLevel===undefined||(!s.trip&&levelIndex(s.resumeLevel))) &&
    entries(s.records,levels.length,goodRecord)&&s.records.length===levels.length &&
    count(s.harvest) && entries(s.plots, 3, validPlot) && s.plots.length === 3 &&
    scenes.includes(s.scene) && pair(s.players, validPlayer) &&
    entries(s.done, taskKeys.length, key => taskKeys.includes(key)) &&
    entries(s.photos, taskKeys.length, key => taskKeys.includes(key)) &&
    entries(s.owned, accessories.length, key => accessories.includes(key)) &&
    (s.memories===undefined||Array.isArray(s.memories)&&s.memories.length===levels.length&&
      s.memories.every((m,i)=>m===null||s.records[i].stars>0&&validMemory(m,s.day,s.owned,i))) &&
    pair(s.wear, key => key === '' || accessories.includes(key)) &&
    entries(s.bag, menus.length, count) && s.bag.length === menus.length &&
    entries(s.diary, 14, validDiaryEntry) && validActivity(s.act) && validDaily(s) && validEvent(s.event)
}
