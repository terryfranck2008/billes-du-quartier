/* L'arbitre : le serveur ne croit jamais un résultat annoncé par un téléphone.
   Le téléphone envoie seulement son GESTE (où, combien de force). L'arbitre rejoue le tir et décide. */
import{creerMoteur,VERSION}from'./moteur.js';

/* ce qu'une vraie main peut faire dans le jeu. Hors de ces bornes, le geste est refusé */
const BORNES={
 0:{a:[-.7,.7],v:[220,20000],c:[-.12,.12],x:[-.7,.7]},/* rouler : angle, vitesse du doigt, courbe, décalage */
 1:{t:[.12,60],dx:[-2000,2000],dy:[-2000,2000]},/* pichenette : durée d'appui, déplacement du doigt */
 2:{x:[-18,18],z:[-18,18]}};/* œil du chasseur : point visé au sol */
const OPTION={c:0,x:0};/* rouler sans courbe ni décalage : 0 par défaut */

export class Refus extends Error{constructor(code){super(code);this.code=code}}

export function lireGeste(q){
 if(!q||typeof q!=='object'||![0,1,2].includes(q.m))throw new Refus('geste_inconnu');
 const g={m:q.m};
 for(const[n,[a,b]]of Object.entries(BORNES[q.m])){const v=q[n]===undefined&&q.m===0&&n in OPTION?OPTION[n]:q[n];
  if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw new Refus('geste_impossible');g[n]=v}
 return g}

/* hasard reproductible : avec la même graine, le même tir donne toujours le même résultat (utile en cas de litige) */
export function hasardDe(graine){let s=graine>>>0;return()=>{s=s+0x6D2B79F5>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

/* etat : la partie enregistrée · joueur : son identifiant, vérifié par la connexion · geste : ce que le téléphone envoie
   graine : tirée par le serveur, jamais par le téléphone · reste : secondes restantes, en mode chrono
   v : numéro de l'état que le joueur avait sous les yeux ; un tir ne compte donc jamais deux fois
   rend {etat, depart, evenement, duree, graine, version}. L'état reçu n'est jamais modifié. */
export function jouerTir(etat,joueur,geste,{graine,reste,v}={}){
 if(!Number.isInteger(graine))throw new Refus('graine_manquante');
 if(etat.ph!=='line'&&etat.ph!=='ring')throw new Refus('partie_pas_en_cours');
 if(v!==etat.v)throw new Refus('deja_joue');/* même demande reçue deux fois, ou écran en retard */
 const M=creerMoteur(hasardDe(graine)),{E}=M,g=M.copy(etat),c=E.cur(g);
 if(g.pl[c]?.id!==joueur)throw new Refus('pas_ton_tour');
 if((g.out||[]).includes(joueur))throw new Refus('joueur_parti');
 const q=lireGeste(geste);M.installer(g);
 if(q.m===0)M.rouler(q.a,q.v,{c:q.c,x:q.x});else M.launch(q.m,q);
 const depart={m:q.m,s:['x','y','z','vx','vy','vz','wx','wz','push'].map(k=>M.r3(M.mine[k]))};
 const pas=M.rouleJusquauBout();
 if(g.tm&&reste!==undefined)g.rem=Math.max(0,M.r3(reste));
 g.shot={k:g.v+1+joueur};const evenement=E.apply(g,M.bilan());g.v++;g.w=joueur;
 return{etat:g,depart,evenement,duree:M.r3(pas/240),graine,version:VERSION}}
