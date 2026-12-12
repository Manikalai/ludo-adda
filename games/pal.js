/* Pallanguzhi for Ludo Pasanga. 14 pits: 0-6 belong to player 0 (left to right on their side), 7-13 to player 1. Sowing goes up the index (anticlockwise). */
(function(){
const P=14,own=(i)=>i<7?0:1;
function init(n,o){const k=+(o&&o.seeds)||5;return{pits:Array(P).fill(k),store:[0,0],t:0,plies:0,last:null,seeds:k}}
function legal(st){const out=[];for(let i=0;i<7;i++){const p=st.t*7+i;if(st.pits[p])out.push(p)}return out}
/* one turn: returns new state and the list of steps for the animation */
function sim(st,pit){
  const pits=st.pits.slice(),store=st.store.slice(),me=st.t,steps=[];let i=pit,hand=pits[i];pits[i]=0;steps.push({k:'take',i,n:hand});let guard=0;
  for(;;){
    while(hand>0){i=(i+1)%P;pits[i]++;hand--;steps.push({k:'sow',i});
      if(pits[i]===4&&hand>0){/* pasu: a pit that reaches 4 goes to the owner of that side */const o=own(i);store[o]+=4;pits[i]=0;steps.push({k:'pasu',i,by:o,n:4})}}
    if(++guard>400)break;
    const nx=(i+1)%P;
    if(pits[nx]>0){hand=pits[nx];pits[nx]=0;i=nx;steps.push({k:'take',i,n:hand});continue}
    const cp=(nx+1)%P;
    if(pits[cp]>0){store[me]+=pits[cp];steps.push({k:'cap',i:cp,by:me,n:pits[cp]});pits[cp]=0;
      const op=(cp+7)%P;/* the pit facing it is captured too when it has seeds */
      if(pits[op]>0){store[me]+=pits[op];steps.push({k:'cap',i:op,by:me,n:pits[op]});pits[op]=0}}
    break}
  let t=1-me;const has=p=>pits.slice(p*7,p*7+7).some(v=>v);
  /* if the player to move has no seeds, the game ends and each side keeps the seeds on it */
  const over=!has(t);
  if(over){for(let k=0;k<P;k++)if(pits[k]){store[own(k)]+=pits[k];steps.push({k:'sweep',i:k,by:own(k),n:pits[k]});pits[k]=0}}
  return{st:{pits,store,t,plies:st.plies+1,last:pit,seeds:st.seeds,over},steps}}
function apply(st,pit){if(!legal(st).includes(pit))return null;const r=sim(st,pit);return{st:r.st,ev:{steps:r.steps}}}
function status(st){if(!st.over&&st.plies<400)return{done:false};const[a,b]=st.store;return a===b?{done:true,draw:true}:{done:true,winner:a>b?0:1}}
/* computer: look a couple of turns ahead */
function val(st,me){const s=status(st);if(s.done)return s.draw?0:s.winner===me?1e4:-1e4;return st.store[me]-st.store[1-me]}
function search(st,d,me){if(!d||status(st).done)return val(st,me);const ms=legal(st);const vs=ms.map(m=>search(sim(st,m).st,d-1,me));return st.t===me?Math.max(...vs):Math.min(...vs)}
function ai(st,level){const ms=legal(st);if(!ms.length)return null;if(level===1&&Math.random()<.5)return ms[Math.floor(Math.random()*ms.length)];
  const d=level===1?1:3;let best=ms[0],bv=-1e9;for(const m of ms){const v=search(sim(st,m).st,d-1,st.t)+Math.random()*.5;if(v>bv){bv=v;best=m}}return best}
/* drawing: the viewer's own row is at the bottom */
const W=8,H=3.6;
function pos(i,me){/* returns [x,y] of pit centre */const side=own(i),k=i%7;const bottom=side===me;return bottom?[.9+k*1.03,2.55]:[.9+(6-k)*1.03,1.05]}
function seeds(n,cx,cy,seed){let s='';const m=Math.min(n,18);for(let k=0;k<m;k++){const a=(k*2.399+seed)%6.283,r=.11+.075*Math.sqrt(k);s+=`<circle cx="${(cx+Math.cos(a)*r).toFixed(3)}" cy="${(cy+Math.sin(a)*r).toFixed(3)}" r=".1" fill="${['#7b2d26','#a0522d','#5a3a22','#8b5a2b'][k%4]}" stroke="rgba(0,0,0,.35)" stroke-width=".015"/>`}return s}
function svg(st,ui,o={}){const me=ui.me===1?1:0,pits=o.pits||st.pits,store=o.store||st.store;let s=`<svg viewBox="0 0 ${W} ${H}">  <rect x=".05" y=".05" width="${W-.1}" height="${H-.1}" rx=".5" fill="#b07a3e" stroke="#6b4420" stroke-width=".08"/><rect x=".25" y="1.75" width="${W-.5}" height=".08" fill="#6b4420" opacity=".4"/>`;
  const can=ui.canAct&&!o.plain?new Set(legal(st)):new Set();
  for(let i=0;i<P;i++){const[x,y]=pos(i,me);const hl=o.hl===i;s+=`<g data-p="${i}" style="cursor:pointer"><circle cx="${x}" cy="${y+.06}" r=".45" fill="#4a2a10" opacity=".6"/><circle cx="${x}" cy="${y}" r=".45" fill="#6e4520" stroke="${hl?'#ffd84d':can.has(i)?'#23a455':'#4a2a10'}" stroke-width="${hl||can.has(i)?.08:.04}"/>${seeds(pits[i],x,y,i)}<text x="${x}" y="${y+(own(i)===me?.68:-.53)}" text-anchor="middle" font-size=".26" font-weight="800" fill="#fff">${pits[i]}</text></g>`}
  return s+'</svg>'}
function render(el,st,ui){el.innerHTML=svg(st,ui);el.onclick=e=>{if(!ui.canAct)return;const g=e.target.closest('[data-p]');if(!g)return;const i=+g.dataset.p;if(legal(st).includes(i))ui.onMove(i);else ui.tone(200,.08,{type:'square',vol:.04})}}
async function play(el,prev,pit,ev,ui){const pits=prev.pits.slice(),store=prev.store.slice();const steps=ev.steps;const sows=steps.filter(s=>s.k==='sow').length;const dt=Math.max(35,Math.min(140,4200/Math.max(1,sows)));
  const draw=hl=>{el.innerHTML=svg(prev,ui,{plain:true,pits,store,hl})};
  for(const s of steps){
    if(s.k==='take'){pits[s.i]=0;draw(s.i);ui.tone(300,.05,{type:'triangle',vol:.1});await ui.sleep(dt*1.5)}
    else if(s.k==='sow'){pits[s.i]++;draw(s.i);ui.tone(700+pits[s.i]*30,.03,{type:'sine',vol:.08});await ui.sleep(dt)}
    else{pits[s.i]-=s.n;store[s.by]+=s.n;draw(s.i);if(s.k==='sweep')ui.tone(440,.05,{type:'triangle',vol:.06});else{[523,659,784].forEach((f,k)=>ui.tone(f,.12,{at:k*.06,type:'triangle',vol:.1}));ui.noise(.15,{freq:2000,vol:.15})}await ui.sleep(s.k==='sweep'?dt:380)}
  }await ui.sleep(150)}
function msg(st,ui){return ui.canAct?'Tap one of your pits (green ring) to sow its seeds':''}
window.LPG.pal={name:'Pallanguzhi',tagline:'Sow seeds round the 14 pits and capture the most.',players:[2,2],colors:['#a0522d','#5a3a22'],aspect:W/H,
  options:[{id:'seeds',label:'Seeds in each pit',def:5,show:true,choices:[[4,'4 seeds'],[5,'5 seeds'],[6,'6 seeds']]}],
  init,turn:st=>st.t,legal,apply,status,ai,render,play,msg,botDelay:900,
  chip:(st,i)=>st.store[i]+' seeds won',stats:st=>({cols:['Seeds'],rows:[[st.store[0]],[st.store[1]]]}),
  help:'<p>Each player owns the 7 pits on their side. On your turn, pick one of your pits, take all its seeds and drop them one by one into the next pits, going anticlockwise.</p><p>When you drop the last seed, look at the next pit. If it has seeds, pick them up and keep sowing. If it is empty, you win the seeds in the pit after it, plus the pit facing that one.</p><p>Pasu: any pit that fills up to 4 seeds while you sow is won by the player whose side it is on.</p><p>When a player has no seeds to play, every player keeps the seeds on their own side. Most seeds wins.</p>',
  demo:()=>svg(init(2,{}),{canAct:false,me:0})};
})();
