// 1) Labyrinthe plus serré : chemin S -> O sans pièges
const maze = [
'###########',
'#S...x....#',
'#.###.###.#',
'#...#.#x..#',
'###.#.#.###',
'#x....#...#',
'#.#####x#.#',
'#.....#...#',
'#####.#.#x#',
'#x....#.#.#',
'#.#####.#.#',
'#...x...#.#',
'#O#######.#',
'###########'];
function bfs(m){ let s,o; m.forEach((r,y)=>[...r].forEach((c,x)=>{ if(c==='S') s=[x,y]; if(c==='O') o=[x,y]; }));
 const seen=new Set([s+'']); const q=[[...s,0]]; while(q.length){ const [x,y,d]=q.shift(); if(x===o[0]&&y===o[1]) return d;
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const c=m[y+dy]?.[x+dx]; if(!c||c==='#'||c==='x') continue; const k=[x+dx,y+dy]+''; if(seen.has(k)) continue; seen.add(k); q.push([x+dx,y+dy,d+1]); } } return -1; }
console.log('maze', maze.length, 'x', maze[0].length, 'widths ok', maze.every(r=>r.length===11), 'path', bfs(maze));
