// A 48-unit illustrated icon set. Shared outlines stay legible on both paper and scenery.
const line='#593422'
const paw='<path d="M14 34q0-4 5-8 5-7 10 0 8 7 4 11-3 3-9 1-10 3-10-4Z"/><ellipse cx="10" cy="23" rx="3.3" ry="4.7" transform="rotate(-26 10 23)"/><ellipse cx="19.4" cy="16" rx="3.4" ry="4.8"/><ellipse cx="29" cy="16" rx="3.4" ry="4.8"/><ellipse cx="38" cy="23" rx="3.3" ry="4.7" transform="rotate(26 38 23)"/>'
const heart='<path fill="#ff8279" d="M24 42C17 39 3 29 3 17 3 4 18 3 24 13 31 3 45 4 45 17 45 28 31 39 24 42Z"/><path d="M7 23q7 9 16 12 15-6 20-16-3 11-19 21Q12 34 7 23" stroke="none" fill="#ed5c58"/><path stroke="white" stroke-width="3.3" d="M10 18q0-5 5-5"/>'
const sun='<g fill="none" stroke="#ac581b" stroke-width="3.4"><path d="M24 3v4m0 34v4M3 24h4m34 0h4M9 9l3 3m24 24 3 3M9 39l3-3m24-24 3-3"/><circle cx="24" cy="24" r="13.3" fill="#ffcf47" stroke-width="2.5"/><path d="M15 21q1-5 6-6" stroke="#fff4b4" stroke-width="3"/></g>'
const leaf='<path fill="#93ce76" d="M7 40C2 12 20 8 42 6 46 34 26 44 7 40Z"/><path d="M4 44l26-26M17 31v-9m0 9h10" fill="none"/>'
const check='<path d="m8 24 11 11L40 12" fill="none" stroke="currentColor" stroke-width="6"/>'
const flower='<path d="M16 13C14-2 35-1 32 14 45 6 51 27 36 27 49 38 28 52 24 35 17 51 0 38 11 27-5 27 3 6 16 13Z" fill="#fffdf4"/><circle cx="24" cy="23" r="8" fill="#ffbf40"/>'
const icons={
  apple:'<path fill="#ff866d" d="M24 15C6 5 0 24 11 39Q16 45 24 42Q33 46 38 37C49 15 35 9 24 15Z"/><path d="M24 17Q24 7 20 4M13 24Q13 20 17 19" fill="none"/><path d="M25 12Q27 1 39 5Q36 15 25 12Z" fill="#a6da77"/>',
  shell:'<path fill="#ffb765" d="M15 38C9 34 3 28 3 20Q3 14 9 14Q11 6 18 9Q24 3 30 9Q37 6 39 14Q45 14 45 20C45 28 39 34 33 38Q33 43 28 41H20Q15 43 15 38Z"/><path d="M12 19L18 30M20 14L22 29M28 14L26 29M36 19L30 30" stroke="#fff1c3" stroke-width="2.5"/><circle cx="24" cy="35" r="4" fill="#fffed0" stroke-width="2"/>',
  paw:'<g fill="currentColor" stroke="none">'+paw+'</g>',
  heart,sun,leaf,check,flower,
  coin:'<circle cx="24" cy="24" r="21" fill="#f7a328"/><circle cx="24" cy="22.5" r="18.4" fill="#ffdb52" stroke="none"/><circle cx="24" cy="23" r="15.9" stroke="#d98a23" fill="none" stroke-width="1.6"/><g fill="#cc771c" stroke="none" transform="translate(6 3.5) scale(.75)">'+paw+'</g><path d="M11 13q3-4 7-5" fill="none" stroke="#fffbc3" stroke-width="3"/>',
  moon:'<path d="M39 34A19 19 0 0 1 17 4C-4 11-2 42 21 44Q35 45 39 34Z" fill="#ffcf61"/><path d="M32 5l3.2 7 7.6 1.3-5.5 5.5 1.2 7.5-6.5-3.6-6.8 3.4 1.5-7.3-5.6-5.6 7.5-1.2Z" fill="#ffdf57"/>',
  invite:'<path fill="#ffbf75" d="M4 40v-5a13 12 0 0 1 26 0v5Z"/><circle fill="#ffe5b1" cx="17" cy="15" r="9.8"/><path d="M36 14v16m-8-8h16" stroke-width="4" />',
  music:'<path d="M16 33V12l24-6v22" fill="none" stroke-width="4"/><path d="M17 18l22-5V6l-22 5Z" fill="'+line+'"/><ellipse cx="10" cy="35" rx="7" ry="5.6" transform="rotate(-19 10 35)"/><ellipse cx="34" cy="30" rx="7" ry="5.6" transform="rotate(-19 34 30)"/>',
  mute:'<path d="M16 33V12l19-5v10M4 6l39 36" stroke-width="4" fill="none"/><ellipse cx="10" cy="35" rx="7" ry="5.6"/><path d="M26 33q3-6 10-3" fill="none" stroke-width="4"/>',
  settings:'<path fill="#f8d49f" stroke-width="3.4" d="M20 4h8l1.5 5 4 2 5-2 4 7-4 4v8l4 4-4 7-5-2-4 2-1.5 5h-8l-2-5-4-2-5 2-4-7 4-4v-8l-4-4 4-7 5 2 4-2Z"/><circle cx="24" cy="24" r="7.3" fill="#fffbea" stroke-width="3.4"/>',
  map:'<g transform="rotate(-5 24 24)"><path d="M4 11 18 6l13 6 12-4 1 29-13 5-13-6-14 4Z" fill="#ffebae"/><path fill="#9bcf7f" stroke="none" d="M5.6 22l10 3 3 10-13 3Zm23 1 13-8 .6 21-10 4Z"/><path d="M18 8v27m13-22v27" stroke="#b88444" stroke-width="1.8"/><path d="M9 32q-1-12 13-3 9 5 12-8" stroke="#a66035" stroke-dasharray="3 4" fill="none"/><path d="M31 23s-9-7-9-13c0-10 18-10 18 0 0 6-9 13-9 13Z" fill="#ff8674"/><circle cx="31" cy="11" r="3" fill="#fff5cd" stroke="none"/></g>',
  bag:'<rect x="18" y="2.7" width="12" height="9" rx="4" fill="#b07b4b"/><rect x="3" y="23" width="42" height="17" rx="5" fill="#df7e42"/><path d="M8 37V21Q8 6 24 7q16-1 16 14v16q0 6-7 6H15q-7 0-7-6Z" fill="#ffa94e"/><path d="M8 20Q6 7 24 7t16 13Q23 30 8 20Z" fill="#ffce6b"/><rect x="20.8" y="18" width="6.5" height="9" fill="#fffae6" rx="2"/><rect x="13.4" y="29" width="21.2" height="10" rx="3" fill="#ffdc8e" stroke-width="2"/><path d="M15 13q3-2 6-2" stroke="#fff4cc" stroke-width="2.8"/>',
  diary:'<g transform="rotate(7 24 24)"><path fill="#c57248" d="M7 10Q7 5 13 5h26v38H12q-5 0-5-6Z"/><path d="M37 35H12q-7 0-4 6h30Z" fill="#fff4d7" stroke-width="2"/><rect x="8" y="4" width="32" height="32" rx="4" fill="#ef9d76"/><path d="M14 6v28" stroke="#b35c42" stroke-width="2"/><path fill="#91c878" d="M26 36v9l4-2 4 2v-9"/><g transform="translate(13 6) scale(.56)" stroke="none" fill="#fff5d9">'+paw+'</g></g>',
  dress:'<path fill="#7cccba" d="M16 5 4 12 2 22l9 4 2-5-1 21h25l-2-21 2 5 9-4-3-11-11-6Z"/><path d="M15 6Q23 26 33 6Z" fill="#fffcdf"/><path fill="none" d="M14 36h20M4 17l6 3m28-1 5-2" stroke="#c5f1da" stroke-width="3"/><g transform="translate(21 12) scale(.38)" fill="#fff5cf" stroke="none">'+paw+'</g>',
  pot:'<path d="M7 25Q0 21 2 29l6 4m33-8q7-4 5 4l-7 4" fill="#e97f58"/><path d="M7 20h34v9q0 12-10 12H17Q7 41 7 30Z" fill="#ff805d"/><path d="M9 32q17 8 30 0-1 8-10 8H18q-7 0-9-8Z" fill="#de5f40" stroke="none"/><path d="M20 14Q14 5 24 5t4 9Z" fill="#af6636"/><path d="M5 19q3-8 19-8t19 8q4 3-2 3H6q-5-1-1-3Z" fill="#ffa36e"/><path d="M13 17q4-2 7-2m-7 12v3" stroke="#ffe0c9" fill="none" stroke-width="3"/>',
  mail:'<g transform="rotate(-6 24 24)"><rect x="3" y="8" width="42" height="32" fill="#fff2bf" rx="4"/><path fill="#ffdfa4" d="M5 38l19-16 19 16Z" stroke-width="1.7"/><path d="m4 11 20 16 20-16" fill="#fff8dc"/><g transform="translate(14 14) scale(.43)" stroke-width="4">'+heart+'</g></g>',
  disc:'<g transform="rotate(-14 24 24)"><ellipse cx="24" cy="27" rx="21.4" ry="10" fill="#de5448"/><ellipse cx="24" cy="23" rx="21" ry="10" fill="#ff835f"/><ellipse cx="24" cy="22" rx="15" ry="6" fill="#f16b47" stroke="#ffe7ac"/><path d="M17 22q3-2 8-2" fill="none" stroke="#ffe9b7"/></g>',
  home:'<path d="M9 20h30v21H9Z" fill="#fff4ce"/><path d="M18 41V31q6-9 12 0v10Z" fill="#db9350"/><path d="M3 20 23 4l22 16-5 5L23 13 8 25Z" fill="#f87e5e"/>',
  park:'<path fill="#d39550" d="M20 21h8v23h-8Z"/><path fill="#8fc773" d="M14 13C18-1 35 1 35 15c14 3 10 23-10 16C5 40-3 19 14 13Z"/>',
  cafe:'<path d="M35 19q14-3 8 9l-9 4" fill="#fff4dd"/><path d="M6 16h30v10q0 13-15 13T6 26Z" fill="#ffbe83"/><path d="M6 41h31M16 11l-1-6m10 6 1-7" fill="none"/>',
  bread:'<path d="M10 23C-6 10 12 1 24 5c19-3 27 10 15 19v16q-8 5-29 1Z" fill="#e79844"/><path d="M14 21C5 9 20 9 24 10q20-1 11 11v16H14Z" fill="#fff5c6" stroke="#b47234" stroke-width="1.5"/>',
  tomato:'<path d="M24 12C0 3-5 44 23 43c28 3 28-39 1-31Z" fill="#ff7057"/><path fill="#8fc86b" d="M21 13 12 9l10-1 2-6 2 6 10 1-9 4 1 6-5-4-8 4Z"/><path d="M11 25q1-4 3-5" stroke="white" stroke-width="3.8"/>',
  egg:'<path d="M25 4C12 4 13 14 7 19-4 30 7 44 26 41 42 43 48 26 40 20 32 15 38 5 25 4Z" fill="#fff"/><circle cx="24" cy="25" r="10" fill="#ffca30" stroke="#bc6c24"/><path d="M19 24q1-3 4-3" stroke="white"/>',
  carrot:'<path fill="#ff9a43" d="M4 44Q16 2 31 17T4 44Z"/><path d="M28 15Q26 0 34 6L33 14Q43-4 43 8L35 16Q49 10 43 21H33Z" fill="#9bd15d"/><path d="m16 22 4 4m1 7 3 2"/>',
  milk:'<path fill="#fffdf8" d="M16 5h16v8q7 6 6 13v16H10V27q0-8 6-14Z"/><path fill="#81c1cd" d="M10 23h28v13H10ZM15 4h18v7H15Z"/>',
  mushroom:'<path fill="#ffe8b3" d="m18 17-5 23q9 7 22 0l-5-23Z"/><path fill="#c8895e" d="M3 25C3-3 45-2 45 25Q28 32 3 25Z"/><path d="M12 18q3-6 8-6" fill="none" stroke="#ffecba"/>',
  close:'<path d="m12 12 24 24M36 12 12 36" fill="none" stroke-width="5"/>',
  plus:'<path d="M9 24h30M24 9v30" stroke-width="6"/>',
  arrow:'<path d="M9 24h30m-11-12 12 12-12 12" fill="none" stroke-width="4"/>',
  down:'<path d="m12 18 12 13 12-13" fill="none" stroke-width="4.5"/>',
  help:'<path d="M13 15q0-10 11-10c13 0 15 12 7 17-5 3-7 5-7 10" stroke-width="6" fill="none"/><circle cx="24" cy="41" r="2.5"/>',
  gamepad:'<path d="M6 16q2-7 8-7l6 2h8l6-2q7 0 8 7l4 19c0 7-6 9-12 1l-4-5H18l-4 5C8 44 2 42 2 35Z" fill="#ffd68a" stroke-width="3"/><path d="M9 21h11m-5-5v10" stroke-width="3.4"/><circle cx="31" cy="23" r="1.8"/><circle cx="37" cy="18" r="1.8"/>',
  list:'<rect x="8" y="7" width="32" height="38" rx="4" fill="#fff5cd"/><rect x="16" y="3" width="16" height="10" rx="3" fill="#ffa679"/><path d="M15 21h3m6 0h9M15 29h3m6 0h9M15 37h3m6 0h9" stroke-width="3"/>',
  chat:'<path d="M4 22C4 0 44 0 44 22c0 13-15 18-25 15l-9 6v-9q-6-4-6-12Z" fill="#fff2d1"/><path d="M14 22h.5M24 22h.5M34 22h.5" stroke-width="5"/>',
  star:'<path fill="#ffcf55" d="m24 3 6 13 15 2-11 10 3 15-13-7-13 7 3-15L3 18l15-2Z"/>'
}
export function icon(name,cls='') {
  return '<svg class="icon '+cls+'" viewBox="0 0 48 48" fill="'+line+'" stroke="'+line+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6" aria-hidden="true">'+(icons[name]||'')+'</svg>'
}
