function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
// ---------- Ronde (infiltration) ----------
const W=8,H=8;
function gcd(a,b){return b?gcd(b,a%b):a}
function guardCycle(path){const cyc=path.slice();for(let i=path.length-2;i>0;i--)cyc.push(path[i]);return cyc;}
function seen(walls,cells,t,guards){const out=new Set();for(const g of guards){const c=g[t%g.length];const n=g[(t+1)%g.length];const dx=(n%W)-(c%W),dy=Math.floor(n/W)-Math.floor(c/W);out.add(c);let x=c%W,y=Math.floor(c/W);for(let k=0;k<3;k++){x+=dx;y+=dy;if(x<0||y<0||x>=W||y>=H||walls[y*W+x])break;out.add(y*W+x);}}return out;}
function solveStealth(walls,start,exit,guards){let L=1;for(const g of guards)L=L*g.length/gcd(L,g.length);
 const key=(p,t)=>p*1000+t%L;const prev=new Map([[key(start,0),null]]);const q=[[start,0]];
 if(seen(walls,null,0,guards).has(start))return null;
 for(let i=0;i<q.length;i++){const[p,t]=q[i];const opts=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
  for(const[dx,dy]of opts){const x=p%W+dx,y=Math.floor(p/W)+dy;if(x<0||y<0||x>=W||y>=H||walls[y*W+x])continue;const np=y*W+x;
   if(seen(walls,null,t,guards).has(np))continue; // vu avant que les gardes bougent
   if(np===exit){const path=[[dx,dy]];let k=key(p,t);while(prev.get(k)){const[pk,m]=prev.get(k);path.unshift(m);k=pk;}return path;}
   if(seen(walls,null,t+1,guards).has(np))continue;
   const k=key(np,t+1);if(prev.has(k))continue;prev.set(k,[key(p,t),[dx,dy]]);q.push([np,t+1]);}}
 return null;}
function plainPath(walls,start,exit){const d=new Map([[start,0]]);const q=[start];for(let i=0;i<q.length;i++){const p=q[i];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=p%W+dx,y=Math.floor(p/W)+dy;if(x<0||y<0||x>=W||y>=H||walls[y*W+x])continue;const n=y*W+x;if(!d.has(n)){d.set(n,d.get(p)+1);q.push(n);}}}return d.get(exit);}
let best=null;
for(let seed=1;seed<6000;seed++){const r=mulberry(seed);const walls=new Array(W*H).fill(false);for(let i=0;i<W*H;i++)if(r()<0.2)walls[i]=true;
 const start=(H-1)*W, exit=W-1;walls[start]=walls[exit]=false;walls[start+1]=false;walls[start-W]=false;
 // gardes : segments droits libres de longueur 3 à 5
 const guards=[];let tries=0;
 while(guards.length<3&&tries<200){tries++;const horiz=r()<0.5;const len=3+Math.floor(r()*3);const x0=Math.floor(r()*W),y0=Math.floor(r()*H);const path=[];let ok=true;
  for(let k=0;k<len;k++){const x=horiz?x0+k:x0,y=horiz?y0:y0+k;if(x>=W||y>=H||walls[y*W+x]){ok=false;break;}path.push(y*W+x);}
  if(!ok)continue;if(path.some(c=>c===start||c===exit||Math.abs(c%W-start%W)+Math.abs(Math.floor(c/W)-Math.floor(start/W))<3))continue;
  if(guards.some(g=>g.some(c=>path.includes(c))))continue;guards.push(guardCycle(path));}
 if(guards.length<3)continue;
 const pp=plainPath(walls,start,exit);if(!pp)continue;
 const sol=solveStealth(walls,start,exit,guards);if(!sol)continue;
 const waits=sol.filter(m=>m[0]===0&&m[1]===0).length;
 const score=sol.length-pp;
 if(sol.length>=18&&sol.length<=28&&waits>=1&&waits<=5&&(!best||score>best.score))best={seed,score,len:sol.length,plain:pp,waits,walls:walls.map(w=>w?1:0).join(''),guards,sol};}
console.log(JSON.stringify(best));
