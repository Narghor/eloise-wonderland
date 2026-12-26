function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const W=6,H=6,D=[[0,-1],[0,1],[-1,0],[1,0]];
function target(pads,cur,d){let x=cur%W,y=Math.floor(cur/W);while(true){x+=d[0];y+=d[1];if(x<0||y<0||x>=W||y>=H)return -1;const c=y*W+x;if(pads.has(c))return c;}}
function countSolutions(padsArr,start,limit){let count=0;let first=null;const pads=new Set(padsArr);
 function dfs(cur,path){if(count>limit)return;if(pads.size===1){count++;if(!first)first=path.slice();return;}
  pads.delete(cur);for(let di=0;di<4;di++){const t=target(pads,cur,D[di]);if(t<0)continue;path.push(di);dfs(t,path);path.pop();}pads.add(cur);}
 dfs(start,[]);return {count,first};}
let best=[];
for(let seed=1;seed<60000;seed++){const r=mulberry(seed);const n=13+Math.floor(r()*3);const cells=[];for(let i=0;i<W*H;i++)cells.push(i);for(let i=cells.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}
 const pads=cells.slice(0,n);const start=pads[0];const res=countSolutions(pads,start,1);
 if(res.count===1){best.push({seed,n,pads,start,first:res.first});if(best.length>=6)break;}}
for(const b of best){let g='';for(let y=0;y<H;y++){let row='';for(let x=0;x<W;x++){const c=y*W+x;row+=c===b.start?'S':b.pads.includes(c)?'o':'.';}g+=row+'\n';}console.log(b.seed,b.n,b.first.map(d=>'HBGD'[d]).join(''));console.log(g);}
