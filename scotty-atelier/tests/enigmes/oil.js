// Niveau « huile renversée » : on glisse jusqu'à un obstacle ; un tonneau poussé glisse aussi.
function rng(seed){ let s=seed>>>0; return ()=>{ s=(s+0x6D2B79F5)>>>0; let v=s; v=Math.imul(v^(v>>>15),v|1); v^=v+Math.imul(v^(v>>>7),v|61); return ((v^(v>>>14))>>>0)/4294967296; }; }
const DIRS=[[0,-1],[0,1],[-1,0],[1,0]];
function move(W,H,rocks,state,d){
  let [p,...barrels]=state; const [dx,dy]=DIRS[d];
  const free=(x,y,bs)=>x>=0&&y>=0&&x<W&&y<H&&!rocks[y*W+x]&&!bs.includes(y*W+x);
  let x=p%W, y=Math.floor(p/W);
  while(true){
    const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H||rocks[ny*W+nx]) break;
    const bi=barrels.indexOf(ny*W+nx);
    if(bi>=0){ let bx=nx,by=ny; const others=barrels.filter((_,i)=>i!==bi);
      while(free(bx+dx,by+dy,others)&&!(bx+dx===x&&by+dy===y)){ bx+=dx; by+=dy; }
      if(bx!==nx||by!==ny){ barrels=barrels.slice(); barrels[bi]=by*W+bx; }
      break; }
    x=nx; y=ny;
  }
  return [y*W+x,...barrels];
}
const key=s=>s[0]+'|'+s.slice(1).sort((a,b)=>a-b).join(',');
function solve(W,H,rocks,start,goal,pushable){
  const seen=new Map([[key(start),0]]); const q=[start];
  for(let i=0;i<q.length;i++){ const s=q[i]; const d0=seen.get(key(s)); if(s[0]===goal) return d0;
    for(let d=0;d<4;d++){ let n;
      if(pushable) n=move(W,H,rocks,s,d); else { const r=rocks.slice(); s.slice(1).forEach(b=>r[b]=true); n=[move(W,H,r,[s[0]],d)[0],...s.slice(1)]; }
      const k=key(n); if(!seen.has(k)){ seen.set(k,d0+1); q.push(n);} } }
  return -1;
}
const W=7,H=7; let found=[];
for(let seed=1;seed<6000&&found.length<5;seed++){
  const R=rng(seed); const rocks=Array.from({length:W*H},()=>R()<0.16);
  const freeCells=[...Array(W*H).keys()].filter(c=>!rocks[c]); if(freeCells.length<10) continue;
  const pick=()=>freeCells.splice(Math.floor(R()*freeCells.length),1)[0];
  const start=pick(), goal=pick(), b1=pick(), b2=pick();
  const m=solve(W,H,rocks,[start,b1,b2],goal,true); if(m<9||m>13) continue;
  const fixed=solve(W,H,rocks,[start,b1,b2],goal,false); if(fixed!==-1) continue;
  found.push({seed,m,start,goal,b1,b2,rocks});
}
for(const f of found){ const rows=[]; for(let y=0;y<H;y++){ let r=''; for(let x=0;x<W;x++){ const c=y*W+x; r+= c===f.start?'S':c===f.goal?'O':(c===f.b1||c===f.b2)?'B':f.rocks[c]?'#':'.'; } rows.push(r);} console.log('seed',f.seed,'min moves',f.m); console.log(rows.map(r=>"'"+r+"',").join('\n')); }
