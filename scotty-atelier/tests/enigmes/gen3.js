function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
// ---- tri des livres
const CAP=4;
function solved(st){return st.every(s=>s.length===0||(s.length===CAP&&s.split('').every(c=>c===s[0])));}
function moves(st){const out=[];for(let i=0;i<st.length;i++){if(!st[i])continue;const c=st[i][st[i].length-1];for(let j=0;j<st.length;j++){if(i===j)continue;if(st[j].length>=CAP)continue;if(st[j].length&&st[j][st[j].length-1]!==c)continue;if(!st[j].length&&new Set(st[i]).size===1)continue;const n=st.slice();n[i]=st[i].slice(0,-1);n[j]=st[j]+c;out.push(n);}}return out;}
function bfs(st){const key=s=>s.join('|');const seen=new Map([[key(st),0]]);const q=[st];for(let k=0;k<q.length;k++){const s=q[k];const d=seen.get(key(s));if(solved(s))return d;for(const n of moves(s)){const kk=key(n);if(!seen.has(kk)){seen.set(kk,d+1);q.push(n);}}}return -1;}
let best=null;
for(let seed=1;seed<400;seed++){const r=mulberry(seed);const books=[];for(const c of 'RVBJ')for(let i=0;i<4;i++)books.push(c);for(let i=books.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[books[i],books[j]]=[books[j],books[i]];}
 const st=[books.slice(0,4).join(''),books.slice(4,8).join(''),books.slice(8,12).join(''),books.slice(12,16).join(''),'',''];const d=bfs(st);if(!best||d>best.d)best={seed,st,d};}
console.log('tri le plus long',best);
// avec seulement 1 étagère vide ?
{const st=best.st.slice(0,5);console.log('avec une seule vide',bfs(st));}
// ---- mémoire : erreurs avec mémoire parfaite
function memSim(r,n){const cards=[];for(let i=0;i<n;i++)cards.push(i,i);for(let i=cards.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
 const known=new Map();const done=new Set();let errors=0;let next=0;const unknown=()=>{while(next<cards.length&&(known.has(next)||done.has(next)))next++;return next;};
 const seenIdx=new Set();
 while(done.size<cards.length){ // paire connue ?
  let pair=null;const byVal={};for(const i of seenIdx){if(done.has(i))continue;(byVal[cards[i]]=byVal[cards[i]]||[]).push(i);}for(const v in byVal)if(byVal[v].length===2)pair=byVal[v];
  if(pair){done.add(pair[0]);done.add(pair[1]);continue;}
  let a=0;while(seenIdx.has(a)||done.has(a))a++;seenIdx.add(a);
  const partner=[...seenIdx].find(i=>i!==a&&!done.has(i)&&cards[i]===cards[a]);
  if(partner!==undefined){done.add(a);done.add(partner);continue;}
  let b=0;while(seenIdx.has(b)||done.has(b))b++;seenIdx.add(b);
  if(cards[b]===cards[a]){done.add(a);done.add(b);continue;}
  errors++;}
 return errors;}
{const r=mulberry(7);const hist={};for(let k=0;k<20000;k++){const e=memSim(r,8);hist[e]=(hist[e]||0)+1;}console.log('mémoire 8 paires erreurs',hist);}
{const r=mulberry(7);const hist={};for(let k=0;k<20000;k++){const e=memSim(r,10);hist[e]=(hist[e]||0)+1;}console.log('mémoire 10 paires erreurs',hist);}
