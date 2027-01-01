// Geometry follows the supplied 1080 × 1440 turnaround. Keeping its coordinates
// makes the broken ink strokes and the two distinct silhouettes easy to adjust.
// SMIL elements target their own parent: no ids, no timers, no shared CSS.
const black = '#120e0d', white = '#fff', gold = '#eed3a9', red = '#f77568'

const group = (t, content) => t ? `<g transform="${t}">${content}</g>` : content
const oval = (x, y, rx, ry, fill = black, width = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke-width="${width}"/>`
const path = (d, fill = 'none', width = 0, stroke = black, motion = '') =>
  `<path d="${d}" fill="${fill}" stroke="${width ? stroke : 'none'}" stroke-width="${width}">${motion}</path>`
const line = (d, w, color) => path(d, 'none', w, color)
const continuous = d => d.replaceAll('M', 'L').replace(/^L/, 'M')
const stage = (t, content) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"
  width="100%" height="100%" aria-hidden="true" focusable="false"
  style="display:block;overflow:visible" stroke="${black}" stroke-linejoin="round" stroke-linecap="round">${group(t, content)}</svg>`

function animate(on, type, values, dur, content, times = '') {
  if (!on) return content
  const smooth = values.split(';').length === 3
  return `<g><animateTransform attributeName="transform" type="${type}" dur="${dur}s"
    values="${values}" repeatCount="indefinite" ${times && `keyTimes="${times}"`}
    ${smooth ? 'calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1"' : ''}/>${content}</g>`
}

function rock(on, x, y, angle, period, content) {
  return animate(on, 'rotate', `${-angle} ${x} ${y};${angle} ${x} ${y};${-angle} ${x} ${y}`, period, content)
}

function eye(s, x, y, wink = false) {
  const resting = s.pose === 'sleep' || s.pose === 'snuggle'
  const lid = resting ? 'M-7 0q7 7 14 0' : 'M-7 1q7-9 14 0'
  const dot = oval(0, 0, 4.55, 4.85)
  return group(`translate(${x} ${y})`, resting || wink ? line(lid, 6.5) :
    animate(s.anim, 'scale', '1 1;1 1;1 .08;1 1;1 1', s.yellow ? 3.95 : 4.7, dot, '0;.70;.718;.742;1'))
}

function features(s) {
  if (s.back) return ''
  const {yellow, side, pose} = s
  if (side) {
    return group(`translate(${yellow ? '458 385' : '455 931'})`,
      eye(s, 29, -1) + path('M-10 0Q-10-7 0-6Q9-6 5 2Q-5 13-10 0', black) +
      line('M0 17Q12 28 22 17', 7))
  }
  // The whole muzzle follows the gaze. Hugs are mirrored by the actor rig.
  const turn = pose === 'hug' ? 1 : yellow ? -1 : 1
  const glance = pose === 'hug' ? 24 : s.celebrate ? 20 : s.portrait ? 0 : 9
  const x = 288 + turn * glance
  const y = yellow ? 384 : 925
  const eyes = eye(s, -26, .2, pose === 'wink' && !yellow) +
    eye(s, 26, -.6, pose === 'wink' && yellow)
  const nose = path('M-7-1C-7-7 7-7 7-1C7 2 3 5 0 5Q-7 4-7-1', black)
  const tongue = pose === 'yay' ? path('M-13 18C-13 43 13 43 13 18L0 13Z', '#e97a77', 6) : ''
  const mouth = line('M0 3L0 14M-23 13C-21 24-5 20 0 14Q16 25 23 12', 6.7)
  return group(`translate(${x} ${y}) rotate(${turn * glance * .10})`, eyes + tongue + nose + mouth)
}

function profileEar(s,art) {
  const [x,y]=s.yellow?[547,364]:[562,901]
  const tilt=s.pose==='dash'?34:s.pose==='leap'?45:s.run?14:s.walk?6:0
  if(!tilt||!s.anim)return art
  const angle=s.yellow?tilt:tilt*.55
  return group(`rotate(${-angle} ${x} ${y})`,
    rock(s.walk,x,y,angle*.6,s.period/2,art))
}

function goldenHead(s) {
  const w = s.w
  if (s.side) {
    const skull = 'M490 442.7C467.3 435.6 454.7 419.7 456.8 395L458 383.7Q466 384 467.7 371.5C473.4 339.2 501.8 318.1 539.7 318.5C585.7 318.6 618.2 346 618.2 390.6C618.1 410.9 611.4 425.5 597.6 437.4'
    const ear = 'M524 368C518 393 517 418 536 426C559 438 581 425 583 408Q586 392 567 365'
    return path(skull + 'Q547 446.3 490 446Z', gold) +
      line(skull, w) + line('M494 446.6Q539 447.1 594 439.2', 7.2, red) +
      profileEar(s, path(ear, gold, w)) +
      features(s)
  }
  // The far ear follows the crown. The near ear lifts clear of the waving paw.
  const crown = 'M214 419C190 425 174 403 186 379C192 365 209 361 220 350C236 333 256 318 285 318Q323 317 347 344'
  const ear = s.perk
    ? 'C364 337 384 322 401 332C420 343 417 383 362 384'
    : 'C362 358 394 366 396 392C398 411 385 434 359 424'
  const jaw = 'Q371 419 351 436'
  const cheek = s.perk ? 'M362 384' + jaw : 'M353 388C361 403 367 423 351 436'
  const ears = s.back
    ? 'M211 406Q210 428 224 436M364 407Q364 427 352 436'
    : 'M219 389Q202 422 224 436' + cheek
  const flap = s.anim && s.perk ? `<animate attributeName="d" dur=".765s" repeatCount="indefinite"
    values="M347 344${ear};M347 344C364 329 376 309 395 316C418 325 417 366 362 384;M347 344${ear}"/>` : ''
  // Overlap the moving ear at its root so the sky never shows through the cheek.
  const join = s.perk ? 'L357 345L362 384' + jaw : 'L360 366L359 424L351 436'
  return path(crown + join + 'Q294 460 223 436Z', gold) +
    line(crown, w) + path('M347 344' + ear, gold, w, black, flap) +
    line('M224 436C254 449 319 451 351 436', 7.2, red) +
    line(ears, w) + features(s)
}

function whiteHead(s) {
  const w = s.w
  if (s.side) {
    const front = 'M487.1 986.7C464.8 978.7 450 962.1 454.2 936.6Q454.4 925.7 462 924Q468.6 922.5 469.3 912.5C473.8 881.9 500.5 865.1 530.1 862.3'
    const rear = 'M596 878Q613 885 616 901Q627 915 624 933M625 947Q625 965 613 977'
    const ear = 'M537 881Q539 859 553 859C569 851 588 861 591 877Q599 889 584 904Q578 913 555 911'
    return path(front + 'L544 866L585 871' + continuous(rear).replace('M', 'L') + 'L613 994L485 995Z', white) +
      line(front, w) + line(rear, w) + profileEar(s, path(ear, white, w)) + features(s)
  }
  // Join the white fill behind the open strokes at the crown, ears and cheeks.
  const ear1 = s.perk
    ? 'M235 883C229 862 213 841 197 854Q179 867 186 885Q189 901 207 907'
    : 'M234 882Q208 862 194 875C180 881 175 896 185 909Q190 919 207 918'
  const ear2 = 'M344 877Q354 859 368 862Q384 860 391 875C402 892 390 908 370 911'
  const crown = 'M245 877Q252 869 261 870Q271 862 281 865M296 864Q305 861 314 867Q327 865 334 873'
  const cheeks = 'M217 911Q211 919 213 928Q206 934 209 946M207 959Q206 969 211 974M358 913Q364 920 362 930Q371 937 367 951M368 963L364 974'
  const jaw = s.portrait ? 'M211 974Q228 1002 276 1002M295 1003Q345 1003 364 974' : ''
  return path('M211 978Q204 943 217 912L202 900L212 874L239 881Q284 851 341 879L363 869L382 898L358 913Q375 952 364 978Z', white) +
    rock(s.anim && s.perk, 222, 892, 6, .83, path(ear1, white, w)) + path(ear2, white, w) +
    (s.portrait ? path('M211 970H364V974Q333 1006 287 1003Q228 1003 211 974Z', white) + line(jaw, w) : '') +
    line(crown, w) + line(cheeks, w) + features(s)
}

// Interpolate matching contours, keeping the shoulders and belly attached as
// each foot leaves the floor. Front and side strides use different projections.
function gait(s, outline, fill, w, far = false) {
  const rest = outline(0, 0, 0)
  if (s.side && (s.pose==='leap' || s.pose==='dash' || s.pose==='brake')) {
    const dash = s.pose==='dash', brake = s.pose==='brake'
    const reach = dash ? 39 : brake ? 23 : 29
    return path(outline(far ? reach+5 : -reach,brake ? 0 : far ? 14 : dash ? 2 : 6),fill,w)
  }
  if (!s.walk || !s.anim) return path(rest, fill, w)
  // The planted paw pushes back along the floor. The other paw folds up
  // under the belly, clears the floor, then reaches for the next step.
  const reach = s.side ? (s.run ? 33 : 26) : 5
  const lift = s.run ? 23 : 17
  const frames = Array.from({length:9},(_,i)=>{
    const j=(i+(far?4:0))%8
    const x=[-1,-.61,0,.61,1,.73,0,-.73][j]*reach
    const y=[0,0,0,0,0,.7,1,.55][j]*lift
    return s.side ? outline(x,y) : outline(x,[0,.7,1,.55,0,0,0,0][j]*lift,y)
  })
  return path(rest, fill, w, black,
    `<animate attributeName="d" values="${frames.join(';')}" dur="${s.period}s" repeatCount="indefinite"/>`)
}

function tail(s) {
  const {yellow, side, back, anim, pose} = s
  const wag = anim && pose !== 'sleep'
  const dur = pose === 'happy' ? .29 : s.walk ? s.period : yellow ? .89 : 1.1
  if (back) {
    const tip = yellow ? oval(288, 533.6, 10.2, 9.9, gold, 6.8)
      : path('M278 1072C275.5 1057.9 295.1 1051.4 301.4 1063.6Q307.1 1077.8 290.7 1080.5', white, 9.1)
    return animate(wag, 'translate', '-2 0;2 -1;-2 0', dur, tip)
  }
  if (yellow) {
    if (side) return rock(wag, 610, 531, s.run?19:10, dur,
      path('M606 521.4Q621.3 523.7 635.2 527.2Q635 541 620 542.8L602 539', gold) +
      line('M606 521.4Q621.3 523.7 635.2 527.2M622 542.8Q614 543 602 539', 8.2) +
      oval(629.5, 537.1, 4.4, 3.9))
    return rock(wag, 358, 539, 10, dur,
      path('M357 522Q386 530 395 538Q394 550 364 546', gold) +
      line('M357 522Q381 530 395 538M382 547L362 545', 7.7) +
      oval(392, 545, 3.6, 3.7))
  }
  if (side) return rock(wag, 620, 1067, s.run?18:12, dur,
    path('M622 1058.7C651 1045 642 1074.2 617 1076', white, 9.2))
  return rock(wag, 209, 1083, 10, dur,
    path('M213 1069C189 1070 173 1082 177 1089Q179 1093 190 1089Q199 1085 213 1087', white, 8.1))
}

function frontLegs(s) {
  if (s.yellow) {
    const outline = (x, l, r) =>
      `M212 473C199 515 ${202+x} ${572-l} ${224+x} ${579-l}` +
      `Q${259+x} ${589-l} ${268+x} ${568-l}Q287 535 ${307-x} ${567-r}` +
      `Q${320-x} ${589-r} ${349-x} ${579-r}C${373-x} ${572-r} 376 510 362 473`
    return gait(s, outline, gold, s.w)
  }
  const outline = (x, l, r) =>
    `M208 1025Q202 1045 205 1056M204 1070Q${202+x} 1088 ${206+x} ${1096-l}` +
    `Q${204+x} ${1111-l} ${217+x} ${1119-l}M${229+x} ${1124-l}Q${243+x} ${1129-l} ${253+x} ${1124-l}` +
    `Q${265+x} ${1125-l} ${271+x} ${1111-l}M${280+x} ${1102-l*.5}Q293 1094 ${305-x} ${1112-r}` +
    `Q${310-x} ${1123-r} ${320-x} ${1124-r}M${333-x} ${1125-r}Q${350-x} ${1129-r} ${361-x} ${1117-r}` +
    `Q${372-x} ${1107-r} ${370-x} ${1095-r}M${371-x} ${1082-r}Q375 1059 370 1048Q371 1038 367 1025`
  return gait(s, (...args) => continuous(outline(...args)), white, 0) + gait(s, outline, 'none', s.w)
}

function frontArm(s, right) {
  const {yellow, pose, w, fur, walk, anim} = s
  const x = yellow ? (right ? 355 : 219) : (right ? 364 : 210)
  const y = yellow ? 435 : 986
  const local = `translate(${x} ${y}) scale(${right ? -1 : 1} 1)`
  if (s.celebrate && !s.back) {
    const raised = s.perk && right === yellow
    const close = pose === 'snuggle'
    const paw = raised ? 'M9 45C-13 47-49 18-45-5C-43-24-19-26-12-8L0 7' :
      close ? 'M0 0Q-13 24 4 39C16 50 54 52 59 31Q62 11 31 15' :
      'M0 0C-17 31-2 58 22 55C47 52 45 21 23 20'
    const art = path(paw + (raised ? 'L20 21L20 48Z' : 'L16 14Z'), fur) + line(paw, w)
    const beat = raised ? .62 : close ? 1.9 : yellow ? .79 : .84
    return group(local, rock(anim, 0, 12, raised ? 9 : close ? 2 : 4, beat, art))
  }
  if (pose === 'hug' && !s.back) {
    return group(local, right
      ? path('M0 0Q-9 9-27 10C-53 9-58 41-34 48Q-5 55 17 29', fur, w)
      : path('M0 0Q-16 18-13 36C-12 53 15 67 42 60C67 55 65 24 41 25L22 25', fur, w))
  }
  if ((pose === 'sleep' || pose === 'brace') && !s.back) {
    return group(local, path('M0 1Q-19 21-12 45Q-6 61 33 66C55 69 63 33 37 29L20 25', fur, w))
  }
  const paw = yellow
    ? 'M0 0C-16 17-31 49-16 60C-1 71 13 58 18 35'
    : 'M0 0Q-16 14-18 35M-17 48C-12 68 13 68 18 36'
  const art = path(continuous(paw) + 'L17 9Z', fur) + line(paw, w)
  return group(local, rock(walk && anim, 0, 0, right ? -9 : 9, s.period, art))
}

function frontBody(s) {
  const chest = s.yellow ? 'M220 430H355L363 484H212Z' : 'M211 970H364L369 1040H207Z'
  const arms = s.celebrate ? '' : frontArm(s, true) + frontArm(s, false)
  return (s.back ? arms : tail(s)) + path(chest, s.fur) +
    frontLegs(s) + (s.back ? tail(s) : arms)
}

// A moving paw rolls from its heel to its toes. Both joins to the hips stay
// rounded and attached even at full extension and on the highest passing frame.
function stepPaw(s,x,lift) {
  const m=s.yellow?545:555
  const foot=m+x
  const y=s.bottom-5-Math.min(15,lift)
  const toe=s.yellow?'L':'M'
  const start=s.yellow?'M490.3 442.6C477.1 488.9 472.7 537.7 507 550.5':
    'M485.8 994.9C469.2 1041.4 477 1083 515 1093'
  const end=s.yellow?'584 554C615.5 542.7 616.3 514.6 606.5 477.9Q600.7 453.5 597.5 437.4':
    '595.1 1097C626.6 1085.7 631.3 1030.6 613.1 988.7'
  return start+`C${m-28+x*.48} ${y-21} ${foot-25} ${y-22} ${foot-25} ${y-13}`+
    `Q${foot-25} ${y-5} ${foot-18} ${y-2}${toe}${foot-12} ${y}`+
    `Q${foot+20} ${y+4} ${foot+23} ${y-7}`+
    `C${foot+26} ${y-16} ${m+26+x*.54} ${y-18} `+end
}

function sideBody(s) {
  const {yellow, fur, w, pose} = s
  const split = s.walk&&s.anim || pose==='leap' || pose==='dash' || pose==='brake'
  const outline = split ? (x,l)=>stepPaw(s,x,l) : yellow
    ? (x, l) => `M490.3 442.6C477.1 488.9 472.7 537.7 509.1 552.2C${514.4+x} ${578-l} ${514.7+x} ${581.5-l} ${526.6+x} ${581.7-l}Q${548.9+x} ${582.9-l} ${568.1+x} ${581.3-l}C${575+x} ${580.9-l} ${577.3+x} ${570.3-l} 581.4 555.4C615.5 542.7 616.3 514.6 606.5 477.9Q600.7 453.5 597.5 437.4`
    : (x, l) => `M485.8 994.9C469.2 1041.4 477 1083 516.5 1094.5Q${518.3+x} ${1110.1-l} ${521.3+x} ${1114.8-l}M${523.3+x} ${1122.1-l}C${526.6+x} ${1128-l} ${531.8+x} ${1124.1-l} ${542.5+x} ${1125.4-l}Q${552.2+x} ${1127.5-l} ${562.9+x} ${1125.6-l}Q${574.9+x} ${1126-l} ${583+x} ${1124-l}C${590+x} ${1118-l} ${591.2+x} ${1103-l} 594.1 1097.7C626.6 1085.7 631.3 1030.6 613.1 988.7`
  const m = yellow ? 545 : 555
  const farLeg = (x,l) => {
    const foot=m+x,y=s.bottom-5-l
    return `M${m-33} ${s.bottom-48}C${m-27+x*.7} ${y-23} ${foot-28} ${y-13} ${foot-21} ${y-5}`+
      `Q${foot-12} ${y+2} ${foot+5} ${y}Q${foot+25} ${y} ${foot+24} ${y-14}`+
      `Q${foot+23} ${y-24} ${m+34} ${s.bottom-42}`
  }
  const paw = yellow ? 'M523.5 467.4C515.3 499.1 519.4 517.8 540.9 518C563.2 518.4 571.7 499.6 564.3 463.3'
    : 'M532 1015.2Q525.4 1039.7 529.3 1050.3M534.3 1059.5Q539.6 1067.2 551.1 1068.1Q561.7 1065.3 563.6 1065.6Q579.2 1057.7 579.5 1030.6Q579.8 1016.4 576.7 1008.9'
  const ax = yellow ? 544 : 554, ay = yellow ? 465 : 1012
  const arm = ['hug','happy','sleep','leap','dash','brake'].includes(pose) ? '' :
    path(continuous(paw), fur) + line(paw, w)
  const fill = (...args) => continuous(outline(...args))
  return tail(s) + (split ? gait(s, farLeg, fur, w, true) : '') +
    gait(s, fill, fur, 0) + gait(s, outline, 'none', w) +
    rock(s.walk && s.anim, ax, ay, s.run ? 45 : 33, s.period, arm)
}

function sideGesture(s, drop) {
  const arm = {
    leap: 'M11 0Q-11 0-34-12C-63-29-90 2-55 23Q-22 43 9 37',
    dash: 'M-15 4Q-9-15 40-28C74-37 79-3 51 12Q24 30 0 34',
    brake: 'M15-2Q15 37-26 51C-62 63-70 29-46 17L-25 5',
    happy: 'M13 2Q0 10-20 2C-47-9-53 25-32 36Q-9 48 8 33',
    hug: 'M7 0Q-11 7-78 6C-117 4-115 47-76 50Q-3 53 22 28',
    sleep: 'M12 1Q-8 32-38 30C-66 27-72-8-43-10L-18-9'
  }[s.pose]
  if (typeof arm !== 'string') return ''
  return group(`translate(${s.yellow ? 544 : 554} ${(s.yellow ? 465 : 1012) + drop}) scale(.84 .96)`,
    path(arm, s.fur, s.w))
}

function ornament(accessory) {
  if (accessory === 'flower') {
    const petal = path('M0 2C-13-4-7-17 1-14C6-13 9-5 0 2Z', '#fff8e0', 2.4)
    return group('translate(37 23) rotate(12)',
      path('M1-4Q7-17 18-13Q18-3 5 0', '#8bbe6f', 2.6) +
      [0, 72, 144, 216, 288].map(angle => group(`rotate(${angle})`, petal)).join('') +
      oval(0, 0, 5.4, 5.2, '#ffb542', 2.4))
  }
  if (accessory === 'bow') {
    return group('translate(39 21) rotate(-21)',
      path('M0 0Q-20-24-19-3Q-20 18 0 4Q20 18 19-2Q19-22 0 0Z', '#ff797c', 3.2) +
      path('M-12-2L-4 1L-10 5M12-2L4 1L9 6', 'none', 2.3, '#c94952') +
      path('M-14-7L-14-5M12-7L14-6', 'none', 2, '#ffc4ad') +
      oval(0, 1, 5.7, 6, '#ff9c90', 2.7))
  }
  if (accessory === 'hat') {
    return group('rotate(-7 63 20)',
      path('M40 19Q40 3 62 3Q84 3 86 19', '#ffda85', 3.3) +
      path('M41 13Q61 17 84 12L86 21H40Z', '#e9664d', 2.6) +
      path('M31 20Q34 17 45 18Q65 21 88 17C102 15 101 25 92 26Q59 32 33 26Q26 24 31 20Z', '#ffe5a4', 3.3) +
      path('M50 10L53 8M58 10L61 8M68 9L70 7', 'none', 1.8, '#db984a'))
  }
  return ''
}

function head(s, accessory) {
  const face = s.yellow ? goldenHead(s) : whiteHead(s)
  if (!accessory) return face
  const crown = s.yellow ? 318 : 863
  const x = s.side ? 543 : 288
  const hat = accessory === 'hat'
  const y = crown + (hat ? -20 : 17)
  return face + group(`translate(${x} ${y}) scale(2.18 ${hat ? 1.72 : 2.18}) translate(-64 -${hat ? 3 : 17})`, ornament(accessory))
}

function sprite(id, pose, view) {
  const yellow = id === 1
  const run = pose === 'run'
  return {
    perk: view === 'front' && (pose === 'yay' || pose === 'wink'),
    celebrate: view==='front' && ['happy','wink','snuggle','yay'].includes(pose),
    pose, yellow, run, walk: pose === 'walk'||run, period: run ? .35 : .46,
    side: view === 'side', back: view === 'back',
    fur: yellow ? gold : white, w: yellow ? 8.1 : 8.35,
    bottom: yellow ? 586 : 1131, neck: yellow ? 437 : 986,
    anim: !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  }
}

/** Full body, looking at the viewer, to the right, or away. Feet at y≈123. */
export function dogSVG(id, pose = 'idle', accessory = '', view = 'front') {
  const s = sprite(id, pose, view)
  const x = s.side ? 545 : 288
  const asleep = pose === 'sleep'
  const squash = pose==='brace' ? .50 : asleep ? .73 : s.side ? 1 : .86
  const drop = (s.bottom - s.neck) * (1 - squash)
  const body = group(drop ? `translate(0 ${s.bottom*(1-squash)}) scale(1 ${squash})` : '',
    s.side ? sideBody(s) : frontBody(s))
  const face = head(s, accessory)
  const round = s.side ? face : group(`translate(288 ${s.neck}) scale(1.034 1.045) translate(-288 ${-s.neck})`, face)
  const skull = group(drop ? `translate(0 ${drop})` : '', round)
  const paws = s.celebrate ? group(`translate(0 ${drop})`,frontArm(s,true)+frontArm(s,false)) : ''
  // Tuck the legs on the jump so even the straw hat clears the player tag.
  const happy = s.celebrate && pose!=='snuggle'
  const rhythm = happy ? (s.yellow ? 1.53 : 1.66) : s.walk ? s.period/2 : asleep ? 3.6 : s.yellow ? 2.7 : 3.1
  const breath = happy ? '1 1;1 .955;1 1.016;1 .965;1 1;1 1;1 1;1 1' :
    s.walk ? '1 .982;1 1.008;1 .982' : '1 1;1 .988;1 1'
  const art = (s.side && !s.yellow ? skull + body : body + skull) + (s.side ? sideGesture(s, drop) : paws)
  const scene = animate(s.anim, 'scale', breath, rhythm, group(`translate(${-x} ${-s.bottom})`, art))
  const jump = s.run ? animate(s.anim,'translate','0 0;0 -7;0 0',rhythm,scene) :
    animate(s.anim && happy, 'translate', '0 0;0 0;0 -17;0 0;0 0;0 0;0 0;0 0', rhythm, scene)
  const lean = s.celebrate ? (s.yellow ? -1 : 1) * (pose==='snuggle' ? 6 : .5) : 0
  const posture = pose==='peek' ? group('rotate(-15)', jump) : lean ? group(`rotate(${lean})`, jump) : jump
  return stage(`translate(64 123) scale(${s.side ? -.42 : .42} .42)`, posture)
}

/** Front portrait without motion for use inside interface controls. */
export function dogFace(id, accessory = '') {
  const s = sprite(id, 'face', 'front')
  s.anim = false
  s.portrait = true
  const hat = accessory === 'hat'
  const center = (s.yellow ? 383 : 924) - (hat ? 14 : 0)
  return stage(`translate(64 64) scale(.55) translate(-288 ${-center})`, head(s, accessory))
}

// DOM-only motion state. No client adds anything to the shared simulation.
const rigs = new WeakMap()
const quiet = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const limit = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const smooth = t => {
  t=limit(t,0,1)
  return t*t*(3-2*t)
}

function layers(rig, id, frame) {
  const {host, pin} = rig
  const signature = innerWidth + '/' + innerHeight + '/' + document.fonts?.status
  if (rig.signature !== signature) {
    const field = host.parentElement
    const pins = field.querySelectorAll('.player-pin, .tag')
    rig.w = field.clientWidth
    rig.h = field.clientHeight
    rig.size = host.offsetWidth
    rig.widths = Array.from(pins, p => p.offsetWidth)
    rig.pinHeight = Math.max(...Array.from(pins, p=>p.offsetHeight))
    rig.signature = signature
  }
  const {w,h,size,widths} = rig
  const dx = (frame.ox-frame.x)*w, dy = (frame.oy-frame.y)*h
  const gap = Math.abs(dx), rise = Math.abs(dy)
  const depth = Math.max(gap/(size*.67), rise/(size*.93))
  const overlap = frame.embrace ? 0 : limit((1-depth)*1.45,0,1)
  if (rig.overlap !== overlap) {
    host.classList.toggle('passing-pup',overlap>0)
    if (id) {
      host.style.setProperty('--veil-l',(1-.8*overlap).toFixed(3))
      host.style.setProperty('--veil-r',(1-.16*overlap).toFixed(3))
    }
    rig.overlap = overlap
  }
  // In a crossing, route one tag above the other before trading sides.
  // This is continuous at dx=0, even with a delayed network snapshot.
  const labelGap = (widths[0]+widths[1])*.5 + 7
  const horizontal = id ? -dx : dx
  const t = -horizontal/labelGap
  const paired = !frame.embrace && gap < labelGap*1.38 && rise < size*1.13
  if (!rig.paired&&paired) rig.over = (id?-dy:dy)<0 ? 1 : 0
  const blend = smooth((labelGap*1.38-gap)/(labelGap*.38))*smooth((size*1.13-rise)/(size*.42))
  const separation = Math.max(labelGap,gap)*(1-2*smooth((t-.32)/.65))
  const bypass = smooth(t/.32)*(1-smooth((t-.97)/.41))
  const edge = Math.max(...widths)*.5+3
  const pad = Math.abs(separation)*.5 + edge
  const origin = frame.x*w
  const normal = limit(origin,widths[id]*.5+3,w-widths[id]*.5-3)
  const mid = limit((frame.x+frame.ox)*w*.5,pad,w-pad)
  const target = mid+(id?1:-1)*separation*.5
  const center = paired ? normal+(target-normal)*blend : normal
  const shiftX = Math.round((center-origin)*10)/10
  const lift = rig.over===id ? Math.max(0,rig.pinHeight+7-dy) : 0
  const shiftY = paired ? -Math.round(lift*bypass*blend*10)/10 : 0
  const offset = shiftX+'px '+shiftY+'px'
  if (rig.offset !== offset) {
    pin.style.translate = offset
    rig.offset = offset
  }
  if (rig.paired !== paired) host.classList.toggle('paired-pups', paired)
  rig.paired = paired
  return depth
}

/** Paint either kind of actor. x/y and ox/oy are normalized, absolute foot positions. */
export function paintDog(sprite, id, frame) {
  let rig = rigs.get(sprite)
  if (!rig) {
    const host = sprite.parentElement
    rig = {host,pin:host.querySelector('.tag, .player-pin'),angle:0,stretch:1}
    rigs.set(sprite,rig)
  }
  const now = performance.now()
  const dt = Math.min(100,now-(rig.time||now))
  rig.time = now
  const depth = layers(rig,id,frame)
  const reduced = !!quiet?.matches
  let {pose,view,face,wear} = frame
  const moving = pose==='walk'||pose==='run'
  if (moving) {
    rig.moved = now
    rig.direction = face
    rig.profile = view
  } else if (pose==='idle' && !reduced && now-rig.moved<135 && rig.profile==='side') {
    pose='brake'
    view='side'
    face=rig.direction
  } else if (pose!=='idle') rig.moved=0
  if (pose==='idle' && frame.still && depth<.35) {
    pose='peek'
    view='side'
    face=id?1:-1
  }
  const stamp=[pose,view,wear,reduced].join('/')
  if (stamp!==rig.stamp) {
    const phase = sprite.firstElementChild?.getCurrentTime?.()||0
    sprite.innerHTML=dogSVG(id,pose,wear,view)
    rig.svg=sprite.firstElementChild
    rig.host.dataset.pose=pose
    if (!reduced && moving && rig.moving) rig.svg.setCurrentTime?.(phase)
    rig.moving=moving
    rig.stamp=stamp
    rig.transform=''
    rig.paused=false
  }
  if (!!frame.paused!==rig.paused) {
    if (frame.paused) rig.svg.pauseAnimations?.()
    else rig.svg.unpauseAnimations?.()
    rig.paused=!!frame.paused
  }
  const flip=view==='side'||pose==='hug'?face:1
  const lean=pose==='brake'?-6:frame.lean??(view==='side'&&moving?4:0)
  const stretch=pose==='brake'?.95:frame.stretch??1
  const blend = reduced || dt===0 ? 1 : 1-Math.exp(-dt/38)
  rig.angle += ((reduced?0:lean)-rig.angle)*blend
  rig.stretch += (stretch-rig.stretch)*blend
  const sx = flip*(1+(1-rig.stretch)*.5)
  // Mirrored sprites lean apart at the feet just enough to show both faces on narrow screens.
  const hugTilt=frame.embrace ? -6*limit((1-depth)*2.5,0,1) : 0
  const transform = `scale(${sx.toFixed(3)},${rig.stretch.toFixed(3)}) rotate(${(rig.angle+hugTilt).toFixed(2)}deg)`
  if (rig.transform!==transform) rig.svg.style.transform=rig.transform=transform
}
