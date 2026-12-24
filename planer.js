// Mine økter: øktene du setter sammen selv, og siden der du lager dem.
// Alt ligger i ett dokument: {e,eier,l:[{id,navn,o,ov:[{id,n}]}]}. n = antall sett, o = laget, e = sist endret. Nyeste endring vinner.
import M from'./muskler.js';import O from'./ovelser.js';import{el,kn,hjelp,si,volum,startPlan,sistGjort,hviletid}from'./trening.js';
const oid=Object.fromEntries(O.map(o=>[o.id,o])),les=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},husk=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},kopi=x=>JSON.parse(JSON.stringify(x));
export const MALER=[['Helkropp',['kneboy','benkpress','kabelroing','rdl','sidehev','skraacurl','triceps_over']],['Overkropp',['skraabenk','nedtrekk','benkpress','kabelroing','sidehev','skraacurl','triceps_over']],['Underkropp',['kneboy','rdl','legext','legcurl_sitt','abd_maskin','taahev_staa']],['Press',['benkpress','skraabenk_smith','skulderpress','sidehev','triceps_over','pushdown_tau']],['Trekk',['nedtrekk','maskinroing','hantelroing','omv_maskin','skraacurl','hammercurl']]];

/* ---------- lagring ---------- */
let P=les('ma-planer',{e:0,l:[]}),pb=null,prøv=0;
const send=()=>{if(!pb||!P.e)return;const{eier:_,...d}=kopi(P);pb.doc('meg').set(d).then(()=>prøv=0,()=>{if(prøv++<6)setTimeout(send,4000*prøv)})};
const lagreAlle=()=>{P.e=Math.max(Date.now(),(P.e||0)+1);husk('ma-planer',P);send()};
export function kobl(db,eier,lytt){if(P.eier&&P.eier!==eier)P={e:0,l:[]};P.eier=eier;pb=db.collection('data/users/'+eier+'/lister/planer');
  pb.onSnapshot(s=>{const d=s.docs.find(x=>x.id==='meg')?.data();if(d&&(d.e||0)>(P.e||0)){P={...kopi(d),eier};husk('ma-planer',P);lytt()}else if(P.e&&(d?.e||0)<P.e&&!s.metadata?.fromCache)send()},()=>{})}
addEventListener('online',send);
export const alle=()=>P.l,finnPlan=id=>P.l.find(p=>p.id===id);
export function lagrePlan(p){const i=P.l.findIndex(x=>x.id===p.id),q={id:p.id,navn:p.navn,o:p.o||Date.now(),ov:p.ov.map(x=>({id:x.id,n:x.n}))};i<0?P.l.push(q):P.l[i]=q;lagreAlle();return q}
export function slettPlan(id){const i=P.l.findIndex(p=>p.id===id);if(i<0)return;const[p]=P.l.splice(i,1);lagreAlle();return()=>{P.l.splice(i,0,p);lagreAlle()}}
// økter fra en sikkerhetskopi legges til. De du alt har, blir stående
export function flett(l){let n=0;for(const p of l)if(!finnPlan(p.id)){P.l.push(p);n++}if(n)lagreAlle();return n}
export const nyId=()=>'p'+Date.now().toString(36);
// samme øvelser og like mange sett?
export const lik=(a,b)=>a.length===b.length&&a.every((x,i)=>x.id===b[i].id&&x.n===b[i].n);

/* ---------- regnestykker ---------- */
// hvert sett tar rundt 40 sekunder, og så kommer pausen
export const minutter=ov=>Math.max(5,Math.round(ov.reduce((n,x)=>n+x.n,0)*(hviletid()+40)/300)*5);
export const antSett=ov=>ov.reduce((n,x)=>n+x.n,0);
export const planVolum=ov=>volum([{ov:ov.map(x=>({id:x.id,sett:Array(x.n).fill({t:1})}))}]);
// kroppsdelene i hurtigvalget, med musklene som bestemmer hvilken øvelse som foreslås
const DELER=[['Bryst',['pec_midt','pec_ovre']],['Rygg',['lat','trap_midt','rhomb']],['Skuldre',['delt_midt','delt_bakre','delt_fremre']],['Biceps',['bic_lang','brachialis']],['Triceps',['tri_lang','tri_lat']],['Forside lår',['vast_lat','rectus_fem']],['Bakside lår',['bf_lang','semitend']],['Sete',['glut_max','glut_med']],['Legger',['gastro_med','soleus']],['Mage',['rectus_abd','obl_ytre']]].map(([n,m])=>[n,m.filter(i=>M[i])]).filter(d=>d[1].length);
const treffer=(d,id)=>oid[id].prim.some(m=>d[1].includes(m)),setti=(d,ov)=>ov.reduce((n,x)=>n+(oid[x.id]&&treffer(d,x.id)?x.n:0),0);
function nesteTil(d,ov){const med=new Set(ov.map(x=>x.id)),fam=new Set(ov.map(x=>oid[x.id]?.fam).filter(Boolean));for(let i=0;i<5;i++)for(const m of d[1]){const e=M[m].o?.[i];if(e&&!med.has(e[0])&&!(oid[e[0]].fam&&fam.has(oid[e[0]].fam)))return e}return null}
// et navn ut fra hva økta trener, så du slipper å skrive
export function navnFor(ov){const l=DELER.map(d=>[d[0],setti(d,ov)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);if(!l.length)return'Min økt';const ned=l.filter(x=>/lår|Sete|Legger/.test(x)).length,opp=l.filter(x=>/Bryst|Rygg|Skuldre|ceps/.test(x)).length;
  if(ned&&opp&&l.length>3)return'Helkropp';if(!opp&&ned>2)return'Underkropp';if(!ned&&opp>3)return'Overkropp';return l.slice(0,2).join(' og ').replace(/ og ./,x=>x.toLowerCase())}

/* ---------- siden der du lager en økt ---------- */
let U=les('ma-utkast',null);const huskU=()=>husk('ma-utkast',U);
export const utkast=()=>U&&U.ov.length&&(U.ny||!finnPlan(U.id)||!lik(U.ov,finnPlan(U.id).ov)||U.navn!==finnPlan(U.id).navn)?U:null;
export function lagUtkast(navn,ov){U={id:nyId(),navn,ny:1,ov:ov.map(x=>typeof x==='string'?{id:x,n:+oid[x].reps[0]||3}:x)};huskU();location.hash='plan-ny'}
export const planVarme=()=>U?Object.assign(planVolum(U.ov),{maks:4}):{maks:4};
export function åpne(id){if(id==='ny'){if(!U?.ny)U={id:nyId(),navn:'',ny:1,ov:[]};return true}const p=finnPlan(id);if(!p)return false;if(U?.id!==id)U={...kopi(p),ny:0};return true}
export function bygger(a,velg){
  const gml=!U.ny,navn=el('input',null,'pnavn',{'aria-label':'Navn på økten',maxlength:40,id:'pnavn',autocomplete:'off'}),info=el('p',null,'pinfo'),li=el('ol',null,'prader'),hurtig=el('div',null,'hurtig',{role:'group','aria-label':'Legg til øvelse for en kroppsdel'}),
    start=kn('Lagre og start',()=>{const p=ferdig();if(p)startPlan(p)},'hoved'),lagre=kn('Lagre',()=>{if(ferdig()){location.hash='trening';si('Økten er lagret')}},'andre'),bunn=el('div',[lagre,start],'pbunn'),tom=el('p','Legg til øvelser under. Kroppen viser hvilke muskler økten treffer.','dim');
  navn.value=U.navn;navn.oninput=()=>{U.navn=navn.value;huskU()};navn.onkeydown=e=>{if(e.key==='Enter')navn.blur()};
  const ferdig=()=>{if(!U.ov.length){si('Legg til minst én øvelse først.');return null}const p=lagrePlan({...U,navn:U.navn.trim()||navnFor(U.ov)});U=null;huskU();return p};
  const inn=(ids,hvorfor)=>{for(const i of ids)if(!U.ov.some(x=>x.id===i))U.ov.push({id:i,n:+oid[i].reps[0]||3});tegn(ids);if(hvorfor)si(hvorfor)};
  function tegn(nye=[]){huskU();const n=U.ov.length;tom.hidden=!!n;navn.placeholder=navnFor(U.ov);info.textContent=n?`${n} ${n===1?'øvelse':'øvelser'}, ${antSett(U.ov)} sett, rundt ${minutter(U.ov)} minutter`:'';
    li.replaceChildren(...U.ov.map((x,i)=>rad(x,i,nye.includes(x.id))));bunn.hidden=!n;
    hurtig.replaceChildren(...DELER.map(d=>{const s=setti(d,U.ov);return kn([d[0],s?el('b',s):null],()=>{const e=nesteTil(d,U.ov);if(!e)return si('Alle forslagene for '+d[0].toLowerCase()+' er med.');inn([e[0]],`${oid[e[0]].navn} er lagt til. ${e[3]}`)},s?'på':'',{'aria-label':`Legg til en øvelse for ${d[0].toLowerCase()}. ${s} sett nå.`})}));
    hjelp.varme(planVarme(),n?String(antSett(U.ov)):'Ny økt',n?'sett i økten':'')}
  function rad(x,i,ny){const o=oid[x.id],tall=el('b',x.n+' sett'),sett=d=>{x.n=Math.max(1,Math.min(10,x.n+d));navigator.vibrate?.(6);const f=li.children[i];tegn();li.children[i]?.querySelector(d<0?'.ned':'.opp')?.focus({preventScroll:true})};
    const drag=kn('',()=>{},'drag',{'aria-label':`Flytt ${o.navn}. Dra, eller bruk pil opp og ned.`});drag.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9h12M6 15h12"/></svg>';
    const r=el('li',[drag,hjelp.bilde(x.id),el('div',[el('h3',o.navn),el('div',[kn('−',()=>sett(-1),'ned',{'aria-label':'Ett sett mindre'}),tall,kn('+',()=>sett(1),'opp',{'aria-label':'Ett sett mer'})],'stepp')]),kn('⋯',()=>meny(x,i),'x',{'aria-label':'Flere valg for '+o.navn})],ny?'ny':'');
    const flytt=(fra,til)=>{const[q]=U.ov.splice(fra,1);U.ov.splice(til,0,q)};
    drag.onkeydown=e=>{const d=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0,t=i+d;if(!d||t<0||t>=U.ov.length)return;e.preventDefault();flytt(i,t);tegn();li.children[t].querySelector('.drag').focus()};
    drag.onpointerdown=e=>{e.preventDefault();drag.setPointerCapture(e.pointerId);const alle_=[...li.children],y0=e.clientY+scrollY,H=r.offsetHeight+parseFloat(getComputedStyle(li).rowGap||0);let til=i;r.classList.add('dras');navigator.vibrate?.(12);
      drag.onpointermove=m=>{const dy=m.clientY+scrollY-y0;r.style.transform=`translateY(${dy}px)`;til=Math.max(0,Math.min(alle_.length-1,i+Math.round(dy/H)));alle_.forEach((q,j)=>{if(q!==r)q.style.transform=j>i&&j<=til?`translateY(${-H}px)`:j<i&&j>=til?`translateY(${H}px)`:''});if(m.clientY>innerHeight-150)scrollBy(0,8);else if(m.clientY<110)scrollBy(0,-8)};
      drag.onpointerup=drag.onpointercancel=()=>{drag.onpointermove=drag.onpointerup=drag.onpointercancel=null;if(til!==i)flytt(i,til);tegn()}};
    return r}
  function meny(x,i){const o=oid[x.id],lukk=hjelp.ark(o.navn,[o.fam?kn('Bytt variant',()=>hjelp.varianter(o,id=>{if(U.ov.some((q,j)=>j!==i&&q.id===id))return si('Den varianten er alt med.');x.id=id;tegn([id])}),'bred'):null,kn('Slik gjør du øvelsen',()=>{lukk();location.hash='o-'+x.id.replace(/_/g,'-')},'bred'),
    kn('Fjern øvelsen',()=>{lukk();U.ov.splice(i,1);tegn();si(o.navn+' er fjernet','Angre',()=>{U?.ov.splice(i,0,x);if(li.isConnected)tegn()})},'fare')].filter(Boolean))}
  a.replaceChildren(el('h1',gml?'Endre økten':'Lag en økt','skjult'),navn,info,tom,li,kn('Legg til øvelser',()=>velg(ids=>inn(ids),U.ov.map(x=>x.id)),'bred leggtil'),el('h2','Raskt valg'),el('p','Trykk på en kroppsdel, så kommer den best begrunnede øvelsen som ikke er med ennå.','dim'),hurtig,
    gml?kn('Slett økten',()=>{const id=U.id,nv=U.navn,tilb=slettPlan(id);U=null;huskU();location.hash='trening';si(`${nv} er slettet`,'Angre',()=>{tilb?.();hjelp.nytt()})},'fare'):utkast()?kn('Forkast utkastet',()=>{const g=U;U=null;huskU();location.hash='trening';si('Utkastet er forkastet','Angre',()=>{U=g;huskU();hjelp.nytt()})},'fare'):'',bunn);
  tegn()}

/* ---------- lista på treningssiden ---------- */
const bilder=ov=>el('span',ov.slice(0,3).map(x=>hjelp.bilde(x.id)),'trebilder',{'aria-hidden':'true'});
export const strimmel=ov=>el('div',ov.slice(0,7).map(x=>hjelp.bilde(x.id)),'strimmel',{'aria-hidden':'true'});
export function rader(){return el('div',P.l.map(p=>{const s=kn('',()=>startPlan(p),'start',{'aria-label':'Start '+p.navn});s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
  return el('div',[el('a',[bilder(p.ov),el('span',[el('b',p.navn),el('small',`${p.ov.length} ${p.ov.length===1?'øvelse':'øvelser'}, ${antSett(p.ov)} sett`),el('small',sistGjort(p)?.tekst||'Ikke prøvd ennå')])],null,{href:'#plan-'+p.id,'aria-label':`Endre ${p.navn}`}),s],'prad')}),'mine')}
// den det er lengst siden. Økter som ikke er rørt på tre uker, står over så lenge andre er i bruk
export function nestePlan(){const nå=Date.now(),l=P.l.filter(p=>p.ov.some(x=>oid[x.id])).map(p=>({p,t:sistGjort(p)?.t||0})),f=l.filter(x=>nå-(x.t||x.p.o||0)<21*864e5);return(f.length?f:l).sort((a,b)=>a.t-b.t)[0]?.p}
