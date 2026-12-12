/* Reversi (Othello) for Ludo Pasanga. Black (player 1) moves first. */
(function(){
const L=window.LP;
const DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const W=[100,-20,10,5,5,10,-20,100,-20,-50,-2,-2,-2,-2,-50,-20,10,-2,1,1,1,1,-2,10,5,-2,1,0,0,1,-2,5,5,-2,1,0,0,1,-2,5,10,-2,1,1,1,1,-2,10,-20,-50,-2,-2,-2,-2,-50,-20,100,-20,10,5,5,10,-20,100];
function flips(b,i,p){if(b[i])return[];const x=i%8,y=i>>3,o=3-p,out=[];
  for(const[dx,dy]of DIRS){let cx=x+dx,cy=y+dy;const run=[];while(cx>=0&&cy>=0&&cx<8&&cy<8&&b[cy*8+cx]===o){run.push(cy*8+cx);cx+=dx;cy+=dy}
    if(run.length&&cx>=0&&cy>=0&&cx<8&&cy<8&&b[cy*8+cx]===p)out.push(...run)}return out}
function movesFor(b,p){const m=[];for(let i=0;i<64;i++)if(!b[i]&&flips(b,i,p).length)m.push(i);return m}
const count=(b,p)=>b.filter(v=>v===p).length;
function init(){const b=Array(64).fill(0);b[27]=2;b[28]=1;b[35]=1;b[36]=2;return{b,t:0,last:-1,note:'',over:false}}
function apply(st,i){
  const p=st.t+1,f=flips(st.b,i,p);if(!f.length)return null;
  const b=st.b.slice();b[i]=p;f.forEach(k=>b[k]=p);
  let t=1-st.t,note='',over=false;
  if(!movesFor(b,t+1).length){if(movesFor(b,p).length){note='skip';t=st.t}else over=true}
  return{st:{b,t,last:i,note,over},ev:{flips:f}};
}
function status(st){const full=st.b.every(v=>v);if(!st.over&&!full)return{done:false};const a=count(st.b,1),c=count(st.b,2);return a===c?{done:true,draw:true}:{done:true,winner:a>c?0:1}}
function score(b,p){const o=3-p;let s=0;for(let i=0;i<64;i++)if(b[i]===p)s+=W[i];else if(b[i]===o)s-=W[i];
  s+=(movesFor(b,p).length-movesFor(b,o).length)*4;if(b.filter(v=>v).length>56)s+=(count(b,p)-count(b,o))*6;return s}
function search(st,depth,a,bb,me){const s=status(st);if(s.done){const d=count(st.b,me+1)-count(st.b,2-me);return d*1000}
  if(!depth)return score(st.b,me+1);const ms=movesFor(st.b,st.t+1);const maxing=st.t===me;let best=maxing?-1e9:1e9;
  for(const m of ms){const r=apply(st,m);const v=search(r.st,depth-1,a,bb,me);if(maxing){if(v>best)best=v;if(v>a)a=v}else{if(v<best)best=v;if(v<bb)bb=v}if(bb<=a)break}return best}
function ai(st,level){const ms=movesFor(st.b,st.t+1);if(!ms.length)return null;
  if(level===1){/* easy: grabs the most discs, sometimes randomly */if(Math.random()<.4)return ms[Math.floor(Math.random()*ms.length)];return ms.sort((x,y)=>flips(st.b,y,st.t+1).length-flips(st.b,x,st.t+1).length)[0]}
  let best=ms[0],bv=-1e9;const depth=st.b.filter(v=>!v).length<12?6:4;
  for(const m of ms.sort((x,y)=>W[y]-W[x])){const v=search(apply(st,m).st,depth-1,-1e9,1e9,st.t)+Math.random();if(v>bv){bv=v;best=m}}return best}
/* ---------- drawing ---------- */
const FILL=[0,'#17171d','#f1f2f6'],HL=[0,'rgba(255,255,255,.18)','rgba(255,255,255,.9)'];
const disc=(i,p,cls='')=>{const x=i%8+.5,y=(i>>3)+.5;return`<g class="dk ${cls}" data-i="${i}" transform="translate(${x} ${y})"><ellipse rx=".4" ry=".4" cy=".05" fill="rgba(0,0,0,.35)"/><circle class="f" r=".4" fill="${FILL[p]}"/><ellipse class="h" rx=".2" ry=".12" cx="-.1" cy="-.17" fill="${HL[p]}"/></g>`};
function svg(st,ui,hide){
  let s=`<svg viewBox="-.3 -.3 8.6 8.6">
  <rect x="-.3" y="-.3" width="8.6" height="8.6" rx=".35" fill="#5c3a1c"/><rect width="8" height="8" fill="#1e7a46"/>`;
  for(let k=1;k<8;k++)s+=`<path d="M${k} 0V8M0 ${k}H8" stroke="rgba(0,0,0,.35)" stroke-width=".03"/>`;
  [[2,2],[6,2],[2,6],[6,6]].forEach(([x,y])=>s+=`<circle cx="${x}" cy="${y}" r=".07" fill="rgba(0,0,0,.45)"/>`);
  st.b.forEach((v,i)=>{if(v&&!(hide&&hide.has(i)))s+=disc(i,v)});
  if(st.last>=0&&!hide)s+=`<circle cx="${st.last%8+.5}" cy="${(st.last>>3)+.5}" r=".12" fill="#e63946"/>`;
  if(ui.canAct&&!hide)movesFor(st.b,st.t+1).forEach(i=>s+=`<circle cx="${i%8+.5}" cy="${(i>>3)+.5}" r=".13" fill="${st.t?'rgba(255,255,255,.55)':'rgba(0,0,0,.4)'}"/>`);
  return s+'</svg>';
}
function render(el,st,ui){
  el.innerHTML=svg(st,ui);
  el.onclick=e=>{if(!ui.canAct)return;const r=el.getBoundingClientRect(),u=(e.clientX-r.left)/r.width*8.6-.3,v=(e.clientY-r.top)/r.height*8.6-.3;
    const x=Math.floor(u),y=Math.floor(v);if(x<0||y<0||x>7||y>7)return;const i=y*8+x;if(!flips(st.b,i,st.t+1).length){ui.tone(200,.08,{type:'square',vol:.04});return}ui.onMove(i)};
}
async function play(el,prev,i,ev,ui){
  const p=prev.t+1;el.innerHTML=svg(prev,ui,new Set());const g=el.querySelector('svg');
  g.insertAdjacentHTML('beforeend',disc(i,p,'pop'));const nd=g.lastElementChild;nd.animate([{opacity:0,transform:`translate(${i%8+.5}px,${(i>>3)+.5-1}px)`},{opacity:1,transform:`translate(${i%8+.5}px,${(i>>3)+.5}px)`}],{duration:180,easing:'ease-in'});
  ui.tone(520,.06,{type:'triangle',vol:.12});await ui.sleep(190);
  for(const k of ev.flips){const d=g.querySelector(`.dk[data-i="${k}"]`);if(!d)continue;
    const T=`translate(${k%8+.5}px,${(k>>3)+.5}px)`;d.animate([{transform:T+' scaleX(1)'},{transform:T+' scaleX(0)'}],{duration:90});await ui.sleep(85);
    d.querySelector('.f').setAttribute('fill',FILL[p]);d.querySelector('.h').setAttribute('fill',HL[p]);d.animate([{transform:T+' scaleX(0)'},{transform:T+' scaleX(1)'}],{duration:90});
    ui.tone(780+Math.random()*120,.04,{type:'triangle',vol:.07});await ui.sleep(60)}
  await ui.sleep(120);
}
function msg(st,ui){const names=ui.names;
  if(st.note==='skip')return names[1-st.t]+' had no move, so '+names[st.t]+' plays again.';
  if(ui.canAct)return 'Your turn: place a disc so it traps the other colour';return ''}
window.LPG.rev={name:'Reversi',tagline:'Trap discs between yours to flip them. Most discs at the end wins.',players:[2,2],colors:['#15151b','#f3f4f8'],pnames:['Black','White'],
  init,turn:st=>st.t,legal:st=>movesFor(st.b,st.t+1),apply,status,ai,render,play,msg,
  chip:(st,i)=>count(st.b,i+1)+' discs',stats:st=>({cols:['Discs'],rows:[[count(st.b,1)],[count(st.b,2)]]}),
  help:'<p>Black goes first. Place a disc so that one or more of the other colour\'s discs sit in a straight line between your new disc and another of yours (across, down or diagonal). Those discs flip to your colour.</p><p>Grey dots show where you can play. If you can\'t move, your turn is skipped. When nobody can move, the player with more discs wins.</p>',
  demo:()=>{const st=init();[19,20,21,26,29,34,44].forEach((i,k)=>st.b[i]=k%2?1:2);return svg(st,{canAct:false})}};
})();
