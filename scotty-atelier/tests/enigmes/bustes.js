function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const N=5, BOOKS=5;
const ri=(r,a,b)=>a+Math.floor(r()*(b-a+1));
function atom(r,self){const t=ri(r,0,5);let x=ri(r,0,N-1);while(x===self)x=ri(r,0,N-1);let y=ri(r,0,N-1);while(y===self||y===x)y=ri(r,0,N-1);
 switch(t){case 0:return{kind:'liar',x};case 1:return{kind:'honest',x};case 2:return{kind:'key',b:ri(r,0,BOOKS-1)};case 3:return{kind:'notkey',b:ri(r,0,BOOKS-1)};case 4:return{kind:'same',x,y};default:return{kind:'count',k:ri(r,1,3)};}}
function evalAtom(a,w){switch(a.kind){case'liar':return!w.honest[a.x];case'honest':return w.honest[a.x];case'key':return w.key===a.b;case'notkey':return w.key!==a.b;case'same':return w.honest[a.x]===w.honest[a.y];case'count':return w.honest.filter(h=>!h).length===a.k;}}
function statement(r,self){const p=r();if(p<0.55)return{op:'one',a:[atom(r,self)]};return{op:p<0.8?'or':'and',a:[atom(r,self),atom(r,self)]};}
function evalSt(s,w){const v=s.a.map(a=>evalAtom(a,w));return s.op==='one'?v[0]:s.op==='or'?v[0]||v[1]:v[0]&&v[1];}
function worlds(sts){const out=[];for(let m=0;m<32;m++){const honest=[];for(let i=0;i<N;i++)honest.push(Boolean(m>>i&1));for(let key=0;key<BOOKS;key++){const w={honest,key};if(sts.every((s,i)=>evalSt(s,w)===honest[i]))out.push(w);}}return out;}
function gen(r){let tries=0;while(true){tries++;const sts=[];for(let i=0;i<N;i++)sts.push(statement(r,i));const ws=worlds(sts);if(ws.length===1){// exiger qu'aucune affirmation directe ne donne la clé seule: au moins 2 menteurs
 const liars=ws[0].honest.filter(h=>!h).length;if(liars>=1&&liars<=3)return{sts,w:ws[0],tries};}}}
const r=mulberry(12345);let total=0;for(let k=0;k<200;k++){const g=gen(r);total+=g.tries;}console.log('essais moyens',total/200);
const g=gen(mulberry(99));console.log(JSON.stringify(g.sts),g.w);
