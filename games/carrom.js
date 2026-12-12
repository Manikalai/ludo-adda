/* Carrom for Ludo Pasanga. Board is the unit square; player 0 shoots from the bottom line and owns white, player 1 from the top and owns black. */
(function(){
const RC=.03,RS=.038,PR=.045,PC=[[.045,.045],[.955,.045],[.045,.955],[.955,.955]];
const BASE=[.845,.155],XMIN=.21,XMAX=.79,DT=1/240,ACC=1.0,E_WALL=.72,E_BALL=.9,VMAX=3.4,MS=1.7,MAXSTEP=240*14;
const KIND=['w','b'];
function startCoins(){const c=[{x:.5,y:.5,k:'q'}];const d1=2*RC+.002,d2=2*d1;
  for(let i=0;i<6;i++){const a=i*Math.PI/3;c.push({x:+(.5+Math.cos(a)*d1).toFixed(5),y:+(.5+Math.sin(a)*d1).toFixed(5),k:i%2?'b':'w'})}
  for(let i=0;i<12;i++){const a=i*Math.PI/6+Math.PI/12*0;const r=i%2?d2*Math.cos(Math.PI/6):d2;c.push({x:+(.5+Math.cos(a)*r).toFixed(5),y:+(.5+Math.sin(a)*r).toFixed(5),k:i%2?'w':'b'})}
  return c}
function init(){return{c:startCoins(),won:[0,0],t:0,queen:'board',plies:0,note:'',last:null}}
/* the physics: only + - * / and sqrt so every phone gets exactly the same result */
function simulate(coins,sx,sy,vx,vy,rec){
  const B=coins.map(c=>({x:c.x,y:c.y,vx:0,vy:0,r:RC,m:1,k:c.k,on:true}));B.push({x:sx,y:sy,vx,vy,r:RS,m:MS,k:'s',on:true});
  const pocketed=[],frames=rec?[]:null,sounds=rec?[]:null;let step=0;
  for(;step<MAXSTEP;step++){let moving=false;
    for(const b of B){if(!b.on||(b.vx===0&&b.vy===0))continue;moving=true;b.x+=b.vx*DT;b.y+=b.vy*DT;
      const sp=Math.sqrt(b.vx*b.vx+b.vy*b.vy),ns=sp-ACC*DT;if(ns<=0.002){b.vx=0;b.vy=0}else{b.vx*=ns/sp;b.vy*=ns/sp}
      for(const[px,py]of PC){const dx=b.x-px,dy=b.y-py;if(dx*dx+dy*dy<PR*PR){b.on=false;pocketed.push(b.k);if(rec)sounds.push([step,'pocket']);break}}
      if(!b.on)continue;
      let hit=0;if(b.x<b.r){b.x=b.r;b.vx=-b.vx*E_WALL;hit=Math.abs(b.vx)}else if(b.x>1-b.r){b.x=1-b.r;b.vx=-b.vx*E_WALL;hit=Math.abs(b.vx)}
      if(b.y<b.r){b.y=b.r;b.vy=-b.vy*E_WALL;hit=Math.abs(b.vy)}else if(b.y>1-b.r){b.y=1-b.r;b.vy=-b.vy*E_WALL;hit=Math.abs(b.vy)}
      if(rec&&hit>.15)sounds.push([step,'wall',hit])}
    for(let i=0;i<B.length;i++){const a=B[i];if(!a.on)continue;for(let j=i+1;j<B.length;j++){const b=B[j];if(!b.on)continue;
      const dx=b.x-a.x,dy=b.y-a.y,R=a.r+b.r;if(dx>=R||dx<=-R||dy>=R||dy<=-R)continue;const d2=dx*dx+dy*dy;if(d2>=R*R||d2===0)continue;
      const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny,ov=R-d,ia=1/a.m,ib=1/b.m;
      a.x-=nx*ov*ia/(ia+ib);a.y-=ny*ov*ia/(ia+ib);b.x+=nx*ov*ib/(ia+ib);b.y+=ny*ov*ib/(ia+ib);
      if(rv<0){const J=-(1+E_BALL)*rv/(ia+ib);a.vx-=J*ia*nx;a.vy-=J*ia*ny;b.vx+=J*ib*nx;b.vy+=J*ib*ny;moving=true;if(rec&&-rv>.1)sounds.push([step,'click',-rv])}}}
    if(rec&&step%4===0)frames.push(B.map(b=>b.on?[b.x,b.y]:null));
    if(!moving)break}
  if(rec)frames.push(B.map(b=>b.on?[b.x,b.y]:null));
  const left=B.filter(b=>b.on&&b.k!=='s').map(b=>({x:+b.x.toFixed(5),y:+b.y.toFixed(5),k:b.k}));
  return{left,pocketed,frames,sounds,kinds:B.map(b=>b.k)}}
function placeX(st,p,x){x=Math.min(XMAX,Math.max(XMIN,+x||.5));const y=BASE[p];const free=x=>st.c.every(c=>(c.x-x)**2+(c.y-y)**2>=(RC+RS+.002)**2);
  if(free(x))return x;for(let d=.005;d<.6;d+=.005){if(x+d<=XMAX&&free(x+d))return x+d;if(x-d>=XMIN&&free(x-d))return x-d}return x}
function freeSpot(coins){const ok=(x,y)=>coins.every(c=>(c.x-x)**2+(c.y-y)**2>=(2*RC+.002)**2);if(ok(.5,.5))return[.5,.5];
  for(let r=.02;r<.4;r+=.02)for(let a=0;a<12;a++){const x=.5+r*Math.cos(a*Math.PI/6),y=.5+r*Math.sin(a*Math.PI/6);if(ok(x,y))return[+x.toFixed(5),+y.toFixed(5)]}return[.5,.5]}
function legal(st){return[{shot:true}]}
function shotOf(st,m){const p=st.t,x=placeX(st,p,m.x);let dx=+m.dx||0,dy=+m.dy||0;const l=Math.sqrt(dx*dx+dy*dy);if(!(l>0))return null;const pw=Math.min(1,Math.max(.03,+m.p||0));return{x,y:BASE[p],vx:dx/l*VMAX*pw,vy:dy/l*VMAX*pw}}
function resolve(st,res){const p=st.t,o=1-p,me=KIND[p],th=KIND[o];const s={c:res.left.slice(),won:st.won.slice(),t:p,queen:st.queen,plies:st.plies+1,note:'',last:null};
  const own=res.pocketed.filter(k=>k===me).length,their=res.pocketed.filter(k=>k===th).length,q=res.pocketed.includes('q'),foul=res.pocketed.includes('s');
  s.won[p]+=own;s.won[o]+=their;const notes=[];let again=false;
  const putBack=k=>{const[x,y]=freeSpot(s.c);s.c.push({x,y,k})};
  if(foul){notes.push('Foul! The striker went in.');if(s.won[p]>0){s.won[p]--;putBack(me)}if(q){putBack('q');s.queen='board'}else if(s.queen==='pending'+p){putBack('q');s.queen='board'}}
  else{
    if(s.queen==='pending'+p){if(own>0){s.queen='p'+p;notes.push('Queen covered! 👑')}else{putBack('q');s.queen='board';notes.push('Queen not covered, back to the centre.')}}
    if(q){if(own>0){s.queen='p'+p;notes.push('Queen and cover in one shot! 👑')}else{s.queen='pending'+p;notes.push('Queen in! Pocket one of yours next shot to cover it.');again=true}}
    if(own>0)again=true}
  /* you cannot finish while the queen is still out */
  for(const pl of[p,o]){if(s.won[pl]>=9&&(s.queen==='board'||s.queen==='pending'+(1-pl))){s.won[pl]--;putBack(KIND[pl]);if(pl===p){notes.push('Pocket the queen before your last coin.');again=false}}}
  if(s.queen==='pending'+p&&!again){putBack('q');s.queen='board'}
  s.t=again?p:o;s.note=notes.join(' ');return{st:s,ev:{own,their,q,foul,pocketed:res.pocketed}}}
function apply(st,m){if(!m||!m.shot)return null;const sh=shotOf(st,m);if(!sh)return null;const res=simulate(st.c,sh.x,sh.y,sh.vx,sh.vy,false);const r=resolve(st,res);r.ev.x=sh.x;return r}
function status(st){for(const p of[0,1])if(st.won[p]>=9&&String(st.queen).startsWith('p')&&!String(st.queen).startsWith('pending'))return{done:true,winner:p};if(st.plies>400)return{done:true,draw:true};return{done:false}}
/* computer: aim ghost-ball shots at pockets, test the best few in the simulator */
function ai(st,level){const p=st.t,me=KIND[p],y=BASE[p];const cands=[];
  const targets=st.c.filter(c=>c.k===me||c.k==='q');
  for(const c of targets)for(const[px,py]of PC){let tx=px-c.x,ty=py-c.y;const tl=Math.sqrt(tx*tx+ty*ty);tx/=tl;ty/=tl;const gx=c.x-tx*(RC+RS),gy=c.y-ty*(RC+RS);
    for(let x=XMIN;x<=XMAX+1e-9;x+=.058){let dx=gx-x,dy=gy-y;const dl=Math.sqrt(dx*dx+dy*dy);if(dl<.02)continue;dx/=dl;dy/=dl;const cut=dx*tx+dy*ty;if(cut<.35)continue;
      cands.push({x,dx,dy,score:cut*2-dl-tl+(c.k==='q'?.3:0),dist:dl+tl/cut})}}
  cands.sort((a,b)=>b.score-a.score);const n=level===1?5:22;let best=null,bv=-1e9;
  const pick=cands.slice(0,n);if(!pick.length){const c=targets[0]||st.c[0];pick.push({x:.5,dx:c.x-.5,dy:c.y-y,dist:.8})}
  for(const c of pick)for(const pw of level===1?[.55]:[.4,.6,.85]){let dx=c.dx,dy=c.dy;
    const m={shot:true,x:c.x,dx,dy,p:Math.min(1,pw*(.5+c.dist*.6))};const r=apply(st,m);if(!r)continue;
    const v=r.ev.own*10-r.ev.their*7-(r.ev.foul?15:0)+(r.ev.q?4:0)+(r.st.queen==='p'+p&&st.queen!=='p'+p?8:0)+Math.random();if(v>bv){bv=v;best=m}}
  /* a human-like shaky hand */
  if(best){const a=(Math.random()-.5)*(level===1?.1:.035);best={shot:true,x:best.x,dx:best.dx-best.dy*a,dy:best.dy+best.dx*a,p:Math.min(1,best.p*(.92+Math.random()*.16))}}
  return best}
/* drawing on a canvas; player 1 sees the board turned round */
const COLK={w:'#f3ead2',b:'#26262e',q:'#d62839',s:'#3a86ff'};
let S={x:.5,ref:null,aim:null};
function geo(el){const w=el.clientWidth||300;return{w,pad:w*.06,inner:w*.88}}
function draw(cv,st,ui,frame,kinds,aim){const ctx=cv.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1),W=cv.clientWidth;if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(W*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);const pad=W*.06,s=W-2*pad,flip=ui.me===1;const P=(x,y)=>flip?[pad+(1-x)*s,pad+(1-y)*s]:[pad+x*s,pad+y*s];
  ctx.fillStyle='#4a2c14';ctx.fillRect(0,0,W,W);ctx.fillStyle='#6b3f1d';ctx.fillRect(pad*.35,pad*.35,W-pad*.7,W-pad*.7);
  const gr=ctx.createRadialGradient(W/2,W/2,s*.1,W/2,W/2,s*.75);gr.addColorStop(0,'#f6deac');gr.addColorStop(1,'#e2bd7f');ctx.fillStyle=gr;ctx.fillRect(pad,pad,s,s);
  ctx.strokeStyle='#7a3b1a';ctx.lineWidth=Math.max(1,s*.004);
  for(const by of BASE){const[a,b]=P(XMIN,by),[c,d]=P(XMAX,by);ctx.beginPath();ctx.moveTo(a,b-s*.022);ctx.lineTo(c,d-s*.022);ctx.moveTo(a,b+s*.022);ctx.lineTo(c,d+s*.022);ctx.stroke();
    for(const ex of[XMIN,XMAX]){const[u,v]=P(ex,by);ctx.beginPath();ctx.arc(u,v,s*.022,0,7);ctx.fillStyle='#b8432a';ctx.fill()}}
  for(const bx of BASE){const[a,b]=P(bx,XMIN),[c,d]=P(bx,XMAX);ctx.beginPath();ctx.moveTo(a-s*.022,b);ctx.lineTo(c-s*.022,d);ctx.moveTo(a+s*.022,b);ctx.lineTo(c+s*.022,d);ctx.stroke()}
  ctx.beginPath();ctx.arc(W/2,W/2,s*.12,0,7);ctx.stroke();ctx.beginPath();ctx.arc(W/2,W/2,s*.02,0,7);ctx.fillStyle='#b8432a';ctx.fill();
  for(const[px,py]of PC){const[u,v]=P(px,py);ctx.beginPath();ctx.arc(u,v,PR*s*.95,0,7);ctx.fillStyle='#1b0f07';ctx.fill()}
  const disc=(x,y,r,k,glow)=>{const[u,v]=P(x,y);const R=r*s;ctx.beginPath();ctx.arc(u+R*.12,v+R*.15,R,0,7);ctx.fillStyle='rgba(0,0,0,.3)';ctx.fill();
    ctx.beginPath();ctx.arc(u,v,R,0,7);ctx.fillStyle=COLK[k];ctx.fill();ctx.lineWidth=R*.12;ctx.strokeStyle=k==='w'?'#b9a878':k==='b'?'#000':k==='q'?'#7a0f1c':'#1d4ed8';ctx.stroke();
    ctx.beginPath();ctx.arc(u,v,R*.55,0,7);ctx.strokeStyle=k==='b'?'rgba(255,255,255,.2)':'rgba(0,0,0,.15)';ctx.stroke();if(glow){ctx.beginPath();ctx.arc(u,v,R*1.35,0,7);ctx.strokeStyle='#ffd84d';ctx.lineWidth=R*.18;ctx.stroke()}};
  if(frame){frame.forEach((f,i)=>{if(f)disc(f[0],f[1],kinds[i]==='s'?RS:RC,kinds[i])})}
  else{st.c.forEach(c=>disc(c.x,c.y,RC,c.k));
    if(aim!==false){const sx=placeX(st,st.t,S.x),sy=BASE[st.t];
      if(aim){const[u,v]=P(sx,sy),L=s*(.12+aim.p*.5),dir=flip?[-aim.dx,-aim.dy]:[aim.dx,aim.dy];ctx.setLineDash([s*.012,s*.012]);ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=s*.006;ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+dir[0]*s*1.2,v+dir[1]*s*1.2);ctx.stroke();ctx.setLineDash([]);
        ctx.strokeStyle=aim.p>.75?'#e63946':aim.p>.4?'#ffd84d':'#23a455';ctx.lineWidth=s*.016;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u-dir[0]*L,v-dir[1]*L);ctx.stroke()}
      disc(sx,sy,RS,'s',ui.canAct&&!aim)}}}
function render(el,st,ui){
  if(S.ref!==st){S={x:S.ref&&S.ref.t===st.t?S.x:.5,ref:st,aim:null}}
  el.innerHTML='<canvas style="width:100%;height:100%;display:block;touch-action:none;border-radius:10px"></canvas>';const cv=el.firstChild;
  const redraw=()=>draw(cv,st,ui,null,null,S.aim);requestAnimationFrame(redraw);redraw();
  const c=ui.ctl;c.innerHTML=ui.canAct?'<label style="display:flex;align-items:center;gap:10px;width:min(92vw,420px);font-weight:800">Striker<input type="range" min="0" max="1000" value="'+Math.round((S.x-XMIN)/(XMAX-XMIN)*1000)+'" style="flex:1;accent-color:#3a86ff;height:30px"></label>':'';
  const rg=c.querySelector('input');if(rg){const flip=ui.me===1;rg.oninput=()=>{let f=rg.value/1000;if(flip)f=1-f;S.x=XMIN+f*(XMAX-XMIN);redraw()};if(flip)rg.value=1000-rg.value}
  let start=null;const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left),(e.clientY-r.top),r.width]};
  cv.onpointerdown=e=>{if(!ui.canAct)return;cv.setPointerCapture(e.pointerId);start=pt(e);S.aim=null};
  cv.onpointermove=e=>{if(!start)return;const[a,b,w]=pt(e);let dx=start[0]-a,dy=start[1]-b;const l=Math.sqrt(dx*dx+dy*dy);if(l<w*.03){S.aim=null;redraw();return}
    if(ui.me===1){dx=-dx;dy=-dy}S.aim={dx:dx/l,dy:dy/l,p:Math.min(1,l/(w*.42))};redraw()};
  cv.onpointerup=e=>{if(!start)return;start=null;const a=S.aim;S.aim=null;if(!a){redraw();return}ui.onMove({shot:true,x:+placeX(st,st.t,S.x).toFixed(4),dx:+a.dx.toFixed(5),dy:+a.dy.toFixed(5),p:+a.p.toFixed(3)})};
  cv.onpointercancel=()=>{start=null;S.aim=null;redraw()}}
async function play(el,prev,m,ev,ui){const cv=el.querySelector('canvas')||(el.innerHTML='<canvas style="width:100%;height:100%;display:block;border-radius:10px"></canvas>',el.firstChild);ui.ctl.innerHTML='';
  const sh=shotOf(prev,m);if(!sh)return;const res=simulate(prev.c,sh.x,sh.y,sh.vx,sh.vy,true);ui.tone(180,.08,{type:'square',vol:.12});
  let si=0;const t0=performance.now();
  for(let f=0;f<res.frames.length;f++){draw(cv,prev,ui,res.frames[f],res.kinds);const stepNow=f*4;
    let n=0;while(si<res.sounds.length&&res.sounds[si][0]<=stepNow){const s=res.sounds[si++];if(n++>2)continue;if(s[1]==='pocket'){ui.tone(140,.25,{to:60,type:'sine',vol:.25})}else if(s[1]==='click')ui.tone(1400+Math.random()*400,.03,{type:'triangle',vol:Math.min(.18,s[2]*.08)});else ui.noise(.04,{freq:300,vol:Math.min(.2,s[2]*.06)})}
    const want=t0+f*1000/60,now=performance.now();if(want>now)await ui.sleep(want-now);else if(f%3===0)await ui.sleep(0)}
  if(ev.foul)ui.tone(200,.4,{to:90,type:'sawtooth',vol:.12});else if(ev.own)[659,784].forEach((f,k)=>ui.tone(f,.12,{at:k*.08,type:'triangle',vol:.1}));
  await ui.sleep(250)}
function msg(st,ui){const n=st.note?st.note+' ':'';if(!ui.canAct)return n;return n+'Slide to place the striker. Drag back on the board to aim and set power, then let go.'}
window.LPG.carrom={name:'Carrom',tagline:'Flick the striker and pocket all your coins, plus the queen.',players:[2,2],colors:['#f3ead2','#26262e'],pnames:['White','Black'],ctlH:56,botDelay:900,
  init,turn:st=>st.t,legal,apply,status,ai,render,play,msg,
  chip:(st,i)=>st.won[i]+'/9'+(st.queen==='p'+i?' · 👑':''),stats:st=>({cols:['Coins','Queen'],rows:[0,1].map(i=>[st.won[i]+'/9',st.queen==='p'+i?'👑':'-'])}),
  help:'<p>White shoots first from the bottom line, Black from the top. Use the slider to place your striker, then drag back on the board like a catapult: the direction aims, the length sets the power. Let go to shoot.</p><p>Pocket a coin of your colour and you shoot again. Pocketing the striker is a foul: you lose your turn and one of your coins comes back.</p><p>The red queen can be pocketed any time, but you must cover it by pocketing one of your own coins in the same shot or the next one, or it goes back to the centre.</p><p>Win by pocketing all 9 of your coins after the queen is covered.</p>',
  demo:()=>{const st=init();const pts=st.c.map(c=>`<circle cx="${c.x*100}" cy="${c.y*100}" r="${RC*100}" fill="${COLK[c.k]}" stroke="#000" stroke-width=".4"/>`).join('');
    return`<svg viewBox="-6 -6 112 112"><rect x="-6" y="-6" width="112" height="112" fill="#4a2c14" rx="4"/><rect width="100" height="100" fill="#ecc98d"/>${PC.map(([x,y])=>`<circle cx="${x*100}" cy="${y*100}" r="${PR*95}" fill="#1b0f07"/>`).join('')}<circle cx="50" cy="50" r="12" fill="none" stroke="#7a3b1a" stroke-width=".5"/>${pts}<circle cx="50" cy="${BASE[0]*100}" r="${RS*100}" fill="#3a86ff" stroke="#1d4ed8"/></svg>`}};
})();
