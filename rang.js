// Rang: hvor sterk hver muskel er, ut fra det beste løftet ditt sammenlignet med kroppsvekta.
import M,{GRUPPER}from'./muskler.js';import O from'./ovelser.js';
const P=.45359237,oid=Object.fromEntries(O.map(o=>[o.id,o]));
/* Grenser for beregnet maks (én repetisjon) i kilo, fra Strength Level: løftet er tyngre enn det 5, 20, 50, 80 og 95 % av brukerne klarer.
   Tallene gjelder snittet på nettsiden, omtrent 79 kg for menn og 64 kg for kvinner, og skaleres med kroppsvekta. Manualer: vekta på én.
   «pluss» betyr ekstra vekt i tillegg til kroppen. */
const pund=(m,k)=>[m,k].map(a=>a.map(x=>x*P)),kg=(m,k)=>[m,k];
const T={benkpress:pund([107,154,212,280,353],[43,72,112,159,213]),skraabenk:pund([41,60,83,110,140],[17,29,44,62,83]),dips:kg([3,24,49,78,109],[-15,-1,17,37,59]),pullup:kg([-3,13,31,52,73],[-16,-5,8,23,38]),
 nedtrekk:kg([42,60,82,107,134],[23,34,47,63,80]),kabelroing:kg([41,60,84,112,142],[22,33,48,65,84]),stangroing:pund([94,137,192,255,325],[41,66,98,137,180]),shrug:pund([31,58,93,138,188],[15,31,55,85,120]),
 facepull:kg([14,27,45,68,95],[11,20,33,49,68]),omvendt_flyes:pund([6,18,37,62,93],[6,13,22,34,48]),skulderpress:pund([29,45,67,93,121],[13,22,33,47,62]),sidehev:pund([10,20,35,53,75],[7,12,20,29,39]),
 utrot_kabel:kg([1,7,21,43,71],[2,7,15,27,41]),stangcurl:pund([42,67,99,138,180],[18,33,54,80,110]),preacher:kg([18,29,43,60,79],[9,16,25,37,50]),hammercurl:pund([20,33,50,71,94],[11,18,27,39,52]),
 pushdown:kg([15,27,44,65,89],[8,15,25,37,51]),skull:pund([37,61,92,129,171],[16,28,46,68,92]),haandleddscurl:pund([12,41,90,158,239],[3,20,53,101,163]),haandleddsstrekk:kg([2,14,37,71,114],[1,8,22,42,67]),
 kabelcrunch:kg([18,37,63,97,136],[9,20,37,60,86]),kneboy:pund([145,209,289,382,482],[71,113,167,232,303]),frontboy:kg([54,77,105,137,172],[31,45,63,83,104]),beinpress:kg([96,153,227,316,414],[52,94,151,222,302]),
 bulgarsk:kg([11,20,31,46,62],[7,13,20,30,41]),legext:pund([94,149,219,303,395],[50,86,135,195,262]),rdl:pund([129,191,270,362,462],[69,105,151,205,264]),markloft:pund([176,249,340,445,558],[91,139,200,273,352]),
 legcurl_sitt:kg([35,55,80,110,143],[20,32,49,69,92]),legcurl_ligg:pund([58,94,140,195,257],[33,55,83,116,154]),hipthrust:kg([45,85,140,208,286],[35,64,102,149,203]),abd_maskin:pund([76,130,203,292,392],[59,101,157,224,300]),
 add_maskin:kg([38,64,99,142,190],[23,42,67,98,133]),taahev_staa:kg([43,82,137,205,284],[22,49,89,140,200]),taahev_sitt:pund([61,119,200,302,418],[33,78,146,235,339])};
Object.assign(T,{skraabenk_stang:pund([96,138,190,251,317],[34,60,95,138,187]),benk_smith:pund([99,144,199,264,334],[37,65,102,148,199]),benk_hantel:kg([17,26,38,53,69],[7,13,20,30,40]),brystpress:kg([34,56,86,121,161],[11,22,37,57,79]),
 smithboy:kg([48,76,112,154,202],[22,39,62,90,122]),skulderpress_maskin:kg([25,45,73,108,148],[8,18,31,49,70]),skulderpress_stang:pund([65,97,137,185,236],[29,47,72,102,135]),nedtrekk_smal:pund([108,148,196,250,309],[60,85,115,150,188]),maskinroing:pund([90,147,221,311,410],[47,78,118,166,220]),
 hantelroing:pund([36,60,91,129,171],[20,32,48,67,88]),tbar:kg([33,54,81,113,148],[15,28,44,65,88]),smalbenk:kg([49,69,93,122,152],[21,34,50,70,92]),ezcurl:kg([22,33,45,60,76],[11,18,27,37,49]),hantelcurl:kg([7,13,21,31,42],[4,7,12,18,25]),
 hacksquat:kg([58,99,152,217,289],[26,53,92,142,200]),goblet:kg([14,25,40,58,79],[10,17,26,37,50]),shrug_stang:kg([65,104,155,217,285],[27,50,83,123,170])});
const PLUSS={dips:1,pullup:1},REF=[79,64];
export const NAVN=['Jern','Bronse','Sølv','Gull','Platina','Diamant'];
// fargene på musklene i 3D
export const METALL=[[.085,.092,.108],[.40,.150,.050],[.47,.51,.57],[.58,.32,.035],[.15,.58,.53],[.40,.36,1]];
export const har=id=>!!T[id];
export const RANGBARE=new Set(Object.keys(T).flatMap(i=>oid[i].prim));
// beregnet maks: Epley, med tak på 12 repetisjoner
const epley=r=>1+(r>1?Math.min(r,12)/30:0);
export const maks=(id,s,p)=>PLUSS[id]?(p.kg+(s.kg||0))*epley(s.r):(s.kg||0)*epley(s.r);
export function grenser(id,p){const j=p.kj==='k'?1:0;return T[id][j].map(x=>(PLUSS[id]?x+REF[j]:x)/REF[j]*p.kg)}
// plass på stigen: 0–1 jern, 1–2 bronse … 5 diamant
export function plass(id,e,p){const g=grenser(id,p);if(e<g[0])return Math.max(0,e/g[0])*.999;for(let i=0;i<4;i++)if(e<g[i+1])return i+1+(e-g[i])/(g[i+1]-g[i]);return 5}
export const nivå=x=>Math.min(5,Math.floor(x+1e-9)),del=x=>x>=5?'':['III','II','I'][Math.min(2,Math.floor((x-Math.floor(x))*3+1e-9))],trinn=x=>x==null?-1:x>=5?15:Math.floor(x*3+1e-9),tekst=x=>x==null?'Ingen rang':(NAVN[nivå(x)]+' '+del(x)).trim();
// vekta som gir neste trinn med r repetisjoner
export function neste(id,x,p,r=8){if(x>=5)return null;const m=(trinn(x)+1)/3,g=[0,...grenser(id,p)],i=Math.min(4,Math.floor(m+1e-9)),e=m>=5?g[5]:g[i]+(g[i+1]-g[i])*(m-i),v=e/epley(r)-(PLUSS[id]?p.kg:0),st=/anual|ettlebell/.test(oid[id].utstyr)||v<20?1:2.5;return{kg:Math.max(0,Math.ceil(v/st-1e-6)*st),r,til:tekst(m+1e-6),pluss:!!PLUSS[id]}}
/* løft: {øvelse: sett[]}. Gir plass for hver øvelse, muskel, kroppsdel og hele kroppen. */
export function regn(løft,p){const ov={},mus={},gr={};if(!p?.kg)return{ov,mus,gr,hel:null};
  for(const id in løft){if(!T[id])continue;let b=null;for(const s of løft[id]){if(!s.r||(!s.kg&&!PLUSS[id]))continue;const e=maks(id,s,p);if(!b||e>b.e)b={e,s}}if(b)ov[id]={...b,x:plass(id,b.e,p)}}
  for(const id in ov)for(const m of oid[id].prim)if(!mus[m]||ov[id].x>mus[m].x)mus[m]={x:ov[id].x,id};
  for(const g of GRUPPER){const l=Object.keys(mus).filter(m=>M[m].g===g).map(m=>mus[m].x);if(l.length)gr[g]=l.reduce((a,b)=>a+b)/l.length}
  const l=Object.values(gr);return{ov,mus,gr,hel:l.length?l.reduce((a,b)=>a+b)/l.length:null}}
export const DELER=GRUPPER.filter(g=>[...RANGBARE].some(m=>M[m].g===g));
// muskler som har gått opp, høyest først
export const opp=(før,etter)=>Object.keys(etter.mus).filter(m=>trinn(etter.mus[m].x)>trinn(før.mus[m]?.x)).map(m=>({m,x:etter.mus[m].x,før:før.mus[m]?.x??null,ny:nivå(etter.mus[m].x)>(før.mus[m]?nivå(før.mus[m].x):-1)})).sort((a,b)=>b.x-a.x);
// merket er en slipt plate: seks skrå flater rundt et mørkt felt. Vinger kommer på gull, og en krone på diamant.
const Y=[[50,4],[91,26],[91,74],[50,104],[9,74],[9,26]],I=[[50,20],[77,34.5],[77,66],[50,86],[23,66],[23,34.5]],pk=l=>l.map(p=>p.join()).join(' ');
const FLATER=Y.map((p,i)=>`<polygon class="f${i}" points="${pk([p,Y[(i+1)%6],I[(i+1)%6],I[i]])}"/>`).join(''),VINGE='<path class="v" d="M12 40-9 28-3 47-12 46-3 62-9 64 12 78ZM88 40 109 28 103 47 112 46 103 62 109 64 88 78Z"/>',KRONE='<path class="k" d="M30 12 24-9 40 1 50-13 60 1 76-9 70 12 50 2Z"/>';
export function emblem(x,kl=''){const s=document.createElement('span'),r=x==null?-1:nivå(x),d=x==null?0:x>=5?3:Math.min(2,Math.floor((x-Math.floor(x))*3+1e-9))+1;s.className='emb '+kl;s.dataset.r=r;
  s.innerHTML=`<svg viewBox="-14 -16 128 128">${r>=3?VINGE:''}${r>=5?KRONE:''}${FLATER}<polygon class="i" points="${pk(I)}"/><g class="s">${r<0?'':[0,1,2].map(i=>`<path class="${i<d?'på':''}" d="M34 ${66-i*13} 50 ${56-i*13} 66 ${66-i*13}"/>`).join('')}</g>${r<0?'<text x="50" y="64">?</text>':''}<polygon class="g" points="50,4 91,26 77,34.5 50,20 23,34.5 9,26"/></svg>`;s.setAttribute('aria-hidden','true');return s}
