// A page is printed locally from the level scenery and the same sprites as the
// finish screen. Only the day, the outfits and a number belong in the save.
import {asset} from './assets.js'
import {levels,levelIndex} from './trail.js'
import {icon} from './icons.js'
import {dogSVG} from './dogs.js'

export const souvenirs=[
  ['flower','wink','happy','你在桥那头等我，我顺路摘了朵花。'],
  ['leaf','happy','yay','树屋到了！你的耳朵上还挂着一片叶子。'],
  ['apple','yay','wink','苹果一人一半。大一点的那半给你。'],
  ['mail','happy','wink','收件人是你。信里画了两个爪印。'],
  ['moon','snuggle','snuggle','回家的路有点黑，还好旁边是你。'],
  ['heart','snuggle','happy','你伸出爪子，我就敢踩上那朵云。'],
  ['star','wink','yay','这颗星星，咱俩一人顶了一半。'],
  ['shell','yay','yay','一、二、跳！海浪也跟着我们打拍子。']
]
const number=i=>String(i+1).padStart(2,'0')
export function album(s,detail){
  const index=detail!==''&&levelIndex(+detail)?+detail:Math.max(0,s.records.findIndex(r=>r.stars))
  const n=s.records.filter(r=>r.stars).length,unlocked=s.records[index].stars>0
  const name=levels[index].name
  return `<div class="book-head">
    <h2 id="heading">${icon('diary')}冒险纪念册</h2>
    <span>${n} / ${levels.length} 张</span></div>
    <div class="print-frame" data-photo="${index}">
      ${unlocked?`<img alt="${name} · ${souvenirs[index][3]}" hidden><div class="developing">正在洗照片…</div>`:
        `<div class="unprinted">${icon(souvenirs[index][0])}<strong>${number(index)} · ${name}</strong>
            <span>一起通关，留下这张合照</span></div>`}
    </div>
    <nav class="book-tabs" aria-label="翻看各关合照">${levels.map((l,i)=>{
      const open=s.records[i].stars>0
      return `<button data-do="book:${i}" aria-current="${i===index}" class="${open?'collected':''}"
        aria-label="${l.name} · ${open?'已收集':'未通关'}">${icon(souvenirs[i][0])}${number(i)}</button>`
    }).join('')}</nav>
    <div class="print-tools">${unlocked?`<a class="action primary" download="双人冒险-${number(index)}-${name}.png" aria-disabled="true">保存合照</a>`:
       `<button class="action" data-do="close">合上纪念册</button>`}</div>`
}

function image(src){
  return new Promise((resolve,reject)=>{
    const img=new Image()
    img.onload=()=>resolve(img)
    img.onerror=reject
    img.src=src
  })
}
function sticker(svg,pup=false){
  // Add bleed above the ears for hats. Freeze poses before printing.
  const markup=svg.replace(/<animate(?:Transform)?\b[^>]*\/>/g,'')
    .replace('width="100%" height="100%"','').replace('<svg ',`<svg width="640" height="640" ${pup?'':'xmlns="http://www.w3.org/2000/svg" '}`)
    .replace('viewBox="0 0 128 128"','viewBox="-16 -28 160 160"')
  return image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup))
}
async function printPhoto(s,i){
  const l=levels[i],r=s.records[i],photo=s.memories?.[i]
  const [item,left,right,line]=souvenirs[i]
  const [sky,white,gold,gift,star,heart]=await Promise.all([
    image(asset(l.sky)),sticker(dogSVG(0,left,photo?.wear[0]),true),sticker(dogSVG(1,right,photo?.wear[1]),true),
    sticker(icon(item)),sticker(icon('star')),sticker(icon('heart')),document.fonts.ready
  ])
  const print=document.createElement('canvas')
  print.width=1200;print.height=940
  const c=print.getContext('2d')
  const ink='#573620',cream='#fff9e9'
  const shape=(x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  const label=(text,x,y,size,color=ink,align='left',limit=1080)=>{
    c.fillStyle=color;c.textAlign=align;c.font='600 '+size+'px Paw, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
    c.fillText(text,x,y,limit)
  }
  function draw(img,x,y,size,tilt=0){
    c.save();c.translate(x,y);c.rotate(tilt)
    c.drawImage(img,-size/2,-size/2,size,size)
    c.restore()
  }
  shape(0,0,1200,940,0,cream)
  c.save()
  c.beginPath();c.roundRect(24,24,1152,604,24);c.clip()
  c.drawImage(sky,24,24,1152,604)
  const ground=['#9bd38a','#93d081','#ffcb79','#abd98a','#a0b59d','#ffdfd5','#afb5cd','#ffe196'][i]
  c.beginPath();c.moveTo(0,578);c.quadraticCurveTo(530,516,1200,578);c.lineTo(1200,640);c.lineTo(0,640)
  c.fillStyle=ground;c.fill()
  c.fillStyle='#57362033';c.beginPath();c.ellipse(600,575,336,30,0,0,Math.PI*2);c.fill()
  for(const [x,y,size,tilt] of [[198,342,68,-.19],[961,284,61,.27],[1025,386,31,-.23],[151,425,34,.15]])draw(star,x,y,size,tilt)
  draw(white,459,319,461,.046)
  draw(gold,741,319,461,-.046)
  draw(gift,602,431,124,-.1)
  draw(heart,573,116,62,-.24);draw(heart,644,94,42,.21)
  shape(54,55,212,68,34,cream)
  label(photo?'第 '+photo.day+' 天':'旧日留影',160,103,39,ink,'center',188)
  c.restore()
  label(number(i)+'   '+l.name,60,712,60,ink,'left',765)
  for(let j=0;j<3;j++){
    c.globalAlpha=r.stars>j?1:.2
    draw(star,932+77*j,686,74)
  }
  c.globalAlpha=1
  label(line,61,787,45)
  c.beginPath();c.moveTo(62,821);c.lineTo(1138,821);c.setLineDash([9,11]);c.lineWidth=3;c.strokeStyle='#d9ba84';c.stroke()
  label('最快 '+r.time.toFixed(2)+' 秒'+(photo?'    最高连击 × '+photo.best:''),60,893,40,'#875029','left',697)
  label('小白  &  小鸡毛',1140,893,40,'#8b5738','right')
  return print.toDataURL('image/png')
}
export async function develop(root,s){
  const frame=root.querySelector('[data-photo]'),dest=frame?.querySelector('img')
  if(!dest)return
  try{
    const url=await printPhoto(s,+frame.dataset.photo)
    if(!frame.isConnected)return // a faster page turn must win
    dest.src=url;dest.hidden=false
    frame.querySelector('.developing').remove()
    const link=root.querySelector('[download]')
    link.href=url
    link.removeAttribute('aria-disabled')
  }catch{
    if(frame.isConnected)frame.querySelector('.developing').textContent='照片没能洗好，请再点一次下方的图章'
  }
}
