function rng(seed){ let s=seed>>>0; return ()=>{ s=(s+0x6D2B79F5)>>>0; let v=s; v=Math.imul(v^(v>>>15),v|1); v^=v+Math.imul(v^(v>>>7),v|61); return ((v^(v>>>14))>>>0)/4294967296; }; }
// ---------- Labyrinthe parfait 5 x 6 pièces -> grille 11 x 13, pièges sur les dépassements de virage ----------
function makeMaze(seed){
  const R=rng(seed), W=5, H=6, gw=2*W+1, gh=2*H+1;
  const g=Array.from({length:gh},()=>Array(gw).fill('#'));
  const seen=new Set();
  (function carve(x,y){ seen.add(x+','+y); g[2*y+1][2*x+1]='.';
    const dirs=[[1,0],[-1,0],[0,1],[0,-1]].sort(()=>R()-0.5);
    for(const [dx,dy] of dirs){ const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H||seen.has(nx+','+ny)) continue; g[2*y+1+dy][2*x+1+dx]='.'; carve(nx,ny);} })(0,0);
  const S=[1,1], O=[1,gh-2];
  // chemin
  const prev=new Map([[S+'',null]]); const q=[S];
  while(q.length){ const [x,y]=q.shift(); for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx,ny=y+dy; if(g[ny][nx]!=='.'||prev.has(nx+','+ny)) continue; prev.set(nx+','+ny,[x,y]); q.push([nx,ny]); } }
  const path=[]; let c=O; while(c){ path.unshift(c); c=prev.get(c+''); }
  const onPath=new Set(path.map(p=>p+''));
  // pièges : à chaque embranchement du bon chemin, l'entrée de la mauvaise branche devient un trou
  let traps=0;
  for(const [bx,by] of path){ for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const tx=bx+dx, ty=by+dy;
    if(g[ty][tx]==='.'&&!onPath.has(tx+','+ty)){ g[ty][tx]='x'; traps++; } } }
  g[S[1]][S[0]]='S'; g[O[1]][O[0]]='O';
  return { rows:g.map(r=>r.join('')), length:path.length, traps };
}
let best=null;
for(let seed=1;seed<400;seed++){ const m=makeMaze(seed); if(!best||Math.abs(m.traps-8)*10-m.length<Math.abs(best.traps-8)*10-best.length) best={...m,seed}; }
console.log('MAZE seed',best.seed,'path',best.length,'traps',best.traps); console.log(best.rows.map(r=>"'"+r+"',").join('\n'));


function bfs(m){ let s,o; m.forEach((r,y)=>[...r].forEach((c,x)=>{ if(c==='S') s=[x,y]; if(c==='O') o=[x,y]; }));
 const seen=new Set([s+'']); const q=[[...s,0]]; while(q.length){ const [x,y,d]=q.shift(); if(x===o[0]&&y===o[1]) return d;
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const c=m[y+dy]?.[x+dx]; if(!c||c==='#'||c==='x') continue; const k=[x+dx,y+dy]+''; if(seen.has(k)) continue; seen.add(k); q.push([x+dx,y+dy,d+1]); } } return -1; }
console.log('verified path', bfs(best.rows));
