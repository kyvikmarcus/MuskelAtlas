// Formen på appen: titler som strekker seg til kanten, menybuen, navnene som peker på kroppen og leddvinkelen.
import*as THREE from'./three.js';import*as C from'./tema.js';
const $=i=>document.getElementById(i),NS='http://www.w3.org/2000/svg',lag=(n,a)=>{const x=document.createElementNS(NS,n);for(const k in a)x.setAttribute(k,a[k]);return x};

/* ---------- titler: bredden på bokstavene velges slik at linjen fyller plassen ---------- */
const lerret=document.createElement('span');lerret.style.cssText='position:fixed;left:0;top:0;visibility:hidden;white-space:nowrap;font-family:var(--tall);font-size:100px;letter-spacing:-.02em';
function mål(t,w,v){lerret.style.fontVariationSettings=`"wdth" ${w}`;lerret.style.fontWeight=v;lerret.textContent=t;return lerret.getBoundingClientRect().width/100}
export function passe(t,bredde,ønsket,størst=ønsket,vekt=700,smal=75,vid=125){if(!lerret.isConnected)document.body.append(lerret);
  const a=mål(t,smal,vekt),b=mål(t,vid,vekt);if(a*ønsket>=bredde)return[bredde/a,smal];if(b*ønsket<=bredde)return[Math.min(størst,bredde/b),vid];
  let l=smal,h=vid;for(let i=0;i<7;i++){const m=(l+h)/2;mål(t,m,vekt)*ønsket>bredde?h=m:l=m}return[ønsket,l]}
export function tittel(h){if(!h)return;const t=h.dataset.t||(h.dataset.t=h.textContent),B=h.clientWidth-2;if(B<50)return;h.setAttribute('aria-label',t);const ord=t.split(' ');let l=[t];
  if(ord.length>1&&t.length>13&&!h.classList.contains('gruppe')){let best=1e9;for(let i=1;i<ord.length;i++){const a=ord.slice(0,i).join(' '),b=ord.slice(i).join(' '),d=Math.max(a.length,b.length);if(d<best){best=d;l=[a,b]}}}
  const ny=h.dataset.b?0:1;h.dataset.b=B;h.replaceChildren(...l.map(x=>{const s=document.createElement('span'),[f,w]=h.classList.contains('gruppe')?passe(x,B,30,30,650,...(C.ny()?[88,100]:[90,108])):passe(x,B,C.ny()?33:42,44,600,...(C.ny()?[70,102]:[86,110]));s.textContent=x;s.style.fontSize=f+'px';s.style.setProperty('--w',ny?80:w);if(ny){s.offsetWidth;requestAnimationFrame(()=>requestAnimationFrame(()=>s.style.setProperty('--w',w)))}return s}))}
export const titler=()=>{for(const h of document.querySelectorAll('#ark h1,#liste h1,.gruppe'))tittel(h)};
/* i treningsrommet er de store bokstavene et LED-skilt i 3D */
export const skilt={vis:null,nå:['','','']};
export function stort(t,type='',liten=''){skilt.nå=[t,type,liten];if(C.ny()){skilt.vis?.(t,type,liten);return}const b=$('bak'),s=$('stort');b.dataset.t=type;$('smaa').textContent=liten;s.textContent=t;if(!t)return;s.style.color='';if(type==='vinkel'){s.style.fontSize='';return}if(type==='okt'){const B=$('scene').clientWidth,h=Math.min($('scene').clientHeight*.62,300),nk=t.length+'|'+B+'|'+(h|0);if(stort.nk!==nk||s.dataset.o!=='1'){stort.nk=nk;const[f,w]=passe(t.replace(/\d/g,'0'),Math.min(B-36,520),h,h,700);s.style.fontSize=f+'px';s.style.setProperty('--w',w);s.dataset.o='1'}return}s.dataset.o='';if(type==='rep'){const h=Math.min(innerHeight*.38,330),[f,w]=passe(t.replace(/\d/g,'0'),Math.min($('scene').clientWidth-44,460),h,h,700);s.style.fontSize=f+'px';s.style.setProperty('--w',w);return}
  const B=$('scene').clientWidth,[f,w]=passe(t,Math.min(B-28,760),type==='gruppe'?Math.min(190,innerHeight*.2):Math.min(type?118:86,innerHeight*.14),200,700);s.style.fontSize=f+'px';s.style.setProperty('--w',w)}

/* ---------- menyen ligger på kanten av en stor sirkel ---------- */
let R=0,bB=0;
export function meny(){const n=document.querySelector('nav'),B=n.clientWidth,s=$('bue');if(!B)return;if(C.ny()){s.replaceChildren();for(const a of n.querySelectorAll('a'))a.style.transform='';return}const b=Math.min(B,560),r=R=Math.max(520,b*1.6),cx=B/2,y0=6,d=Math.min(B/2+20,r*.98),y=x=>y0+r-Math.sqrt(Math.max(0,r*r-x*x));bB=B;
  s.replaceChildren();const def=lag('defs');def.innerHTML='<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--g0)"/><stop offset="1" stop-color="var(--g1)"/></linearGradient><linearGradient id="bk"><stop stop-color="var(--f28)" stop-opacity="0"/><stop offset=".5" stop-color="var(--g2)"/><stop offset="1" stop-color="var(--f28)" stop-opacity="0"/></linearGradient>';
  const kant=B>620?270:d,fl=`M${cx-kant} ${y(kant)}A${r} ${r} 0 0 1 ${cx+kant} ${y(kant)}`;s.append(def,lag('path',{d:fl+`V300H${cx-kant}Z`,fill:B>620?'var(--g3)':'url(#bg)',stroke:'none'}),lag('path',{d:fl,stroke:'url(#bk)','stroke-width':1.5}));
  let t='';for(let a=-40;a<=40;a+=1){const v=a*Math.PI/180;if(Math.abs(Math.sin(v)*r)>kant-6)continue;const l=a%5?5:10,p=k=>[cx+Math.sin(v)*(r-k),y0+r-Math.cos(v)*(r-k)].map(z=>z.toFixed(1)).join(' ');t+=`M${p(3)}L${p(3+l)}`}s.append(lag('path',{d:t,stroke:'var(--g4)','stroke-width':1,opacity:.7}));
  const vis=lag('path',{d:fl,stroke:'#fff','stroke-width':4,pathLength:1000,'stroke-dasharray':'0 2000',id:'viser'});vis.style.cssText='transition:stroke-dashoffset .5s cubic-bezier(.16,1,.3,1);filter:drop-shadow(0 0 7px var(--f28))';s.append(vis);
  const A=[...n.querySelectorAll('a')],st=Math.min(B,B>620?470:560)/5;A.forEach((a,i)=>{const x=(i-2)*st*.985;a.style.transform=`translate(${cx+x}px,${y(x)+13}px)`;a.dataset.s=.5+Math.asin(x/r)/(2*Math.asin(kant/r))});viser()}
export function viser(){const a=document.querySelector('nav [aria-current]'),v=$('viser');if(!v)return;if(!a||a.classList.contains('mid')){v.setAttribute('stroke-dasharray','0 3000');return}v.setAttribute('stroke-dasharray','90 3000');v.style.strokeDashoffset=-(a.dataset.s*1000-45)}

/* ---------- navn som peker på kroppen ---------- */
// [venstre på skjermen, høyre på skjermen], forfra og bakfra, for hvert lag
const NAVN=[
 {f:[['delt_midt','pec_midt','obl_ytre','handleddsboy','vast_lat'],['scm','bic_kort','rectus_abd','rectus_fem','tib_ant']],b:[['trap_ovre','tri_lat','glut_med','semitend'],['delt_bakre','lat','glut_max','bf_lang','gastro_lat']]},
 {f:[['pec_minor','interkostal','iliacus','vast_int'],['scalener','coraco','obl_indre','psoas','add_brevis']],b:[['nakke','rhomb','glut_min','plantaris'],['supraspinatus','erector','dype_rot','popliteus']]},
 {f:[['dype_halsboy','diafragma'],['subscapularis','transversus']],b:[['suboccipital','ql'],['subscapularis','multifidus','tib_post']]},
 {f:[['hodeskalle','overarmsbein','hoftebein','haandbein','skinneben'],['krageben','ribbein','brystbein','laarbein','kneskaal']],b:[['nakkevirvler','skulderblad','korsbein','laarbein'],['brystvirvler','albuebein','lendevirvler','leggbein','fotbein']]}];
export function pekere(k,navn,trykk){const boks=$('pekere'),sv=$('linjer');let nå='',L=[];const p=new THREE.Vector3();
  const bygg=(lag_,s)=>{boks.replaceChildren();sv.replaceChildren();L=[];NAVN[lag_][s].forEach((kol,h)=>kol.forEach(id=>{const i=k.sid[id];if(i==null)return;let sd=(s==='f')===(h===0)?0:1;if(!k.str[i*2+sd])sd=0;const b=document.createElement('button');b.className='peker '+(h?'h':'v');b.textContent=navn(id).replace(/^(Håndledds|Skulderblads|Mellomvirvel)(?=\S)/,'$1\u00ad');b.onclick=()=>trykk(id,sd);boks.append(b);
    const l=lag('path'),c=lag('circle',{r:2.2});sv.append(l,c);const o=(k.ns*2+i*2+sd)*4;L.push({b,l,c,h,at:new THREE.Vector3(k.st[o],k.st[o+1],k.st[o+2]),y:null,bh:44})}));for(const x of L){x.bh=Math.max(44,x.b.offsetHeight);x.bw=x.b.offsetWidth;x.x0=x.b.offsetLeft}};
  return{oppdater(cam,az,lag_,på,B,H,bunn){const c=Math.cos(az),s=c>.8?'f':c<-.8?'b':'',vis=på&&s!=='';boks.classList.toggle('av',!vis);sv.classList.toggle('av',!vis);if(!vis)return;if(nå!==lag_+s+B){nå=lag_+s+B;bygg(lag_,s)}
    for(const h of[0,1]){const K=L.filter(x=>x.h===h);for(const x of K){p.copy(x.at).project(cam);x.px=(p.x*.5+.5)*B;x.py=(.5-p.y*.5)*H}K.sort((a,b)=>a.py-b.py);let y=104;for(const x of K){x.m=Math.max(y,x.py-x.bh/2-6);y=x.m+x.bh+6}
      let tak=H-bunn-(h?112:52);for(const x of[...K].reverse()){x.m=Math.min(x.m,tak-x.bh);tak=x.m-6}
      for(const x of K){x.y=x.y===null?x.m:x.y+(x.m-x.y)*.2;const cy=x.y+x.bh/2,r=document.createRange;x.b.style.transform=`translateY(${x.y.toFixed(1)}px)`;const kant=h?x.x0+x.bw-x.tw:x.x0+(x.tw||0);if(!x.tw){const g=document.createRange();g.selectNodeContents(x.b);x.tw=g.getBoundingClientRect().width;continue}
        const a=kant+(h?-6:6),knekk=a+(h?-1:1)*Math.max(4,Math.min(16,Math.abs(x.px-a)*.35));x.l.setAttribute('d',`M${a.toFixed(1)} ${cy.toFixed(1)}H${knekk.toFixed(1)}L${x.px.toFixed(1)} ${x.py.toFixed(1)}`);x.c.setAttribute('cx',x.px.toFixed(1));x.c.setAttribute('cy',x.py.toFixed(1))}}}}}

/* ---------- vinkelen i leddet som beveger seg mest ---------- */
const V=()=>new THREE.Vector3(),LEDD={kneet:s=>['shin'+s,'thigh'+s,'foot'+s],albuen:s=>['fore'+s,'arm'+s,'hand'+s],hofta:s=>['thigh'+s,null,'shin'+s],skuldra:s=>['arm'+s,null,'fore'+s],ankelen:s=>['foot'+s,'shin'+s,'toes'+s]};
export function vinkel(k,[n,s]){const[m,a,b]=LEDD[n](s),o=k.punkt(m),u=a?k.punkt(a).sub(o):n==='hofta'?k.punkt('sp3').sub(k.punkt('pelvis')):k.punkt('pelvis').sub(k.punkt('sp3')),w=k.punkt(b).sub(o);u.normalize();w.normalize();return{o,u,w,g:Math.round(u.angleTo(w)*180/Math.PI)}}
export const LEDDNAVN=Object.keys(LEDD);
export function vifte(){const N=28,g=new THREE.BufferGeometry(),p=new Float32Array((N+2)*3),I=[];for(let i=0;i<N;i++)I.push(0,i+1,i+2);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(I);
  const G=new THREE.Group(),f=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x4b9dff,transparent:true,opacity:.34,side:THREE.DoubleSide,depthTest:false,depthWrite:false})),lp=new Float32Array((N+3)*3),lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(lp,3));
  const l=new THREE.Line(lg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthTest:false}));f.renderOrder=5;l.renderOrder=6;f.frustumCulled=l.frustumCulled=false;G.add(f,l);const q=V(),ak=V(),t=V();
  G.sett=({o,u,w},r=.15)=>{ak.crossVectors(u,w);if(ak.lengthSq()<1e-6)ak.set(1,0,0);ak.normalize();const v=u.angleTo(w);o.toArray(p,0);o.toArray(lp,0);for(let i=0;i<=N;i++){q.copy(u).applyAxisAngle(ak,v*i/N).multiplyScalar(r).add(o);q.toArray(p,(i+1)*3);q.toArray(lp,(i+1)*3)}o.toArray(lp,(N+2)*3);g.attributes.position.needsUpdate=lg.attributes.position.needsUpdate=true};return G}
