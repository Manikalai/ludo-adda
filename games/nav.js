/* Navakankari (Nine Men's Morris) for Ludo Pasanga. */
(function(){
const L=window.LP;
/* 24 points: 3 squares (outer, middle, inner), 8 points each, clockwise from the top-left corner */
const RING=[[0,0],[3,0],[6,0],[6,3],[6,6],[3,6],[0,6],[0,3]];
const PT=[];for(let r=0;r<3;r++)RING.forEach(([x,y])=>PT.push([r+(x/3)*(3-r),r+(y/3)*(3-r)]));
const ADJ=PT.map(()=>[]);const link=(a,b)=>{ADJ[a].push(b);ADJ[b].push(a)};
for(let r=0;r<3;r++)for(let k=0;k<8;k++)link(r*8+k,r*8+(k+1)%8);
for(const k of[1,3,5,7]){link(k,8+k);link(8+k,16+k)}
const MILLS=[];for(let r=0;r<3;r++)for(const k of[0,2,4,6])MILLS.push([r*8+k,r*8+k+1,r*8+(k+2)%8]);for(const k of[1,3,5,7])MILLS.push([k,8+k,16+k]);
const inMill=(b,i)=>b[i]>=0&&MILLS.some(m=>m.includes(i)&&m.every(j=>b[j]===b[i]));
const cnt=(b,p)=>b.filter(v=>v===p).length;
function init(){return{b:Array(24).fill(-1),hand:[9,9],t:0,plies:0,quiet:0,last:null}}
const phase=(st,p)=>st.hand[p]>0?'place':cnt(st.b,p)===3?'fly':'move';
function removable(b,p){const o=1-p,all=[];for(let i=0;i<24;i++)if(b[i]===o)all.push(i);const free=all.filter(i=>!inMill(b,i));return free.length?free:all}
function legal(st){
  const p=st.t,b=st.b,base=[],ph=phase(st,p);
  if(ph==='place'){for(let i=0;i<24;i++)if(b[i]<0)base.push({to:i})}
  else for(let i=0;i<24;i++)if(b[i]===p){const tg=ph==='fly'?[...Array(24).keys()].filter(j=>b[j]<0):ADJ[i].filter(j=>b[j]<0);tg.forEach(j=>base.push({from:i,to:j}))}
  const out=[];
  for(const m of base){const nb=b.slice();if(m.from!=null)nb[m.from]=-1;nb[m.to]=p;
    if(inMill(nb,m.to))removable(nb,p).forEach(r=>out.push(Object.assign({rm:r},m)));else out.push(m)}
  return out;
}
const same=(a,b)=>a.to===b.to&&(a.from??-1)===(b.from??-1)&&(a.rm??-1)===(b.rm??-1);
function apply(st,m){
  if(!legal(st).some(x=>same(x,m)))return null;
  const p=st.t,b=st.b.slice(),hand=st.hand.slice();
  if(m.from!=null)b[m.from]=-1;else hand[p]--;b[m.to]=p;if(m.rm!=null)b[m.rm]=-1;
  return{st:{b,hand,t:1-p,plies:st.plies+1,quiet:m.rm!=null?0:st.quiet+1,last:m},ev:{mill:m.rm!=null}};
}
function status(st){
  for(const p of[0,1])if(st.hand[p]===0&&cnt(st.b,p)<3)return{done:true,winner:1-p};
  if(!legal(st).length)return{done:true,winner:1-st.t};
  if(st.quiet>=60||st.plies>=300)return{done:true,draw:true};
  return{done:false};
}
/* ---------- computer ---------- */
function evalSt(st,me){const s=status(st);if(s.done)return s.draw?0:s.winner===me?1e5:-1e5;
  const o=1-me,pcs=(cnt(st.b,me)+st.hand[me])-(cnt(st.b,o)+st.hand[o]);
  let two=0;for(const m of MILLS){const v=m.map(i=>st.b[i]);const a=v.filter(x=>x===me).length,c=v.filter(x=>x===o).length,e=v.filter(x=>x<0).length;if(a===2&&e===1)two++;if(c===2&&e===1)two--}
  let mob=0;if(st.hand[me]===0&&st.hand[o]===0){const t=st.t;st.t=me;mob+=legal(st).length;st.t=o;mob-=legal(st).length;st.t=t}
  return pcs*60+two*12+mob*2}
function search(st,d,a,b,me){const s=status(st);if(d===0||s.done)return evalSt(st,me);const ms=legal(st);const max=st.t===me;let best=max?-1e9:1e9;
  ms.sort((x,y)=>(y.rm!=null)-(x.rm!=null));
  for(const m of ms){const v=search(apply(st,m).st,d-1,a,b,me);if(max){if(v>best)best=v;if(v>a)a=v}else{if(v<best)best=v;if(v<b)b=v}if(b<=a)break}return best}
function ai(st,level){const ms=legal(st);if(!ms.length)return null;
  if(level===1){const mills=ms.filter(m=>m.rm!=null);return Math.random()<.6&&mills.length?mills[Math.floor(Math.random()*mills.length)]:ms[Math.floor(Math.random()*ms.length)]}
  const depth=ms.length>40?2:3;let best=ms[0],bv=-1e9;for(const m of ms){const v=search(apply(st,m).st,depth-1,-1e9,1e9,st.t)+Math.random()*3;if(v>bv){bv=v;best=m}}return best}
/* ---------- drawing and tapping ---------- */
const COL=['#f5efe2','#26262e'];
let ui0={sel:null,pend:null,stRef:null};
function piece(i,p,cls=''){const[x,y]=PT[i];return`<g class="pc ${cls}" data-i="${i}" transform="translate(${x} ${y})"><circle r=".36" cy=".05" fill="rgba(0,0,0,.35)"/><circle r=".34" fill="${COL[p]}" stroke="${p?'#000':'#8a7a5a'}" stroke-width=".04"/><circle r=".2" fill="none" stroke="${p?'rgba(255,255,255,.25)':'rgba(0,0,0,.18)'}" stroke-width=".04"/></g>`}
function svg(st,ui,opt={}){
  let s=`<svg viewBox="-.6 -.6 7.2 7.2"><rect x="-.6" y="-.6" width="7.2" height="7.2" rx=".4" fill="#c99a5b"/><rect x="-.45" y="-.45" width="6.9" height="6.9" rx=".3" fill="#e9c98f"/>`;
  for(let r=0;r<3;r++)s+=`<rect x="${r}" y="${r}" width="${6-2*r}" height="${6-2*r}" fill="none" stroke="#6b4a26" stroke-width=".07"/>`;
  s+=`<path d="M3 0V2M3 4V6M0 3H2M4 3H6" stroke="#6b4a26" stroke-width=".07"/>`;
  PT.forEach(([x,y],i)=>s+=`<circle cx="${x}" cy="${y}" r=".11" fill="#6b4a26"/>`);
  const S=ui0;const p=st.t;
  /* hints */
  if(ui.canAct&&!opt.plain){
    const ms=legal(st);
    if(S.pend){removable((()=>{const nb=st.b.slice();if(S.pend.from!=null)nb[S.pend.from]=-1;nb[S.pend.to]=p;return nb})(),p).forEach(i=>s+=`<circle cx="${PT[i][0]}" cy="${PT[i][1]}" r=".48" fill="none" stroke="#e63946" stroke-width=".09" class="pulse"/>`)}
    else if(phase(st,p)==='place'||S.sel!=null){const tg=new Set(ms.filter(m=>phase(st,p)==='place'||m.from===S.sel).map(m=>m.to));tg.forEach(i=>s+=`<circle cx="${PT[i][0]}" cy="${PT[i][1]}" r=".2" fill="rgba(35,164,85,.75)"/>`)}
    else{new Set(ms.map(m=>m.from)).forEach(i=>s+=`<circle cx="${PT[i][0]}" cy="${PT[i][1]}" r=".46" fill="none" stroke="#ffd84d" stroke-width=".07"/>`)}
  }
  const b=S.pend&&!opt.plain?(()=>{const nb=st.b.slice();if(S.pend.from!=null)nb[S.pend.from]=-1;nb[S.pend.to]=p;return nb})():st.b;
  b.forEach((v,i)=>{if(v>=0&&!(opt.hide&&opt.hide.has(i)))s+=piece(i,v,S.sel===i&&!opt.plain?'sel':'')});
  if(S.sel!=null&&!opt.plain)s+=`<circle cx="${PT[S.sel][0]}" cy="${PT[S.sel][1]}" r=".46" fill="none" stroke="#23a455" stroke-width=".09"/>`;
  return s+'</svg>';
}
function nearest(el,e){const r=el.getBoundingClientRect(),u=(e.clientX-r.left)/r.width*7.2-.6,v=(e.clientY-r.top)/r.height*7.2-.6;let bi=-1,bd=.55;PT.forEach(([x,y],i)=>{const d=Math.hypot(x-u,y-v);if(d<bd){bd=d;bi=i}});return bi}
function render(el,st,ui){
  if(ui0.stRef!==st){ui0={sel:null,pend:null,stRef:st}}
  el.innerHTML=svg(st,ui);
  el.onclick=e=>{if(!ui.canAct)return;const i=nearest(el,e);if(i<0)return;const p=st.t,ms=legal(st),S=ui0;
    if(S.pend){const m=Object.assign({rm:i},S.pend);if(ms.some(x=>same(x,m))){S.pend=null;ui.onMove(m)}else ui.tone(200,.08,{type:'square',vol:.04});return}
    let m=null;
    if(phase(st,p)==='place'){if(st.b[i]<0)m={to:i}}
    else if(st.b[i]===p){S.sel=S.sel===i?null:i;render(el,st,ui);ui.tone(700,.04,{type:'triangle',vol:.06});return}
    else if(S.sel!=null&&st.b[i]<0)m={from:S.sel,to:i};
    if(!m)return;
    const cands=ms.filter(x=>x.to===m.to&&(x.from??-1)===(m.from??-1));if(!cands.length){ui.tone(200,.08,{type:'square',vol:.04});return}
    if(cands[0].rm!=null){S.pend=m;S.sel=null;ui.tone(880,.12,{type:'triangle',vol:.12});ui.setMsg('Three in a row! Tap one of the other player\'s pieces to remove it.');el.innerHTML=svg(st,ui);return}
    ui.onMove(cands[0]);
  };
}
async function play(el,prev,m,ev,ui){
  const p=prev.t;el.innerHTML=svg(prev,ui,{plain:true});const g=el.querySelector('svg');
  if(m.from!=null){const d=g.querySelector(`.pc[data-i="${m.from}"]`);const[a,b]=PT[m.from],[c,e]=PT[m.to];
    d?.animate([{transform:`translate(${a}px,${b}px)`},{transform:`translate(${c}px,${e}px)`}],{duration:260,easing:'ease-in-out',fill:'forwards'});await ui.sleep(270)}
  else{g.insertAdjacentHTML('beforeend',piece(m.to,p));const[c,e]=PT[m.to];g.lastElementChild.animate([{transform:`translate(${c}px,${e-1}px)`,opacity:0},{transform:`translate(${c}px,${e}px)`,opacity:1}],{duration:200,easing:'ease-in'});await ui.sleep(200)}
  ui.tone(480,.06,{type:'triangle',vol:.12});
  if(m.rm!=null){[523,659,784].forEach((f,k)=>ui.tone(f,.15,{at:k*.08,type:'triangle',vol:.1}));await ui.sleep(250);const d=g.querySelector(`.pc[data-i="${m.rm}"]`);const[a,b]=PT[m.rm];
    d?.animate([{transform:`translate(${a}px,${b}px) scale(1)`,opacity:1},{transform:`translate(${a}px,${b}px) scale(0)`,opacity:0}],{duration:300,fill:'forwards'});ui.noise(.2,{freq:900,vol:.3});await ui.sleep(320)}
}
function msg(st,ui){if(!ui.canAct)return'';const ph=phase(st,st.t);if(ui0.pend)return'Three in a row! Tap one of the other player\'s pieces to remove it.';
  return ph==='place'?'Place a piece on any empty point ('+st.hand[st.t]+' left to place)':ph==='fly'?'Only 3 left: you can jump to any empty point. Tap a piece, then a point.':'Tap one of your pieces, then a green point to slide it'}
window.LPG.nav={name:'Navakankari',tagline:'Nine pieces each. Make rows of three to remove the other player\'s pieces.',players:[2,2],colors:COL,pnames:['White','Black'],
  init,turn:st=>st.t,legal,apply,status,ai,render,play,msg,
  chip:(st,i)=>(st.hand[i]?st.hand[i]+' to place · ':'')+cnt(st.b,i)+' on board',
  stats:st=>({cols:['On board'],rows:[[cnt(st.b,0)],[cnt(st.b,1)]]}),
  help:'<p>Each player has 9 pieces. Take turns placing them on empty points. When all are placed, take turns sliding a piece along a line to the next empty point.</p><p>Get three of your pieces in a straight line (a "mill") and you remove one of the other player\'s pieces. Pieces in a mill are safe unless every piece is in one.</p><p>With only 3 pieces left you may jump anywhere. A player with fewer than 3 pieces, or with no move, loses.</p>',
  demo:()=>{const st=init();[0,1,9,17,4].forEach(i=>st.b[i]=0);[2,11,12,20,6].forEach(i=>st.b[i]=1);return svg(st,{canAct:false},{plain:true})}};
})();
