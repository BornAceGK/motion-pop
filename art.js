const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const disc=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const gradient=(id,a,b)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`

export function poster(key,color){
  if(key!=='pop1'){
    const art={
      cricket:'<g transform="rotate(34 190 140)"><rect x="169" y="20" width="24" height="120" rx="10" fill="#31ffba"/><rect x="144" y="102" width="74" height="164" rx="13" fill="#ffe2a4"/><path fill="#c48034" d="M181 120l25 32v86h-25Z"/></g>'+disc(286,168,50,'#ea2147')+'<path d="M256 129q-4 58 69 68" fill="none" stroke="white" stroke-width="5" stroke-dasharray="6 3"/>',
      halo:'<ellipse cx="200" cy="160" rx="127" ry="57" fill="none" stroke="#fff" stroke-width="9"/><path fill="#ffbf21" stroke="#fffabe" stroke-width="8" d="M120 85l41 38 39-70 39 70 41-38-17 104H137Z"/>',
      switch:'<path fill="#36ffb1" stroke="white" stroke-width="6" d="M59 167l65-58v35h150v-35l65 58-65 58v-35H124v35Z"/><path fill="#fff" d="M200 39l49 65h-98Z"/>',
      pulse:'<path stroke="white" stroke-width="14" fill="none" d="M66 149h65l27-58 38 111 33-128 36 75h69"/><circle cx="200" cy="140" r="105" fill="none" stroke="#ff73bf" stroke-width="8"/>',
      pins:repeat(3,i=>`<g transform="translate(${135+i*65} ${i===1?45:70}) rotate(${(i-1)*17})"><path fill="white" d="M-18 22a18 18 0 1 1 36 0Q8 46 22 80Q37 124 18 144h-36Q-37 124-22 80Q-8 46-18 22"/><path d="M-15 40h30" stroke="#ff2960" stroke-width="11"/></g>`)+disc(190,191,59,'#3123af')+disc(174,162,8,'#08053b')+disc(198,159,8,'#08053b')+disc(189,182,8,'#08053b')
    }
    return `<svg class="art" aria-hidden="true" viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice"><defs>${gradient('wash','#17134b',color)}</defs><rect width="400" height="280" fill="url(#wash)"/>${repeat(24,n=>`<path transform="rotate(${15*n} 200 140)" d="M192 -100 200 75 208 -100" fill="#ffffff44"/>`)}${art[key]}</svg>`
  }
  return `<svg class="art" aria-hidden="true" viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice">
    <defs>${gradient('bg','#38178f','#bb39fd')}${gradient('pink','#ff92ca','#ed006e')}${gradient('purple','#ab70ff','#4317aa')}</defs>
    <rect width="400" height="280" fill="url(#bg)"/>
    ${repeat(42,n=>`<path transform="rotate(${n*137} 200 140)" d="M198 ${15-n%6*16} 200 ${68-n%7*10} 203 -120" fill="#ffffff66"/>`)}
    ${repeat(6,i=>`<circle cx="186" cy="145" r="${38+i*34}" stroke="#d89cff" stroke-width="3" fill="none" opacity=".3"/>`)}
    ${[[340,65,.38],[55,204,.46],[197,139,1]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s}) rotate(-23) skewY(9)">
      ${disc(0,12,107,'#310683')}${disc(0,5,106,'#ac6cff')}${disc(0,0,104,'url(#purple)')}
      ${disc(0,0,96,'#ffd1ff')}${disc(0,0,89,'url(#pink)')}${disc(0,0,69,'#fff7ff')}${disc(0,0,47,'url(#pink)')}${disc(0,0,24,'#fff')}
    </g>`).join('')}
    <path d="M183 149 308 74 293 112 405 70 277 169 289 133Z" fill="#ffb900" stroke="#fff8a0" stroke-width="5"/>
    <path d="M183 149 308 74 293 112 405 70 278 133 287 104" fill="#fff993"/>
    ${repeat(14,n=>`<path transform="translate(${n*151%395} ${n*83%266}) scale(${.4+n%3*.4})" d="M0-13 3-3 12 0 3 3 0 13-3 3-12 0-3-3Z" fill="white"/>`)}
  </svg>`
}
