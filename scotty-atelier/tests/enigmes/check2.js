const maze = [
'#########',
'#S.....x#',
'######.##',
'#x.....##',
'##.######',
'#..x...x#',
'#....x..#',
'#######.#',
'#....x..#',
'#O.x....#',
'#########'];
const h = maze.length, w = maze[0].length;
console.log('rows', h, 'widths', [...new Set(maze.map(r=>r.length))]);
let s, o;
for (let y=0;y<h;y++) for (let x=0;x<w;x++){ if(maze[y][x]==='S') s=[x,y]; if(maze[y][x]==='O') o=[x,y]; }
const seen = new Set([s.join()]); const q=[[...s,0]]; let found=-1;
while(q.length){ const [x,y,d]=q.shift(); if(x===o[0]&&y===o[1]){found=d;break;}
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx,ny=y+dy; const c=maze[ny][nx]; if(c==='#'||c==='x') continue; const k=nx+','+ny; if(seen.has(k)) continue; seen.add(k); q.push([nx,ny,d+1]); } }
console.log('maze path length', found);

const symbols=['lion','tour','lune','etoile','cle'];
function perms(a){ if(a.length<=1) return [a]; const r=[]; a.forEach((v,i)=>{ for(const p of perms(a.slice(0,i).concat(a.slice(i+1)))) r.push([v].concat(p)); }); return r; }
const all = {
 c1: p=> p.indexOf('lune')===0||p.indexOf('lune')===4,
 c2: p=> p.indexOf('etoile')===p.indexOf('lion')+1,
 c3: p=> Math.abs(p.indexOf('tour')-p.indexOf('lune'))!==1,
 c4: p=> Math.abs(p.indexOf('cle')-p.indexOf('tour'))===1,
 c5: p=> p.indexOf('cle')!==0 && p.indexOf('cle')!==4,
 c6: p=> p.indexOf('lune') < p.indexOf('tour'),
 c7: p=> p.indexOf('tour')!==2,
};
const names = Object.keys(all);
// teste tous les sous-ensembles, garde ceux à solution unique et minimaux
const P = perms(symbols);
for (let mask=1; mask < (1<<names.length); mask++) {
  const set = names.filter((n,i)=> mask & (1<<i));
  const sols = P.filter(p=> set.every(n=>all[n](p)));
  if (sols.length===1) {
    const minimal = set.every(n => P.filter(p=> set.filter(m=>m!==n).every(m=>all[m](p))).length > 1);
    if (minimal) console.log(set.join(','), '=>', sols[0].join(' '));
  }
}
console.log('total perms', P.length);
console.log('full set sols', P.filter(p=> names.every(n=>all[n](p))).map(p=>p.join(' ')));
