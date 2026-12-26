function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const W=7,H=7;
function solve(walls,player,boxes,goals){const key=(p,b)=>p+'|'+b.slice().sort((x,y)=>x-y).join(',');const start=key(player,boxes);const prev=new Map([[start,null]]);const q=[[player,boxes]];
 for(let i=0;i<q.length;i++){const[p,b]=q[i];if(b.every(x=>goals.includes(x))){const path=[];let k=key(p,b);while(prev.get(k)){const[pk,m]=prev.get(k);path.unshift(m);k=pk;}return path;}
  for(const[dx,dy,m]of[[1,0,'d'],[-1,0,'g'],[0,1,'b'],[0,-1,'h']]){const x=p%W+dx,y=Math.floor(p/W)+dy;if(x<0||y<0||x>=W||y>=H||walls[y*W+x])continue;const np=y*W+x;let nb=b;const bi=b.indexOf(np);
   if(bi>=0){const bx=x+dx,by=y+dy;if(bx<0||by<0||bx>=W||by>=H||walls[by*W+bx]||b.includes(by*W+bx))continue;nb=b.slice();nb[bi]=by*W+bx;}
   const k=key(np,nb);if(prev.has(k))continue;prev.set(k,[key(p,b),m+(bi>=0?'*':'')]);q.push([np,nb]);}}
 return null;}
let best=null;
for(let seed=1;seed<20000;seed++){const r=mulberry(seed);const walls=[];for(let i=0;i<W*H;i++){const x=i%W,y=Math.floor(i/W);walls.push(x===0||y===0||x===W-1||y===H-1||r()<0.18);}
 const free=[];for(let i=0;i<W*H;i++)if(!walls[i])free.push(i);if(free.length<14)continue;
 const pick=()=>free.splice(Math.floor(r()*free.length),1)[0];
 const player=pick(),boxes=[pick(),pick()],goals=[pick(),pick()];
 const sol=solve(walls,player,boxes,goals);if(!sol)continue;const pushes=sol.filter(m=>m.includes('*')).length;
 if(!best||sol.length+pushes*2>best.score){best={seed,score:sol.length+pushes*2,len:sol.length,pushes,walls:walls.map(w=>w?'#':'.').join(''),player,boxes,goals,sol:sol.join(' ')};}}
console.log(JSON.stringify(best));
const w=best.walls;for(let y=0;y<H;y++){let row='';for(let x=0;x<W;x++){const i=y*W+x;let c=w[i];if(best.goals.includes(i))c='o';if(best.boxes.includes(i))c=best.goals.includes(i)?'*':'$';if(i===best.player)c='@';row+=c;}console.log(row);}
