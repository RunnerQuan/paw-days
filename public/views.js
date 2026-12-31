import {icon} from './icons.js'
import {dogFace,dogSVG} from './dogs.js'
import {addresses,iconNames,items,letters,locations,menus,names,order,recipe,seals,tasks,week,ingredients,targetBand} from './game.js'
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
const roles=(s,status)=>s.players.map((_,i)=>`<div>${label(s,i)}<b>${status.role==='local'?(i?'方向键':'W A S D'):((status.role==='guest'?1:0)===i?'我':status.peer?'伙伴':'等待伙伴')}</b></div>`).join('')
export function checklist(s){
  return tasks.map(([k,t])=>btn('start:'+k,`<span>${s.done.includes(k)?icon('check'):''}</span>${t}`,s.done.includes(k)?'done':'')).join('')+
    (s.done.length===3?btn(s.scene==='home'?'sleep':'scene:home',icon('moon')+(s.scene==='home'?'晚安，明天见':'回家休息'),'end-day'):'')
}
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
      content=title('map','小镇地图')+`<div class="map-art">${Object.entries(locations).map(([k,l])=>btn('scene:'+k,l,k===s.scene?'here':'',`style="left:${pos[k][0]}%;top:${pos[k][1]}%"`)).join('')}</div>`+info('你们在'+locations[s.scene]+'，点地点一起出发。')
      break
    }
    case 'farm':{
      content=title('leaf','两个人的小菜园')+info('一只小狗播种，另一只浇水。睡醒后收菜，每份能换 15 枚爪爪币。')+
       `<div class="switch-row">${[0,1].map(i=>btn('select:'+i,names[i],i===player?'on':'',status.peer&&i!==player?'disabled':'')).join('')}</div>
       <div class="beds">${s.plots.map((plot,n)=>{
         const prefix='farm:'+n+':'
         if(!plot)return `<div><b>空地</b>${btn(prefix+'tomato',icon('tomato')+'种番茄','tile')}${btn(prefix+'carrot',icon('carrot')+'种胡萝卜','tile')}</div>`
         const who=1-plot.sower
         const watering=status.peer&&who!==player
         const next=plot.stage==='seed'?btn(prefix+'water',names[who]+'浇水','action primary',watering?'disabled':''):plot.stage==='ripe'?btn(prefix+'pick','收获','action primary'):`<b>${icon('leaf')} 明早成熟</b>`
         return `<div><b>${icon(plot.crop)}${iconNames[plot.crop]}</b>${next}</div>`
       }).join('')}</div>`+info('新鲜蔬菜 × '+s.harvest+' · 做饭时自动加一份，额外获得 2 点默契。')
      break
    }
    case 'dress':{
      const wear=s.wear[player]
      content=title('dress','小狗衣橱')+`<div class="switch-row">${[0,1].map(i=>btn('select:'+i,names[i],i===player?'on':'',status.peer&&i!==player?'disabled':'')).join('')}</div>
      <div class="wardrobe"><div class="model">${dogSVG(player,'idle',wear)}<b>${icon('coin')}${s.coins}</b></div><div>${Object.keys({empty:1,...items}).map(k=>{
        const v=k==='empty'?'':k
        const [name,cost]=items[k]||['原来的样子',0],unlocked=s.owned.includes(v)||!v
        return btn('dress:'+v,`${name}<span>${v===wear?icon('check'):unlocked?'戴上':icon('coin')+cost}</span>`,'option '+(v===wear?'worn':''))
      }).join('')}</div></div>`+info('用爪爪币换来的装扮，两只小狗都可以戴。')
      break
    }
    case 'bag':{
      const meals=s.bag.map((v,j)=>v?btn('eat:'+j,`<span>${icon(menus[j][1])}${menus[j][0]} × ${v}</span><b>分享</b>`,'option meal'):'').join('')
      content=title('bag','我们的背包')+`<div class="bag-info">${icon('coin')} ${s.coins} 爪爪币 ${icon('heart')} ${s.hearts} 默契</div>`+
        (meals?info('两只小狗分享一份食物，默契 +1。')+meals:info('背包里还没有食物。一起做份早餐带走吧。')+row('start:cook','去厨房'))+
        row('scene:garden','新鲜蔬菜 × '+s.harvest+' · 去菜园')+
        (s.letters?row('letter','小镇来信 · '+s.letters+' 封'):'')+row('dress','打开衣橱')
      break
    }
    case 'letter':{
      const [from,text]=letters[(Math.max(s.letters,1)-1)%letters.length]
      content=title('mail',s.letters?from:'小镇信箱')+(s.letters?`<p class="note">小白、小鸡毛，见字好！<br>${text}</p>`+row('diary','翻开日记'):info('信箱还是空的。完成一次分拣，就能收到小镇居民的回信。')+primary('start:work','去分拣信件'))
      break
    }
    case 'diary':{
      const entry=d=>`<li><b>第 ${d.day} 天 · 周${week[(d.day-1)%7]}</b><span>${d.hugged?icon('heart'):''}${d.count} / 3 件小事</span></li>`
      content=title('diary','小狗日记')+`<div class="album">${tasks.map(([k,t,,ic])=>s.photos.includes(k)?btn('photo:'+k,`<img src="${asset(k)}" alt="${photoLabel[k]}">`):btn('start:'+k,icon(ic)+'<span>'+t+'</span>','locked')).join('')}</div>`+
        info(`一起收藏了 ${s.photos.length} 张照片，积攒了 ${s.hearts} 点默契。`)+
        `<ul class="history">${entry({day:s.day,count:s.done.length,hugged:s.hugged})}${s.diary.map(entry).join('')}</ul>`+
        (s.scene==='home'?row('sleep','结束今天'):row('scene:home','回家'))
      break
    }
    case 'photo':
      if(s.photos.includes(detail))content=title('diary','我们的合照')+photo(detail)+`<div class="pairs">${btn('diary','回日记','action')}<a href="${asset(detail)}" class="action primary" download="线条小狗-${photoLabel[detail]}.webp">保存合照</a></div>`
      break
    case 'sleep':
      content=title('moon','准备休息啦')+`<div class="napping">${[0,1].map(i=>dogSVG(i,'sleep',s.wear[i])).join('')}</div>`+
        (guest?info('等房主选择晚安，就能一起进入明天。'):info(`今天完成了 ${s.done.length} / 3 件小事。睡醒后会换一份新食谱，背包和装扮都会保留。`)+primary('start:sleep','晚安，明天见'))
      break
    case 'room':{
      if(offline){
        content=title('gamepad','同屏双人')+`<div class="roles">${roles(s,status)}</div>`+
          info(s.trip?'小白用 A、D 移动，W 二段跳，S 蹲下。小鸡毛用方向键移动和跳跃，按回车冲刺。两边都可以直接长按屏幕按键。':'两个人共用一块键盘，按 E 或 Enter 互动。用鼠标和触屏也可以轮流点选两只小狗。')+
          info('想用两台设备一起玩，请打开联机版。')+primary('help','查看玩法')
        break
      }
      content=title('invite','双人联机')+`<div class="roles">${roles(s,status)}</div>`
      if(status.role==='local'){
        content+=info('同屏玩可以直接用两组按键。分开玩时，一人建房，另一人输入房间码。')+
        primary('create','创建房间')+`<form id="join"><input type="text" autocomplete="off" autocapitalize="characters" minlength="6" maxlength="6" aria-label="房间码" placeholder="6 位房间码" required><button class="action" type="submit">加入房间</button></form>`
      } else if(!status.connected)content+=info('正在连接房间…')+btn('leave','取消连接','action')
      else content+=info(status.peer?'两只小狗到齐啦！进度保存在房主的设备上。':guest?'正在等房主重新连接…':'让伙伴扫下方二维码或输入房间码。')+
        `<div class="code">${status.code}</div>`+(status.peer?primary('close','一起玩'):guest?'':'<div id="share"></div>'+primary('copy','复制房间码'))+
        btn('leave',guest?'退出房间':'解散房间','text-button')
      content+='<p id="room-message" role="status"></p>'
      break
    }
    case 'emotes':
      content=title('chat',names[player]+'的表情')+`<div class="emotes">${['heart','sun','flower','music','moon','paw'].map((k,j)=>btn('emote:'+k,icon(k),'',`aria-label="${['爱心','晴天','花花','音乐','晚安','爪爪'][j]}"`)).join('')}</div>`
      break
    case 'settings':
      content=title('settings','游戏设置')+Object.entries({music:'背景音乐',effects:'动作音效'}).map(([k,v])=>btn('audio:'+k,v+'<span class="switch"></span>','option',`role="switch" aria-checked="${!!settings[k]}"`)).join('')+
        (document.fullscreenEnabled?row('full',document.fullscreenElement?'退出全屏':'全屏游戏'):'')+row('help','玩法与按键')+row('room',offline?'同屏双人':'双人联机')+
        info(guest?'正在玩房主的存档。退出联机后恢复你的进度。':'进度自动保存在当前浏览器里。')
      break
    case 'help':
      content=title('gamepad','怎么玩')+`<div class="roles">${roles(s,status)}</div>
        <div class="instructions"><p>点「双人闯关」一起跑跳，Esc 暂停选关，R 重来。两只小狗都能蹲下帮伙伴跳得更高。</p><p>在小镇里，点一下小狗再点地面，它就会跑过去。点房间里的气泡或清单上的小事，两只小狗会一起行动。</p>
      <p>小白用 <kbd>WASD</kbd> 移动、<kbd>E</kbd> 互动。小鸡毛用方向键移动、<kbd>Enter</kbd> 互动。靠近伙伴可以贴贴，走近家具可以使用。</p>
      <p>做饭时小白挑食材，小鸡毛掌勺。上班时一个认邮票，一个看地址。接飞盘时双方轮流扔，等按钮亮起再接。</p>
      <p>点地图去小菜园，一个播种，一个浇水。回家点月亮休息，明天就能收菜、换一道食谱。</p></div>`+primary('close','开始玩')
      break
  }
  return close()+content+(tab==='room'?'':'<p id="panel-message" role="status"></p>')
}
const steps=(n,step)=>`<div class="steps">${Array.from({length:n},(_,j)=>`<i class="${j<step?'won':j===step?'now':''}"></i>`).join('')}<b>${step} / ${n}</b></div>`
const pick=(i,k,html,cls,disabled)=>btn(`pick:${i}:${k}`,html,cls,(disabled?'disabled ':'')+'data-player="'+i+'"')
const choices=(i,keys,disabled)=>`<div class="choices">${keys.map((k,j)=>pick(i,k,icon(k)+iconNames[k]+`<kbd>${(i?['←','↓','→']:['A','S','D'])[j]}</kbd>`,'tile',disabled)).join('')}</div>`
export function activity(s,canPlay){
  const a=s.act, {phase,step,type}=a
  if(phase==='reward'){
    const result={cook:recipe(s)[0]+'放进背包了'+(a.fresh?'，用了自种蔬菜！':''),work:'四封信都寄出了，记得查收回信',play:'接到四次飞盘啦'}[type]
    return `<section class="sheet reward">${photo(type)}<h2>${result}</h2><div class="prizes">${icon('coin')}+${a.coins} ${icon('heart')}+${a.hearts}</div>${primary('quit','收好合照')}</section>`
  }
  if(type==='play'){
    const owner=step%2,serving=phase==='serve',active=serving?owner:1-owner
    return `<section class="frisbee">${close('quit')}<div class="paper flight-hint"><b>${serving?names[owner]+'，扔出飞盘！':names[active]+'，等按钮亮起再接！'}</b>${steps(4,step)}</div>
      <div id="flying">${icon('disc')}</div>
      <div class="field-controls">${[0,1].map(i=>pick(i,'disc',names[i]+' · '+(owner===i?'扔出':'接住')+`<kbd>${i?'Enter':'E'}</kbd>`,'action p'+i+(active===i?' active':''),!canPlay(i)||i!==active)).join('')}</div></section>`
  }
  let body
  if(type==='cook'){
    const heat=phase==='heat'
    body=title('pot',recipe(s)[0])+steps(3,step)+
    `<div class="recipe">${recipe(s).slice(1).map((k,j)=>`<div class="${j<step?'made':j===step?'needed':''}">${icon(k)}${iconNames[k]}${j<step?icon('check'):''}</div>`).join('')}</div>
    <div class="teams"><div class="${!heat?'working':''}">${label(s,0)}<p>${heat?'交给小鸡毛啦':'拿出'+iconNames[recipe(s)[step+1]]}</p>
    ${choices(0,ingredients(s,step),heat||!canPlay(0))}</div>
    <div class="${heat?'working':''}">${label(s,1)}<p>${heat?'指针进绿格时翻炒':'等小白递来食材'}</p>
    <div class="stove"><div class="bar"><i style="left:${100*targetBand(step)}%"></i><b id="needle"></b></div>
    ${pick(1,'heat','翻炒<kbd>Enter</kbd>','action primary',!heat||!canPlay(1))}</div></div></div>`
  }else{
    const [seal,addr]=order(s.day,step)
    body=title('mail','小镇邮局')+steps(4,step)+
    `<div class="envelope ${phase==='sent'?'sent':''}"><div>${icon(seal)}</div><div>寄往 ${icon(addr)}${iconNames[addr]}</div></div>
    <div class="teams">${[seals,addresses].map((keys,i)=>`<div class="${!a.ready[i]?'working':''}">${label(s,i)}<p>${a.ready[i]?'分好啦，等伙伴确认':i?'选择收信地址':'对照左边的邮票'}</p>
    ${choices(i,keys,a.ready[i]||!canPlay(i))}</div>`).join('')}</div>`
  }
  return `<section class="sheet mini">${close('quit')}${body}</section>`
}
