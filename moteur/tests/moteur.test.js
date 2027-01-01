import test from'node:test';import assert from'node:assert/strict';
import{creerMoteur,VERSION}from'../moteur.js';import{hasardDe}from'../arbitre.js';
const partie=(n,o={})=>({v:1,ph:'lobby',rd:0,stake:3,tm:false,jack:false,free:false,...o,pl:[...Array(n)].map((_,i)=>({id:'j'+i,n:'J'+i,net:0}))});
const cercle=(M,o)=>{const g=partie(2,o);M.E.start(g);M.E.ring(g);return g};
const fin=(g,x,z,hit,sorties=0)=>({x,z,hit,m:[],o:g.o.map((b,i)=>i<sorties?[6,0]:[b[0],b[1]])});

test('le plus près de la ligne commence, celui qui la dépasse passe dernier',()=>{const M=creerMoteur(hasardDe(1)),g=partie(3);M.E.start(g);
 const z={0:-5,1:-9.5,2:-8.9};while(g.ph==='line'){const c=M.E.cur(g);g.shot={k:'t'};M.E.apply(g,{x:0,z:z[c],hit:false,m:[],o:[]})}
 assert.deepEqual(g.ord,[2,0,1])});
test('à deux, celui qui commence n’a qu’un tir au premier tour, puis chacun deux',()=>{const M=creerMoteur(hasardDe(1)),g=cercle(M),p=M.E.cur(g);g.shot={k:'a'};const e=M.E.apply(g,fin(g,4,0,true,1));
 assert.equal(e.n,1);assert.equal(g.won[p],1);assert.notEqual(M.E.cur(g),p);const q=M.E.cur(g);g.shot={k:'b'};const e2=M.E.apply(g,fin(g,4.5,1,true,2));assert.equal(e2.again,1);assert.equal(M.E.cur(g),q)});
test('bille restée dans le cercle sans rien toucher : ligne arrière',()=>{const M=creerMoteur(hasardDe(1)),g=cercle(M),p=M.E.cur(g);g.shot={k:'a'};M.E.apply(g,fin(g,1,1,false));assert.deepEqual(g.pos[p],[0,M.BACK,1])});
test('bille dans l’herbe : ligne arrière et le tour passe, même avec une bille gagnée',()=>{const M=creerMoteur(hasardDe(1)),g=cercle(M),p=M.E.cur(g);g.shot={k:'a'};const e=M.E.apply(g,fin(g,14,0,true,1));assert.equal(e.far,1);assert.equal(g.won[p],1);assert.deepEqual(g.pos[p],[0,M.BACK,1]);assert.notEqual(M.E.cur(g),p)});
test('rafle tout : une bille sort, la sienne reste dedans, tout est à lui',()=>{const M=creerMoteur(hasardDe(1)),g=cercle(M,{jack:true}),p=M.E.cur(g);g.shot={k:'a'};const e=M.E.apply(g,fin(g,.5,.5,true,1));assert.equal(e.jk,1);assert.equal(g.won[p],6);assert.equal(g.ph,'end')});
test('aucune bille ne se crée ni ne se perd : 120 parties complètes',()=>{for(let n=0;n<120;n++){const M=creerMoteur(hasardDe(n)),nj=2+n%4,g=partie(nj,{tm:n%3===2,jack:n%3===1});M.E.start(g);let k=0;
 while((g.ph==='line'||g.ph==='ring')&&k++<400){M.installer(g);const it=M.think(M.niv(20));let r;do r=it.next();while(!r.done);M.launch(r.value.m,r.value.p);M.rouleJusquauBout();if(g.tm&&g.ph==='ring')g.rem=Math.max(0,g.rem-9);M.E.apply(g,M.bilan())}
 assert.equal(g.ph,'end','partie '+n+' finie');const s=g.pl.reduce((a,p)=>a+p.net,0);assert.ok(Math.abs(s)<.01,'partie '+n+' : total '+s)}});
test('une bille ne traverse pas une autre et finit toujours par s’arrêter',()=>{const M=creerMoteur(hasardDe(3)),g=cercle(M);for(let i=0;i<300;i++){M.installer(g);M.rouler((i%21-10)*.02,500+i*12);assert.ok(M.rouleJusquauBout()<240*20);const t=[M.mine,...M.objs];
 for(let a=0;a<t.length;a++)for(let b=a+1;b<t.length;b++)assert.ok(Math.hypot(t[a].x-t[b].x,t[a].y-t[b].y,t[a].z-t[b].z)>M.R*1.9);for(const b of t)assert.ok(Number.isFinite(b.x+b.z)&&Math.hypot(b.x,b.z)<=M.LIM+.01)}});
/* photo de référence : si ce nombre change, la physique a changé. Augmenter VERSION dans moteur.js, puis le mettre à jour ici */
test('la physique n’a pas bougé depuis la version '+VERSION,()=>{const M=creerMoteur(hasardDe(7)),g=cercle(M);let s=0;for(let i=0;i<40;i++){M.installer(g);if(i%2)M.rouler((i%9-4)*.03,900+i*70);else M.launch(1,{t:.3+i*.04,dx:i%7*4-12,dy:-i%5*9});M.rouleJusquauBout();s+=M.mine.x*3+M.mine.z+M.objs.reduce((a,b)=>a+b.x-b.z*2,0)}assert.equal(VERSION+':'+s.toFixed(3),'1:68.700')});
