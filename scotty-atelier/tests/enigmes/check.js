// Vérifie le labyrinthe (chemin S -> O sans pièges) et l'unicité des blasons
const maze = [
'#########',
'#S...x..#',
'#.####..#',
'#....#.##',
'####.#..#',
'#x...##.#',
'#.##....#',
'#..#x##.#',
'##.#..#.#',
'#O...x..#',
'#########'];
const h = maze.length, w = maze[0].length;
let s, o;
for (let y=0;y<h;y++) for (let x=0;x<w;x++){ if(maze[y][x]==='S') s=[x,y]; if(maze[y][x]==='O') o=[x,y]; }
const seen = new Set([s.join()]); const q=[[...s,0]];
let found=-1;
while(q.length){ const [x,y,d]=q.shift(); if(x===o[0]&&y===o[1]){found=d;break;}
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx,ny=y+dy; const c=maze[ny][nx]; if(c==='#'||c==='x') continue; const k=nx+','+ny; if(seen.has(k)) continue; seen.add(k); q.push([nx,ny,d+1]); } }
console.log('maze path length', found);

const symbols=['lion','tour','lune','etoile','cle'];
function perms(a){ if(a.length<=1) return [a]; const r=[]; a.forEach((v,i)=>{ for(const p of perms(a.slice(0,i).concat(a.slice(i+1)))) r.push([v].concat(p)); }); return r; }
const clues=[
 p=> p.indexOf('lune')===0||p.indexOf('lune')===4,
 p=> p.indexOf('etoile')===p.indexOf('lion')+1,
 p=> Math.abs(p.indexOf('tour')-p.indexOf('lune'))!==1,
 p=> Math.abs(p.indexOf('cle')-p.indexOf('tour'))===1,
 p=> p.indexOf('tour')!==2,
];
const sols=perms(symbols).filter(p=>clues.every(c=>c(p)));
console.log(sols.length, sols.map(s=>s.join(' ')));
