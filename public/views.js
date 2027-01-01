import {icon} from './icons.js'
import {album} from './scrapbook.js'
import {dogFace,dogSVG} from './dogs.js'
import {addresses,iconNames,items,letters,locations,menus,names,order,recipe,seals,tasks,week,ingredients,targetBand,
  dailyTask,dailyBonus,goldBand,mailWindow} from './game.js'
import {settings} from './audio.js'
import {asset,offline} from './assets.js'

export const btn=(doWhat,label,style='',attrs='')=>`<button data-do="${doWhat}" class="${style}" ${attrs}>${label}</button>`
const close=(act='close')=>btn(act,icon('close'),'close','aria-label="关闭"')
const primary=(key,text)=>btn(key,text,'action primary ts-button')
const row=(key,text,more='')=>btn(key,text+icon('arrow'),'option '+more)
const title=(key,heading)=>`<h2 id="heading">${icon(key)}${heading}</h2>`
const avatar=(s,i)=>`<span class="avatar p${i}">${dogFace(i,s.wear[i])}</span>`
const label=(s,i)=>`<span class="player-label">${avatar(s,i)}${i+1}P · ${names[i]}</span>`
const info=str=>`<p class="info">${str}</p>`
const roles=(s,status)=>s.players.map((_,i)=>{
  const role=(status.role==='guest'?1:0)===i?'我':status.peer?'伙伴':'等待伙伴'
  return `<div>${label(s,i)}${status.role==='local'?'':'<b>'+role+'</b>'}</div>`
}).join('')
const taskName={cook:'做早餐',work:'邮局上班',play:'接飞盘'}
export function checklist(s){
  const daily=dailyTask(s.day)
  return tasks.map(([k])=>btn('start:'+k,`<span>${s.done.includes(k)?icon('check'):''}</span>${taskName[k]}`,s.done.includes(k)?'done':'')).join('')+
    btn('start:daily',icon(s.dailyDone?'check':'star')+`<strong><small>${s.dailyDone?'挑战完成':'双人挑战 · +'+dailyBonus+' 币'}</small>${daily.name}</strong>`,'daily-card',s.dailyDone?'disabled':'')+
    (s.done.length===3?btn(s.scene==='home'?'sleep':'scene:home',icon('moon')+(s.scene==='home'?'休息':'回家'),'end-day'):'')
}
const stamp=day=>({cook:'金勺搭档',work:'闪电邮差',play:'飞盘高手'})[dailyTask(day).type]
const photoLabel={cook:'早餐出锅啦',work:'今天也是好搭档',play:'飞盘接住啦'}
function photo(k){
  return `<figure class="print"><img src="${asset(k)}" alt="${photoLabel[k]}"><figcaption>${icon('heart')} ${photoLabel[k]}</figcaption></figure>`
}
export function panel(tab,s,status,player=0,detail=''){
  let content=''
  const guest=status.role==='guest'
  switch(tab){
    case 'map':{
      const pos={home:[21,70],post:[51,35],park:[78,72],garden:[20,32]}
      content=title('map','小镇地图')+`<div class="map-art">${Object.entries(locations).map(([k,l])=>btn('scene:'+k,l,k===s.scene?'here':'',`style="left:${pos[k][0]}%;top:${pos[k][1]}%"`)).join('')}</div>`
      break
    }
    case 'farm':{
      content=title('leaf','两个人的小菜园')+
       `<div class="switch-row">${[0,1].map(i=>btn('select:'+i,names[i],i===player?'on':'',status.peer&&i!==player?'disabled':'')).join('')}</div>
       <div class="beds">${s.plots.map((plot,n)=>{
         const prefix='farm:'+n+':'
         if(!plot)return `<div><b>空地</b>${btn(prefix+'tomato',icon('tomato')+'种番茄','tile')}${btn(prefix+'carrot',icon('carrot')+'种胡萝卜','tile')}</div>`
         const who=1-plot.sower
         const watering=status.peer&&who!==player
         const next=plot.stage==='seed'?btn(prefix+'water',names[who]+' · 浇水','action primary',watering?'disabled':''):plot.stage==='ripe'?btn(prefix+'pick','收获','action primary'):`<b>${icon('leaf')} 生长中</b>`
         return `<div><b>${icon(plot.crop)}${iconNames[plot.crop]}</b>${next}</div>`
       }).join('')}</div>`+info('新鲜蔬菜 × '+s.harvest)
      break
    }
    case 'dress':{
      const wear=s.wear[player]
      content=title('dress','小狗衣橱')+`<div class="switch-row">${[0,1].map(i=>btn('select:'+i,names[i],i===player?'on':'',status.peer&&i!==player?'disabled':'')).join('')}</div>
      <div class="wardrobe"><div class="model">${dogSVG(player,'idle',wear)}<b>${icon('coin')}${s.coins}</b></div><div>${Object.keys({empty:1,...items}).map(k=>{
        const v=k==='empty'?'':k
        const [name,cost]=items[k]||['原来的样子',0],unlocked=s.owned.includes(v)||!v
        if(!unlocked&&s.coins<cost)return btn('dress:'+v,`${name}<span>还差 ${cost-s.coins} 币</span>`,'option','disabled')
        return btn('dress:'+v,`${name}<span>${v===wear?icon('check'):unlocked?'戴上':icon('coin')+cost}</span>`,'option '+(v===wear?'worn':''))
      }).join('')}</div></div>`
      break
    }
    case 'bag':{
      const meals=s.bag.map((v,j)=>v?btn('eat:'+j,`<span>${icon(menus[j][1])}${menus[j][0]} × ${v}</span><b>分享</b>`,'option meal'):'').join('')
      content=title('bag','我们的背包')+`<div class="bag-info">${icon('coin')} ${s.coins} 爪爪币 ${icon('heart')} ${s.hearts} 默契</div>`+
        (meals||row('start:cook','做早餐'))+
        row('scene:garden','新鲜蔬菜 × '+s.harvest+' · 去菜园')+
        (s.letters?row('letter','小镇来信 · '+s.letters+' 封'):'')+row('dress','打开衣橱')
      break
    }
    case 'letter':{
      const [from,text]=letters[(Math.max(s.letters,1)-1)%letters.length]
      content=title('mail',s.letters?from:'小镇信箱')+(s.letters?`<p class="note">小白、小鸡毛，见字好！<br>${text}</p>`+row('diary','翻开日记'):info('信箱空空')+primary('start:work','分拣信件'))
      break
    }
    case 'book':content=album(s,detail);break
    case 'diary':{
      const entry=d=>`<li><b>第 ${d.day} 天 · 周${week[(d.day-1)%7]}${d.dailyDone?`<small>${icon('star')}${stamp(d.day)}</small>`:''}</b><span>${d.hugged?icon('heart'):''}${d.count} / 3 件小事</span></li>`
      content=title('diary','小狗日记')+`<div class="album">${tasks.map(([k,,,ic])=>s.photos.includes(k)?btn('photo:'+k,`<img src="${asset(k)}" alt="${photoLabel[k]}">`):btn('start:'+k,icon(ic)+'<span>'+taskName[k]+'</span>','locked')).join('')}</div>`+
        info(`照片 ${s.photos.length} 张 · 默契 ${s.hearts}`)+
        row('book',`<span>${icon('diary')}冒险纪念册</span>${s.records.filter(r=>r.stars).length} / ${s.records.length} 张`)+
        `<ul class="history">${entry({day:s.day,count:s.done.length,hugged:s.hugged,dailyDone:s.dailyDone})}${s.diary.map(entry).join('')}</ul>`+
        (s.scene==='home'?row('sleep',guest?'查看今日小结':'结束今天'):row('scene:home','回家'))
      break
    }
    case 'photo':
      if(s.photos.includes(detail))content=title('diary','我们的合照')+photo(detail)+`<div class="pairs">${btn('diary','回日记','action')}<a href="${asset(detail)}" class="action primary" download="线条小狗-${photoLabel[detail]}.webp">保存合照</a></div>`
      break
    case 'sleep':
      content=title('moon','今天的小事')+`<div class="napping">${[0,1].map(i=>dogSVG(i,'sleep',s.wear[i])).join('')}</div>`+
        info(`完成 ${s.done.length} / 3`)+(guest?info('等房主小白说晚安，就能一起进入明天。'):primary('start:sleep','晚安，明天见'))
      break
    case 'room':{
      content=title(offline?'gamepad':'invite',offline?'同屏双人':'双人联机')+`<div class="roles">${roles(s,status)}</div>`
      if(offline)break
      if(status.role==='local'){
        content+=primary('create','创建房间')+`<form id="join"><input type="text" autocomplete="off" autocapitalize="characters" minlength="6" maxlength="6" aria-label="房间码" placeholder="6 位房间码" required><button class="action" type="submit">加入房间</button></form>`
      } else if(!status.connected)content+=info('连接中…')+btn('leave','取消连接','action')
      else content+=`<div class="code">${status.code}</div>`+(status.peer?primary('close','一起玩'):guest?'':'<div id="share"></div>'+primary('copy','复制房间码'))+
        btn('leave',guest?'退出房间':'解散房间','text-button')
      content+='<p id="room-message" role="status"></p>'
      break
    }
    case 'emotes':
      content=title('chat',names[player]+'的表情')+`<div class="emotes">${['heart','sun','flower','music','moon','paw'].map((k,j)=>btn('emote:'+k,icon(k),'',`aria-label="${['爱心','晴天','花花','音乐','晚安','爪爪'][j]}"`)).join('')}</div>`
      break
    case 'settings':
      content=title('settings','游戏设置')+Object.entries({music:'背景音乐',effects:'动作音效'}).map(([k,v])=>btn('audio:'+k,v+'<span class="switch"></span>','option',`role="switch" aria-checked="${!!settings[k]}"`)).join('')+
        (document.fullscreenEnabled?row('full',document.fullscreenElement?'退出全屏':'全屏游戏'):'')+row('room',offline?'同屏双人':'双人联机')
      break
  }
  return close()+content+(tab==='room'?'':'<p id="panel-message" role="status"></p>')
}
const steps=(n,step)=>`<div class="steps">${Array.from({length:n},(_,j)=>`<i class="${j<step?'won':''}"></i>`).join('')}<b>${step} / ${n}</b></div>`
const pick=(i,k,html,cls,disabled)=>btn(`pick:${i}:${k}`,html,cls,(disabled?'disabled ':'')+'data-player="'+i+'"')
const choices=(i,keys,disabled)=>`<div class="choices">${keys.map(k=>pick(i,k,icon(k)+iconNames[k],'tile',disabled)).join('')}</div>`
function dailyProgress(s){
  const a=s.act,d=a.daily
  if(!d)return ''
  const {type,target,name}=dailyTask(s.day)
  const won=d.score===target,finished=a.phase==='reward'
  const rules={cook:'一次选对，金区翻炒',work:`两边一次选对，相差 ≤ ${mailWindow} 秒`,play:'连续接住，不抢按、不漏接'}
  const note=won?(finished?`获得「${stamp(s.day)}」印章，额外 +${dailyBonus} 币`:'目标达成，完成本局领奖'):
    finished?`还差 ${target-d.score} 次，基础奖励照收`:d.slip?(type==='play'?'连击中断，重新累积':'这次失误，继续完成本轮'):rules[type]
  const timer=type==='work'&&a.phase==='sort'&&a.ready.includes(true)&&!won&&!d.slip
  return `<div class="daily-progress ${won?'success':d.slip?'miss':''}" role="status">
    <strong>${icon(won?'check':'star')}${name} <b>${d.score} / ${target}</b></strong>
    <span>${note}</span>${timer?'<i class="mail-timer"></i>':''}
  </div>`
}
export function activity(s,canPlay){
  const a=s.act, {phase,step,type}=a
  if(phase==='reward'){
    const result={cook:recipe(s)[0]+' × 1'+(a.fresh?' · 自种蔬菜':''),work:'寄出 4 封信',play:'接住飞盘 4 次'}[type]
    const retry=a.daily&&!s.dailyDone?btn('pick:'+(canPlay(0)?0:1)+':retry','再挑战','action'):''
    return `<section class="sheet reward">${photo(type)}<h2>${result}</h2>${dailyProgress(s)}<div class="prizes">${icon('coin')}+${a.coins} ${icon('heart')}+${a.hearts}</div>
      <div class="reward-actions">${primary('quit','收好合照')}${retry}</div></section>`
  }
  if(type==='play'){
    const owner=step%2,serving=phase==='serve',active=serving?owner:1-owner
    return `<section class="frisbee">${close('quit')}<div class="paper flight-score">${icon('disc')}${steps(4,step)}</div>
      ${dailyProgress(s)}<div id="flying">${icon('disc')}</div>
      <div class="field-controls">${[0,1].map(i=>{
        const catching=!serving&&i===active
        const action=catching?'<span>等飞盘</span>':owner===i?'扔出':'接住'
        return pick(i,'disc',names[i]+' · '+action,'action p'+i+(catching?' catch':''),!canPlay(i)||i!==active)
      }).join('')}</div></section>`
  }
  let body
  if(type==='cook'){
    const heat=phase==='heat'
    body=title('pot',recipe(s)[0])+steps(3,step)+dailyProgress(s)+
    `<div class="recipe">${recipe(s).slice(1).map((k,j)=>`<div class="${j<step?'made':j===step?'current':''}">${icon(k)}${iconNames[k]}${j<step?icon('check'):''}</div>`).join('')}</div>
    <div class="teams"><div class="p0">${label(s,0)}
    ${choices(0,ingredients(s,step),heat||!canPlay(0))}</div>
    <div class="p1">${label(s,1)}
    <div class="stove"><div class="bar"><i style="left:${100*targetBand(step)}%"></i>${a.daily?`<em style="left:${100*targetBand(step)}%;width:${200*goldBand}%"></em>`:''}<b id="needle"></b></div>
    ${pick(1,'heat',!heat?'等小白选食材':canPlay(1)?'翻炒':'等小鸡毛翻炒','action primary',!heat||!canPlay(1))}</div></div></div>`
  }else{
    const [seal,addr]=order(s.day,step)
    body=title('mail','小镇邮局')+steps(4,step)+dailyProgress(s)+
    `<div class="envelope ${phase==='sent'?'sent':''}"><div role="img" aria-label="${iconNames[seal]}">${icon(seal)}</div><div>寄往 ${icon(addr)}${iconNames[addr]}</div></div>
    <div class="teams">${[seals,addresses].map((keys,i)=>`<div class="p${i}">${label(s,i)}
    ${choices(i,keys,a.ready[i]||!canPlay(i))}</div>`).join('')}</div>`
  }
  return `<section class="sheet mini">${close('quit')}${body}</section>`
}
