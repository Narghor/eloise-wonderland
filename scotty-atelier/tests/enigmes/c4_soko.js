function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const W=7,H=7;const D=[[0,-1],[0,1],[-1,0],[1,0]];
function solve(walls,boxes0,goals,player0,maxStates){ // BFS on moves
 const key=(p,b)=>p+'|'+b.slice().sort((a,c)=>a-c).join(',');
 const start={p:player0,b:boxes0};const seen=new Map([[key(player0,boxes0),0]]);const q=[start];
 for(let i=0;i<q.length;i++){const s=q[i];const d0=seen.get(key(s.p,s.b));if(s.b.every(x=>goals.includes(x)))return {moves:d0,states:seen.size};
  if(seen.size>maxStates)return null;
  for(const d of D){const x=s.p%W+d[0],y=Math.floor(s.p/W)+d[1];if(x<0||y<0||x>=W||y>=H)continue;const c=y*W+x;if(walls[c])continue;let b=s.b;const bi=b.indexOf(c);
   if(bi>=0){const x2=x+d[0],y2=y+d[1];if(x2<0||y2<0||x2>=W||y2>=H)continue;const c2=y2*W+x2;if(walls[c2]||b.includes(c2))continue;b=b.slice();b[bi]=c2;}
   const k=key(c,b);if(seen.has(k))continue;seen.set(k,d0+1);q.push({p:c,b});}}
 return {moves:-1,states:seen.size};}
// génération par tirage + résolution, on garde le plus long
let best=null;
for(let seed=1;seed<5000;seed++){const r=mulberry(seed);const walls=[];for(let i=0;i<W*H;i++)walls.push(r()<0.22);
 const free=[];for(let i=0;i<W*H;i++)if(!walls[i])free.push(i);
 if(free.length<20)continue;
 for(let i=free.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[free[i],free[j]]=[free[j],free[i]];}
 const goals=free.slice(0,3),boxes=free.slice(3,6),player=free[6];
 // pas de pot dans un coin mort
 const corner=c=>{const x=c%W,y=Math.floor(c/W);const wall=(xx,yy)=>xx<0||yy<0||xx>=W||yy>=H||walls[yy*W+xx];return (wall(x-1,y)||wall(x+1,y))&&(wall(x,y-1)||wall(x,y+1));};
 if(boxes.some(b=>corner(b)&&!goals.includes(b)))continue;
 const res=solve(walls,boxes,goals,player,300000);if(!res||res.moves<0)continue;
 if(res.moves>=34&&res.moves<=52&&(!best||res.states>best.states)){best={seed,moves:res.moves,states:res.states,walls,goals,boxes,player};}}
const b=best;let g='';for(let y=0;y<H;y++){let row='';for(let x=0;x<W;x++){const c=y*W+x;row+=b.walls[c]?'#':c===b.player?'S':b.boxes.includes(c)&&b.goals.includes(c)?'*':b.boxes.includes(c)?'P':b.goals.includes(c)?'o':'.';}g+=row+'\n';}
console.log(b.seed,b.moves,b.states);console.log(g);
