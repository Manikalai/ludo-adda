/* Daayam (Thaayam) for Ludo Pasanga: 2-4 players on a 5x5, 6x6 or 7x7 board, two long dice. */
(function(){
const key=c=>c[0]+','+c[1];
/* any n x n board: rings from the outside in; odd n ends in the centre square, even n in the centre 2x2 */
const GEO={};
function geo(n){n=n||5;if(GEO[n])return GEO[n];const m=Math.floor(n/2),rings=[];
  for(let r=0;n-2*r>=3;r++){const e=n-1-r,L=n-2*r,c=[];for(let x=r;x<=e;x++)c.push([x,e]);for(let y=e-1;y>=r;y--)c.push([e,y]);for(let x=e-1;x>=r;x--)c.push([x,r]);for(let y=r+1;y<e;y++)c.push([r,y]);rings.push({c,k0:m-r,L})}
  const home=rings.reduce((a,R)=>a+R.c.length,0),outer=rings[0].c.length;
  const paths=[0,1,2,3].map(sd=>{const p=[];for(const R of rings)for(let i=0;i<R.c.length;i++)p.push(R.c[(R.k0+sd*(R.L-1)+i)%R.c.length]);return p});
  const safe=new Set(paths.map(p=>key(p[0])));const hc=[(n-1)/2,(n-1)/2];
  return GEO[n]={n,home,outer,paths,safe,hc}}
const Hm=st=>geo(st.sz).home;
const cell=(st,side,pos)=>{const G=geo(st.sz);return pos>=G.home?G.hc:G.paths[side][pos]};
const SAFEof=st=>geo(st.sz).safe;
const SIDES={2:[0,2],3:[0,1,2],4:[0,1,2,3]};
const COL=['#e63946','#23a455','#1f7ae0','#8e44ad'];
function init(n,o){const k=+(o&&o.pawns)||3;return{n,sz:+(o&&o.size)||6,pos:Array.from({length:n},()=>Array(k).fill(-1)),cap:Array(n).fill(false),t:0,phase:'roll',v:0,d:[0,0],plies:0,last:null}}
const sideOf=(st,p)=>SIDES[st.n][p];
const bonus=v=>v===1||v===5||v===6||v===12;
function moves(st){if(st.phase!=='move')return[];const p=st.t,v=st.v,seen=new Set(),out=[];
  st.pos[p].forEach((q,i)=>{if(q>=Hm(st)||seen.has(q))return;let np;if(q<0){if(v!==1)return;np=0}else{np=dest(st,p,q,v);if(np>Hm(st))return}seen.add(q);out.push({pawn:i})});return out}
/* without a knock-out yet, a pawn keeps circling the outer ring */
const dest=(st,p,q,v)=>{const O=geo(st.sz).outer;return q<O&&q+v>=O&&!st.cap[p]?(q+v)%O:q+v};
function legal(st){return st.phase==='roll'?[{roll:true}]:moves(st)}
function nextT(st){let t=st.t;for(let k=0;k<st.n;k++){t=(t+1)%st.n;if(!st.pos[t].every(q=>q>=Hm(st)))return t}return st.t}
function apply(st,m){
  const s=JSON.parse(JSON.stringify(st));s.plies++;
  if(st.phase==='roll'){if(!m||!m.roll)return null;
    const d=m.d&&m.d.length===2?m.d:[Math.floor(Math.random()*4),Math.floor(Math.random()*4)];const v=d[0]+d[1]||12;s.d=d;s.v=v;s.phase='move';
    if(!moves(s).length){s.phase='roll';if(!bonus(v))s.t=nextT(s);return{st:s,ev:{roll:true,d,v,skip:true}}}
    return{st:s,ev:{roll:true,d,v}}}
  const lm=moves(st).find(x=>x.pawn===m.pawn);if(!lm)return null;
  const p=st.t,q=st.pos[p][m.pawn],np=q<0?0:dest(st,p,q,st.v);s.pos[p][m.pawn]=np;let hits=[];
  if(np<Hm(st)){const c=key(cell(st,sideOf(st,p),np));if(!SAFEof(st).has(c))for(let o=0;o<st.n;o++)if(o!==p)s.pos[o].forEach((oq,j)=>{if(oq>=0&&oq<Hm(st)&&key(cell(st,sideOf(st,o),oq))===c){s.pos[o][j]=-1;hits.push([o,j,oq])}})}
  if(hits.length)s.cap[p]=true;
  s.phase='roll';s.last={p,pawn:m.pawn,from:q,to:np};
  if(!(bonus(st.v)||hits.length)||s.pos[p].every(x=>x>=Hm(st)))s.t=nextT(s);
  return{st:s,ev:{p,pawn:m.pawn,from:q,to:np,hits}}}
function status(st){for(let p=0;p<st.n;p++)if(st.pos[p].every(q=>q>=Hm(st)))return{done:true,winner:p};if(st.plies>3000)return{done:true,draw:true};return{done:false}}
function ai(st,level){if(st.phase==='roll')return{roll:true};const ms=moves(st);if(!ms.length)return null;if(level===1&&Math.random()<.6)return ms[Math.floor(Math.random()*ms.length)];
  const p=st.t;let best=ms[0],bv=-1e9;for(const m of ms){const r=apply(st,m),q=st.pos[p][m.pawn],np=r.ev.to;let v=np-Math.max(q,0)+r.ev.hits.length*60+(q<0?30:0)+(np===Hm(st)?45:0);
    if(np<Hm(st)&&SAFEof(st).has(key(cell(st,sideOf(st,p),np))))v+=12;
    /* danger: an opponent sits 1-12 steps behind on the same ring */
    if(np<Hm(st)&&np>0&&!SAFEof(st).has(key(cell(st,sideOf(st,p),np)))){const c=key(cell(st,sideOf(st,p),np));for(let o=0;o<st.n;o++)if(o!==p)st.pos[o].forEach(oq=>{if(oq<0)return;for(const d of[1,2,3,4,5,6,12]){const t=oq+d;if(t<geo(st.sz).outer&&key(cell(st,sideOf(st,o),t))===c)v-=6}})}
    v+=Math.random();if(v>bv){bv=v;best=m}}return best}
/* drawing */
const DIE=v=>`<span class="dd">${v?Array(v).fill('<i></i>').join(''):'<b>✕</b>'}</span>`;
function boardSVG(st,ui,o={}){const me=ui.me>=0&&ui.me<st.n?ui.me:0,rot=-90*sideOf(st,me);
  const N=st.sz||5,G=geo(N),C=N/2,isHome=(x,y)=>Math.abs(x-G.hc[0])<.6&&Math.abs(y-G.hc[1])<.6;
  let s=`<svg viewBox="-1.25 -1.25 ${N+2.5} ${N+2.5}"><rect x="-1.2" y="-1.2" width="${N+2.4}" height="${N+2.4}" rx=".4" fill="#6b4420"/><g transform="rotate(${rot} ${C} ${C})">`;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=key([x,y]),inner=x>0&&x<N-1&&y>0&&y<N-1;s+=`<rect x="${x+.03}" y="${y+.03}" width=".94" height=".94" rx=".08" fill="${isHome(x,y)?'#ffe08a':inner?'#f2dcae':'#f7e7c4'}" stroke="#8a5a2b" stroke-width=".03"/>`;
    if(G.safe.has(k)&&!isHome(x,y))s+=`<path d="M${x+.2} ${y+.2}L${x+.8} ${y+.8}M${x+.8} ${y+.2}L${x+.2} ${y+.8}" stroke="#b5651d" stroke-width=".07" stroke-linecap="round" opacity=".7"/>`}
  /* start cells tinted by player */
  for(let p=0;p<st.n;p++){const[x,y]=cell(st,sideOf(st,p),0);s+=`<rect x="${x+.08}" y="${y+.08}" width=".84" height=".84" rx=".08" fill="none" stroke="${COL[p]}" stroke-width=".08"/>`}
  /* pawns grouped by cell */
  const at={},canMove=ui.canAct&&!o.plain?new Set(moves(st).map(m=>m.pawn)):new Set();
  for(let p=0;p<st.n;p++)st.pos[p].forEach((q,i)=>{if(o.skip&&o.skip.p===p&&o.skip.i===i)return;let c;if(q<0){let a=(i-(st.pos[p].length-1)/2)*.56,b=N/2+.62;for(let r=0;r<sideOf(st,p);r++)[a,b]=[b,-a];c=[C+a,C+b];at['y'+p+i]=[{p,i,c,single:true}];return}
    const[x,y]=cell(st,sideOf(st,p),q);const k=key([x,y]);(at[k]=at[k]||[]).push({p,i,c:[x+.5,y+.5]})});
  const pawn=(p,i,x,y,mv,sc=1)=>`<g class="dp" data-pw="${p}-${i}" transform="translate(${x.toFixed(3)} ${y.toFixed(3)}) scale(${sc})">${mv?`<circle r=".36" fill="none" stroke="#ffd84d" stroke-width=".06"><animate attributeName="r" values=".32;.42;.32" dur="1s" repeatCount="indefinite"/></circle>`:''}<circle r=".27" cy=".04" fill="rgba(0,0,0,.35)"/><circle r=".25" fill="${COL[p]}" stroke="#fff" stroke-width=".05"/><circle r=".1" cx="-.07" cy="-.08" fill="rgba(255,255,255,.35)"/></g>`;
  Object.values(at).forEach(list=>list.forEach((e,k)=>{const off=list.length>1?[[-.21,-.21],[.21,-.21],[-.21,.21],[.21,.21],[0,0]][k%5]:[0,0];const sc=list.length>1?.8:1;s+=pawn(e.p,e.i,e.c[0]+off[0],e.c[1]+off[1],e.p===st.t&&canMove.has(e.i),sc)}));
  return s+`</g><text x="${C}" y="${C+.18}" text-anchor="middle" font-size="${N%2?.5:.9}" pointer-events="none">🏠</text></svg>`}
function ctlHTML(st,ui,o={}){const d=o.d||st.d,can=ui.canAct&&st.phase==='roll'&&!o.plain;
  return`<div class="daaDice${o.shake?' shake':''}">${DIE(d[0])}${DIE(d[1])}</div><b class="daaV">${st.v&&!o.shake?(st.v===1?'Daayam! (1)':st.v):''}</b><button class="btn daaRoll" ${can?'':'disabled'}>${can?'Throw':'…'}</button>`}
let css=false;function addCSS(){if(css)return;css=true;const s=document.createElement('style');s.textContent=`.daaDice{display:flex;gap:8px}.daaDice .dd{width:26px;height:58px;border-radius:8px;background:linear-gradient(90deg,#f5e6c8,#fff8e8,#e8d2a6);box-shadow:inset 0 -3px 0 rgba(0,0,0,.2),0 2px 4px rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px}.daaDice .dd i{width:8px;height:8px;border-radius:50%;background:#7b2d26}.daaDice .dd b{color:#7b2d26;font-size:14px}.daaDice.shake .dd{animation:daaS .12s infinite alternate}@keyframes daaS{from{transform:rotate(-12deg) translateY(-3px)}to{transform:rotate(12deg) translateY(3px)}}.daaV{font:800 18px 'Baloo 2',sans-serif;min-width:90px;text-align:center}.daaRoll{width:auto;padding:12px 22px}`;document.head.appendChild(s)}
function render(el,st,ui){addCSS();el.innerHTML=boardSVG(st,ui);const c=ui.ctl;c.innerHTML=ctlHTML(st,ui);
  c.querySelector('.daaRoll').onclick=()=>{if(ui.canAct&&st.phase==='roll')ui.onMove({roll:true,d:[Math.floor(Math.random()*4),Math.floor(Math.random()*4)]})};
  el.onclick=e=>{if(!ui.canAct||st.phase!=='move')return;const g=e.target.closest('[data-pw]');if(!g)return;const[p,i]=g.dataset.pw.split('-').map(Number);if(p!==st.t)return;
    const ms=moves(st);const q=st.pos[p][i];const m=ms.find(x=>st.pos[p][x.pawn]===q);if(m)ui.onMove({pawn:m.pawn});else ui.tone(200,.08,{type:'square',vol:.04})}}
async function play(el,prev,m,ev,ui){addCSS();const c=ui.ctl;
  if(ev.roll){el.innerHTML=boardSVG(prev,ui,{plain:true});c.innerHTML=ctlHTML(prev,ui,{plain:true,shake:true,d:[2,2]});for(let k=0;k<6;k++){ui.noise(.05,{freq:1200+k*100,vol:.12});await ui.sleep(70)}
    c.innerHTML=ctlHTML(Object.assign({},prev,{v:ev.v}),ui,{plain:true,d:ev.d});ui.tone(ev.v===1||ev.v===12?880:520,.12,{type:'triangle',vol:.14});if(bonus(ev.v))ui.tone(1100,.12,{at:.12,type:'triangle',vol:.1});await ui.sleep(ev.skip?650:250);return}
  /* walk the pawn one cell at a time */
  const p=ev.p,side=SIDES[prev.n][p],me=ui.me>=0&&ui.me<prev.n?ui.me:0,rot=-90*SIDES[prev.n][me];
  el.innerHTML=boardSVG(prev,ui,{plain:true,skip:{p,i:ev.pawn}});const g=el.querySelector('svg > g');
  g.insertAdjacentHTML('beforeend',`<g class="dp"><circle r=".27" cy=".04" fill="rgba(0,0,0,.35)"/><circle r=".25" fill="${COL[p]}" stroke="#fff" stroke-width=".05"/><circle r=".1" cx="-.07" cy="-.08" fill="rgba(255,255,255,.35)"/></g>`);const pw=g.lastElementChild;
  const at=q=>{const[x,y]=cell(prev,side,q);pw.setAttribute('transform',`translate(${x+.5} ${y+.5}) scale(1.25)`)};
  const path=[];if(ev.from<0)path.push(0);else{let q=ev.from;while(q!==ev.to&&path.length<30){q=ev.to<ev.from&&q===geo(prev.sz).outer-1?0:q+1;path.push(q)}}
  for(const q of path){at(q);ui.tone(500+q*18,.04,{type:'triangle',vol:.09});await ui.sleep(110)}
  if(ev.hits.length){ui.noise(.3,{freq:400,vol:.35});ui.tone(180,.4,{to:60,type:'sawtooth',vol:.12});for(const[o]of ev.hits)toastHit(ui,o);await ui.sleep(400)}
  if(ev.to===Hm(prev))[523,659,784,1047].forEach((f,k)=>ui.tone(f,.14,{at:k*.08,type:'triangle',vol:.1}))}
function toastHit(ui,o){ui.toast&&ui.toast((ui.names?.[o]||'')+"'s pawn was knocked back!")}
function msg(st,ui){if(!ui.canAct)return'';if(st.phase==='roll')return'Throw the dice. You need a Daayam (1) to bring a pawn out.';return'Tap a glowing pawn to move it '+st.v+(st.v===1?' (or bring a new one out)':'')+(st.cap[st.t]?'':'. Knock out a pawn before you can enter the inner ring.')}
window.LPG.daa={name:'Daayam',tagline:'Throw the long dice, race round the board, knock rivals back.',players:[2,4],colors:COL,pnames:['Red','Green','Blue','Purple'],ctlH:80,botDelay:650,
  options:[{id:'size',label:'Board',def:6,show:true,choices:[[5,'5×5'],[6,'6×6'],[7,'7×7']]},{id:'pawns',label:'Pawns each',def:4,show:true,choices:[[2,'2 pawns'],[3,'3 pawns'],[4,'4 pawns'],[6,'6 pawns']]}],
  init,turn:st=>st.t,legal,apply,status,ai,render,play,msg,
  chip:(st,i)=>st.pos[i].filter(q=>q>=Hm(st)).length+'/'+st.pos[i].length+' home'+(st.cap[i]?' · ⚔️':''),
  stats:st=>({cols:['Home'],rows:st.pos.map(a=>[a.filter(q=>q>=Hm(st)).length])}),
  help:'<p>Throw two long dice. Each shows 0 to 3 dots; add them up. Two blanks count as 12. A total of 1 is a <b>Daayam</b>.</p><p>You need a Daayam to bring a pawn out onto your start square. Pawns run anticlockwise round the outer ring, then round the inner ring, then into the 🏠 centre with an exact count.</p><p>Land on a rival pawn to knock it back to the start, except on the crossed safe squares. You must knock out at least one pawn before any of yours can enter the inner ring.</p><p>A throw of 1, 5, 6 or 12, or knocking a pawn out, gives you another throw. First to get every pawn home wins.</p>',
  demo:()=>{const st=init(4,{});st.pos=[[3,-1,-1,-1],[7,22,-1,-1],[-1,-1,-1,-1],[14,-1,-1,-1]];return boardSVG(st,{canAct:false,me:0},{plain:true})}};
})();
