// Nivå, poeng og ukens oppdrag. Alt regnes ut fra treningsloggen hver gang, så det er ingenting eget å lagre, og retter du en økt, følger poengene med.
import O from'./ovelser.js';import*as G from'./rang.js';
const oid=Object.fromEntries(O.map(o=>[o.id,o])),tid=o=>/\d–\d+ sek/.test(o.reps);
export const XP={sett:10,økt:50,rekord:25,oppdrag:100,maks:30}; // høyst 30 sett per økt gir poeng, så det ikke lønner seg å trene for mye
const pad=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,fra=s=>new Date(s+'T12:00');
export const mandag=(s,uker=0)=>{const d=fra(s);d.setDate(d.getDate()-(d.getDay()+6)%7+uker*7);return iso(d)};
const gjort=x=>x.sett.filter(s=>s.t),epley=s=>s.kg*(1+(s.r>1?Math.min(s.r,12)/30:0));
// fra nivå n til n + 1 trengs 200 + 60 · (n − 1) poeng: en vanlig økt gir rundt 250
export const trengs=n=>200+60*(n-1);
export function nivå(xp){let n=1,r=xp;while(r>=trengs(n))r-=trengs(n++);return{n,xp,inne:r,av:trengs(n),del:r/trengs(n),igjen:trengs(n)-r}}
const sett=l=>l.reduce((n,q)=>n+q.sett,0);
function volum(l,m){let n=0;for(const q of l)n+=q.vol[m]||0;return n}
// de store musklene et oppdrag kan handle om
const STORE={pec_midt:'bryst',lat:'den brede ryggmuskelen',delt_midt:'midtre skulder',delt_bakre:'bakre skulder',bic_lang:'biceps',tri_lang:'triceps',rectus_abd:'magen',vast_lat:'forsiden av låret',semimemb:'baksiden av låret',glut_max:'setet',gastro_med:'leggene'};
// oppdragene for en uke avhenger bare av det som er gjort før uken startet, så de endrer seg ikke underveis
function oppdrag(m,alle){
  const før=alle.filter(q=>q.dag<m&&q.dag>=mandag(m,-4)),uke=alle.filter(q=>q.uke===m),u=new Set(før.map(q=>q.uke)).size,l=[];
  const mål=u?Math.max(2,Math.min(5,Math.round(før.length/u))):2;l.push({id:'okter',navn:`Fullfør ${mål} økter`,har:uke.length,mål,ikon:'manual'});
  if(u){const [m1,n1]=Object.keys(STORE).map(i=>[i,volum(før,i)/u]).reduce((a,b)=>b[1]<a[1]?b:a);
    if(n1<10){const g=Math.min(10,Math.max(4,Math.ceil(n1)+2));l.push({id:'svak',m:m1,navn:`${g} sett for ${STORE[m1]}`,om:'Den har fått minst i det siste',har:volum(uke,m1),mål:g,ikon:'sikt'})}
    l.push({id:'rekord',navn:'Slå én rekord',om:'Mer vekt eller flere reps enn før',har:uke.reduce((n,q)=>n+q.rek,0),mål:1,ikon:'lyn'})}
  if(l.length<3)l.push({id:'sett',navn:`Gjør ${u?30:20} sett`,har:sett(uke),mål:u?30:20,ikon:'lag'});
  if(l.length<3)l.push({id:'ulike',navn:'Prøv 5 ulike øvelser',har:new Set(uke.flatMap(q=>q.ider)).size,mål:5,ikon:'pluss'});
  return l.map(x=>({...x,klar:x.har>=x.mål}))}
/* økter: ferdige økter i vilkårlig rekkefølge. i dag: 'ÅÅÅÅ-MM-DD' */
let husk={};
export function regn(økter,idag){
  const nøkkel=idag+økter.map(o=>o.id+o.e).join();if(husk.nøkkel===nøkkel)return husk.svar;
  const beste={},alle=[...økter].sort((a,b)=>a.start-b.start).map(o=>{const q={id:o.id,dag:o.dag,uke:mandag(o.dag),sett:0,rek:0,vol:{},ider:[]},ny={};
    for(const x of o.ov){const d=oid[x.id],g=gjort(x);if(!d||!g.length)continue;q.sett+=g.length;q.ider.push(x.id);for(const m of d.prim)q.vol[m]=(q.vol[m]||0)+g.length;for(const m of d.sek)q.vol[m]=(q.vol[m]||0)+g.length*.5;
      const n=ny[x.id]??={kg:0,r:0};for(const s of g){if(s.kg>0&&!tid(d))n.kg=Math.max(n.kg,epley(s));n.r=Math.max(n.r,s.r||0)}}
    for(const i in ny){const n=ny[i],b=beste[i];if(b){const kg=b.kg||n.kg,a=kg?b.kg:b.r,c=kg?n.kg:n.r;if(a>0&&c>a*1.001)q.rek++;b.kg=Math.max(b.kg,n.kg);b.r=Math.max(b.r,n.r)}else beste[i]=n}
    q.deler=[['sett',q.sett,Math.min(q.sett,XP.maks)*XP.sett],['økt',1,XP.økt],['rekord',q.rek,q.rek*XP.rekord]].filter(x=>x[2]);q.xp=q.deler.reduce((n,x)=>n+x[2],0);return q});
  const nå=mandag(idag),uker=[...new Set(alle.map(q=>q.uke))];let xp=alle.reduce((n,q)=>n+q.xp,0),klare=0;
  for(const u of uker){const k=oppdrag(u,alle).filter(x=>x.klar).length;klare+=k;xp+=k*XP.oppdrag}
  // uker på rad. Uken du er i, bryter ikke rekken før den er over.
  const har=new Set(uker);let rad=0,i=har.has(nå)?0:-1;while(har.has(mandag(nå,i))){rad++;i--}
  let lengst=0,b=0,p=null;for(const u of uker){b=p&&mandag(p,1)===u?b+1:1;lengst=Math.max(lengst,b);p=u}
  const svar={...nivå(xp),økt:Object.fromEntries(alle.map(q=>[q.id,q])),oppdrag:oppdrag(nå,alle),klare,rad,lengst,denne:har.has(nå)};husk={nøkkel,svar};return svar}
// øvelsene der det er kortest vei til neste rang. R kommer fra G.regn
export function nærmest(R,prof,n=6){const l=[],sett=new Set;for(const[m,q]of Object.entries(R.mus)){if(q.x>=5||sett.has(q.id))continue;const g=G.neste(q.id,q.x,prof),s=R.ov[q.id].s;if(!g)continue;sett.add(q.id);
    const nå=q.x*3-Math.floor(q.x*3+1e-9),full=G.grenser(q.id,prof);let e=(G.trinn(q.x)+1)/3,i=Math.min(4,Math.floor(e+1e-9));const til=e>=5?full[4]:(i?full[i-1]:0)+(full[i]-(i?full[i-1]:0))*(e-i);l.push({m,id:q.id,x:q.x,til:G.trinn(q.x)+1,mål:g,del:nå,s,gap:til/R.ov[q.id].e-1})}
  return l.sort((a,b)=>a.gap-b.gap).slice(0,n)}
