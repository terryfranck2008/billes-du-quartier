/* Billes du quartier : le moteur, c'est-à-dire la physique, les règles et l'ordinateur.
   Aucun affichage, aucun réseau. Le même code sert au jeu (source/construire.py le copie dans la page,
   entre DEBUT et FIN) et au serveur (creerMoteur puis jouerTir).
   Changer un nombre ici change le jeu : augmenter VERSION, et relancer les essais (npm test). */
export const VERSION=1;
export function creerMoteur(hasard=Math.random){
/*DEBUT*/
const R=.17,G=20,CR=2.1,START=9.5,BACK=12,LS=12,LZ=-9,FAR=13,LIM=17;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
/* le tir en cours : line = tir vers la ligne, P = d'où l'on tire, objs = billes du cercle, others = billes des adversaires */
let line=false,objs=[],P={x:0,z:START},quiet=false;
/* ---------- physique, sans dessin : testable seule ---------- */
const mine={x:0,y:-9,z:0,vx:0,vy:0,vz:0,wx:0,wz:0,push:1,out:true};
const fx={clack(){},thud(){},puff(){}};
/* un sol = quelques nombres ; ajouter un terrain, c'est ajouter une ligne
   roule : freinage quand la bille roule · bord : idem dans l'herbe autour · mu : adhérence quand elle glisse
   rebond : 0 mou, 1 élastique · pente : inclinaison max · grain : petites déviations · cailloux : nombre */
const SOLS={terre:{roule:4.2,bord:14,mu:.5,rebond:.24,pente:.014,grain:.12,cailloux:22}};
/* le temps et le terrain du circuit : les mêmes nombres, plus
   saute : vitesse vers le bord à partir de laquelle la bille passe par-dessus · vent : poussée continue
   pluie = terre collante et bords mous · neige = ça glisse · sable = ça freine fort · vent = ça pousse de côté */
const TEMPS=[{...SOLS.terre,saute:4.2},{...SOLS.terre,roule:6.6,mu:.34,rebond:.1,saute:3.4},{...SOLS.terre,roule:2.2,mu:.2,rebond:.12,saute:4.6},{...SOLS.terre,roule:9,mu:.75,rebond:.05,saute:3.7},{...SOLS.terre,saute:4.2,vent:2.1}];
let sol=SOLS.terre,stones=[],ph=[0,0,0,0],others=[],groundK=null;
function ground(sd){if(groundK===sd)return false;groundK=sd;let q=(Math.abs(sd|0)%2147483646)+1;const rn=()=>(q=q*16807%2147483647)/2147483647;for(let i=0;i<5;i++)rn();ph=[rn()*6,rn()*6,rn()*6,rn()*6];stones=[];
 for(let i=0;i<400&&stones.length<sol.cailloux;i++){const x=(rn()-.5)*17,z=(rn()-.5)*19,d=Math.hypot(x,z),k=.05+rn()*rn()*.09;if(d<CR+.7||d>10||Math.abs(z-START)<.8&&Math.abs(x)<1.6||Math.abs(z-BACK)<.7||Math.abs(z-LS)<.7&&Math.abs(x)<1.2||Math.abs(z-LZ)<.5||stones.some(s=>Math.hypot(s[0]-x,s[1]-z)<.8))continue;stones.push([x,z,k])}return true}
/* bille pleine : inertie 2/5 m R². wx, wz = rotation ; tant que le point de contact glisse, le sol freine et fait tourner */
function step(dt,all=[mine,...objs,...others]){let any=false;const S=sol;
 for(const b of all){if(b.out)continue;
  if(b.y>R+.002||b.vy>0){b.vy-=G*dt;any=true}
  else{let ux=b.vx+b.wz*R,uz=b.vz-b.wx*R;const u=Math.hypot(ux,uz),lim=S.mu*G*dt;
   if(u>1e-4){const j=Math.min(lim,u/3.5),dx=-j*ux/u,dz=-j*uz/u;b.vx+=dx;b.vz+=dz;b.wx-=2.5*dz/R;b.wz+=2.5*dx/R;if(u>.15)any=true}
   const s=Math.hypot(b.vx,b.vz);if(s>0){const far=Math.hypot(b.x,b.z)>FAR||b.dehors,n=Math.max(0,s-(far?S.bord:S.roule)*dt),k=n/s;b.vx*=k;b.vz*=k;b.wx*=k;b.wz*=k;
    if(n){any=true;const gx=S.pente*Math.cos(b.x*.9+ph[0])*Math.sin(b.z*.7+ph[1]),gz=S.pente*Math.sin(b.x*.8+ph[2])*Math.cos(b.z*1.1+ph[3]),w=(Math.sin(b.x*3.1+b.z*1.7+ph[0])+Math.sin(b.z*4.3-b.x+ph[1]))*S.grain/n,a=G*.714*dt;const ax=a*gx-b.vz*w*dt,az=a*gz+b.vx*w*dt;b.vx+=ax;b.vz+=az;b.wz-=ax/R;b.wx+=az/R}}}
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
  if(b.y<R){b.y=R;if(b.vy<-1.6){const vn=-b.vy;fx.thud(vn);fx.puff(b,vn);b.vy=vn*S.rebond;const ux=b.vx+b.wz*R,uz=b.vz-b.wx*R,u=Math.hypot(ux,uz);if(u>1e-4){const j=Math.min(S.mu*(1+S.rebond)*vn,u/3.5),dx=-j*ux/u,dz=-j*uz/u;b.vx+=dx;b.vz+=dz;b.wx-=2.5*dz/R;b.wz+=2.5*dx/R}}else b.vy=0}
  if(b.y<R+.25&&(b.vx||b.vz))for(const q of stones){const x=b.x-q[0],z=b.z-q[1],m=R+q[2];if(x>m||x<-m||z>m||z<-m)continue;const l=Math.hypot(x,b.y,z);if(l>=m||!l)continue;const nx=x/l,ny=b.y/l,nz=z/l,o=m-l,v=b.vx*nx+b.vy*ny+b.vz*nz;b.x+=nx*o;b.y+=ny*o;b.z+=nz*o;if(v<0){const J=-1.35*v;b.vx+=J*nx;b.vy+=J*ny;b.vz+=J*nz;if(v<-1)fx.thud(-v*.7)}any=true}
  if(piste&&b===mine)borde(b,dt);
  const r=Math.hypot(b.x,b.z);if(r>LIM){b.x*=LIM/r;b.z*=LIM/r;b.vx*=-.3;b.vz*=-.3;b.wx=b.wz=0}}
 for(let i=0;i<all.length;i++){const a=all[i];if(a.out)continue;for(let j=i+1;j<all.length;j++){const b=all[j];if(b.out)continue;let x=b.x-a.x;if(x>2*R||x<-2*R)continue;let y=b.y-a.y,z=b.z-a.z,l=Math.hypot(x,y,z);if(l>=2*R||!l)continue;x/=l;y/=l;z/=l;const o=(2*R-l)/2;a.x-=x*o;a.y-=y*o;a.z-=z*o;b.x+=x*o;b.y+=y*o;b.z+=z*o;
  const r=(a.vx-b.vx)*x+(a.vy-b.vy)*y+(a.vz-b.vz)*z;if(r<=0)continue;const J=r*(a===mine?mine.push:.93);a.vx-=J*x;a.vy-=J*y;a.vz-=J*z;b.vx+=J*x;b.vy+=J*y;b.vz+=J*z;if(b.vy<0&&b.y<R*1.5)b.vy=0;fx.clack(r,a,b);if(a===mine&&b.p===undefined)mine.hit=true;any=true}}
 return any}
/* ---------- le circuit : une piste creusée dans le sable, avec un bourrelet de chaque côté ----------
   piste : {p points tous les PAS, l distance depuis le départ, L longueur, s où en est le joueur}
   LARG : demi-largeur · obs : les obstacles · temps : numéro dans TEMPS */
const LARG=.68,PAS=.2;let piste=null;
function pisteDe(c){const q=[];for(let i=0;i<c.length-1;i++){const a=c[Math.max(0,i-1)],b=c[i],d=c[i+1],e=c[Math.min(c.length-1,i+2)];for(let k=0;k<16;k++){const t=k/16,u=t*t,v=u*t;q.push([0,1].map(j=>.5*(2*b[j]+(d[j]-a[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*u+(3*b[j]-a[j]-3*d[j]+e[j])*v)))}}q.push(c[c.length-1]);return regulier(q,PAS)}
/* mêmes points, à distance régulière */
function regulier(q,pas){let L=0;const l=q.map((a,i)=>L+=i?Math.hypot(a[0]-q[i-1][0],a[1]-q[i-1][1]):0),n=Math.max(1,Math.round(L/pas)),p=[];let j=0;for(let i=0;i<=n;i++){const s=L*i/n;while(j<q.length-2&&l[j+1]<s)j++;const t=clamp((s-l[j])/((l[j+1]-l[j])||1),0,1);p.push([mix(q[j][0],q[j+1][0],t),mix(q[j][1],q[j+1][1],t)])}return{p,l:p.map((_,i)=>L*i/n),L,s:0}}
/* point et direction à la distance s ; après l'arrivée, tout droit */
function aDist(t,s){const n=t.p.length-1,u=clamp(s/t.L*n,0,n-1e-6),i=u|0,a=t.p[i],b=t.p[i+1],k=u-i,d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/d,dz=(b[1]-a[1])/d,e=Math.max(0,s-t.L);return[mix(a[0],b[0],k)+dx*e,mix(a[1],b[1],k)+dz*e,dx,dz]}
/* le point de la piste le plus proche, cherché seulement autour de s : on ne saute pas d'un virage à l'autre */
function proche(t,x,z,s){const n=t.p.length-1,c=clamp(Math.round(s/t.L*n),0,n),w=8;let m=1e9,r=null;for(let i=Math.max(0,c-w);i<Math.min(n,c+w);i++){const a=t.p[i],b=t.p[i+1],dx=b[0]-a[0],dz=b[1]-a[1],k=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),X=x-a[0]-dx*k,Z=z-a[1]-dz*k,d=Math.hypot(X,Z);if(d<m){m=d;r=[d,t.L*(i+k)/n,X,Z]}}return r}
/* les obstacles. l = décalage de côté, de -.5 (gauche) à .5 (droite)
   c caillou : la bille rebondit · t trou : elle y tombe, sauf très vite · b bâton : barre un côté · f boue : freine · p pont : il faut assez d'élan, et il n'a pas de bord */
const OBS={c:{r:.25,e:1.5},t:{r:.27,e:1.5},b:{r:.07,e:1.6},f:{r:.62,e:1.7},p:{r:1.15,e:2.5}},MAXOBS=8,RECUL=.95,HPONT=.42,VTROU=7.5;
const bosse=(o,s)=>{const d=(s-o.s)/OBS.p.r;return Math.abs(d)<1?HPONT*(1+Math.cos(Math.PI*d))/2:0};
function borde(b,dt){if(b.dehors)return;if(b.arrive){/* du sable mou après l'arrivée : la bille s'arrête vite, près des fanions */b.vx*=.984;b.vz*=.984;b.wx*=.984;b.wz*=.984;return}const[d,s,X,Z]=proche(piste,b.x,b.z,b.s),sol1=b.y<R+.02;b.s=s;if(s>=piste.L-.02){b.arrive=true;b.haut=0;return}
 const v0=Math.hypot(b.vx,b.vz);if(sol.vent&&v0>.05&&sol1){b.vx+=piste.vent[0]*sol.vent*dt;b.vz+=piste.vent[1]*sol.vent*dt}
 let pont=null;b.haut=0;for(const o of piste.obs){if(Math.abs(s-o.s)>1.3)continue;
  if(o.k==='p'){if(Math.abs(s-o.s)<OBS.p.r){pont=o;b.haut=bosse(o,s);if(sol1&&v0>0){const a=.714*G*HPONT*Math.PI/2/OBS.p.r*Math.sin(Math.PI*(s-o.s)/OBS.p.r),t=aDist(piste,s);b.vx+=t[2]*a*dt;b.vz+=t[3]*a*dt}}continue}
  const x=b.x-o.x,z=b.z-o.z,e=Math.hypot(x,z);
  if(o.k==='f'){if(e<OBS.f.r&&sol1&&v0>0){const k=Math.max(0,v0-17*dt)/v0;b.vx*=k;b.vz*=k;b.wx*=k;b.wz*=k}continue}
  if(o.k==='t'){if(e<OBS.t.r&&sol1){if(v0<VTROU){b.dehors=b.trou=true;b.x=o.x;b.z=o.z;b.vx=b.vz=b.wx=b.wz=0;fx.thud(4);return}b.vy=1.1}continue}
  if(b.y>R+.35)continue;let nx=x,nz=z,n=e,m=R+OBS[o.k].r;if(o.k==='b'){const k=clamp(((b.x-o.ax)*(o.bx-o.ax)+(b.z-o.az)*(o.bz-o.az))/o.q,0,1);nx=b.x-o.ax-(o.bx-o.ax)*k;nz=b.z-o.az-(o.bz-o.az)*k;n=Math.hypot(nx,nz)}
  if(n>=m||!n)continue;nx/=n;nz/=n;b.x+=nx*(m-n);b.z+=nz*(m-n);const v=b.vx*nx+b.vz*nz;if(v<0){b.vx-=1.5*v*nx;b.vz-=1.5*v*nz;b.wx=b.vz/R;b.wz=-b.vx/R;if(v<-.8){fx.thud(-v*1.1);if(v<-4)fx.puff(b,-v)}}}
 if(d<=LARG-R)return;if(b.y>R+.2){if(d>LARG+.3)b.dehors=true;return}
 const nx=X/d,nz=Z/d,v=b.vx*nx+b.vz*nz;if(v>(pont?1.6:sol.saute)){b.dehors=true;b.y+=b.haut;b.haut=0;b.vy=Math.max(b.vy,pont?0:1.8);fx.thud(v);fx.puff(b,v);return}
 b.x-=nx*(d-LARG+R);b.z-=nz*(d-LARG+R);if(v>0){b.vx=(b.vx-1.4*v*nx)*.97;b.vz=(b.vz-1.4*v*nz)*.97;b.wx=b.vz/R;b.wz=-b.vx/R;if(v>.8)fx.thud(v*.8)}}
/* un trait de doigt devient une piste jouable : on adoucit les virages trop serrés, puis on garde peu de points */
function adoucir(q){let p=regulier(q,.35).p;const passe=f=>{const o=p.map(a=>[...a]);for(let i=1;i<p.length-1;i++)if(f(i))for(const j of[0,1])p[i][j]=mix(o[i][j],(o[i-1][j]+o[i+1][j])/2,.6)};for(let k=0;k<3;k++)passe(()=>true);
 for(let k=0;k<500;k++){let n=0;passe(i=>{const a=p[i-1],b=p[i],c=p[i+1],u=Math.hypot(b[0]-a[0],b[1]-a[1]),v=Math.hypot(c[0]-b[0],c[1]-b[1]),x=((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))/(u*v||1),y=((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(u*v||1);if(Math.abs(Math.atan2(x,y))/((u+v)/2||1)<1.02)return false;n++;return true});if(!n)break}
 const t=regulier(p,.35),n=clamp(Math.round(t.L/.95),3,MAXP-1);return regulier(p,t.L/n).p.map(([x,z])=>[r3(x),r3(z)])}
/* '' si la piste est jouable, sinon ce qui ne va pas */
function defaut(t){if(t.L<9)return'courte';if(t.L>90)return'longue';const P=t.p,n=P.length,e=Math.ceil(3.2/PAS);for(const q of P)if(Math.hypot(q[0],q[1])>12)return'loin';for(let i=0;i<n;i++)for(let j=i+e;j<n;j++)if(Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])<2*LARG+.4)return'croise';return''}
/* une piste tient en quelques lettres, pour voyager dans un lien : 3 par point */
const ABC='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const coder=c=>c.map(([x,z])=>{let v=clamp(Math.round((x+12.2)/.05),0,487)*488+clamp(Math.round((z+12.2)/.05),0,487),o='';for(let k=0;k<3;k++){o=ABC[v%62]+o;v=v/62|0}return o}).join('');
/* temps et obstacles : -w, le numéro du temps, puis 4 lettres par obstacle (sorte, distance sur 2 lettres, côté) */
const coderObs=(o,L)=>{const v=clamp(Math.round(o.s/L*3843),0,3843);return o.k+ABC[v/62|0]+ABC[v%62]+ABC[clamp(Math.round((o.l+.5)*60),0,60)]};
const coderTout=(c,temps,obs,L)=>c+(temps||obs.length?'-w'+temps+[...obs].sort((a,b)=>a.s-b.s).map(o=>coderObs(o,L)).join(''):'');
/* où va l'obstacle ; un bâton part d'un bord et dépasse un peu le milieu */
function poserObs(t,k,s,l){const[x,z,dx,dz]=aDist(t,s),o={k,s,l:k==='f'||k==='p'?0:k==='b'?(l<0?-.5:.5):clamp(l,-.38,.38)},a=q=>[x-dz*q,z+dx*q];[o.x,o.z]=a(o.l);if(k==='b'){const c=o.l<0?-1:1;[o.ax,o.az]=a(c*LARG);[o.bx,o.bz]=a(-c*.02);o.q=(o.bx-o.ax)**2+(o.bz-o.az)**2}return o}
/* '' si on peut le poser là */
function genant(t,o,obs=t.obs){if(obs.length>=MAXOBS)return'plein';if(o.s<2.2+(o.k==='p'?.6:0))return'depart';if(o.s>t.L-1.3-(o.k==='p'?.4:0))return'arrivee';return obs.some(q=>Math.abs(q.s-o.s)<(OBS[q.k].e+OBS[o.k].e)/2)?'serre':''}
const MAXP=62;
function decoder(k){const m=typeof k==='string'&&/^([0-9a-zA-Z]{12,186})(?:-w([0-4])((?:[ctbfp][0-9a-zA-Z]{3}){0,8}))?$/.exec(k);if(!m||m[1].length%3)return null;const c=[],q=m[1];for(let i=0;i<q.length;i+=3){let v=0;for(let j=0;j<3;j++)v=v*62+ABC.indexOf(q[i+j]);if(v>=488*488)return null;c.push([r3((v/488|0)*.05-12.2),r3(v%488*.05-12.2)])}const t=pisteDe(c);if(defaut(t))return null;
 t.c=k;t.base=q;t.temps=+(m[2]||0);t.obs=[];let g=0;for(const a of q)g=(g*31+a.charCodeAt(0))%997;t.vent=[Math.cos(g),Math.sin(g)];
 for(const e of(m[3]||'').match(/.{4}/g)||[]){const o=poserObs(t,e[0],(ABC.indexOf(e[1])*62+ABC.indexOf(e[2]))/3843*t.L,ABC.indexOf(e[3])/60-.5);if(genant(t,o))return null;t.obs.push(o)}return t}
const inRing=b=>Math.hypot(b.x,b.z)<=CR+R;
const fwd=()=>{if(piste){const q=aDist(piste,piste.s+1.7),x=q[0]-P.x,z=q[1]-P.z,d=Math.hypot(x,z)||1;return[x/d,z/d]}if(line)return[0,-1];const d=Math.hypot(P.x,P.z)||1;return[-P.x/d,-P.z/d]};
/* un tir = nombres simples : angle par rapport à l'avant, vitesse, élévation */
function fire(a,s,e,h,o={}){const[fxx,fz]=fwd(),c=Math.cos(a),n=Math.sin(a),dx=fxx*c-fz*n,dz=fz*c+fxx*n,k=Math.cos(e)*s;Object.assign(mine,{x:P.x+(o.x||0)*-fz,z:P.z+(o.x||0)*fxx,y:h,vx:dx*k,vz:dz*k,vy:Math.sin(e)*s,push:o.push||.93,hit:false,out:false,s:piste?piste.s:0,dehors:false,arrive:false,trou:false,haut:0});spin(o.spin||0,(o.c||0)*4*s)}
/* spin : 1 = roule déjà, 0 = glisse, négatif = effet rétro ; side : effet latéral */
function spin(f,side){const s=Math.hypot(mine.vx,mine.vz)||1;mine.wx=(f*mine.vz+side*mine.vx/s)/R;mine.wz=(-f*mine.vx+side*mine.vz/s)/R}
const elan=()=>line?18:16,rollSpeed=v=>2+elan()*(1-Math.exp(-v/(line?1700:2400)));/* vers la ligne, on lance de plus loin : le même geste porte plus */
/* trop fort : au-delà de FORT, la bille dévie et saute. Rien sous ce seuil : bien doser est toujours récompensé */
const FORT=.7,trop=v=>line?0:clamp(((rollSpeed(v)-2)/elan()-FORT)/(1-FORT),0,1),rouler=(a,v,o={})=>{const x=trop(v);fire(a+gauss()*.15*x,rollSpeed(v),x?Math.min(.5,Math.abs(gauss())*.35*x):0,.3,{push:RPUSH,spin:1,...o})};
const LOB={t:2.2},CALM={lob:6,eye:8};/* secondes avant que la main fatigue */
const lob=(t,dx,dy)=>{const k=clamp(t/LOB.t,0,1);return{k,a:clamp(dx/300,-.7,.7),e:clamp(.05-dy/190,-.12,1.15),s:4.5+k*9}};
let FSPIN=-.9,FPUSH=1.25,RPUSH=.82,DPUSH=.8,DSPIN=-.4;
const flick=q=>fire(q.a,q.s,q.e,.55,{spin:FSPIN,push:FPUSH});
function drop(o,g){/* o : main, g : point visé au sol */let dx=g.x-o.x,dy=R-o.y,dz=g.z-o.z;const L=Math.hypot(dx,dy,dz),t=L/17;Object.assign(mine,{x:o.x,y:o.y,z:o.z,vx:dx/t,vy:dy/t+G*t/2,vz:dz/t,push:DPUSH,hit:false,out:false});spin(DSPIN,0)}
const sway=()=>1+Math.max(0,Math.hypot(P.x,line?P.z-LZ:P.z)-2.8)*1.1;/* de loin, viser debout tremble plus */
const layout=n=>{const a=[],ringOf=(k,r,o)=>{for(let i=0;i<k;i++)a.push([Math.cos(i*6.2832/k+o)*r,Math.sin(i*6.2832/k+o)*r])};if(n<4)ringOf(n,.45,.5);else{a.push([0,0]);const k=Math.min(6,n-1);ringOf(k,.85,.4);if(n>7)ringOf(n-7,1.5,.1)}return a.map(([x,z])=>[r3(x),r3(z),0])};
const r3=x=>Math.round(x*1000)/1000,copy=g=>JSON.parse(JSON.stringify(g));
/* ---------- règles : g est l'état complet, simple et partageable ---------- */
const maxStake=n=>n===1?15:Math.min(5,Math.floor(15/n));
const TOTAL=120,NEUTRE=10,TIR=10;/* chrono : 2 min pour tous, 10 s pour tirer */
let SERIE=99;
const E={
 cur:g=>g.ord[g.t],
 stay:g=>g.pl.filter(p=>!(g.out||[]).includes(p.id)),
 back(g,id){g.out=(g.out||[]).filter(q=>q!==id)},
 /* même prénom, autre navigateur : on reprend la place laissée vide */
 seat(g,a,b){for(const p of g.pl)if(p.id===a)p.id=b;for(const k of['out','re'])g[k]=(g[k]||[]).map(q=>q===a?b:q);if(g.bet){if(g.bet.by===a)g.bet.by=b;g.bet.ok=g.bet.ok.map(q=>q===a?b:q)}E.back(g,b)},
 toLobby(g,n){g.pl=E.stay(g);g.ph='lobby';g.closed=n;g.bet=null;g.re=[];g.out=[];g.quit='';g.shot=null;g.ev=null},
 toBet(g){g.pl=E.stay(g);g.ph='bet';g.closed='';g.bet=null;g.re=[];g.out=[];g.quit='';g.shot=null;g.ev=null},
 offer(g,id,n){if(g.ph==='bet')g.bet={n:Math.max(1,Math.min(maxStake(g.pl.length),n)),by:id,ok:[id]}},
 accept(g,id){if(g.ph!=='bet'||!g.bet)return;if(!g.bet.ok.includes(id))g.bet.ok.push(id);if(g.pl.every(p=>g.bet.ok.includes(p.id))){g.stake=g.bet.n;E.start(g)}},
 again(g,id){if(g.ph!=='end')return;g.re=g.re||[];if(!g.re.includes(id))g.re.push(id);const l=E.stay(g);if(l.length>1&&l.every(p=>g.re.includes(p.id)))E.toBet(g)},
 skip(g){if(g.ph==='line'){g.shot={k:'skip'+g.v};E.apply(g,{x:0,z:LZ-3,o:[]})}else E.pass(g);g.shot=null;g.ev=null},
 quit(g,id){const p=g.pl.find(q=>q.id===id);if(!p)return;
  if(g.ph==='lobby'||g.ph==='bet'){g.pl=g.pl.filter(q=>q.id!==id);if(g.ph==='lobby')g.closed=p.n;if(g.ph==='bet'){if(g.pl.length<2)E.toLobby(g,p.n);else if(g.bet){if(g.bet.by===id)g.bet=null;else{g.bet.ok=g.bet.ok.filter(q=>q!==id);if(g.bet.n<=maxStake(g.pl.length))E.accept(g,g.bet.by)}}}return}
  g.out=g.out||[];if(!g.out.includes(id))g.out.push(id);const l=E.stay(g);
  if(g.ph==='end'){if(l.length>1&&l.every(q=>(g.re||[]).includes(q.id)))E.toBet(g);return}
  if(l.length<2){g.ph='end';g.quit=p.n;g.shot=null;g.ev=null;g.o=g.o||[];g.pos=g.pl.map((q,i)=>g.pos?.[i]||[0,START,1])}else if(g.pl[E.cur(g)].id===id)E.skip(g)},
 start(g){const n=g.pl.length;g.stake=Math.max(1,Math.min(maxStake(n),g.stake));g.ord=[...Array(n).keys()].map(i=>(i+g.rd)%n);g.t=0;g.lag=[];g.won=g.pl.map(()=>0);g.sh=0;g.shot=null;g.ev=null;g.bet=null;g.re=[];g.out=[];g.quit='';g.o=null;g.pos=null;g.rem=null;g.sd=1+Math.floor(hasard()*1e5);g.rd++;if(n>1)g.ph='line';else E.ring(g)},
 ring(g){const n=g.pl.length;g.ph='ring';g.fl=0;g.gn=null;g.rem=g.tm?TOTAL:null;g.o=layout(g.tm?NEUTRE:g.stake*n);g.pos=g.pl.map(()=>[0,START,1]);g.t=0;g.rep=0;g.op=1},
 pass(g){g.shot=null;g.rep=0;g.op=0;for(let i=1;i<=g.ord.length;i++){const t=(g.t+i)%g.ord.length;if(!(g.out||[]).includes(g.pl[g.ord[t]].id)){g.t=t;return}}},
 /* billes des autres posées au sol : celles qui ne sont pas en main derrière une ligne */
 bodies(g){const c=E.cur(g),o=g.out||[];return(g.ph==='line'?g.lag:g.ph==='ring'?g.pos.map((q,i)=>q[2]?null:[i,q[0],q[1]]):[]).filter(q=>q&&q[0]!==c&&!o.includes(g.pl[q[0]].id))},
 moved(g,m,ev){for(const[i,x,z]of m||[]){const q=g.ph==='line'?g.lag.find(l=>l[0]===i):g.pos[i],k=g.ph==='line'?1:0;if(!q)continue;if(Math.hypot(q[k]-x,q[k+1]-z)>.3)(ev.mv=ev.mv||[]).push(i);q[k]=r3(x);q[k+1]=r3(z)}},
 tidy(g){/* jamais la main dans le cercle ni deux billes au même endroit */const F=g.pos.filter(q=>!q[2]);for(const q of F){const d=Math.hypot(q[0],q[1]);if(d<CR+R+.12){const k=d>.05?(CR+.65)/d:0;q[0]=k?q[0]*k:0;q[1]=k?q[1]*k:CR+.65}}
  for(let n=0;n<8;n++)for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const a=F[i],b=F[j],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<.5){const l=Math.hypot(b[0],b[1])||1,k=.52-d;b[0]+=-b[1]/l*k;b[1]+=b[0]/l*k}}
  for(const q of F){q[0]=r3(q[0]);q[1]=r3(q[1])}},
 fin(g){/* chrono : le meilleur ramasseur prend toutes les mises, partagées en cas d'égalité */const n=g.pl.length,b=Math.max(...g.won),w=g.won.filter(x=>x===b).length;g.ph='end';g.shot=null;
  g.gn=g.won.map(x=>n<2?0:r3((x===b?g.stake*n/w:0)-g.stake));g.pl.forEach((q,i)=>q.net=r3((q.net||0)+g.gn[i]))},
 timeUp(g){if(g.ph!=='ring')return;g.ev=null;if(g.rem<=0)E.fin(g);else if(g.pl.length<2){g.pos[0]=[0,BACK,1];g.sh++}else E.pass(g)},
 /* circuit : q = {s, dehors, arrive, x, z}. Sortie : on retire du même endroit, mais le tir compte */
 circuit(g,q){const ev={k:g.shot?.k,p:0,ph:'ring',cir:1};g.shot=null;g.ev=ev;g.sh++;if(q.dehors)ev[q.trou?'trou':'sortie']=1;else if(q.arrive){ev.fin=1;g.cir.s=g.cir.L;g.ph='end'}else{g.cir.s=r3(q.s);g.pos=[[r3(q.x),r3(q.z),0]];/* collée à un caillou ou à un bâton, on ne pourrait plus avancer : on l'écarte d'une main */const o=piste?.obs.find(o=>(o.k==='c'||o.k==='b')&&o.s-q.s<RECUL&&q.s-o.s<.12);if(o){const a=aDist(piste,g.cir.s=r3(o.s-RECUL));g.pos=[[r3(a[0]),r3(a[1]),0]];ev.recul=1}}return ev},
 endLine(g){/* les plus proches d'abord, puis ceux qui ont dépassé, le dernier à dépasser en dernier */
  const ok=g.lag.filter(l=>l[2]>=LZ).sort((a,b)=>a[2]-b[2]),no=g.lag.filter(l=>l[2]<LZ);g.ord=[...ok,...no].map(l=>l[0]);E.ring(g)},
 apply(g,q){/* q : {x,z,hit,o} fin du tir */const p=E.cur(g),ev={k:g.shot?.k,p,ph:g.ph};g.shot=null;g.ev=ev;g.sh++;
  E.moved(g,q.m,ev);if(g.ph==='line'){ev.z=r3(q.z);g.lag.push([p,r3(q.x),ev.z]);if(g.lag.length===g.ord.length){E.endLine(g);ev.first=E.cur(g)}else g.t++;return ev}
  let n=0;q.o.forEach(([x,z],i)=>{const b=g.o[i];if(b[2])return;b[0]=r3(x);b[1]=r3(z);if(Math.hypot(x,z)>CR+R){b[2]=1;n++}});
  const inside=Math.hypot(q.x,q.z)<CR+R+.12,fromLine=g.pos[p][2];ev.in=inside;const herbe=Math.hypot(q.x,q.z)>FAR;if(herbe)ev.far=1;ev.hit=!!q.hit;
  if(g.tm){ev.n=n;g.won[p]+=n;if(herbe)g.pos[p]=[0,BACK,1];else if(!inside)g.pos[p]=[r3(q.x),r3(q.z),0];else if(!n)g.pos[p]=[0,BACK,1];
   if(g.o.every(b=>b[2])){g.o=layout(NEUTRE);g.fl=(g.fl||0)+1;ev.fl=1}
   E.tidy(g);if(g.rem<=0)E.fin(g);else if(n&&!herbe&&g.rep+1<(g.pl.length>1?3:SERIE)){ev.again=1;g.rep++}else{ev.max=n&&!herbe?1:0;if(g.pl.length>1)E.pass(g);else g.rep=0}return ev}
  if(g.jack&&fromLine&&n&&inside){ev.jk=1;for(const b of g.o)if(!b[2]){b[2]=1;n++}}
  ev.n=n;g.won[p]+=n;
  if(herbe)g.pos[p]=[0,BACK,1];else if(!inside)g.pos[p]=[r3(q.x),r3(q.z),0];else if(!q.hit)g.pos[p]=[0,BACK,1];/* touché mais resté dedans : on garde sa place */E.tidy(g);
  if(g.o.every(b=>b[2])){g.ph='end';g.pl.forEach((q2,i)=>q2.net=(q2.net||0)+g.won[i]-(g.pl.length>1?g.stake:0));return ev}
  const max=g.free?99:g.op&&g.pl.length===2&&g.t===0?1:2;g.rep++;
  if(n&&!herbe&&g.rep<max&&g.pl.length>1){ev.again=1}else if(g.pl.length>1){ev.max=n&&!herbe?(max===1?2:1):0;E.pass(g)}return ev}};
/* ---------- l'ordinateur : il essaie quelques coups dans sa tête avec la vraie physique, puis sa main tremble plus ou moins ----------
   main : tremblement (1 = joueur moyen) · idees : coups imaginés avant de choisir · pousse : envie de déplacer ta bille · choix(d) : geste selon la distance */
const NMAX=20,niv=n=>{const t=clamp((n-1)/(NMAX-1),0,1);return{main:mix(2.9,.38,Math.pow(t,.75)),idees:Math.round(mix(2,10,t)),pousse:mix(0,.5,t),lent:1.1+hasard()*.5,
 choix:d=>{const r=hasard();return d>6.5?(r<mix(.9,.6,t)?0:1):d<4.6?(r<.75*t?2:r<.35+.65*t?1:0):r<.3+.5*t?1:0}}};
const gauss=()=>Math.sqrt(-2*Math.log(1-hasard()))*Math.cos(6.2832*hasard());
const handPos=()=>{const f=fwd();return{x:P.x-f[0]*.5,y:4.6,z:P.z-f[1]*.5}};
const launch=(m,p)=>m===0?rouler(p.a,p.v):m===1?flick(lob(p.t,p.dx,p.dy)):drop(handPos(),p);
/* joue un coup en pensée puis remet tout en place : [billes sorties, bille adverse déplacée, z d'arrivée] */
function imagine(m,p){const k={o:objs,t:others,m:{...mine},q:quiet},cl=a=>a.map(b=>({x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:0,wx:0,wz:0,push:1,out:b.out,p:b.p}));quiet=true;objs=cl(k.o);others=cl(k.t);launch(m,p);
 const all=[mine,...objs,...others];let n=0;while(n++<1800&&step(1/240,all));let g=0,d=0;for(const b of objs)if(!b.out&&!inRing(b))g++;others.forEach((b,i)=>d=Math.max(d,Math.hypot(b.x-k.t[i].x,b.z-k.t[i].z)));const r=[g,d,mine.z,Math.hypot(mine.x,mine.z)>FAR?1:0];objs=k.o;others=k.t;delete mine.hit;Object.assign(mine,k.m);quiet=k.q;return r}
function tremble(m,p,L,d){if(m===0)return{a:p.a+gauss()*.045*L,v:p.v*(1+gauss()*.13*L)};if(m===1)return{t:clamp(p.t+gauss()*.09*L,.12,3),dx:p.dx+gauss()*11*L,dy:p.dy+gauss()*9*L};
 const D=Math.hypot(4.6,d+1.6),e=.0082*L*D*sway(),f=fwd(),u=gauss()*e,w=gauss()*e*D/5;return{x:p.x-f[1]*u+f[0]*w,z:p.z+f[0]*u+f[1]*w}}
/* une idée par passage, pour ne jamais bloquer l'image */
function*think(F){const d=Math.hypot(P.x,P.z);
 if(line){let b=null,s=99;for(let i=0;i<12;i++){const v=700+i*130+hasard()*130,e=imagine(0,{a:0,v})[2]-LZ,c=e<0?20-e:e;if(c<s){s=c;b=v}yield}return{m:0,p:tremble(0,{a:0,v:b},F.main,8)}}
 const m=F.choix(d),inn=objs.filter(b=>!b.out),f=fwd();let b=null,s=-1;
 for(let i=0,I=Math.round(F.idees*(d>8&&F.idees>5?1.8:1));i<I;i++){const foe=others.length&&hasard()<F.pousse*.4,t=foe?others[0]:inn[hasard()*inn.length|0]||{x:0,z:0},vx=t.x-P.x,vz=t.z-P.z,L=Math.hypot(vx,vz)||1,a=clamp(Math.atan2(f[0]*vz-f[1]*vx,f[0]*vx+f[1]*vz)+gauss()*.03,-1.2,1.2);
  const p=m===0?{a,v:990+hasard()*3300}:m===1?{t:.2+hasard()*2,dx:clamp(a,-.7,.7)*300,dy:25-hasard()*70}:(q=>({x:t.x-vx/L*q,z:t.z-vz/L*q}))(hasard()*.25);
  const r=imagine(m,p),v=r[0]+Math.min(1.2,r[1])*F.pousse-.6*r[3]+hasard()*.2;if(v>s){s=v;b=p}yield}
 return{m,p:tremble(m,b,F.main,d)}}
/* met un joueur sur une piste : t vient de decoder(code) */
function poserPiste(t,s=0){piste=t;sol=t?TEMPS[t.temps]:SOLS.terre;if(t){t.s=s;const q=aDist(t,s);P={x:q[0],z:q[1]};line=false;objs=[];others=[];stones=[];ph=[0,0,0,0];groundK='piste'}}
/*FIN*/
const bille=(x,z,out,p)=>({x,y:R,z,vx:0,vy:0,vz:0,wx:0,wz:0,push:1,out:!!out,p});
/* prépare le terrain d'après l'état de la partie : d'où tire le joueur, et où sont les billes */
function installer(g){ground(g.sd);line=g.ph==='line';const q=line?[0,LS]:g.pos[E.cur(g)];P={x:q[0],z:q[1]};objs=line?[]:g.o.map(o=>bille(o[0],o[1],o[2]));others=E.bodies(g).map(([p,x,z])=>bille(x,z,0,p))}
/* fait rouler jusqu'à l'arrêt ; rend le nombre de pas, à 240 par seconde */
function rouleJusquauBout(max=240*25){let n=0;while(n<max&&step(1/240))n++;return n}
/* ce que le jeu envoie aux règles quand tout est arrêté */
const bilan=()=>({x:mine.x,z:mine.z,hit:mine.hit,m:others.map(b=>[b.p,b.x,b.z]),o:objs.map(b=>[b.x,b.z])});
return{VERSION,LARG,OBS,TEMPS,MAXOBS,coder,coderTout,poserObs,genant,decoder,pisteDe,adoucir,defaut,aDist,poserPiste,E,R,CR,START,BACK,LS,LZ,FAR,LIM,mine,niv,think,launch,rouler,step,ground,copy,r3,maxStake,installer,rouleJusquauBout,bilan,reglerPlace(l,p){line=l;P=p},get objs(){return objs},get others(){return others}}}
