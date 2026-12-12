/* Aadu Puli Attam (goats and tigers) for Ludo Pasanga. Player 0 = goats, player 1 = tigers. */
(function(){
/* board: apex, rows 1-3 have 6 points (outer left, 4 on the rays, outer right), row 4 has 4 points */
const RAYB=[-.6,2.1,3.9,6.6],ROWY=[0,1.35,2.25,3.15,4],OX=[-1.3,7.3];
const PT=[[3,0]],idx={};
for(let r=1;r<=4;r++){const row=[];if(r<4)row.push([OX[0],ROWY[r]]);RAYB.forEach(b=>row.push([3+(b-3)*ROWY[r]/4,ROWY[r]]));if(r<4)row.push([OX[1],ROWY[r]]);
  idx[r]=row.map(p=>{PT.push(p);return PT.length-1})}
const LINES=[];
for(let r=1;r<=4;r++)LINES.push(idx[r]);
for(let k=0;k<4;k++)LINES.push([0,...[1,2,3,4].map(r=>idx[r][r<4?k+1:k])]);
LINES.push([idx[1][0],idx[2][0],idx[3][0]],[idx[1][5],idx[2][5],idx[3][5]]);
const ADJ=PT.map(()=>new Set()),JUMP=PT.map(()=>[]);
for(const L of LINES)for(let i=0;i<L.length;i++){if(i+1<L.length){ADJ[L[i]].add(L[i+1]);ADJ[L[i+1]].add(L[i])}
  if(i+2<L.length){JUMP[L[i]].push([L[i+1],L[i+2]]);JUMP[L[i+2]].push([L[i+1],L[i]])}}
const N=PT.length,GOATS=15;
const opt=st=>st.need||6;
function init(n,o){const b=Array(N).fill(0);b[0]=2;b[idx[1][2]]=2;b[idx[1][3]]=2;return{b,hand:GOATS,cap:0,t:0,need:+(o&&o.need)||6,plies:0,last:null}}
function legal(st){const b=st.b,out=[];
  if(st.t===0){if(st.hand>0){for(let i=0;i<N;i++)if(!b[i])out.push({to:i})}
    else for(let i=0;i<N;i++)if(b[i]===1)ADJ[i].forEach(j=>{if(!b[j])out.push({from:i,to:j})})}
  else for(let i=0;i<N;i++)if(b[i]===2){ADJ[i].forEach(j=>{if(!b[j])out.push({from:i,to:j})});JUMP[i].forEach(([o,j])=>{if(b[o]===1&&!b[j])out.push({from:i,to:j,cap:o})})}
  return out}
const same=(a,m)=>a.to===m.to&&(a.from??-1)===(m.from??-1);
function apply(st,m){const lm=legal(st).find(x=>same(x,m));if(!lm)return null;const b=st.b.slice();
  if(lm.from!=null)b[lm.from]=0;b[lm.to]=st.t===0?1:2;let cap=st.cap,hand=st.hand;if(lm.from==null)hand--;if(lm.cap!=null){b[lm.cap]=0;cap++}
  return{st:{b,hand,cap,t:1-st.t,need:st.need,plies:st.plies+1,last:lm},ev:{cap:lm.cap??null}}}
function status(st){if(st.cap>=opt(st))return{done:true,winner:1};if(!legal(st).length)return{done:true,winner:1-st.t};if(st.plies>=250)return{done:true,draw:true};return{done:false}}
/* computer */
function tigerMob(st){let m=0,j=0;for(let i=0;i<N;i++)if(st.b[i]===2){ADJ[i].forEach(k=>{if(!st.b[k])m++});JUMP[i].forEach(([o,k])=>{if(st.b[o]===1&&!st.b[k])j++})}return[m,j]}
function ev(st){const s=status(st);if(s.done)return s.draw?0:s.winner===1?1e4:-1e4;const[m,j]=tigerMob(st);return st.cap*300+m*8+j*40-(st.t===1?0:j*15)}
function search(st,d,a,b){const s=status(st);if(!d||s.done)return ev(st);const ms=legal(st);
  if(st.t===1){let v=-1e9;ms.sort((x,y)=>(y.cap!=null)-(x.cap!=null));for(const m of ms){v=Math.max(v,search(apply(st,m).st,d-1,a,b));a=Math.max(a,v);if(a>=b)break}return v}
  let v=1e9;for(const m of ms){v=Math.min(v,search(apply(st,m).st,d-1,a,b));b=Math.min(b,v);if(a>=b)break}return v}
function ai(st,level){const ms=legal(st);if(!ms.length)return null;
  if(level===1){const caps=ms.filter(m=>m.cap!=null);if(caps.length&&Math.random()<.7)return caps[0];return ms[Math.floor(Math.random()*ms.length)]}
  const d=ms.length>18?3:4;let best=ms[0],bv=st.t===1?-1e9:1e9;
  for(const m of ms){const v=search(apply(st,m).st,d-1,-1e9,1e9)+Math.random()*4;if(st.t===1?v>bv:v<bv){bv=v;best=m}}return best}
/* drawing */
const VB=`${OX[0]-.6} -.6 ${OX[1]-OX[0]+1.2} 5.2`,VW=OX[1]-OX[0]+1.2,VH=5.2;
let S={sel:null,ref:null};
const piece=(i,k,cls='')=>{const[x,y]=PT[i];return`<g class="pc ${cls}" data-i="${i}" transform="translate(${x} ${y})"><circle r=".4" cy=".05" fill="rgba(0,0,0,.3)"/><circle r=".38" fill="${k===2?'#f4a300':'#fbfbf6'}" stroke="${k===2?'#7a4b00':'#9a9a8a'}" stroke-width=".05"/><text y=".16" text-anchor="middle" font-size=".46">${k===2?'🐯':'🐐'}</text></g>`};
function svg(st,ui,o={}){let s=`<svg viewBox="${VB}"><rect x="${OX[0]-.6}" y="-.6" width="${VW}" height="${VH}" rx=".35" fill="#7a5230"/><rect x="${OX[0]-.45}" y="-.45" width="${VW-.3}" height="${VH-.3}" rx=".25" fill="#d9b77e"/>`;
  for(const L of LINES)s+=`<polyline points="${L.map(i=>PT[i].join(',')).join(' ')}" fill="none" stroke="#5b3a1c" stroke-width=".06" stroke-linecap="round"/>`;
  PT.forEach(([x,y])=>s+=`<circle cx="${x}" cy="${y}" r=".1" fill="#5b3a1c"/>`);
  if(ui.canAct&&!o.plain){const ms=legal(st);
    if(st.t===0&&st.hand>0)ms.forEach(m=>s+=`<circle cx="${PT[m.to][0]}" cy="${PT[m.to][1]}" r=".18" fill="rgba(35,164,85,.75)"/>`);
    else if(S.sel!=null)ms.filter(m=>m.from===S.sel).forEach(m=>s+=`<circle cx="${PT[m.to][0]}" cy="${PT[m.to][1]}" r=".2" fill="${m.cap!=null?'rgba(230,57,70,.85)':'rgba(35,164,85,.75)'}"/>`);
    else new Set(ms.map(m=>m.from)).forEach(i=>s+=`<circle cx="${PT[i][0]}" cy="${PT[i][1]}" r=".5" fill="none" stroke="#ffd84d" stroke-width=".07"/>`)}
  st.b.forEach((v,i)=>{if(v&&!(o.hide&&o.hide.has(i)))s+=piece(i,v)});
  if(S.sel!=null&&!o.plain)s+=`<circle cx="${PT[S.sel][0]}" cy="${PT[S.sel][1]}" r=".5" fill="none" stroke="#23a455" stroke-width=".09"/>`;
  return s+'</svg>'}
function nearest(el,e){const r=el.getBoundingClientRect(),u=(e.clientX-r.left)/r.width*VW+OX[0]-.6,v=(e.clientY-r.top)/r.height*VH-.6;let bi=-1,bd=.6;PT.forEach(([x,y],i)=>{const d=Math.hypot(x-u,y-v);if(d<bd){bd=d;bi=i}});return bi}
function render(el,st,ui){if(S.ref!==st)S={sel:null,ref:st};el.innerHTML=svg(st,ui);
  el.onclick=e=>{if(!ui.canAct)return;const i=nearest(el,e);if(i<0)return;const mine=st.t===0?1:2,ms=legal(st);
    if(st.t===0&&st.hand>0){if(ms.some(m=>m.to===i))ui.onMove({to:i});return}
    if(st.b[i]===mine){S.sel=S.sel===i?null:i;el.innerHTML=svg(st,ui);ui.tone(700,.04,{type:'triangle',vol:.06});return}
    if(S.sel!=null){const m=ms.find(x=>x.from===S.sel&&x.to===i);if(m){S.sel=null;ui.onMove({from:m.from,to:m.to})}else ui.tone(200,.08,{type:'square',vol:.04})}}}
async function play(el,prev,m,ev,ui){el.innerHTML=svg(prev,ui,{plain:true});const g=el.querySelector('svg'),k=prev.t===0?1:2;
  if(m.from!=null){const d=g.querySelector(`.pc[data-i="${m.from}"]`),[a,b]=PT[m.from],[c,e]=PT[m.to];
    if(ev.cap!=null){const[mx,my]=PT[ev.cap];d?.animate([{transform:`translate(${a}px,${b}px)`},{transform:`translate(${mx}px,${my-.8}px) scale(1.2)`},{transform:`translate(${c}px,${e}px)`}],{duration:420,easing:'ease-in-out',fill:'forwards'});
      ui.tone(160,.3,{to:70,type:'sawtooth',vol:.12});await ui.sleep(210);const v=g.querySelector(`.pc[data-i="${ev.cap}"]`);v?.animate([{opacity:1,transform:`translate(${mx}px,${my}px) scale(1)`},{opacity:0,transform:`translate(${mx}px,${my}px) scale(.2) rotate(90deg)`}],{duration:300,fill:'forwards'});ui.noise(.25,{freq:500,vol:.25});await ui.sleep(320)}
    else{d?.animate([{transform:`translate(${a}px,${b}px)`},{transform:`translate(${c}px,${e}px)`}],{duration:260,easing:'ease-in-out',fill:'forwards'});await ui.sleep(270)}}
  else{g.insertAdjacentHTML('beforeend',piece(m.to,k));const[c,e]=PT[m.to];g.lastElementChild.animate([{transform:`translate(${c}px,${e-1}px)`,opacity:0},{transform:`translate(${c}px,${e}px)`,opacity:1}],{duration:200,easing:'ease-in'});await ui.sleep(200)}
  ui.tone(k===2?330:620,.07,{type:'triangle',vol:.12})}
function msg(st,ui){if(!ui.canAct)return'';if(st.t===0)return st.hand>0?'Place a goat on any empty point ('+st.hand+' left). Trap the tigers!':'Tap a goat, then a green point to move it';return'Tap a tiger, then a point. Red points jump over a goat and capture it.'}
window.LPG.apa={name:'Aadu Puli Attam',tagline:'3 tigers hunt 15 goats. Goats win by trapping every tiger.',players:[2,2],colors:['#fbfbf6','#f4a300'],pnames:['Goats','Tigers'],aspect:VW/VH,
  options:[{id:'seat',label:'You play',local:true,def:0,choices:[[0,'🐐 Goats'],[1,'🐯 Tigers']]},{id:'need',label:'Tigers win after capturing',def:6,show:true,choices:[[5,'5 goats'],[6,'6 goats'],[8,'8 goats']]}],
  init,turn:st=>st.t,legal,apply,status,ai,render,play,msg,
  chip:(st,i)=>i===0?(st.hand?st.hand+' to place · ':'')+st.cap+' eaten':st.cap+' / '+opt(st)+' eaten',
  stats:st=>({cols:['Goats eaten'],rows:[[st.cap],[st.cap]]}),
  help:'<p>One player has 3 tigers 🐯, the other has 15 goats 🐐. Goats go first.</p><p>Goats are placed one per turn on any empty point. Once all 15 are on the board, goats move one step along a line.</p><p>A tiger moves one step along a line, or jumps over a goat to the empty point right behind it, capturing that goat.</p><p>Tigers win by capturing the chosen number of goats. Goats win by boxing in all the tigers so they cannot move.</p>',
  demo:()=>{const st=init(2,{});[5,6,9,12,14].forEach(i=>st.b[i]=1);return svg(st,{canAct:false},{plain:true})}};
})();
