const symbols=['lion','tour','lune','etoile','cle'];
function perms(a){ if(a.length<=1) return [a]; const r=[]; a.forEach((v,i)=>{ for(const p of perms(a.slice(0,i).concat(a.slice(i+1)))) r.push([v].concat(p)); }); return r; }
const P=perms(symbols);
const i=(p,s)=>p.indexOf(s);
const pool = {
 'La lune est à une extrémité.': p=> i(p,'lune')===0||i(p,'lune')===4,
 'La tour est à une extrémité.': p=> i(p,'tour')===0||i(p,'tour')===4,
 'L’étoile est juste à droite du lion.': p=> i(p,'etoile')===i(p,'lion')+1,
 'La clé touche la tour.': p=> Math.abs(i(p,'cle')-i(p,'tour'))===1,
 'Le lion ne touche pas la tour.': p=> Math.abs(i(p,'lion')-i(p,'tour'))!==1,
 'La clé ne touche pas le lion.': p=> Math.abs(i(p,'cle')-i(p,'lion'))!==1,
 'L’étoile est plus à gauche que la tour.': p=> i(p,'etoile')<i(p,'tour'),
 'La lune ne touche pas l’étoile.': p=> Math.abs(i(p,'lune')-i(p,'etoile'))!==1,
 'La clé n’est pas au centre.': p=> i(p,'cle')!==2,
};
const names=Object.keys(pool);
const target='lune lion etoile cle tour';
const results=[];
for (let mask=1; mask<(1<<names.length); mask++){
  const set=names.filter((n,k)=>mask&(1<<k));
  if (set.length>5) continue;
  if (!set.every(n=>pool[n](target.split(' ')))) continue;
  const sols=P.filter(p=>set.every(n=>pool[n](p)));
  if (sols.length!==1) continue;
  const minimal=set.every(n=>P.filter(p=>set.filter(m=>m!==n).every(m=>pool[m](p))).length>1);
  if (minimal) results.push(set);
}
results.sort((a,b)=>a.length-b.length);
for (const r of results.slice(0,12)) console.log(r.length, r.join(' | '));
