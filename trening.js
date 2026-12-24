// Treningsloggen: lagring, aktiv økt, historikk og utvikling.
// Hver økt er ett dokument: {id,e,dag,start,slutt,navn,ov:[{id,sett:[{kg,r,t}]}],plan}. kg = kilo, r = repetisjoner eller sekunder, t = 1 når settet er gjort, e = sist endret, plan = id-en til økten den ble startet fra.
import M from './muskler.js';import O from './ovelser.js';import*as G from'./rang.js';import*as S from'./stang.js';import*as P from'./planer.js';import*as Z from'./spill.js';
const $=i=>document.getElementById(i),oid=Object.fromEntries(O.map(o=>[o.id,o]));
export const erTid=o=>/\d–\d+ sek/.test(o.reps);
export const el=(n,tx,kl,att)=>{const x=document.createElement(n);if(tx!=null)x.append(...[].concat(tx).filter(y=>y!=null));if(kl)x.className=kl;for(const a in att)x.setAttribute(a,att[a]);return x};
export const kn=(tx,f,kl='',att)=>{const b=el('button',tx,'kn '+kl,{type:'button',...att});b.onclick=f;return b};
const dagen=(d=new Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fra=s=>new Date(s+'T12:00'),nf=(x,d=1)=>x.toLocaleString('nb-NO',{maximumFractionDigits:d}),dato=(s,o={weekday:'short',day:'numeric',month:'short'})=>fra(s).toLocaleDateString('nb-NO',o);
const klokke=s=>{s=Math.max(0,Math.round(s));const t=s/3600|0,m=(s/60|0)%60;return(t?t+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
const mnd=(n,e,f)=>n+' '+(n===1?e:f),kopi=x=>JSON.parse(JSON.stringify(x)),url=s=>s.replace(/_/g,'-');
const lok={les(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},sett(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

/* ---------- lagring ---------- */
let okter={},usendt=lok.les('ma-usendt',{}),basis=null,eier=null,lytt=()=>{},status='',sender={},klar=false,red=null,igjen=0;
for(const i in usendt)if(!usendt[i].slettet)okter[i]=usendt[i];
const ferdige=()=>Object.values(okter).filter(o=>o.slutt).sort((a,b)=>b.start-a.start);
export const aktiv=()=>Object.values(okter).filter(o=>!o.slutt).sort((a,b)=>b.e-a.e)[0]||null;
export const finn=i=>okter[i];
// det linja over menyen viser mens en økt er i gang
export const pågår=()=>{const o=aktiv();return o&&{navn:o.navn,tid:klokke((Date.now()-o.start)/1000),gjort:antall(o),alle:o.ov.reduce((n,x)=>n+x.sett.length,0)}};
async function send(id){
  if(!basis||sender[id]||!usendt[id])return;sender[id]=1;const d=usendt[id],e=d.e;
  try{if(d.slettet)await basis.doc(id).delete();else{const{eier:_,...r}=kopi(d);await basis.doc(id).set(r)}
    if(usendt[id]?.e===e){delete usendt[id];lok.sett('ma-usendt',usendt)}igjen=0;meld('')}
  catch(x){console.warn('lagring',x);igjen++;meld('Ikke lagret på kontoen ennå. Økten ligger trygt på telefonen, og appen prøver igjen.')}
  sender[id]=0;if(usendt[id])setTimeout(()=>send(id),Math.min(60000,igjen?4000*igjen:50))}
let vent={};
function lagre(o,straks=true){o.e=Math.max(Date.now(),(o.e||0)+1);okter[o.id]=o;usendt[o.id]=o;if(eier)o.eier=eier;lok.sett('ma-usendt',usendt);clearTimeout(vent[o.id]);vent[o.id]=setTimeout(()=>send(o.id),straks?0:1500)}
function slett(id){const o=okter[id];delete okter[id];usendt[id]={slettet:1,e:Date.now(),eier};lok.sett('ma-usendt',usendt);send(id);return o}
function meld(t){if(t===status)return;status=t;const v=$('varsel');if(v){v.textContent=t;v.hidden=!t}}
export async function start(nytt){lytt=nytt;
  if(!window.claude?.use){if(!window.MA_APP)meld('Åpne appen fra Claude for å lagre øktene på kontoen din. Nå lagres de bare på denne telefonen.');return}
  const tid=setTimeout(()=>{if(!klar)meld('Får ikke kontakt med lagringen ennå. Økter du logger nå, blir lagret når kontakten er tilbake.')},10000);
  try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);eier=db&&await user?.id();
    if(!eier){clearTimeout(tid);return meld('Logg inn på Claude for å lagre øktene på kontoen din. Nå lagres de bare på denne telefonen.')}
    for(const i in usendt)if(usendt[i].eier&&usendt[i].eier!==eier){if(okter[i])delete okter[i];delete usendt[i]}
    basis=db.collection('data/users/'+eier+'/lister/okter');P.kobl(db,eier,()=>lytt());
    pbasis=db.collection('data/users/'+eier+'/lister/profil');pbasis.onSnapshot(s=>{const d=s.docs.find(x=>x.id==='meg')?.data();if(d?.kg&&(!prof||(d.e||0)>(prof.e||0))){prof={kg:d.kg,kj:d.kj,e:d.e};lok.sett('ma-profil',prof);lytt()}else if(prof&&(!d||(d.e||0)<prof.e)&&!s.metadata?.fromCache)pbasis.doc('meg').set(prof).catch(()=>{})},()=>{});
    basis.onSnapshot(s=>{const ny={};for(const d of s.docs){const x=kopi(d.data());x.id=d.id;ny[d.id]=x}
      for(const i in usendt){const u=usendt[i];if(ny[i]&&ny[i].e>u.e){delete usendt[i];continue}if(u.slettet)delete ny[i];else ny[i]=u}
      for(const i in ny)if(okter[i]&&okter[i].e===ny[i].e)ny[i]=okter[i];
      const før=JSON.stringify(Object.values(okter).map(o=>[o.id,o.e]).sort()),et=JSON.stringify(Object.values(ny).map(o=>[o.id,o.e]).sort());okter=ny;
      if(!s.metadata?.fromCache){klar=true;clearTimeout(tid);if(!igjen)meld('')}if(før!==et)lytt();for(const i in usendt)send(i)},
      ()=>meld('Mistet kontakten med lagringen. Last appen på nytt.'))}
  catch(x){clearTimeout(tid);console.warn(x);meld('Lagringen svarer ikke. Økter lagres på denne telefonen så lenge.')}}
addEventListener('online',()=>{for(const i in usendt)send(i)});

/* ---------- regnestykker ---------- */
const gjort=x=>x.sett.filter(s=>s.t);export const antall=o=>o.ov.reduce((n,x)=>n+gjort(x).length,0),kilo=o=>o.ov.reduce((n,x)=>n+(oid[x.id]&&!erTid(oid[x.id])?gjort(x).reduce((a,s)=>a+(s.kg||0)*(s.r||0),0):0),0);
export function volum(ø){const v={};for(const o of ø)for(const x of o.ov){const d=oid[x.id],n=gjort(x).length;if(!d||!n)continue;for(const m of d.prim)v[m]=(v[m]||0)+n;for(const m of d.sek)v[m]=(v[m]||0)+n*.5}return v}
export const uka=()=>{const g=new Date;g.setDate(g.getDate()-6);const s=dagen(g);return ferdige().filter(o=>o.dag>=s)};
function historikk(id,før=Infinity){return ferdige().filter(o=>o.start<før).reverse().map(o=>{const s=o.ov.filter(x=>x.id===id).flatMap(gjort);return s.length&&{o,s}}).filter(Boolean)}
const maks=s=>s.kg*(1+(s.r>1?Math.min(s.r,12)/30:0));
function mål(id,h){const o=oid[id];if(erTid(o))return{n:'Lengste tid',e:'sek',f:s=>s.r||0};if(h.some(x=>x.s.some(s=>s.kg>0)))return{n:'Beregnet maks for én repetisjon',e:'kg',f:s=>s.kg>0?maks(s):0};return{n:'Flest repetisjoner',e:'reps',f:s=>s.r||0}}
const best=(m,s)=>Math.max(...s.map(m.f));
function rekorder(o){const r=[];for(const x of o.ov){const g=gjort(x);if(!g.length||!oid[x.id])continue;const f=historikk(x.id,o.start);if(!f.length)continue;const m=mål(x.id,[...f,{s:g}]),a=Math.max(...f.map(h=>best(m,h.s))),b=best(m,g);if(a>0&&b>a*1.001)r.push([oid[x.id].navn,m,a,b])}return r}
// «60 kg: 8, 8, 8» i stedet for å gjenta vekta
const settliste=(o,l)=>{const g=[];for(const s of l){const x=g.at(-1);x&&(x.kg||0)===(s.kg||0)?x.r.push(s.r):g.push({kg:s.kg,r:[s.r]})}const e=erTid(o)?' sek':'';return g.map(x=>x.kg?`${nf(x.kg,2)} kg: ${x.r.join(', ')}${e}`:`${x.r.join(', ')}${e||' reps'}`).join('. ')};
const forrige=(id,før)=>historikk(id,før).pop();

/* ---------- nivå, oppdrag og veien til neste rang ---------- */
export const spill=()=>Z.regn(ferdige(),dagen());
const TEGN={manual:'M3 9.5v5M6 7v10M18 7v10M21 9.5v5M6 12h12',sikt:'M12 3v4M12 17v4M3 12h4M17 12h4M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7',lyn:'M13 3 5 14h6l-1 7 8-11h-6l1-7Z',lag:'M12 4 3 9l9 5 9-5-9-5ZM3 14l9 5 9-5',pluss:'M12 5v14M5 12h14',flamme:'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2.5 1.5-4 2.5-5 .3 2 1.2 3 2.2 3C12 9.5 10.5 6 12 3Z',hake:'M5 12.5 10 17l9-10'};
const tegn_=(n,kl='')=>{const s=el('span',null,'ti '+kl,{'aria-hidden':'true'});s.innerHTML=`<svg viewBox="0 0 24 24"><path d="${TEGN[n]}"/></svg>`;return s};
const bar=(x,kl='')=>el('i',el('i',null,null,{style:`transform:scaleX(${Math.max(0,Math.min(1,x)).toFixed(4)})`}),'xbar '+kl);
const trinnTekst=n=>G.tekst(n/3+1e-6);
// stanga: én skive for hvert trinn i metallet du er på, og den neste fylles mens du nærmer deg
const mot=x=>x*3-Math.floor(x*3+1e-9);
function stang(x){const n=x==null?0:G.nivå(x),t=x==null?-1:x>=5?2:Math.floor((x-n)*3+1e-9),sk=(r,q,k='')=>el('i',null,'skv '+k,{'data-r':r,style:`--q:${q}`});
  return el('span',[el('i',null,'hylse'),...[0,1,2].map(i=>sk(n,i<=t?1:i===t+1&&x!=null?mot(x):0,i<=t?'paa':i===t+1?'nst':'')),n<5?sk(n+1,t===2?mot(x):0,'opp'+(t===2?' nst':'')):null].filter(Boolean),'stang',{'aria-hidden':'true'})}
// kortet øverst: rangen, nivået og uken i ett
function statuskort(f,R,s){const p=profil(),x=R.hel,del=x==null?0:x>=5?1:x*3-Math.floor(x*3+1e-9);
  const navn=p?(x==null?'Ingen rang ennå':G.tekst(x)):'Finn rangen din',under=!p?'Legg inn kroppsvekta, så ser du hvor sterk hver muskel er.':x==null?'Logg et sett med vekt, så er du i gang.':x>=5?'Øverste rang. Sterkt.':`${Math.round(del*100)} % av veien til ${trinnTekst(G.trinn(x)+1)}`;
  return el('section',[el('a',[G.emblem(p?x:null,'stor'),el('span',[el('small',p&&x!=null?'Kroppsrangen din':''),el('b',navn),el('small',under)]),stang(p?x:null)],'rk',{href:'#rang','data-r':p&&x!=null?G.nivå(x):-1}),
    el('div',[el('div',[el('b','Nivå '+s.n),el('span',`${nf(s.inne,0)} av ${nf(s.av,0)} poeng`)],'nrad'),bar(s.del)],'nk',{role:'img','aria-label':`Nivå ${s.n}. ${s.igjen} poeng til nivå ${s.n+1}.`})],'status')}
const harAv=x=>`${nf(Math.min(x.har,x.mål))} av ${x.mål}`;
const oppdragene=s=>el('div',s.oppdrag.map(x=>el(x.m?'a':'div',[tegn_(x.klar?'hake':x.ikon),el('span',[el('b',x.navn),el('small',x.klar?'Fullført':(x.om?x.om+(x.mål>1?`. ${harAv(x)}`:''):harAv(x))),x.klar||x.mål===1?null:bar(x.har/x.mål)]),el('b','+'+Z.XP.oppdrag,'pg')],'opd'+(x.klar?' ok':''),x.m?{href:'#m-'+url(x.m)}:{})),'opdr');
const kravTekst=n=>`${n.pluss?(n.kg?nf(n.kg)+' kg ekstra':'Kroppsvekt'):nf(n.kg)+' kg'} × ${n.r}`;
const veien=l=>el('div',l.map(q=>el('a',[el('div',[G.emblem(q.x,'liten'),bar(q.del,'gull'),G.emblem(q.til/3+1e-6,'liten')],'vei'),el('b',M[q.m].n),el('span',kravTekst(q.mål),'krv'),el('small',`i ${oid[q.id].navn.toLowerCase()} gir ${trinnTekst(q.til)}`)],'vkort',{href:'#o-'+url(q.id)})),'veier');
// under settene: hva som gir neste rang på denne øvelsen
function rangTips(id){const p=profil();if(!p||!G.har(id))return null;const q=rang().ov[id],n=q&&q.x<5&&G.neste(id,q.x,p);return n?el('p',[G.emblem((G.trinn(q.x)+1)/3+1e-6,'mini'),el('span',[el('b',kravTekst(n)),` gir ${trinnTekst(G.trinn(q.x)+1)}`])],'jakt tips'):null}
function medalje([n,x,m,k]){const q=Math.max(0,Math.min(1,x/m));return el('li',[el('i',el('span',k),null,{style:`--q:${q*100}%`}),el('b',n),el('small',q>=1?'Låst opp':m===1?'Ikke ennå':`${nf(Math.max(0,x),x<10?1:0)} av ${nf(m,0)}`)],q>=1?'ok':'')}
const nesteMerker=(b,n=3)=>b.filter(x=>x[1]<x[2]).sort((a,c)=>c[1]/c[2]-a[1]/a[2]).slice(0,n);

/* ---------- flytting og sikkerhetskopi ---------- */
const pakke=()=>JSON.stringify({app:'muskelatlas',v:1,laget:Date.now(),okter:ferdige().map(({eier:_,...o})=>o),planer:P.alle(),profil:prof});
// alt som hentes inn, sjekkes felt for felt før det lagres
function hentInn(t){let d;try{d=JSON.parse(t.trim())}catch{return si('Teksten er ikke en hel kopi. Kopier på nytt, og lim inn alt.')}
  if(d?.app!=='muskelatlas'||!Array.isArray(d.okter))return si('Dette er ikke treningsdata fra Muskelatlas.');
  const tl=(x,m)=>x==null||x===''||!Number.isFinite(+x)?null:Math.max(0,Math.min(m,+x)),id=x=>typeof x==='string'&&/^[\w-]{1,40}$/.test(x),navn=x=>String(x||'Økt').slice(0,40),her=[];let n=0;
  for(const o of d.okter){if(!id(o?.id)||!/^\d{4}-\d\d-\d\d$/.test(o.dag)||!tl(o.start,9e12)||!tl(o.slutt,9e12)||!Array.isArray(o.ov))continue;const e=tl(o.e,9e12)||o.slutt;if(okter[o.id]&&okter[o.id].e>=e)continue;
    const y={id:o.id,e,dag:o.dag,start:+o.start,slutt:+o.slutt,navn:navn(o.navn),...(id(o.plan)?{plan:o.plan}:{}),ov:o.ov.filter(x=>oid[x?.id]&&Array.isArray(x.sett)).map(x=>({id:x.id,sett:x.sett.slice(0,40).map(s=>({kg:tl(s?.kg,2000),r:tl(s?.r,9999),t:s?.t?1:0}))}))};
    if(!y.ov.length)continue;if(eier)y.eier=eier;okter[y.id]=usendt[y.id]=y;her.push(y.id);n++}
  lok.sett('ma-usendt',usendt);for(const i of her)send(i);
  const pl=P.flett((Array.isArray(d.planer)?d.planer:[]).filter(p=>id(p?.id)&&Array.isArray(p.ov)).map(p=>({id:p.id,navn:navn(p.navn),o:tl(p.o,9e12)||Date.now(),ov:p.ov.filter(x=>oid[x?.id]).map(x=>({id:x.id,n:Math.round(tl(x.n,10))||3}))})).filter(p=>p.ov.length));
  if(!prof&&d.profil&&tl(d.profil.kg,250)>=30&&['m','k'].includes(d.profil.kj))settProfil({kg:+d.profil.kg,kj:d.profil.kj});
  $('velger').close();lytt();si(n||pl?`Hentet inn ${mnd(n,'økt','økter')}${pl?` og ${mnd(pl,'plan','planer')}`:''}.`:'Du har alt dette fra før.')}
function flytt(){const app=!!window.MA_APP,n=ferdige().length,felt=el('textarea',null,'kopifelt',{'aria-label':'Treningsdata',placeholder:'Lim inn her',rows:4,spellcheck:'false',autocapitalize:'off'}),ut=el('textarea',null,'kopifelt',{'aria-label':'Treningsdata du kan kopiere',readonly:'',rows:4});ut.hidden=true;
  const kopier=async()=>{const t=pakke();try{await navigator.clipboard.writeText(t);si('Treningsdataene er kopiert.')}catch{ut.value=t;ut.hidden=false;ut.focus();ut.select();let ok=false;try{ok=document.execCommand('copy')}catch{}si(ok?'Treningsdataene er kopiert.':'Marker teksten og velg Kopier.')}};
  const fil=async()=>{const f=new File([pakke()],`muskelatlas-${dagen()}.json`,{type:'application/json'});try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}}catch(x){if(x.name==='AbortError')return}const a=el('a',null,null,{href:URL.createObjectURL(f),download:f.name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)};
  const velg=el('input',null,null,{type:'file',accept:'.json,application/json',hidden:''});velg.onchange=async()=>{if(velg.files[0])hentInn(await velg.files[0].text())};
  hjelp.ark('Flytt eller ta kopi',[el('p',n||P.alle().length?`Kopien inneholder ${[mnd(n,'ferdig økt','ferdige økter'),P.alle().length?mnd(P.alle().length,'egen plan','egne planer'):'',prof?'kroppsvekta di':''].filter(Boolean).join(', ').replace(/, ([^,]*)$/,' og $1')}.`:'Du har ingen økter å kopiere ennå.','dim'),el('div',[kn('Kopier treningsdata',kopier,'hoved'),app?kn('Lagre som fil',fil,'bred'):null].filter(Boolean)),ut,
    el('h2','Hent inn'),el('p','Lim inn det du kopierte. Øktene du har fra før, blir stående.','dim'),felt,el('div',[kn('Hent inn øktene',()=>felt.value.trim()?hentInn(felt.value):si('Lim inn treningsdataene først.'),'bred'),app?kn('Velg fil',()=>velg.click(),'bred stille'):null,app?velg:null].filter(Boolean))])}

/* ---------- oversikt ---------- */
function ny(navn,ids){const n=Date.now(),o={id:'t'+n.toString(36),e:n,dag:dagen(),start:n,slutt:null,navn,ov:ids.map(i=>nyOv(i))};lagre(o);red=null;location.hash='okt'}
const nyOv=(id,n)=>({id,sett:Array.from({length:n||+oid[id].reps[0]||3},()=>({kg:null,r:null,t:0}))});
const varsel=()=>{const p=el('p',status,'varsel',{id:'varsel',role:'status'});p.hidden=!status;return p};
export const hjelp={};
// økta det er lengst siden du gjorde, blant de tre navnene du bruker mest nå
function nesteØkt(f){const s=new Map;for(const o of f)if(!s.has(o.navn)&&s.size<3&&(!s.size||(Date.now()-o.start)<21*864e5))s.set(o.navn,o);return[...s.values()].pop()}
const siden=o=>{const d=Math.round((fra(dagen())-fra(o.dag))/864e5);return d<1?'Sist i dag':d===1?'Sist i går':`Sist for ${d} dager siden`};
const gjenta=o=>{const n=Date.now(),y={id:'t'+n.toString(36),e:n,dag:dagen(),start:n,slutt:null,navn:o.navn,...(o.plan?{plan:o.plan}:{}),ov:o.ov.map(x=>nyOv(x.id,x.sett.length))};lagre(y);red=null;location.hash='okt'};
function ukestripe(f){const m=new Date;m.setHours(12,0,0,0);m.setDate(m.getDate()-(m.getDay()+6)%7);return el('div',['ma','ti','on','to','fr','lø','sø'].map((n,i)=>{const d=new Date(m);d.setDate(d.getDate()+i);const s=dagen(d),o=f.find(o=>o.dag===s),nå=s===dagen();return el(o?'a':'span',[el('small',n),el('b',d.getDate())],(o?'tr ':'')+(nå?'idag':''),{...(o?{href:'#h-'+o.id}:{}),'aria-label':`${n} ${d.getDate()}.${o?', '+o.navn:''}`})}),'uke')}
// når en lagret økt sist ble gjort
export function sistGjort(p){const o=ferdige().find(o=>o.plan===p.id||!o.plan&&o.navn===p.navn);return o?{t:o.start,o,tekst:siden(o)}:null}
export function startPlan(p){const g=aktiv();if(g){si(`${g.navn} pågår alt.`,'Gå til den',()=>{red=null;location.hash='okt'});return}
  const n=Date.now(),o={id:'t'+n.toString(36),e:n,dag:dagen(),start:n,slutt:null,navn:p.navn,plan:p.id,ov:p.ov.filter(x=>oid[x.id]).map(x=>nyOv(x.id,x.n))};$('si').hidden=true;lagre(o);red=null;hentet=null;location.hash='okt'}
export function oversikt(a){
  const u=uka(),v=volum(u),f=ferdige(),k=aktiv(),l=Object.entries(v).sort((x,y)=>y[1]-x[1]),pl=P.alle(),np=P.nestePlan(),ns=np?null:nesteØkt(f),ut=P.utkast();
  const kort=(over,navn,ov,under,knapp,strek)=>el('section',[el('p',over,'over'),el('h2',navn),P.strimmel(ov),el('p',under,'dim'),strek==null?jakt(ov):null,strek==null?null:el('i',el('i',null,null,{style:`transform:scaleX(${strek})`}),'fremd2'),knapp],'neste');
  const R=rang(),s=spill(),nær=profil()?Z.nærmest(R,prof):[],gir=n=>`Gir rundt ${nf(Math.min(n,Z.XP.maks)*Z.XP.sett+Z.XP.økt,0)} poeng.`;
  // er en av øvelsene i økta nær en ny rang, er det dagens mål
  const jakt=ov=>{const q=nær.find(q=>q.gap<.12&&ov.some(x=>x.id===q.id));return q?el('p',[G.emblem(q.til/3+1e-6,'mini'),el('span',[el('b',`${kravTekst(q.mål)} i ${oid[q.id].navn.toLowerCase()}`),` gir ${trinnTekst(q.til)} på ${M[q.m].n.toLowerCase()}.`])],'jakt'):null};
  a.replaceChildren(el('h1','Trening','skjult'),varsel(),statuskort(f,R,s));
  if(k){const alle=k.ov.reduce((n,x)=>n+x.sett.length,0),g=antall(k);a.append(kort('Pågår nå',k.navn,k.ov,`${g} av ${alle} sett er gjort.`,kn('Fortsett økten',()=>{red=null;location.hash='okt'},'hoved'),alle?g/alle:0))}
  else if(np)a.append(kort('Neste økt',np.navn,np.ov,`${mnd(np.ov.length,'øvelse','øvelser')}, ${P.antSett(np.ov)} sett, rundt ${P.minutter(np.ov)} minutter. ${sistGjort(np)?.tekst||'Ikke prøvd ennå'}. ${gir(P.antSett(np.ov))}`,kn('Start økten',()=>startPlan(np),'hoved')));
  else if(ns)a.append(kort('Neste økt',ns.navn,ns.ov,`${mnd(ns.ov.length,'øvelse','øvelser')}. ${siden(ns)}. ${gir(ns.ov.reduce((n,x)=>n+x.sett.length,0))}`,el('div',[kn('Start økten',()=>gjenta(ns),'hoved'),kn('Lagre som min økt',()=>lagreSom(ns),'bred')])));
  if(!k&&!np&&!ns&&!ut&&!pl.length)a.append(el('section',[el('p','Første økt','over'),el('h2','Kom i gang'),el('p','Sett sammen en økt selv, eller velg et ferdig forslag lenger ned. Den første økten gir deg nivå, poeng og de første rangene.','dim'),kn('Lag en økt',()=>location.hash='plan-ny','hoved')],'neste'));
  a.append(el('div',[ukestripe(f),s.rad?el('p',[tegn_('flamme'),s.rad===1&&s.denne?'Første uke på rekka er i boks':`${s.rad} ${s.rad===1?'uke':'uker'} på rad${s.denne?'':'. Tren én gang denne uka for å holde rekka'}`],'rekke'):null],'denneuka'),el('div',[el('h2','Ukens oppdrag'),el('span',`${s.oppdrag.filter(x=>x.klar).length} av ${s.oppdrag.length}`)],'h2rad'),oppdragene(s));
  if(nær.length)a.append(el('div',[el('h2','Nærmest ny rang'),el('a','Se alle',null,{href:'#rang'})],'h2rad'),veien(nær));
  a.append(el('div',[el('h2','Mine økter'),pl.length||ut?kn('Ny økt',()=>location.hash='plan-ny','liten'):null],'h2rad'));
  if(ut?.ny||ut&&P.finnPlan(ut.id))a.append(el('a',[el('span',[el('b',ut.navn||P.navnFor(ut.ov)),el('small','Ikke lagret ennå')]),el('span','Fortsett')],'mrad utkast',{href:'#plan-'+(ut.ny?'ny':ut.id)}));
  if(pl.length)a.append(P.rader());
  else a.append(el('p','Sett sammen økten én gang. Etterpå starter du den med ett trykk, og appen husker vekt og reps fra sist.','dim'),kn('Lag en økt',()=>location.hash='plan-ny','bred'));
  a.append(el('h2','Ferdige forslag'),el('div',P.MALER.map(([n,ids])=>kn([hjelp.bilde(n==='Underkropp'?'rdl':n==='Press'?'skulderpress':ids[0]),el('b',n),el('small',mnd(ids.length,'øvelse','øvelser'))],()=>P.lagUtkast(n,ids),'plan',{'aria-label':`${n}. Se og tilpass forslaget.`})),'planer'),
    k?'':kn('Start tom økt',()=>ny('Økt',[]),'bred stille'));
  {const b=merker(R),nr=b.filter(x=>x[1]>=x[2]).length;a.append(el('div',[el('h2','Belønninger'),el('a',`${nr} av ${b.length} låst opp`,null,{href:'#rang'})],'h2rad'),el('ul',nesteMerker(b).map(medalje),'medaljer'))}
  a.append(el('h2','Siste 7 dager'));
  a.append(el('div',[[u.length,u.length===1?'økt':'økter'],[u.reduce((n,o)=>n+antall(o),0),'sett'],[nf(u.reduce((n,o)=>n+kilo(o),0),0),'kg løftet']].map(([b,x])=>el('div',[el('b',b),x])),'tall'));
  if(l.length){const rad=([i,n])=>el('a',[el('span',M[i].n),el('b',nf(n)),el('i',el('i',null,n>=10?'nok':'',{style:`width:${Math.min(100,n*10)}%`}))],'vol',{href:'#m-'+url(i)});
    a.append(el('h2','Sett per muskel'),el('div',l.slice(0,5).map(rad)));
    if(l.length>5)a.append(el('details',[el('summary','Vis alle '+l.length+' musklene'),el('div',l.slice(5).map(rad))]));a.append(el('p',`Målet er 10 sett i uka, og da lyser muskelen ${hjelp.gull().toLowerCase()} på kroppen over. Muskler som hjelper til, får et halvt sett.`,'dim'))}
  if(f.length>1)a.append(el('h2','Økter per uke'),uker(f));
  if(f.length){a.append(el('h2','Historikk'));const r=o=>el('a',[el('span',[el('b',o.navn),el('small',dato(o.dag))]),el('span',[mnd(antall(o),'sett','sett'),el('small',kilo(o)?nf(kilo(o),0)+' kg':'')],'h')],'mrad okt',{href:'#h-'+o.id});
    a.append(el('div',f.slice(0,5).map(r)));if(f.length>5)a.append(el('details',[el('summary','Vis '+(f.length-5)+' eldre'),el('div',f.slice(5).map(r))]))}
  a.append(el('h2',window.MA_APP?'Sikkerhetskopi':'Flytt øktene dine'),el('p',window.MA_APP?'Øktene ligger bare på denne telefonen. Lagre en kopi av og til, eller hent inn øktene fra Muskelatlas i Claude.':'Ta en kopi, eller ta med øktene til iPhone-appen.','dim'),kn('Flytt eller ta kopi',flytt,'bred'))}
// en økt fra historikken blir til en lagret økt
const somPlan=o=>o.ov.filter(x=>oid[x.id]).map(x=>({id:x.id,n:Math.min(10,Math.max(1,x.sett.length))}));
function lagreSom(o){const ov=somPlan(o),p=P.lagrePlan({id:P.nyId(),navn:o.navn==='Økt'?P.navnFor(ov):o.navn,ov});o.plan=p.id;lagre(o);si(`${p.navn} ligger nå i Mine økter`,'Endre',()=>location.hash='plan-'+p.id);lytt()}
function uker(f){const m=new Date;m.setHours(12,0,0,0);m.setDate(m.getDate()-(m.getDay()+6)%7);const u=[...Array(8)].map((_,i)=>{const a=new Date(m);a.setDate(a.getDate()-(7-i)*7);const b=new Date(a);b.setDate(b.getDate()+7);return[a,f.filter(o=>o.dag>=dagen(a)&&o.dag<dagen(b)).length]}),t=Math.max(3,...u.map(x=>x[1]));
  return el('div',u.map(([a,n],i)=>el('div',[el('b',n||''),el('i',null,i===7?'naa':'',{style:`height:${n/t*84}px`}),el('small',i===7?'nå':a.getDate()+'.'+(a.getMonth()+1)+'.')],null,{'aria-label':`Uken fra ${a.getDate()}.${a.getMonth()+1}.: ${mnd(n,'økt','økter')}`,role:'img'})),'uker')}

/* ---------- økta du holder på med: én øvelse og ett sett om gangen ---------- */
export const hviletid=()=>lok.les('ma-hvile',120);let slutt=0,hele=120,klokker=null,iØ=0,iS=null,hentet=null,visHvile=null,tKø=0,startet=0;
const denne=()=>red?okter[red]:aktiv(),ferdigOv=x=>x.sett.length&&x.sett.every(s=>s.t),førsteUgjort=o=>{const i=o.ov.findIndex(x=>!ferdigOv(x));return i<0?Math.max(0,o.ov.length-1):i};
export const øktOv=()=>oid[denne()?.ov[iØ]?.id]?.id??null,harØkt=()=>!!denne();
/* Forslag til settet: det du gjorde sist. Klarte du øverste tall på alle settene, er det på tide med litt mer vekt. */
const spenn=o=>(o.reps.split(' × ')[1]?.match(/\d+/g)||[8]).map(Number);
function forslag(o,x,n){const d=oid[x.id],u=S.utstyr(d),tid=erTid(d),[lav,høy=lav]=spenn(d),f=forrige(x.id,o.start),e=x.sett.slice(0,n).filter(s=>s.t).pop();
  const klar=f&&!tid&&f.s.length>1&&f.s.every(s=>s.kg>0&&s.r>=høy)&&f.s.every(s=>s.kg===f.s[0].kg),p=f?.s[Math.min(n,f.s.length-1)];
  const start=u.t==='stang'?u.bar||10:u.t==='hantel'?6:u.t==='magasin'?20:null;
  return{f,klar,lav,høy,kg:e?e.kg??null:klar?f.s[0].kg+S.hopp(u,f.s[0].kg):p?p.kg??null:start,r:klar?(e?.r??lav):p?.r??e?.r??lav}}
// lagrer settet, starter pausen og feirer rekord eller ny rang
function settGjort(o,x,s,v,tegn){const d=oid[x.id],rf=rang(),h=historikk(x.id,o.start);Object.assign(s,{kg:v.kg||null,r:v.r,t:1});const ro=o.slutt?[]:G.opp(rf,rang()),m=h.length&&mål(x.id,[...h,{s:[s]}]),b=m&&Math.max(...h.map(q=>best(m,q.s))),rek=b>0&&m.f(s)>b*1.001&&!x.sett.some(q=>q!==s&&q.t&&m.f(q)>=m.f(s));
  if(!o.slutt){hele=hviletid();slutt=Date.now()+hele*1000;startet=Date.now()}lagre(o);tegn();hjelp.effekt(ro.length?3:rek?2:1);
  const stig=ro.find(q=>q.ny&&q.før!=null);if(stig)ro.splice(ro.indexOf(stig),1),ro.unshift(stig);if(stig)fest([G.emblem(ro[0].x,'stor snurr'),el('b',G.tekst(ro[0].x)),el('span',M[ro[0].m].n+' gikk opp i rang','g')],2600);else if(ro.length)si(`${ro[0].før==null?'Første rang: ':'Opp i rang: '}${M[ro[0].m].n.toLowerCase()}, ${G.tekst(ro[0].x)}`);else if(rek)si(`Ny rekord i ${d.navn.toLowerCase()}!`);return stig}
// lista viser hele økta på én side, figuren viser ett sett om gangen
export const visFigur=()=>!!denne()&&lok.les('ma-visning','liste')==='figur';
const byttVisning=n=>{lok.sett('ma-visning',n);iS=null;hjelp.nytt()};
export const øktVarme=()=>{const o=denne();return Object.assign(o?volum([o]):{},{maks:4})},øktTall=()=>{const o=denne();return o?[String(antall(o)),`av ${o.ov.reduce((n,x)=>n+x.sett.length,0)} sett`]:['','']};
const IKL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/></svg>',IKF='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.500" r="2.500"/><path d="M5 10h14M12 9v6M8 21l4-6 4 6"/></svg>';
function øktListe(a,o,velg){
  const tid=el('span',null,'tid'),teller=el('span'),strek=el('i'),li=el('div',null,'okter'),fig=kn('',()=>byttVisning('figur'),'ik',{'aria-label':'Vis øvelsen på figuren'});fig.innerHTML=IKF;
  a.replaceChildren(el('header',[el('p',[el('b',o.navn),el('span',[tid,teller])]),fig,kn(o.slutt?'Ferdig':'Fullfør',()=>fullfør(o),'ful'),el('i',strek,'fremd')],'lhode'),varsel(),li,
    kn('Legg til øvelser',()=>velg(ids=>{for(const id of ids)if(!o.ov.some(x=>x.id===id))o.ov.push(nyOv(id));iØ=o.ov.findIndex(x=>x.id===ids[0]);lagre(o);tegn(1)},o.ov.map(x=>x.id)),'bred leggtil'),
    kn(o.slutt?'Ferdig':'Fullfør økten',()=>fullfør(o),'hoved'),kn('Pause, navn og flere valg',()=>mer(o),'bred stille'));
  const gå=()=>{if(!tid.isConnected&&!slutt)return clearInterval(klokker);tid.textContent=o.slutt?'Redigerer':klokke((Date.now()-o.start)/1000);hvileVis()};klokker=setInterval(gå,250);
  const topp=()=>{const alle=o.ov.reduce((n,x)=>n+x.sett.length,0),g=antall(o);teller.textContent=`${g} av ${alle} sett`+(g&&!o.slutt?`, ${Math.min(g,Z.XP.maks)*Z.XP.sett} poeng`:'');strek.style.transform=`scaleX(${alle?g/alle:0})`;hjelp.varme(øktVarme(),...øktTall())};
  const åpne=(i,rull)=>{iØ=i;tegn();if(rull){const r=li.children[i]?.getBoundingClientRect();if(r&&(r.top<90||r.bottom>innerHeight-170))scrollTo({top:scrollY+r.top-96,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}};
  function tegn(rull){topp();if(!o.ov.length){li.replaceChildren(el('p','Velg øvelsene du vil gjøre. Appen husker vekt og reps til neste gang.','dim'));return}
    li.replaceChildren(...o.ov.map((x,i)=>oid[x.id]?øvelse(x,i):el('div')));if(rull)åpne(iØ,1)}
  function øvelse(x,i){const d=oid[x.id],er=erTid(d),F0=forslag(o,x,0),g=gjort(x).length,på=i===iØ,full=ferdigOv(x);
    const under=full?settliste(d,gjort(x)):g?`${g} av ${x.sett.length} sett gjort`:`${x.sett.length} sett${F0.kg?', '+nf(F0.kg,2)+' kg':''}`;
    const hode=kn([hjelp.bilde(x.id),el('span',[el('b',d.navn),el('small',på?(F0.f?`${F0.klar?'Øk vekta. ':''}Sist ${settliste(d,F0.f.s)}`:`Første gang. Sikt på ${d.reps.split(' × ')[1]}${er?'':' reps'}.`):under)]),full?el('i','✓','fullt'):null],()=>åpne(på?-1:i),'ohk',{'aria-expanded':på});
    if(!på)return el('div',hode,'ovrad'+(full?' ok':''));
    return el('div',[hode,kn('⋯',()=>mer(o,x,i),'x',{'aria-label':'Flere valg for '+d.navn}),el('div',[el('div',[el('span','Sett'),el('span',S.utstyr(d).t==='kropp'?'Ekstra kg':'Kg'),el('span',er?'Sekunder':'Reps'),el('span')],'sr hd'),...x.sett.map((s,n)=>rad(x,s,n,d,er)),full?null:rangTips(x.id),
      kn('Legg til et sett',()=>{x.sett.push({kg:null,r:null,t:0});lagre(o);tegn()},'liten')].filter(Boolean),'settene')],'ovrad paa'+(full?' ok':''))}
  function rad(x,s,n,d,er){const F=forslag(o,x,n),v={kg:s.kg??F.kg,r:s.r??F.r};
    const felt=(nk,lb,maks)=>{const q=el('input',null,null,{inputmode:nk==='kg'?'decimal':'numeric','aria-label':`${lb}, sett ${n+1}`,autocomplete:'off',maxlength:6,placeholder:nk==='kg'?'0':'–'});q.value=v[nk]?String(v[nk]).replace('.',','):'';q.onfocus=()=>q.select();
      q.oninput=()=>{const w=parseFloat(q.value.replace(',','.'));v[nk]=isFinite(w)&&w>=0&&w<=maks?(nk==='kg'?Math.round(w*100)/100:Math.round(w)):null;s[nk]=v[nk];if(!s.t||v.r)lagre(o,false)};q.onkeydown=e=>{if(e.key==='Enter')q.blur()};return q};
    const kg=felt('kg','Kilo',999),re=felt('r',er?'Sekunder':'Repetisjoner',er?3600:300),h=kn('',()=>{if(s.t){s.t=0;lagre(o);tegn();return}if(!v.r){re.focus();return si(er?'Skriv hvor mange sekunder.':'Skriv hvor mange repetisjoner.')}
      const stig=settGjort(o,x,s,v,()=>tegn());{const h=li.children[iØ]?.querySelectorAll('.hake')[n];if(h){h.classList.add('ny');if(!o.slutt&&antall(o)<=Z.XP.maks)h.parentNode.append(el('span','+'+Z.XP.sett,'plussp',{'aria-hidden':'true'}))}}
      if(ferdigOv(x)&&!o.slutt){let i=-1;for(let j=1;j<=o.ov.length;j++){const q=(iØ+j)%o.ov.length;if(!ferdigOv(o.ov[q])){i=q;break}}if(i>=0){clearTimeout(tKø);tKø=setTimeout(()=>{if(li.isConnected&&o.ov[iØ]===x&&ferdigOv(x))åpne(i,1)},stig?2600:900)}}},'hake',{'aria-label':`Sett ${n+1} ${s.t?'er gjort. Trykk for å angre.':'gjort'}`,'aria-pressed':!!s.t});h.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6" stroke-width="3"/></svg>';
    return el('div',[el('span',n+1,'n'),kg,re,h],'sr'+(s.t?' ok':n===x.sett.findIndex(q=>!q.t)?' naa':''))}
  function mer(o,x,i){const t=hviletid(),nv=el('input',null,null,{'aria-label':'Navn på økten',maxlength:40,id:'oktnavn'});nv.value=o.navn;nv.oninput=()=>{o.navn=nv.value.trim()||'Økt';lagre(o,false);a.querySelector('header b').textContent=o.navn};const d=x&&oid[x.id];
    const lukk=hjelp.ark(d?d.navn:o.navn,(d?[el('div',[kn('Slik gjør du',()=>{lukk();location.hash='o-'+url(x.id)}),kn('Tren sammen',()=>{lukk();location.hash='d-'+url(x.id)})],'pm'),
      d.fam?kn('Bytt variant',()=>hjelp.varianter(d,id=>{if(id===x.id)return;if(gjort(x).length){x.sett=gjort(x);o.ov.splice(i+1,0,nyOv(id));iØ=i+1}else o.ov[i]=nyOv(id,x.sett.length);lagre(o);tegn()}),'bred'):null,
      x.sett.length>1&&x.sett.some(s=>!s.t)?kn('Ett sett mindre',()=>{x.sett.splice(x.sett.findLastIndex(s=>!s.t),1);lagre(o);lukk();tegn()},'bred'):null,
      i>0?kn('Flytt opp',()=>{o.ov.splice(i-1,0,o.ov.splice(i,1)[0]);iØ=i-1;lagre(o);lukk();tegn()},'bred'):null,
      kn('Fjern øvelsen',()=>{o.ov.splice(i,1);iØ=Math.min(i,o.ov.length-1);lagre(o);lukk();tegn();si(d.navn+' er fjernet','Angre',()=>{o.ov.splice(i,0,x);iØ=i;lagre(o);if(li.isConnected)tegn()})},'fare')]:
      [el('h2','Navn på økten'),el('div',nv,'pfelt navnf'),el('h2','Pause mellom sett'),el('div',[60,90,120,180,240].map(s=>kn(klokke(s),e=>{lok.sett('ma-hvile',s);for(const b of e.currentTarget.parentNode.children)b.setAttribute('aria-pressed',b===e.currentTarget)},'',{'aria-pressed':s===t})),'velg'),kn(o.slutt?'Slett økten':'Forkast økten',()=>{lukk();fjern(o)},'fare')]).filter(Boolean))}
  tegn();gå()}
export function økt(a,velg){
  const o=denne();clearInterval(klokker);visHvile=null;if(!o){a.replaceChildren(el('h1','Ingen økt i gang'),kn('Gå til trening',()=>location.hash='trening','hoved'));return}
  if(hentet!==o.id){hentet=o.id;iØ=førsteUgjort(o);iS=null}iØ=Math.max(0,Math.min(iØ,o.ov.length-1));if(!visFigur())return øktListe(a,o,velg);
  const tid=el('span',null,'tid'),teller=el('span'),strek=el('i'),stripe=el('div',null,'ostripe',{role:'group','aria-label':'Øvelsene i økten'}),pan=el('div',null,'opan'),
    ned=kn('',()=>{location.hash=red?'h-'+o.id:'trening'},'ik',{'aria-label':'Tilbake til oversikten. Økten fortsetter.'});ned.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l8 8 8-8"/></svg>';const lst=kn('',()=>byttVisning('liste'),'ik',{'aria-label':'Vis hele økten som liste'});lst.innerHTML=IKL;
  a.replaceChildren(el('header',[ned,el('p',[el('b',o.navn),el('span',[tid,teller])]),lst,kn(o.slutt?'Ferdig':'Fullfør',()=>fullfør(o),'ful'),el('i',strek,'fremd')]),el('div',[varsel(),stripe,pan],'obunn'));
  const gå=()=>{if(!tid.isConnected&&!slutt)return clearInterval(klokker);tid.textContent=o.slutt?'Redigerer':klokke((Date.now()-o.start)/1000);hvileVis()};klokker=setInterval(gå,250);
  const til=(i,vei)=>{clearTimeout(tKø);if(i<0||i>=o.ov.length||i===iØ)return;vei??=i>iØ?1:-1;iØ=i;iS=null;tegn(vei);hjelp.figur(vei)};
  const legg=()=>velg(ids=>{const n=o.ov.length;for(const id of ids)if(!o.ov.some(x=>x.id===id))o.ov.push(nyOv(id));if(o.ov.length===n)return;lagre(o);if(!n){tegn();hjelp.figur(1)}else til(n)},o.ov.map(x=>x.id));
  const neste=()=>{for(let j=1;j<=o.ov.length;j++){const i=(iØ+j)%o.ov.length;if(!ferdigOv(o.ov[i]))return i}return-1};
  function tegn(vei=0){visHvile=null;const alle=o.ov.reduce((n,x)=>n+x.sett.length,0),g=antall(o);teller.textContent=`${g} av ${alle} sett`;strek.style.transform=`scaleX(${alle?g/alle:0})`;
    stripe.replaceChildren(...o.ov.map((x,i)=>oid[x.id]?kn([hjelp.bilde(x.id),el('i',x.sett.map(s=>el('u',null,s.t?'p':'')))],()=>til(i),'otb'+(ferdigOv(x)?' ok':''),{'aria-label':oid[x.id].navn,...(i===iØ?{'aria-current':'step'}:{})}):el('span')),kn('+',legg,'otb pluss',{'aria-label':'Legg til øvelse'}));
    const nå_=stripe.children[iØ];if(nå_)stripe.scrollLeft=nå_.offsetLeft-stripe.clientWidth/2+nå_.offsetWidth/2;
    const x=o.ov[iØ],d=x&&oid[x.id];pan.style.setProperty('--vei',vei);pan.classList.remove('byttes');if(vei){void pan.offsetWidth;pan.classList.add('byttes')}
    if(!d){pan.replaceChildren(el('h2','Hva vil du begynne med?'),el('p','Velg en øvelse, så husker appen vekta til neste gang.','dim'),kn('Velg øvelse',legg,'hoved'));hjelp.tall('');gå();return}
    let n=iS??x.sett.findIndex(s=>!s.t);const s=x.sett[n],u=S.utstyr(d),er=erTid(d),F=forslag(o,x,Math.max(0,n));
    const hode=el('div',[el('h2',el('a',d.fam||d.navn,null,{href:'#o-'+url(d.id)})),d.fam?kn([d.vn,el('i','▾')],()=>hjelp.varianter(d,id=>bytt(id)),'var',{'aria-label':`Variant: ${d.vn}. Trykk for å bytte.`}):null,kn('⋯',()=>mer(x),'x',{'aria-label':'Flere valg'})],'ohode');
    const sist=el('p',F.f?[F.klar?el('b','Øk vekta. '):null,'Sist: '+settliste(d,F.f.s)]:`Første gang. Sikt på ${d.reps.split(' × ')[1]}${er?'':' repetisjoner'}.`,'osist');
    const piller=el('div',[...x.sett.map((q,i)=>kn(q.t?[el('b',er&&!q.kg?q.r+' s':`${q.kg?nf(q.kg,2):'Kropp'}`),er&&!q.kg?null:el('small','× '+q.r+(er?' s':''))]:el('b',i+1),()=>{iS=q.t||i!==x.sett.findIndex(s=>!s.t)?i:null;tegn()},'pille'+(q.t?' ok':''),{'aria-label':`Sett ${i+1}${q.t?', gjort':''}`,...(i===n?{'aria-current':'true'}:{})})),kn('+',()=>{x.sett.push({kg:null,r:null,t:0});iS=null;lagre(o);tegn()},'pille pluss',{'aria-label':'Legg til et sett'})],'piller');
    if(!s){const i=neste();pan.replaceChildren(hode,sist,piller,el('div',kn(i<0?(o.slutt?'Ferdig':'Fullfør økten'):`Neste: ${oid[o.ov[i].id]?.fam||oid[o.ov[i].id]?.navn}`,()=>i<0?fullfør(o):til(i),'hoved'),'oknapp'));hjelp.tall('✓');
      if(!o.slutt){const b=pan.querySelector('.hoved'),tx=b.textContent;visHvile=sek=>{b.textContent=sek>0?`${tx} (${klokke(sek)})`:tx}}gå();return}
    const v={kg:s.kg??F.kg,r:s.r??F.r},L=S.last(u),mx=er?3600:300;
    const vis=slag=>{L.b.sett?.(v.kg);if(!slutt||o.slutt)hjelp.tall(v.kg?nf(v.kg,2):er?String(v.r):'',!v.kg&&er?'sekunder':'',slag);if(s.t){s.kg=v.kg;s.r=v.r;lagre(o,false)}};
    const teller_=(lb,nk,steg,maks_,tom)=>{const q=el('input',null,null,{inputmode:nk==='kg'?'decimal':'numeric','aria-label':lb,autocomplete:'off',maxlength:6,id:'f-'+nk,placeholder:tom}),sk=()=>{q.value=v[nk]?String(Math.round(v[nk]*100)/100).replace('.',','):'';q.classList.toggle('lang',q.value.length>4)};sk();
      q.onfocus=()=>q.select();q.oninput=()=>{const w=parseFloat(q.value.replace(',','.'));v[nk]=isFinite(w)&&w>=0&&w<=maks_?(nk==='kg'?Math.round(w*100)/100:Math.round(w)):null;vis()};q.onkeydown=e=>{if(e.key==='Enter')q.blur()};
      const gjør=r=>{const st=steg(r<0),g=v[nk]||0;v[nk]=Math.max(0,Math.min(maks_,r>0?Math.floor(g/st+1e-6)*st+st:Math.ceil(g/st-1e-6)*st-st));sk();vis();navigator.vibrate?.(6)};
      const pm=(r,t,l)=>{const b=kn(t,e=>{if(!e.detail)gjør(r)},'pmk',{'aria-label':l});let h=0;const av=()=>{clearTimeout(h);h=0};b.onpointerdown=e=>{e.preventDefault();gjør(r);let w=340;const om=()=>{if(!b.isConnected)return;gjør(r);w=Math.max(60,w*.8);h=setTimeout(om,w)};h=setTimeout(om,380)};b.onpointerup=b.onpointercancel=b.onpointerleave=av;b.oncontextmenu=e=>e.preventDefault();return b};
      return el('div',[pm(-1,'−',lb+' ned'),el('label',[q,el('small',lb)]),pm(1,'+',lb+' opp')],'teller')};
    const hv=kn('',()=>{if(slutt&&!s.t&&!o.slutt){if(Date.now()-startet<900)return;slutt=0;hvileVis();vis(1);return}if(!v.r)return si(er?'Skriv hvor mange sekunder.':'Skriv hvor mange repetisjoner.');if(s.t){iS=null;lagre(o);tegn();return}gjort_()},'hoved settk'),
      mi=kn('−15',()=>{slutt-=15000;hvileVis()},'q15',{'aria-label':'15 sekunder mindre pause'}),pl=kn('+15',()=>{slutt+=15000;hele=Math.max(hele,(slutt-Date.now())/1000);hvileVis()},'q15',{'aria-label':'15 sekunder mer pause'}),rad=el('div',[mi,hv,pl],'oknapp');
    const gjort_=()=>{const stig=settGjort(o,x,s,v,()=>{iS=null;tegn()});if(ferdigOv(x)&&!o.slutt){const i=neste();if(i>=0){clearTimeout(tKø);tKø=setTimeout(()=>{if(pan.isConnected&&o.ov[iØ]===x&&iS==null&&ferdigOv(x))til(i,1)},stig?3000:1700)}}};
    pan.replaceChildren(hode,sist,piller,L.b,L.tx,el('div',[...(er&&u.t==='kropp'?[]:[teller_(u.t==='kropp'?'Ekstra kilo':'Kilo','kg',ned=>S.hopp(u,v.kg||0,ned),999,'0')]),teller_(er?'Sekunder':'Reps','r',()=>er?5:1,mx,'0')],'tellere'),rad,...[o.slutt?null:rangTips(x.id)].filter(Boolean),...(s.t?[kn('Angre settet',()=>{s.t=0;iS=null;lagre(o);tegn()},'angre')]:[]));
    vis(0);let før=null;visHvile=sek=>{const på=sek>0&&!s.t&&!o.slutt;if(på!==før){før=på;rad.classList.toggle('pause',på);mi.hidden=pl.hidden=!på;if(!på){hv.textContent=s.t?'Lagre endringen':`Sett ${n+1} gjort`;vis(1)}}if(på){const t=klokke(sek);hv.style.setProperty('--h',Math.min(1,sek/hele));if(hv.dataset.s!==t){hv.dataset.s=t;hv.replaceChildren(`Start sett ${n+1}`,el('small','Pause '+t));hjelp.tall(t,'pause')}}};gå();
    function bytt(id){if(id===x.id)return;if(x.sett.some(q=>q.t)){x.sett=gjort(x);o.ov.splice(iØ+1,0,nyOv(id));lagre(o);til(iØ+1)}else{o.ov[iØ]={...nyOv(id,x.sett.length)};iS=null;lagre(o);tegn(1);hjelp.figur(1)}}}
  // alt du sjelden trenger, ligger samlet her
  function mer(x){const d=oid[x.id],t=hviletid(),nv=el('input',null,null,{'aria-label':'Navn på økten',maxlength:40,id:'oktnavn'});nv.value=o.navn;nv.oninput=()=>{o.navn=nv.value.trim()||'Økt';lagre(o,false);a.querySelector('header b').textContent=o.navn};
    const lukk=hjelp.ark(d.navn,[el('div',[kn('Slik gjør du',()=>{lukk();location.hash='o-'+url(x.id)}),kn('Tren sammen',()=>{lukk();location.hash='d-'+url(x.id)})],'pm'),
      x.sett.length>1&&x.sett.some(s=>!s.t)?kn('Ett sett mindre',()=>{x.sett.splice(x.sett.findLastIndex(s=>!s.t),1);iS=null;lagre(o);lukk();tegn()},'bred'):null,
      kn('Fjern øvelsen',()=>{const i=iØ;o.ov.splice(i,1);iØ=Math.max(0,Math.min(i,o.ov.length-1));iS=null;lagre(o);lukk();tegn(1);hjelp.figur(1);si(d.navn+' er fjernet','Angre',()=>{o.ov.splice(i,0,x);iØ=i;lagre(o);if(pan.isConnected){tegn(1);hjelp.figur(1)}})},'bred'),
      el('h2','Pause mellom sett'),el('div',[60,90,120,180,240].map(s=>kn(klokke(s),e=>{lok.sett('ma-hvile',s);for(const b of e.currentTarget.parentNode.children)b.setAttribute('aria-pressed',b===e.currentTarget)},'',{'aria-pressed':s===t})),'velg'),
      el('h2','Navn på økten'),el('div',nv,'pfelt navnf'),kn(o.slutt?'Slett økten':'Forkast økten',()=>{lukk();fjern(o)},'fare')].filter(Boolean))}
  // sveip mellom øvelsene
  let sx=null;pan.onpointerdown=e=>{sx=e.target.closest('button,input,.piller')?null:[e.clientX,e.clientY]};pan.onpointerup=e=>{if(!sx)return;const dx=e.clientX-sx[0];if(Math.abs(dx)>50&&Math.abs(e.clientY-sx[1])<60)til(iØ+(dx<0?1:-1));sx=null};
  tegn()}
function hvileVis(){const h=$('hvile'),her=location.hash==='#okt'&&visHvile;document.body.classList.toggle('hviler',!!slutt);if(her)visHvile(slutt?Math.ceil((slutt-Date.now())/1000):0);if(!slutt){h.hidden=true;return}const s=(slutt-Date.now())/1000;if(s<=0){slutt=0;h.hidden=true;navigator.vibrate?.([120,80,120]);if(her)visHvile(0);if(s>-5){hjelp.pling();if(!her)si('Pausen er over. Klar for neste sett.')}return}
  h.hidden=!!her;$('hviletid').textContent=klokke(Math.ceil(s));document.body.style.setProperty('--h',Math.min(100,s/hele*100)+'%')}
export function hvileknapper(){$('hm').onclick=()=>{slutt-=15000;hvileVis()};$('hp').onclick=()=>{slutt+=15000;hele=Math.max(hele,(slutt-Date.now())/1000);hvileVis()};$('hs').onclick=()=>{slutt=0;hvileVis()}}
function fullfør(o){if(!antall(o))return si('Gjør minst ett sett først.');clearTimeout(tKø);const igjen=o.ov.reduce((n,x)=>n+x.sett.filter(s=>!s.t).length,0);
  if(igjen&&!o.slutt&&!fullfør.ok){fullfør.ok=1;setTimeout(()=>fullfør.ok=0,6000);return si(`${mnd(igjen,'sett','sett')} gjenstår. Trykk én gang til for å avslutte her.`)}fullfør.ok=0;$('si').hidden=true;
  o.ov=o.ov.map(x=>({...x,sett:gjort(x)})).filter(x=>x.sett.length);const nyss=!o.slutt;if(nyss)o.slutt=Date.now();slutt=0;hvileVis();red=null;lagre(o);if(nyss)feire(o);location.replace('#h-'+o.id);lytt()}
function fjern(o){slutt=0;hvileVis();const g=slett(o.id);red=null;location.replace('#trening');lytt();si(o.slutt?'Økten er slettet':'Økten er forkastet','Angre',()=>{lagre(g);lytt()})}
function fest(innhold,ms){const f=$('fest');f.replaceChildren(el('div',innhold,'fk'));
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(let i=0;i<34;i++){const a=Math.random()*6.28,d=130+Math.random()*230;f.append(el('i',null,i%3?'':'l',{style:`--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d*1.3}px;--r:${Math.random()*900-450}deg;--s:${.4+Math.random()}`}))}
  f.hidden=false;clearTimeout(fest.t);f.style.animationDuration=ms+'ms';fest.t=setTimeout(()=>f.hidden=true,ms);navigator.vibrate?.([30,40,30,40,80])}
function feire(o){const r=rekorder(o),opp=G.opp(rang(o),rang()),t=opp[0],før=Z.regn(ferdige().filter(x=>x!==o),dagen()),nå=spill(),fått=nå.xp-før.xp,nytt=nå.n>før.n,b=bar(nytt?0:før.del),tl=el('span','+0 poeng','ptall');
  fest([...(t?[G.emblem(t.x,'stor snurr'),el('b',G.tekst(t.x)),el('span',M[t.m].n+(opp.length>1?` og ${mnd(opp.length-1,'muskel','muskler')} til gikk opp i rang`:' gikk opp i rang'),'g')]:[el('b',nytt?'Nivå '+nå.n:'Økten er i boks')]),el('div',[tl,b,el('small',`${nytt&&t?'Nytt nivå: '+nå.n:nytt?'Du gikk opp et nivå':'Nivå '+nå.n}. ${nå.igjen} poeng til neste.`)],'fxp'),...nå.oppdrag.filter((x,i)=>x.klar&&!før.oppdrag[i].klar).map(x=>el('span',['Oppdrag fullført: ',el('b',x.navn.toLowerCase()),` +${Z.XP.oppdrag}`],'g opdf')),...(r.length?[el('span',mnd(r.length,'ny rekord','nye rekorder'),'g')]:[])],t?5200:4200);
  const t0=performance.now(),stille=matchMedia('(prefers-reduced-motion:reduce)').matches,gå=n=>{const q=stille?1:Math.min(1,Math.max(0,(n-t0-450)/1100));tl.textContent=`+${Math.round(fått*(1-(1-q)**3))} poeng`;if(q<1)requestAnimationFrame(gå)};requestAnimationFrame(gå);setTimeout(()=>b.firstChild.style.transform=`scaleX(${nå.del.toFixed(4)})`,stille?0:450)}
let siT;export function si(t,kt,f){const s=$('si');s.replaceChildren(el('span',t));if(kt)s.append(kn(kt,()=>{s.hidden=true;f()},'lenke'));s.hidden=false;clearTimeout(siT);siT=setTimeout(()=>s.hidden=true,kt?7000:4000)}

/* ---------- én økt i historikken ---------- */
export function detalj(a,id){const o=okter[id];if(!o){a.replaceChildren(el('h1','Finner ikke økten'),el('p','Den kan være slettet, eller ikke lastet inn ennå.'),kn('Gå til trening',()=>location.hash='trening','hoved'));return}
  const r=rekorder(o),min=Math.round((o.slutt-o.start)/60000);
  a.replaceChildren(el('h1',o.navn),el('p',dato(o.dag,{weekday:'long',day:'numeric',month:'long'}),'latin'),el('div',[[antall(o),'sett'],[nf(kilo(o),0),'kg løftet'],...(min>0&&min<600?[[min,'minutter']]:[])].map(([b,x])=>el('div',[el('b',b),x])),'tall'));
  {const q=o.slutt&&spill().økt[o.id],N={sett:n=>mnd(n,'sett','sett'),økt:()=>'Fullført økt',rekord:n=>mnd(n,'rekord','rekorder')};if(q)a.append(el('div',[el('b',`+${q.xp} poeng`),el('div',q.deler.map(([k,n,x])=>el('span',[N[k](n),el('b','+'+x)])))],'pkort'))}
  {const før={};for(const q of Object.values(okter))if(q!==o&&q.start<o.start)for(const x of q.ov)(før[x.id]??=[]).push(...gjort(x));const et={};for(const i in før)et[i]=[...før[i]];for(const x of o.ov)(et[x.id]??=[]).push(...gjort(x));const op=profil()?G.opp(G.regn(før,profil()),G.regn(et,profil())):[];
    const rd=q=>el('li',[q.før==null?null:G.emblem(q.før,'liten'),G.emblem(q.x,'liten'),el('span',[el('b',M[q.m].n),el('small',q.før==null?'Første rang: '+G.tekst(q.x):`${G.tekst(q.før)} til ${G.tekst(q.x)}`)])].filter(Boolean));
    if(op.length)a.append(el('h2','Opp i rang'),el('ul',op.slice(0,4).map(rd),'opprad'),op.length>4?el('details',[el('summary',`Vis ${op.length-4} til`),el('ul',op.slice(4).map(rd),'opprad')]):'')}
  if(r.length)a.append(el('h2',r.length>1?'Nye rekorder':'Ny rekord'),el('ul',r.map(([n,m,x,y])=>el('li',[el('b',n),el('span',`${m.n}: ${nf(x)} til ${nf(y)} ${m.e}`)],'rek'))));
  {const ov=somPlan(o),p=o.plan&&P.finnPlan(o.plan),lik=P.alle().some(q=>P.lik(q.ov,ov));if(p&&!P.lik(p.ov,ov))a.append(el('div',[el('p',`Økten ble litt annerledes enn ${p.navn}.`),kn('Oppdater '+p.navn,()=>{P.lagrePlan({...p,ov});si(p.navn+' er oppdatert');lytt()},'bred')],'tips'));else if(!p&&!lik&&ov.length)a.append(el('div',[el('p','Vil du gjøre denne igjen? Lagre den, så starter du den med ett trykk neste gang.'),kn('Lagre som min økt',()=>lagreSom(o),'bred')],'tips'))}
  a.append(el('h2','Øvelser'),...o.ov.filter(x=>oid[x.id]).map(x=>el('a',[el('b',oid[x.id].navn),el('span',settliste(oid[x.id],gjort(x)))],'mrad to',{href:'#o-'+url(x.id)})),
   el('div',[kn('Gjenta økten',()=>{if(aktiv())return si('Du har alt en økt i gang. Fullfør den først.');gjenta(o)},'hoved'),kn('Rediger',()=>{red=id;hentet=null;location.hash='okt'},'bred'),kn('Slett økten',()=>fjern(o),'fare')],'bunn'))}
export const lukkRed=()=>{red=null};

/* ---------- utvikling for én øvelse ---------- */
export function leggTil(id){let o=aktiv();if(!o){ny('Økt',[id]);return}if(!o.ov.some(x=>x.id===id)){o.ov.push(nyOv(id));lagre(o)}hentet=o.id;iØ=o.ov.findIndex(x=>x.id===id);iS=null;red=null;location.hash='okt'}
export function utvikling(id){const h=historikk(id);if(!h.length)return null;const m=mål(id,h),p=h.map(x=>[x.o.dag,best(m,x.s)]).filter(x=>x[1]>0).slice(-20),topp=Math.max(...p.map(x=>x[1])),b=el('div',[el('h2','Din utvikling'),el('div',[el('div',[el('b',nf(topp)+' '+m.e),m.n.toLowerCase()]),el('div',[el('b',h.length),h.length===1?'økt':'økter'])],'tall')]);
  if(p.length>1)b.append(graf(p,m));b.append(el('ul',h.slice(-4).reverse().map(x=>el('li',[el('span',dato(x.o.dag)),el('span',settliste(oid[id],x.s))],'hist'))));return b}
function graf(p,m){const W=340,H=150,v=p.map(x=>x[1]),lo=Math.min(...v),hi=Math.max(...v),s=(hi-lo)||1,t=p.map(x=>+fra(x[0])),X=i=>14+(t.at(-1)>t[0]?(t[i]-t[0])/(t.at(-1)-t[0]):i/(p.length-1))*(W-28),Y=y=>H-28-(y-lo)/s*(H-62),pt=p.map((x,i)=>[X(i),Y(x[1])]),L=pt.map(q=>q.map(z=>z.toFixed(1)).join()).join(' ');
  const g=el('div',null,'graf');g.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${m.n}: fra ${nf(v[0])} til ${nf(v.at(-1))} ${m.e}"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--f28)" stop-opacity=".45"/><stop offset="1" stop-color="var(--f28)" stop-opacity="0"/></linearGradient></defs><path d="M14 ${H-20}H${W-14}" stroke="var(--g5)" stroke-width="1"/><polygon points="${pt[0][0]},${H-20} ${L} ${pt.at(-1)[0]},${H-20}" fill="url(#ga)" stroke="none"/><polyline points="${L}" stroke="var(--gull)" class="lin"/><line class="sikt" y1="20" y2="${H-20}" stroke="var(--g6)" stroke-width="1" visibility="hidden"/>${pt.map((q,i)=>`<circle cx="${q[0]}" cy="${q[1]}" r="${i===pt.length-1?5:0}" fill="var(--gull)" stroke="var(--g7)" stroke-width="2"/>`).join('')}<text x="14" y="${H-4}">${dato(p[0][0],{day:'numeric',month:'short'})}</text><text x="${W-14}" y="${H-4}" text-anchor="end">${dato(p.at(-1)[0],{day:'numeric',month:'short'})}</text></svg>`;
  const tx=el('p',`${dato(p.at(-1)[0])}: ${nf(v.at(-1))} ${m.e}`,'lest'),c=[...g.querySelectorAll('circle')],l=g.querySelector('.sikt');g.prepend(tx);const se=e=>{const r=g.querySelector('svg').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W;let i=0;pt.forEach((q,j)=>{if(Math.abs(q[0]-x)<Math.abs(pt[i][0]-x))i=j});c.forEach((q,j)=>q.setAttribute('r',j===i?6:0));l.setAttribute('x1',pt[i][0]);l.setAttribute('x2',pt[i][0]);l.setAttribute('visibility','visible');tx.textContent=`${dato(p[i][0])}: ${nf(v[i])} ${m.e}`};g.onpointerdown=g.onpointermove=se;return g}
export const settUka=id=>volum(uka())[id]||0;

/* ---------- brukt av «Tren sammen» ---------- */
export const sisteKg=id=>{const s=[...(aktiv()?.ov.filter(x=>x.id===id).flatMap(gjort)||[])].pop()||forrige(id,Infinity)?.s.at(-1);return s?.kg?nf(s.kg,2).replace(/\s/g,''):''};
export function loggSett(id,r,kg){let o=aktiv();if(!o){const n=Date.now();o={id:'t'+n.toString(36),e:n,dag:dagen(),start:n,slutt:null,navn:'Økt',ov:[]}}
  let x=o.ov.find(x=>x.id===id);if(!x)o.ov.push(x=nyOv(id));let s=x.sett.find(s=>!s.t);if(!s)x.sett.push(s={});const rf=rang();Object.assign(s,{r,kg,t:1});okter[o.id]=o;const ro=G.opp(rf,rang());lagre(o);hele=hviletid();slutt=Date.now()+hele*1000;hvileVis();clearInterval(klokker);klokker=setInterval(()=>{hvileVis();if(!slutt)clearInterval(klokker)},250);return ro}
export const hvileDel=()=>slutt?Math.max(0,Math.min(1,(slutt-Date.now())/1000/hele)):-1;
export const hvilIgjen=()=>slutt?Math.max(0,Math.ceil((slutt-Date.now())/1000)):0;
export const hoppHvile=()=>{slutt=0;hvileVis()};

/* ---------- rang ---------- */
let prof=lok.les('ma-profil',null),pbasis=null;
export const profil=()=>prof;
function settProfil(p){prof={...p,e:Date.now()};lok.sett('ma-profil',prof);pbasis?.doc('meg').set(prof).catch(()=>{})}
function rang(uten){const L={};for(const o of Object.values(okter))if(o!==uten)for(const x of o.ov)(L[x.id]??=[]).push(...gjort(x));return G.regn(L,prof)}
export const rangNå=()=>rang();
// lite merke til muskellista, for muskler som har en rang
export function rangmerker(){if(!prof)return()=>null;const R=rang().mus;return m=>R[m]?el('span',[G.emblem(R[m].x,'liten'),el('small',G.tekst(R[m].x))],'rm'):null}
const målTekst=n=>n&&`Neste: ${n.pluss?(n.kg?nf(n.kg)+' kg ekstra':'kroppsvekt'):nf(n.kg)+' kg'} × ${n.r}`;
const stige=x=>el('i',el('i',null,null,{style:`width:${x>=5?100:Math.round((x*3-Math.floor(x*3+1e-9))*100)}%`}),'stige');
// kortet på muskelsiden
export function rangFor(m){if(!G.RANGBARE.has(m))return null;if(!prof)return el('a',[G.emblem(null),el('span',[el('b','Finn rangen din'),el('small','Legg inn kroppsvekta først')])],'rangrad',{href:'#rang'});
  const q=rang().mus[m];if(!q){const i=O.find(o=>G.har(o.id)&&o.prim.includes(m));return el('a',[G.emblem(null),el('span',[el('b','Ingen rang ennå'),el('small','Logg et sett '+i.navn.toLowerCase()+' for å få rang')])],'rangrad',{href:'#o-'+url(i.id)})}
  return el('a',[G.emblem(q.x),el('span',[el('b',G.tekst(q.x)),el('small',(målTekst(G.neste(q.id,q.x,prof))||'Øverste rang')+' i '+oid[q.id].navn.toLowerCase()),stige(q.x)])],'rangrad',{href:'#o-'+url(q.id)})}
// kravene på øvelsessiden
export function rangKrav(id){if(!G.har(id)||!prof)return null;const g=G.grenser(id,prof),q=rang().ov[id],pl=/dips|pullup/.test(id);
  return el('div',[el('h2','Rang i øvelsen'),el('p',q?`Du er på ${G.tekst(q.x)}. ${målTekst(G.neste(id,q.x,prof))||'Du har øverste rang'}.`:'Logg et sett, så får du rang.'),el('ol',g.map((k,i)=>el('li',[G.emblem(i+1.01>5?5:i+1,'liten'),el('b',G.NAVN[i+1]),el('span',pl?(k-prof.kg>0?'+'+nf(k-prof.kg,0)+' kg':'under kroppsvekt'):nf(k,0)+' kg')],q&&G.nivå(q.x)===i+1?'du':'')),'krav'),el('p','Tallene er beregnet maks for én repetisjon ved din kroppsvekt.'+(/anual/.test(oid[id].utstyr)?' Vekta gjelder én manual.':''),'dim')])}
function skjema(ferdig){const i=el('input',null,null,{inputmode:'decimal',autocomplete:'off',maxlength:5,id:'pkg',placeholder:'kg'});let kj=prof?.kj||null;if(prof)i.value=String(prof.kg).replace('.',',');
  const v=[['m','Menn'],['k','Kvinner']].map(([n,t])=>kn(t,e=>{kj=n;for(const b of v)b.setAttribute('aria-pressed',b===e.currentTarget)},'',{'aria-pressed':kj===n}));
  return el('div',[el('label',['Kroppsvekt i kilo',i],'pfelt'),el('p','Sammenlign med','pl'),el('div',v,'pm'),kn('Vis rangen min',()=>{const x=parseFloat(i.value.replace(',','.'));if(!(x>=30&&x<=250)){i.focus();return si('Skriv kroppsvekta i kilo, mellom 30 og 250.')}if(!kj)return si('Velg menn eller kvinner.');settProfil({kg:Math.round(x*10)/10,kj});ferdig()},'hoved')],'skjema')}
function merker(R){const f=ferdige(),sett=f.reduce((n,o)=>n+antall(o),0),tonn=f.reduce((n,o)=>n+kilo(o),0)/1000,uk=[...new Set(f.map(o=>{const d=fra(o.dag);d.setDate(d.getDate()-(d.getDay()+6)%7);return dagen(d)}))].sort();
  let rad=0,b=0,p=null;for(const u of uk){b=p&&Math.round((fra(u)-fra(p))/864e5)===7?b+1:1;rad=Math.max(rad,b);p=u}
  const høy=Math.max(-1,...Object.values(R.mus).map(q=>G.nivå(q.x)));
  return[['Første økt',f.length,1,'1'],['10 økter',f.length,10,'10'],['50 økter',f.length,50,'50'],['100 økter',f.length,100,'100'],['100 sett',sett,100,'100'],['1000 sett',sett,1000,'1000'],['10 tonn løftet',tonn,10,'10 t'],['100 tonn løftet',tonn,100,'100 t'],['4 uker på rad',rad,4,'4'],['12 uker på rad',rad,12,'12'],['10 oppdrag',spill().klare,10,'10'],['Nivå 10',spill().n,10,'10'],['Rang i alle kroppsdeler',Object.keys(R.gr).length,G.DELER.length,'Alle'],['En muskel i gull',Math.max(0,høy),3,'Gull'],['En muskel i diamant',Math.max(0,høy),5,'Dia']]}
export function rangside(a){const R=rang(),igjen=()=>lytt(1);
  if(!prof){a.replaceChildren(el('h1','Finn rangen din'),el('p','Hver muskel får en rang fra jern til diamant, ut fra det tyngste du løfter sammenlignet med kroppsvekta.'),skjema(igjen));return}
  const deler=Object.keys(R.gr).length;
  a.replaceChildren(el('div',[G.emblem(R.hel,'stor'),el('div',[el('h1',G.tekst(R.hel)),el('p',R.hel==null?'Logg et sett med vekt, så får musklene rang.':`Kroppsrangen din, fra ${deler} av ${G.DELER.length} kroppsdeler.`,'latin')])],'rangtopp'),stang(R.hel),el('ol',G.NAVN.map((n,i)=>el('li',[G.emblem(i===5?5:i+.01,'liten'),el('small',n)],R.hel==null||i>G.nivå(R.hel)?'':i===G.nivå(R.hel)?'du':'ok',i===(R.hel==null?-1:G.nivå(R.hel))?{'aria-current':'step'}:{})),'metall'));
  for(const g of G.DELER){const l=Object.entries(R.mus).filter(([m])=>M[m].g===g).sort((x,y)=>y[1].x-x[1].x),mg=[...G.RANGBARE].filter(m=>M[m].g===g&&!R.mus[m]);
    a.append(el('details',[el('summary',[G.emblem(R.gr[g]??null,'liten'),el('b',g),el('span',G.tekst(R.gr[g]??null))]),...l.map(([m,q])=>el('a',[G.emblem(q.x,'liten'),el('span',[el('b',M[m].n),el('small',`${nf(q.s?.kg??R.ov[q.id].s.kg??0,2)} kg × ${R.ov[q.id].s.r} i ${oid[q.id].navn.toLowerCase()}`),stige(q.x),el('small',målTekst(G.neste(q.id,q.x,prof))||'Øverste rang','n')])],'rangrad',{href:'#m-'+url(m)})),
      ...(mg.length?[el('p','Mangler: '+mg.map(m=>M[m].n.toLowerCase()).join(', ')+'.','dim')]:[])],'rdel'))}
  const b=merker(R),nr=b.filter(x=>x[1]>=x[2]).length;a.append(el('h2','Belønninger'),el('p',`${nr} av ${b.length} er låst opp.`,'dim'),el('ul',b.map(medalje),'medaljer'));
  {const s=spill();a.append(el('h2','Slik får du poeng'),el('p',`Du er på nivå ${s.n} med ${nf(s.xp,0)} poeng. Nivået viser hvor mye du har trent, og rangen viser hvor sterk du er.`),el('ul',[['Et sett',Z.XP.sett],['En fullført økt',Z.XP.økt],['En ny rekord',Z.XP.rekord],['Et ukesoppdrag',Z.XP.oppdrag]].map(([n,x])=>el('li',[el('span',n),el('b','+'+x)])),'poeng'),el('p',`Høyst ${Z.XP.maks} sett per økt gir poeng, så det ikke lønner seg å trene for mye. Rekka teller uker, ikke dager, så hviledager ødelegger ingenting. Poengene og oppdragene er laget for denne appen og kommer ikke fra forskning.`,'dim'))}
  a.append(el('h2','Slik regnes rangen'),el('p','Det beste settet ditt gjøres om til beregnet maks for én repetisjon og deles på kroppsvekta. Muskelen får rangen fra den beste øvelsen der den er hovedmuskel.'),
    el('ol',[['Bronse','5'],['Sølv','20'],['Gull','50'],['Platina','80'],['Diamant','95']].map(([n,x],i)=>el('li',[G.emblem(i+1,'liten'),el('b',n),el('span',`tyngre enn ${x} av 100`)])),'krav'),
    el('p',['Grensene bygger på løft som brukerne av ',el('a','Strength Level',null,{href:'https://strengthlevel.com/strength-standards',target:'_blank',rel:'noopener'}),' selv har lagt inn. Det er ikke en vitenskapelig måling, og de fleste der trener jevnlig, så gull er sterkt. Maskiner varierer mellom treningssentre.'],'dim'),
    el('p',['Til sammenligning klarer de 10 % beste unge mennene i ',el('a','styrkeløftkonkurranser',null,{href:'https://ro.ecu.edu.au/ecuworks2022-2026/4617',target:'_blank',rel:'noopener'}),' 2,83 ganger kroppsvekta i knebøy, 1,95 i benkpress og 3,25 i markløft. For kvinner er det 2,26, 1,35 og 2,66.'],'dim'),
    el('details',[el('summary','Endre kroppsvekt'),skjema(igjen)]))}
