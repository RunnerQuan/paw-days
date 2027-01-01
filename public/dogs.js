// Geometry follows the supplied 1080 × 1440 turnaround. Keeping its coordinates
// makes the broken ink strokes and the two distinct silhouettes easy to adjust.
// SMIL elements target their own parent: no ids, no timers, no shared CSS.
const black = '#160e0b', white = '#fff', gold = '#f0d1a3', red = '#f06259'
const earGold = '#e4b986', earPink = '#ffdfd9'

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

function eyes(s) {
  const {yellow, side, pose, anim} = s
  const y = yellow ? 384.6 : side ? 930.3 : 928.9
  const positions = side ? [yellow ? 484.5 : 488] : [yellow ? 260 : 256, 320]
  const rested = pose === 'sleep' || pose === 'snuggle'
  const closed = rested || pose === 'hug' || pose === 'happy' || pose === 'yay'
  return positions.map((x, i) => {
    // A wink leaves the eye facing the other player open.
    const shut = closed || (pose === 'wink' && i === Number(yellow))
    const lid = rested ? 'M-9 -1q9 10 18 0' : pose === 'yay' ? 'M-10 3q10 -16 20 0' : 'M-9 1q9 -12 18 0'
    const dot = side ? oval(0, 0, yellow ? 5.4 : 6, yellow ? 6.6 : 7.1) :
      oval(0, i ? .35 : 0, yellow ? 5.9 : 6.4, yellow ? 6.2 : 6.8)
    const eye = shut ? line(lid, yellow ? 7.9 : 8.6) :
      animate(anim, 'scale', '1 1;1 1;1 .08;1 1;1 1', yellow ? 3.95 : 4.7, dot, '0;.70;.718;.742;1')
    return group(`translate(${x} ${y})`, eye)
  }).join('')
}

function features(s) {
  if (s.back) return ''
  const {yellow, side, pose} = s
  const rosy = s.celebrate || pose==='hug' || pose==='sleep' || pose==='peek'
  const tint = yellow ? (rosy ? '#f59279' : '#efb396') : (rosy ? '#ffa49d' : '#ffd3cd')
  const blush = side ? oval(506, yellow ? 403 : 949, 11, 6.2, tint) :
    [238,340].map(x => oval(x, yellow ? 402 : 947, rosy ? 12 : 9, rosy ? 7.4 : 5.8, tint)).join('')
  let muzzle
  if (side) {
    muzzle = yellow
      ? path('M451 389Q450 379 459 379Q469 378 464 388Q461 395 456 395Q452 395 451 389', black) +
        line('M457 403Q466 414 477 406', 8.5)
      : path('M448 932Q448 922 459 922Q469 923 463 933Q460 939 453 939Q447 938 448 932', black) +
        line('M454 950Q465 961 477 954', 9.6)
  } else {
    const open = pose==='yay' || (pose==='wink' && yellow)
    const tongue = open ? group(`translate(289 ${yellow ? 403 : 947})`,
      path('M-14 3C-14 29 14 29 14 3L0-1Z', '#ff9790', 6.6)) : ''
    muzzle = tongue + (yellow
      ? path('M280 383Q280 377 289 377Q299 377 299 383Q298 389 289 390Q281 389 280 383', black) +
        line('M289.6 387.4L289.4 402.1M262.5 404.8Q272.1 413 289.3 402.6Q303.8 412.6 316.7 405.2', 8.35)
      : path('M279 925Q279 919 289 919Q299 919 299 925Q297 931 289 932Q280 931 279 925', black) +
        line('M288.8 929.5L288.8 946.1M259.5 949.3C264.6 955.9 274.2 952.5 288.6 946.5C295.8 952.2 311.2 954.9 318.4 949.4', 9.4))
  }
  const turn = yellow ? -1 : 1
  return group(s.celebrate && !side ? `translate(${turn*4} 0) rotate(${turn*3} 289 ${yellow?384:928})` : '', blush + eyes(s) + muzzle)
}

function profileEar(s,art) {
  const [x,y]=s.yellow?[547,364]:[562,901]
  const tilt=s.pose==='dash'?18:s.pose==='leap'?10:s.run?6:s.walk?3:0
  if(!tilt||!s.anim)return art
  const angle=s.yellow?tilt:tilt*.4
  return group(`rotate(${-angle} ${x} ${y})`,
    rock(s.walk,x,y,angle*.7,s.period/2,art))
}

function goldenHead(s) {
  const w = s.w
  if (s.side) {
    const skull = 'M490 442.7C467.3 435.6 454.7 419.7 456.8 395L458 383.7Q466 384 467.7 371.5C473.4 339.2 501.8 318.1 539.7 318.5C585.7 318.6 618.2 346 618.2 390.6C618.1 410.9 611.4 425.5 597.6 437.4'
    const ear = 'M524.2 363.7C518 388.8 512.8 408.8 524.3 422.5C538.7 440.1 575.9 435.4 584.6 414.9C593.6 394.8 582 382.1 570.8 363.8'
    return path(skull + 'Q547 446.3 490 446Z', gold) +
      path('M460 409Q492 450 604 426L597 437Q546 448 490 446Q466 437 460 409', '#e6c293') +
      line(skull, w) + line('M494 446.6Q539 447.1 594 439.2', 8.6, red) +
      profileEar(s,path(ear + 'Q546 351 524 364', earGold) + line(ear, w)) +
      features(s)
  }
  const skull = 'M213.7 425.8C194.8 432.3 182.5 416.1 183.6 397.6C184.4 379.4 195.7 371.2 208.6 360.6C219.3 351.9 225.9 341.7 237.2 333.9C251.6 323.4 269.1 318 288.2 318.4C313.7 318.6 336 329 352.4 347.6C362.3 358.6 371 361.8 380.9 371.6C394.6 385.9 394 406.9 383.6 419.2Q374.3 430.5 359.8 425.1'
  const ears = s.back
    ? 'M210.6 407.5Q209.4 427.8 222.6 436.4M364.1 407.6Q364.3 427.5 352 436.4'
    : 'M226.9 363.6C222.4 378.8 214.1 383.6 211.5 401.9Q208.2 425.3 223.5 435.7M347 363.8C351.1 379.5 364.2 389.8 363.8 409.4Q363.2 428.1 350.7 436.3'
  const outer = path(skull + 'Q357 434 351 436Q294 460 223 436Z', gold) +
    path('M186 401Q197 426 213 417Q280 457 360 418Q382 427 389 399Q386 432 360 424Q352 451 288 449Q224 450 214 425Q194 432 186 401', '#e6c293') +
    (s.back?'':path('M226 363Q210 397 213 424C190 434 176 403 190 383Q198 370 226 363M347 363Q367 400 361 424C384 433 401 400 382 375Q363 363 347 363',earGold))+
    line(skull, w)
  return group(s.back ? 'translate(287.2 0) scale(1.016 1) translate(-288 0)' : '', outer) +
    line(s.back ? 'M222 436.2C254.4 449 319.7 449.1 351.1 436.9' : 'M222 436.2C254.4 452.5 319.7 452.7 351.1 436.9', 8.7, red) +
    line(ears, w) + features(s)
}

function whiteHead(s) {
  const w = s.w
  if (s.side) {
    const front = 'M487.1 986.7C464.8 978.7 450 962.1 454.2 936.6Q454.4 925.7 462 924Q468.6 922.5 469.3 912.5C473.8 881.9 500.5 865.1 530.1 862.3'
    const rear = 'M595.8 874.3C621.7 888.9 636.5 940.3 613.3 976.6'
    const ear = 'M540.3 867.2Q542.6 863.2 547.1 861.4C554.1 852.5 564.4 846.8 572.5 855.2C582.9 864.8 588.4 870.6 583.2 884.4Q586.6 894.1 578 904.1Q575.2 909.2 565 912.6Q550.4 916.4 542.4 907.8'
    return path(front + 'L544 866L585 871' + rear.replace('M', 'L') + 'L613 994L485 995Z', white) +
      line(front, w) + line(rear, w) + profileEar(s,path(ear, white, w) +
        path('M551 878Q568 851 574 875Q576 897 556 899Q546 896 551 878', earPink)) +
      line('M536 879L534.2 883.1', 8.1) + features(s)
  }
  const ear1 = 'M230.1 866Q226.3 860.3 220.9 860.4C212.2 857.2 206.4 847.6 197.8 852.2C193.3 854.7 189.9 860.9 186.8 864.4Q181.8 873.1 185.9 882.9Q184.1 890.3 188.6 895.8C190.4 905.1 200.4 907.7 207.6 910Q213.5 910.9 218.5 913.7'
  const ear2 = 'M346.6 866.2Q348.8 860.1 356 860.5C363 856.4 372.9 845 381.6 854.1Q386.3 859.7 390.7 866.5Q394.9 874.9 390.5 883.8Q392.6 891.1 388.1 896Q386.8 902.5 379 905Q373.7 909.8 363.3 911.2'
  const crown = 'M233.6 880.3Q239 874 247.1 872.8C256.1 865.3 266.5 864.5 278.6 863.5M297.7 863.5C309.8 863.6 317.2 866.3 324.5 870.7Q335.7 872.1 341.5 880.1'
  const cheeks = s.back
    ? 'M221.5 909.7Q219.5 920 215.5 922.8Q209.4 928.2 211.5 935.5Q204 945.2 207.6 959.5Q205.7 969.5 210.7 977.1M356.8 909.3C356.8 921 367.4 923 366 936.2Q373.5 946.1 370.6 958Q372.4 968.7 366.8 977.2'
    : 'M222.1 908.5C218.4 922.4 210.4 923.5 213.1 935.7Q206.2 946.2 208.8 957.8Q207 967.7 211.1 974.5M354.1 907.7C355.3 919.6 365.2 921.5 363.5 934.8Q370 945.3 367.1 954.1Q369.7 964.6 363.7 973.2'
  const jaw = s.portrait ? 'M212.4 980Q233 1002 276 1003M297 1003Q342 1003 362 979.7' : ''
  return path('M212 978Q203 937 222 909L214 902L225 867L235 878Q284 848 344 881L352 870L379 890L354 908Q375 945 364 977L362 980H213Z', white) +
    group(s.back ? 'translate(-1 1)' : '', path(ear1, white, w)) +
    group(s.back ? 'translate(2 1.3)' : '', path(ear2, white, w)) +
    (s.back?'':path('M199 880Q201 853 221 877Q223 895 212 898Q196 894 199 880M378 879Q375 854 356 877Q351 896 366 897Q380 893 378 879', earPink)) +
    (s.portrait ? path('M212 962H362V981Q349 1004 286 1004Q227 1004 212 981Z', white) + line(jaw, w) : '') +
    group(s.back ? 'translate(1 .25)' : '', line(crown, w)) + line(cheeks, w) + features(s)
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
    return rock(wag, 358, 539, 12, dur,
      path('M357.5 526.4Q372.3 530.6 378.4 540Q379 549.6 366 556L356 542', gold) +
      line('M357.5 526.4Q372.3 530.6 378.4 540M366 556Q364 548.5 358 542', 7.7) +
      oval(374, 548.2, 3.8, 4))
  }
  if (side) return rock(wag, 620, 1067, s.run?18:12, dur,
    path('M622 1058.7C651 1045 642 1074.2 617 1076', white, 9.2))
  return rock(wag, 209, 1083, 10, dur,
    path('M209.5 1071.4C193 1074.6 184.5 1089.4 192.4 1090.3Q198.8 1089.9 203.6 1086.6L213 1087.6', white, 9.1))
}

function frontLegs(s) {
  if (s.yellow) {
    const outline = s.back
      ? (x, l, r) => `M224 466.7C219 500.1 212.9 548.2 ${220+x} ${574.5-l}Q${222+x} ${582.8-l} ${234+x} ${582-l}L${258+x} ${582-l}C${272+x} ${582-l} 269.9 560.7 286 560.2C305 559.6 298 ${582-r} ${317-x} ${582-r}Q${344-x} ${583.4-r} ${350-x} ${579-r}C${362-x} ${568-r} 360.1 513.3 349.7 466.7`
      : (x, l, r) => `M226.7 466.7Q224.1 489 223.9 519C${218+x} 538 ${217.7+x} ${550-l} ${219.8+x} ${573.6-l}C${220.7+x} ${582-l} ${224+x} ${581.7-l} ${249+x} ${581.8-l}Q${260+x} ${582-l} ${265+x} ${578.2-l}C${275+x} ${570.5-l} 282.2 559 293.7 560.3C301.1 560.7 ${300-x} ${581.4-r} ${313-x} ${581.7-r}Q${342-x} ${583-r} ${345.5-x} ${579.4-r}C${351-x} ${573.9-r} ${360-x} ${542.4-r} 360 524.8Q359.7 507.8 350 465.6`
    return group(s.back ? 'translate(-.5 0)' : '', gait(s, outline, gold, s.w))
  }
  const outline = (x, l, r) => `M215.8 1015.8Q211.7 1026.1 212.1 1035.5Q209.2 1044.1 210.1 1052.8Q208.6 1064.8 210.4 1075.4M211.7 1089.6Q${215+x} ${1094-l} ${216+x} ${1101.7-l}Q${218+x} ${1111.5-l} ${222.4+x} ${1117.8-l}M${230+x} ${1125.1-l}Q${236+x} ${1126.7-l} ${241.5+x} ${1125.4-l}Q${252+x} ${1128.6-l} ${263.5+x} ${1125.1-l}M${272+x} ${1117.7-l}Q${276+x} ${1105-l} 284.2 1103.4M295.2 1106.2Q${301-x} ${1109.4-r} ${303.9-x} ${1114.3-r}L${310.1-x} ${1118.6-r}M${319.5-x} ${1124.9-r}Q${325-x} ${1126.9-r} ${331.3-x} ${1125.3-r}Q${339-x} ${1127.6-r} ${347.6-x} ${1125.5-r}L${358.6-x} ${1124.5-r}M${365.2-x} ${1115.6-r}Q${368-x} ${1107.5-r} ${365.5-x} ${1101.5-r}Q${366-x} ${1089-r} 363.1 1082.7M358 1071.2Q355.5 1065 357.1 1055.2Q356.3 1042.4 356.6 1034.6Q354.6 1025.5 356.4 1016.9`
  // A continuous fill sits behind the intentionally broken outline of the white pup.
  const rear = (x, l, r) => `M218.2 1019.7C215.6 1030.3 214.3 1057.6 213.7 1072.6M212 1082.9Q${209.3+x} ${1107-l} ${214.7+x} ${1115.2-l}M${222.3+x} ${1124.7-l}Q${233.8+x} ${1124-l} ${242+x} ${1126.1-l}Q${251.7+x} ${1124.4-l} ${261+x} ${1125.4-l}M${270.1+x} ${1117.3-l}Q279.6 1102.7 283.3 1103.2M293.7 1103.5Q299 1103.7 ${305.8-x} ${1117.5-r}M${315.2-x} ${1124.9-r}Q${322-x} ${1126-r} ${330.5-x} ${1125.6-r}Q${340-x} ${1124.3-r} ${349.3-x} ${1125-r}M${356.1-x} ${1116.4-r}C${372.1-x} ${1081-r} 368.7 1045.3 362.2 1019.6`
  const contour = s.back ? rear : outline
  const fill = (...args) => continuous(contour(...args))
  return gait(s, fill, white, 0) + gait(s, contour, 'none', s.w)
}

function frontArm(s, right) {
  const {yellow, pose, w, fur, walk, anim} = s
  const x = yellow ? (right ? 355 : 219) : (right ? 364 : 210)
  const y = yellow ? 435 : 986
  const local = `translate(${x} ${y}) scale(${right ? -1 : 1} 1)`
  if (s.celebrate && !s.back) {
    const raised = pose === 'yay' || (pose === 'wink' && right===yellow)
    const close = pose === 'snuggle'
    // Local shoulder coordinates keep each folded wrist within one ear width.
    const paw = raised ? 'M3 38C-16 33-31 11-29-8C-26-28 1-33 9-14Q15-4 17 8' :
      close ? 'M0 0Q-13 24 4 39C16 50 54 52 59 31Q62 11 31 15' :
      'M0 1Q-11 24 0 39C11 54 43 50 46 30Q46 13 27 16'
    const beat = raised ? .55 : close ? 1.9 : yellow ? .56 : .63
    return group(local, rock(anim, 0, 12, raised ? 10 : close ? 2 : 5, beat, path(paw, fur, w)))
  }
  if (pose === 'hug' && !s.back) {
    return group(local, right
      ? path('M0 0Q-12 12-29 12C-55 11-58 42-34 48Q0 53 17 29', fur, w)
      : path('M0 0Q-16 18-13 36C-12 53 15 67 42 60C67 55 65 24 41 25L22 25', fur, w))
  }
  if ((pose === 'sleep' || pose === 'brace') && !s.back) {
    return group(local, path('M0 1Q-19 21-12 45Q-6 61 33 66C55 69 63 33 37 29L20 25', fur, w))
  }
  const arm = yellow
    ? (right ? 'M355.1 435.2C370.6 452.6 386.3 485.4 379.6 499.3Q373.4 514 357 509Q346 502 340 478'
        : 'M219.6 435.5C201.8 455.4 184.1 490.1 200.2 505.4Q211.3 515.1 224.6 505Q231 499 236 478')
    : (right ? 'M364 984.3Q366.5 992.1 372.3 996.9Q376.8 1004.4 381.2 1009.7Q391.1 1027.4 389.2 1039.1M384.2 1050.3Q379.3 1059.4 370.8 1056.8Q363.2 1058.9 356.2 1052Q348.3 1045.4 345 1031'
        : 'M210.7 986.6C206.2 995.7 197 1002.7 194.9 1015.6Q188.4 1029.4 190.3 1038.7M195.4 1050.6Q202.2 1059.2 210.9 1057.5Q221 1054 227 1031')
  const rear = right
    ? 'M366.1 988.6C376.6 1005.5 391.8 1016.7 388.7 1042.7M384.6 1054.2Q378.2 1062.5 365.6 1062Q349 1060 349 1030'
    : 'M210.3 988.3C204 1000.5 185.7 1015.9 188.6 1040.9M194 1052.2Q204 1064.7 216.5 1058.3Q228 1051 230 1032'
  const contour = !yellow && s.back ? rear : arm
  const fill = continuous(contour)
  const tilt = yellow && s.back
    ? `translate(${x} ${y}) rotate(${right ? -1.3 : 2.5}) scale(1 1.03) translate(${-x} ${-y})` : ''
  const rest = group(tilt, path(fill, fur) + line(contour, w))
  const folded = group(`translate(${x} ${y}) scale(.95 .86) translate(${-x} ${-y})`, rest)
  return rock(walk && anim, x, y, 9, s.period, folded)
}

function frontBody(s) {
  const chest = s.yellow
    ? 'M220 430H355L357 458L348 485H227L219 454Z'
    : 'M212 970H364L365 1008L355 1031H217L210 1008Z'
  const frontPaws = !s.back && (s.pose === 'hug' || s.pose === 'sleep' || s.pose === 'brace')
  const arms = s.celebrate ? '' : frontArm(s, true) + frontArm(s, false)
  return (s.back ? '' : tail(s)) + path(chest, s.fur) + (frontPaws ? '' : arms) +
    frontLegs(s) + (frontPaws ? arms : '') + (s.back ? tail(s) : '')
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
    leap: 'M12 0Q-8-1-42-17C-76-33-91 4-62 18Q-14 40 10 36',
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
    celebrate: view==='front' && ['happy','wink','snuggle','yay'].includes(pose),
    pose, yellow, run, walk: pose === 'walk'||run, period: run ? .35 : .46,
    side: view === 'side', back: view === 'back',
    fur: yellow ? gold : white, w: yellow ? 8.55 : 9.65,
    bottom: yellow ? 586 : 1131, neck: yellow ? 437 : 986,
    anim: !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  }
}

/** Full body, looking at the viewer, to the right, or away. Feet at y≈123. */
export function dogSVG(id, pose = 'idle', accessory = '', view = 'front') {
  const s = sprite(id, pose, view)
  const x = s.side ? 545 : 288
  const asleep = pose === 'sleep'
  const squash = pose==='brace' ? .50 : asleep ? .73 : s.side ? 1 : .95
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
