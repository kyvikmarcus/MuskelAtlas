import * as THREE from './three.js';import{lastKropp}from'./kropp.js';import M,{GRUPPER}from'./muskler.js';import O from'./ovelser.js';import K from'./kilder.js';import{Utstyr,stilling}from'./utstyr.js';import*as T from'./trening.js';import*as P from'./planer.js';import*as F from'./form.js';import*as C from'./tema.js';import{Demo}from'./demo.js';import VINKLER from'./vinkler.js';import{Rom}from'./rom.js';import{Studier,vendekort,RÅD}from'./ny.js';import{METALL,NAVN as RNAVN,nivå}from'./rang.js';
THREE.ColorManagement.enabled=false;
const $=i=>document.getElementById(i),R=Math.PI/180,rolig=matchMedia('(prefers-reduced-motion:reduce)').matches;
const oid=Object.fromEntries(O.map((o,i)=>[o.id,Object.assign(o,{i})]));for(const o of O)o.g=M[o.prim[0]].g;
const url=s=>s.replace(/_/g,'-');
const BEV={V:'Vekststudie',S:'Treningsstudie',E:'Måling av aktivitet',O:'Oversikt over studier',A:'Ut fra anatomien',M:'Måling av muskler'};
const BEIN={hodeskalle:['Hodeskallen','Cranium. Beskytter hjernen.'],underkjeve:['Underkjeven','Mandibula. Det eneste bevegelige beinet i ansiktet.'],tenner:['Tennene','Dentes. Dekket av emalje, det hardeste stoffet i kroppen.'],tungebeinet:['Tungebeinet','Os hyoideum. Henger fritt i muskler og leddbånd.'],nakkevirvler:['Nakkevirvlene','Vertebrae cervicales. Sju virvler, C1–C7.'],brystvirvler:['Brystvirvlene','Vertebrae thoracicae. Tolv virvler med feste for ribbeina.'],lendevirvler:['Lendevirvlene','Vertebrae lumbales. Fem store virvler som bærer mest vekt.'],korsbein:['Korsbeinet og halebeinet','Os sacrum og coccyx. Kobler ryggen til bekkenet.'],hoftebein:['Hoftebeinet','Os coxae. Danner bekkenet og hofteskåla.'],brystbein:['Brystbeinet','Sternum. Feste for ribbein og bryst.'],ribbein:['Ribbeina','Costae. Tolv par som beskytter hjerte og lunger.'],krageben:['Kragebeinet','Clavicula. Den eneste beinkoblingen mellom arm og kropp.'],skulderblad:['Skulderbladet','Scapula. Feste for 17 muskler.'],overarmsbein:['Overarmsbeinet','Humerus.'],albuebein:['Albuebeinet','Ulna. Lager albuespissen.'],spolebein:['Spolebeinet','Radius. Ruller rundt albuebeinet når du vrir hånda.'],laarbein:['Lårbeinet','Femur. Kroppens lengste og sterkeste bein.'],kneskaal:['Kneskåla','Patella. Gir forsiden av låret bedre vektarm.'],skinneben:['Skinnebeinet','Tibia. Bærer vekta i leggen.'],leggbein:['Leggbeinet','Fibula. Feste for muskler og støtte for ankelen.'],fotbein:['Fotbeina','Ossa pedis. 26 bein i hver fot.'],haandbein:['Håndbeina','Ossa manus. 27 bein i hver hånd.'],skiver:['Mellomvirvelskivene','Disci intervertebrales. Støtdempere mellom virvlene.'],akilles:['Akillessenen','Tendo calcaneus. Kroppens tykkeste sene.'],it_band:['Senebåndet på utsiden av låret','Tractus iliotibialis. Går fra hofta til under kneet.'],galea:['Senehetten på hodet','Galea aponeurotica.'],linea:['Midtlinjen på magen','Linea alba. Seneband mellom magemusklene.'],patellasene:['Kneskålsenen','Ligamentum patellae.']};
const ANSIKT=['hodeskalle','underkjeve','tenner','tygge','mimikk','oye','svelg','galea','platysma'];
const FJES=['tygge','mimikk','oye','svelg'],HODEBEIN=['hodeskalle','underkjeve','tenner','galea'];
const demo=new Demo();T.hjelp.gull=()=>C.nå().ord[0];
let varme=null,skann,etter,k,U,ren,cam,sc,spok,gulv,spor,prikk,stov,v='kropp',valgt=null,side=0,ov=null,lag=0,fokus=null,spiller=!rolig,fart=1,t=0,sist=0,skitten=true,dpr=Math.min(devicePixelRatio||1,2),treg=0,iokt=false;
const kam={az:0,el:4,d:4.6,t:new THREE.Vector3(0,.86,0)},mål={az:0,el:4,d:4.6,t:new THREE.Vector3(0,.86,0)};let vaz=0;
// kameraet er en dempet fjær: det tar fart, skyter ikke forbi, og kan gå saktere i åpningen og i treningsmodus
const fart_={},fjaer=(o,n,til,w,dt,i=n)=>{const x=o[n]-til,v=fart_[i]||0,e=Math.exp(-w*dt),q=(v+w*x)*dt;o[n]=til+(x+q)*e;fart_[i]=(v-w*q)*e};let rate=6.5,fovK=0,isoler=false,bruk=null,speilOn=true;

/* ---------- 3D ---------- */
function bygg3d(){
  ren=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,alpha:true,powerPreference:'high-performance'});ren.setClearColor(0,0);ren.outputColorSpace=THREE.LinearSRGBColorSpace;etter=glødkjede();
  cam=new THREE.PerspectiveCamera(30,1,.05,30);sc=new THREE.Scene();sc.add(k.mesh,k.speil);rom=new Rom(k.u.stoy);U=new Utstyr(k,rom.u);sc.add(U.g);
  spok=k.spok;sc.add(spok);
  gulv=new THREE.Group();const neon=(c,o=1)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:o===1}),ring=(r,t,m,bue=Math.PI*2)=>{const x=new THREE.Mesh(new THREE.TorusGeometry(r,t,6,120,bue),m);x.rotation.x=-Math.PI/2;return x};
  const sokkel=new THREE.Mesh(new THREE.CylinderGeometry(.66,.70,.06,96,1,true),new THREE.MeshBasicMaterial({color:0x050c1c}));sokkel.position.y=-.035;
  // dreieskive med gradmerker, og skyggen av kroppen
  const topp=new THREE.Mesh(new THREE.CircleGeometry(.658,96),new THREE.ShaderMaterial({transparent:true,glslVersion:THREE.GLSL3,uniforms:k.u,vertexShader:'out vec2 p;out vec3 w;void main(){p=position.xy;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:`precision highp sampler2DShadow;precision highp sampler3D;in vec2 p;in vec3 w;out vec4 ut;uniform float skyggePaa;uniform sampler2DShadow skygge;uniform mat4 lysM;uniform vec3 gulvA,gulvB,gulvL;uniform float ekte;uniform sampler3D stoy;
    void main(){float r=length(p),a=atan(p.y,p.x)/6.28318,fr=fwidth(r)+1e-5;float l=0.;
      for(int i=0;i<3;i++){float R=i==0?.24:i==1?.42:.555;l+=(1.-smoothstep(.0006,.0006+fr*1.4,abs(r-R)))*(i==2?.9:.35);}
      float n=fract(a*72.+.5)-.5,m=fract(a*12.+.5)-.5,b=fr/(r*6.28318);
      l+=(1.-smoothstep(.0,b*72.*1.3,abs(n)))*step(.575,r)*step(r,.600)*.55+(1.-smoothstep(.0,b*12.*1.8,abs(m)))*step(.575,r)*step(r,.625);
      float s=1.;if(skyggePaa>.5){s=0.;vec3 c=(lysM*vec4(w,1.)).xyz*.5+.5;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)s+=texture(skygge,c+vec3(vec2(x,y)*.0045,-.002));s/=9.;}
      vec3 g=mix(gulvA,gulvB,smoothstep(.0,.62,r));if(ekte>.5){float n1=texture(stoy,vec3(w.xz*6.,.3)).r,n2=texture(stoy,vec3(w.xz*.7,.6)).r;l=(1.-smoothstep(.0,.004+fr,abs(r-.60)))*.30;g=mix(gulvA,gulvB,.45)*(.55+.55*n1+.45*n2)+gulvL*.10*smoothstep(.50,.66,r);}
      vec3 E=normalize(cameraPosition-w);ut=vec4((g+gulvL*l*.62)*mix(.30,1.,s),mix(ekte>.5?.30:.58,ekte>.5?.72:.84,E.y)+l*.2);}`}));topp.rotation.x=-Math.PI/2;topp.position.y=-.003;
  const kant1=ring(.66,.005,neon(0x4b9dff)),kant2=ring(.702,.0028,neon(0xf0bf55));kant1.position.y=-.004;kant2.position.y=-.064;gulv.add(sokkel,topp,kant1,kant2);
  gulv.buer=[[.80,.0022,0xffffff,.8,.10],[.80,.0022,0x4b9dff,1.9,.10]].map(([r,t,c,b,f],i)=>{const x=ring(r,t,neon(c,.85),b);x.position.y=-.05;x.rotation.z=i*2.4;x.fart=f;gulv.add(x);return x});sc.add(gulv);gulv.tema=t=>{sokkel.material.color.set(t.mork);kant1.material.color.set(t.neon);kant2.material.color.set(t.neon2);gulv.buer[1].material.color.set(t.neon);skann.material.color.set(t.neon);vifte.children[0].material.color.set(t.neon);stov.material.color.set(t.neon).lerp(new THREE.Color(0xffffff),.5);for(const s of spor)if(s.geometry.attributes.color)sporfarge(s)};
  skann=ring(.46,.0014,neon(0x7db8ff,.6));skann.visible=false;sc.add(skann);vifte=F.vifte();vifte.visible=false;sc.add(vifte);pekere=F.pekere(k,i=>M[i]?.n||BEIN[i][0],velgStr);
  const n=40,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=Math.random()*3-1.5;p[i*3+1]=Math.random()*2.3;p[i*3+2]=Math.random()*3-1.5}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));stov=new THREE.Points(g,new THREE.PointsMaterial({color:0xa9c8ff,size:.006,transparent:true,opacity:.55,depthWrite:false}));sc.add(stov);
  spor=[0,1].map(()=>{const l=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.9}));sc.add(l);return l});
  prikk=[0,1].map(()=>{const l=new THREE.Mesh(new THREE.SphereGeometry(.014,12,8),new THREE.MeshBasicMaterial({color:0xffffff}));sc.add(l);return l});
  etter.bak(rom.g,sc);sc.add(rom.skilt);kvalitet(kval);document.body.classList.add('k3');F.skilt.vis=visSkilt;tema3d();
  new ResizeObserver(størrelse).observe($('scene'));størrelse();
}
// det nye designet: rommet rundt figuren, en videre linse og et LED-skilt i stedet for bokstaver i siden
let rom=null,fovB=30,skiltT='';const FOV=()=>!C.ny()?30:rundt?54:v==='kropp'||v==='liste'?52:varme?46:38,HF=()=>FOV()/2*R;
// på korte telefoner er det ikke plass til skiltet over figuren i økta
const trangt=()=>iokt&&$('scene').clientHeight<250;
function visSkilt(t,type,liten){skiltT=type;if(!rom)return;if(type==='gruppe')t='';rom.skilt.visible=!rundt&&!!(t||liten)&&!trangt();if(rom.skilt.visible)rom.skriv(t,liten,type==='rep'||type==='okt'?C.nå().prove[2]:C.nå().skilt,!type&&v==='kropp');skitten=true}
// skiltet tegnes på nytt når skriften er lastet ned
const skiltskrift=()=>document.fonts?.load('700 100px '+(rom?.font||'"Science Gothic"'),'Øvelser').then(()=>{if(rom&&C.ny()){rom.nk='';visSkilt(...F.skilt.nå)}}).catch(()=>{});
const SKILT={'':[.86,.425],side:[.50,.095,-.21],vinkel:[.36,.225,-.27],rep:[.92,.14],okt:[.46,.13,-.26]};let sideX=0;
function tema3d(){const t=C.nå(),ny=C.ny();rom.g.visible=ny;etter.film.value=ny?1:0;rom.font=getComputedStyle(document.documentElement).getPropertyValue('--tall')||'sans-serif';rom.nk='';if(ny){rom.tema(t);visSkilt(...F.skilt.nå);skiltskrift()}for(const b of gulv.buer)b.visible=!ny;stov.visible=true;stov.material.opacity=ny?.30:.55;stov.material.size=ny?.0045:.006;k.tema(t);U.tema(t);gulv.tema(t);skitten=true}
function sporfarge(s){const n=new THREE.Color(C.nå().neon),a=s.geometry.attributes.color;for(let j=0;j<a.count;j++){const q=j/(a.count-1);a.setXYZ(j,n.r*.6+(1-n.r*.6)*q,n.g*.6+(1-n.g*.6)*q,n.b*.6+(1-n.b*.6)*q)}a.needsUpdate=true}
/* kvaliteten senkes ett trinn om gangen hvis bildene kommer for sakte, og trinnet huskes i noen dager */
const MAKSPX=3e6;let kval=0;try{const q=JSON.parse(localStorage.getItem('ma-kval'));if(q&&Date.now()-q.d<3*864e5)kval=q.n}catch{}
function kvalitet(n){kval=Math.max(0,Math.min(4,n));dpr=Math.min(devicePixelRatio||1,[2,1.6,1.3,1.3,1][kval]);speilOn=kval<3;skyggeOn=kval<4;if(k)størrelse()}
function størrelse(){if(!ren)return;const b={width:$('scene').clientWidth,height:$('scene').clientHeight};if(!b.width||!b.height)return;const q=Math.min(dpr,Math.sqrt(MAKSPX/(b.width*b.height)));ren.setPixelRatio(q);ren.setSize(b.width,b.height,false);etter.str(b.width*q|0,b.height*q|0);cam.aspect=b.width/b.height;cam.updateProjectionMatrix();passInn();if(rom&&trangt())rom.skilt.visible=false;skitten=true}
let navH=94;const midten=(id,s)=>{const i=(k.ns*2+k.sid[id]*2+s)*4;return new THREE.Vector3(k.st[i],k.st[i+1],k.st[i+2])};
const avstand=(r)=>r/Math.sin(HF())/Math.min(1,cam.aspect*1.12);
let vifte,pekere,ramme=null,skyggeOn=true;const midtS=new THREE.Vector3();
function passInn(){if(!ramme)return;if(rundt&&ov?.boks){const b=ov.boks,w=Math.hypot(b.x,b.z),p=ov.nær?.05:.10;mål.t.copy(b.m);mål.d=Math.max((b.y+p)/.74,(w*1.08+p)/Math.min(1.1,cam.aspect))/Math.tan(HF());mål.t.y-=mål.d*Math.tan(HF())*.06;return}if(iokt&&ov?.boks)return oktKamera();mål.t.copy(ramme.t);mål.d=v==='kropp'||varme||v==='liste'?Math.max((C.ny()?v==='kropp'?1.24:1.03:varme?1.03:1.2)/Math.tan(HF()),.50/Math.tan(HF())/cam.aspect):avstand(ramme.r)}
// kameraet i økta: hele bevegelsen skal synes i feltet over panelet
function oktKamera(){const b=ov.boks,w=Math.abs(Math.cos(ov.az*R))*b.x+Math.abs(Math.sin(ov.az*R))*b.z,p=ov.nær?.05:.08,H=$('scene').clientHeight,tak=66/Math.max(H,200);mål.d=Math.max((b.y+p)/(1-tak),(w+p)/cam.aspect)/Math.tan(HF())+w*.45;mål.t.copy(b.m);mål.t.y+=mål.d*Math.tan(HF())*tak*.8}
/* ---------- gnister og trykkbølge når et sett er gjort ---------- */
let gnist=null;
function lagGnist(){const n=110,g=new THREE.BufferGeometry(),p=new Float32Array(n*3);g.setAttribute('position',new THREE.BufferAttribute(p,3));const x=new THREE.Points(g,new THREE.PointsMaterial({color:0xffd27a,size:.027,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));x.frustumCulled=false;x.visible=false;x.v=new Float32Array(n*3);x.t=0;
  const ri=[0,1].map(()=>{const r=new THREE.Mesh(new THREE.RingGeometry(.94,1,96),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));r.rotation.x=-Math.PI/2;r.position.y=.012;r.visible=false;sc.add(r);return r});x.ri=ri;sc.add(x);gnist=x}
function effekt(st=1){navigator.vibrate?.(st>1?[25,40,25,40,70]:18);demo.lydpå();demo.pip(660,.1);setTimeout(()=>demo.pip(990,.22),90);if(st>1)setTimeout(()=>demo.pip(1320,.4),210);if(k&&!ov&&C.ny()){rom.blink(.5+st*.3);k.støt(new THREE.Vector3(0,1.1,.1));vekk()}if(!k||rolig||!ov)return;if(!gnist)lagGnist();const g=gnist,a=g.geometry.attributes.position.array,ids=ov.prim.slice(0,3),n=a.length/3;g.st=st;g.t=.001;g.visible=true;const col=new THREE.Color(C.nå().neon2);g.material.color.copy(col).lerp(new THREE.Color(0xffffff),.25);
  const kilder=ids.flatMap(i=>[k.sentrum(i,0).clone(),k.sentrum(i,1).clone()]);for(let i=0;i<n;i++){const c=kilder[i%kilder.length],u=Math.random()*6.283,z=Math.random()*2-1,f=(.5+Math.random()*1.5)*(.75+st*.25),q=Math.sqrt(1-z*z);a[i*3]=c.x;a[i*3+1]=c.y;a[i*3+2]=c.z;g.v[i*3]=Math.cos(u)*q*f;g.v[i*3+1]=z*f+.7;g.v[i*3+2]=Math.sin(u)*q*f}
  for(const r of g.ri)r.material.color.copy(col);k.støt(kilder[0]);if(C.ny())rom.blink(.6+st*.3);fart_.d=-1.6-st*.8;skitten=true}
function gnistSteg(dt){const g=gnist;if(!g||!g.t)return;g.t+=dt;const a=g.geometry.attributes.position.array,d=Math.exp(-dt*2.2);for(let i=0;i<a.length;i+=3){for(let j=0;j<3;j++){a[i+j]+=g.v[i+j]*dt;g.v[i+j]*=d}g.v[i+1]-=dt*2.4;if(a[i+1]<.01){a[i+1]=.01;g.v[i+1]*=-.4}}g.geometry.attributes.position.needsUpdate=true;const x=g.t/1.7;g.material.opacity=Math.max(0,1-x*x);
  g.ri.forEach((r,i)=>{const y=Math.max(0,(g.t-i*.14)/.9);r.visible=y>0&&y<1&&(i===0||g.st>1);r.scale.setScalar(.3+1.9*(1-(1-y)**3));r.material.opacity=(1-y)*.9});if(x>=1){g.t=0;g.visible=false}}
const FORAN=(l=>({psoas:l,iliacus:l}))(['transversus','obl_indre','obl_ytre','rectus_abd','diafragma','linea']); // det som må bort for at muskelen skal synes forfra
// et rolig, nøytralt hode som følger lysstyrken til resten av kroppen
const HODE=(c,t)=>{const d=Math.max(...c);if((d-Math.min(...c))/d<.35)return c.map(q=>q*1.06+.02);return t.hinne.map((q,j)=>(q*.40+[.30,.17,.15][j]*.5)*Math.min(1,d*2.2))};
function farger(){
  if(!k)return;k.avslutt();const t=C.nå(),bl=(a,b,x)=>a.map((q,i)=>q+(b[i]-q)*x);const ø=!!ov,sek=ov?new Set([...ov.sek]):null,pr=ov?new Set(ov.prim):null;if(ov&&valgt&&!pr.has(valgt)&&M[valgt]?.o.some(e=>e[0]===ov.id))sek.add(valgt);
  const L=ø||varme?0:valgt?Math.max(lag>2?0:lag,k.S[k.sid[valgt]].lag):lag;
  const fjes=!ø&&!varme&&FJES.includes(valgt); // ansiktet vises bare når du har valgt en muskel i ansiktet
  for(const s of k.S){const i=s.id;
    if(L<1&&!fjes&&i!=='oyne'&&(s.t==='e'||s.t==='v'||FJES.includes(i)||HODEBEIN.includes(i))){k.farge(i,[0,0,0],{a:0});continue}
    if(s.t==='h'||i==='oyne'){k.farge(i,i==='oyne'?(ø||valgt||varme?[.75,.75,.75]:[1,1,1]):HODE(ø||varme?t.ov:valgt?t.dem:t.mus,t),{a:L<1&&!fjes&&!(isoler&&valgt)&&i!=='oyne'?1:0});continue} // det samme ansiktet på figuren og i øvelsene
    if(s.t==='e'||s.t==='v'){const p=ø?t.ny:s.t==='e'?fjes&&!isoler:L<1&&!(isoler&&valgt);k.farge(i,s.t==='e'?[1,1,1]:(i==='fascie'?t.mus.map((q,j)=>q*.42+t.sene[j]*.16):t.mus.map((q,j)=>q*.72+t.sene[j]*(i==='nese'?.15:.24))).map(q=>q*(ø||valgt?.6:1)),{a:p?1:0});continue}
    if(ø&&!t.ny&&ANSIKT.includes(i)){k.farge(i,[0,0,0],{a:0});continue}
    if(s.t==='b'){k.farge(i,valgt&&!ø&&!isoler?t.beinD:t.bein,{a:i==='tenner'&&(ø?t.ny:L<1&&!(isoler&&valgt))?0:1});continue} // tennene skjules bak lukkede lepper
    const syn=!(!ø&&FORAN[valgt]?.includes(i))&&s.lag>=L&&L<3&&(s.lag<2||L>0||i===valgt||pr?.has(i)||sek?.has(i)||varme?.[i])&&!(isoler&&!ø&&valgt&&i!==valgt)?1:0; // det innerste laget er helt dekket når det ytterste vises
    if(s.t==='t'){const q=valgt&&!ø?t.seneD:t.sene;k.farge(i,i==='it_band'?q.map((x,j)=>x*.6+t.mus[j]*.1):q,{a:syn});continue}
    if(ø)k.farge(i,pr.has(i)?t.pr:sek.has(i)?t.sek:t.ov,{a:syn,glod:pr.has(i)?.55:sek.has(i)?.3:0,bul:pr.has(i)?1:sek.has(i)?.5:0});
    else if(i===valgt)k.farge(i,t.pr,{glod:.34,bul:.6});
    else if(varme?.rang){const q=varme.rang[i];k.farge(i,q?METALL[nivå(q.x)]:t.dem,{a:syn,glod:q?.25+.05*nivå(q.x):0})}
    else if(varme){const x=Math.min(1,(varme[i]||0)/varme.maks);k.farge(i,x>=1?t.pr:x>0?bl(t.ov,t.sek,.25+.7*x):t.ov,{a:syn,glod:x>=1?.55:x*.42})}
    else k.farge(i,valgt?t.dem:t.mus,{a:syn})}
  k.synlig();k.gjennom(ov?ov.prim:valgt?[valgt]:[]);skitten=true}
const nærmest=(fra,til)=>til+Math.round((fra-til)/360)*360;
function finnVinkel(id,s){const f=VINKLER[id];if(f&&lag<=k.S[k.sid[id]].lag)return[0,...f[s]]; // regnet ut på forhånd, så trykket ikke hakker
  // velg vinkelen der mest av muskelen synes
  const n=64,rt=new THREE.WebGLRenderTarget(n,n),px=new Uint8Array(n*n*4),c=midten(id,s),r=Math.max(.09,k.str[k.sid[id]*2+s]),kode=k.sid[id]*2+s+1,kc=new THREE.PerspectiveCamera(30,1,.05,20);k.hopp();
  const e=ren.getClearColor(new THREE.Color()),ea=ren.getClearAlpha(),x=new THREE.Scene();k.mesh.material=k.pmat;x.add(k.mesh);ren.setRenderTarget(rt);ren.setClearColor(0,1);let best=[-1,0,5];
  for(const el of[6,-50])for(let az=0;az<360;az+=45){if(el<0&&best[0]>40)break;const d=r/Math.sin(15*R)*1.05;kc.position.set(c.x+Math.sin(az*R)*Math.cos(el*R)*d,c.y+Math.sin(el*R)*d,c.z+Math.cos(az*R)*Math.cos(el*R)*d);kc.lookAt(c);ren.clear();ren.render(x,kc);ren.readRenderTargetPixels(rt,0,0,n,n,px);let a=0;for(let i=0;i<px.length;i+=4)if(px[i]===kode)a++;if(a>best[0]*1.06+(best[0]<0?0:1))best=[a,az,el]}
  ren.setRenderTarget(null);ren.setClearColor(e,ea);k.mesh.material=k.mat;sc.add(k.mesh);rt.dispose();return best}

function visMuskel(){
  U.bygg([]);spor.forEach(x=>x.visible=false);prikk.forEach(x=>x.visible=false);vifte.visible=false;F.stort(M[valgt].g.split(' ')[0],'gruppe');k.hvile();const gml=k.st.slice(0,k.mål.length);farger();
  const[,az,el]=finnVinkel(valgt,side);k.st.set(gml);const c=midten(valgt,side),r=k.str[k.sid[valgt]*2+side];
  mål.az=nærmest(kam.az,az);mål.el=el;ramme={t:c,r:Math.max(.17,r*1.4)};passInn()}
function visOvelse(){
  farger();k.hopp();let mi=[9,9,9],ma=[-9,-9,-9];const n=ov.nær,L=n==='foot'?['foot','toes']:n==='hand'?['hand','fore','f33','f13']:n==='head'?['head','neck1','arm','armV','sp3']:['head','hand','handV','foot','footV','toes','toesV','pelvis','shin','shinV','fore','foreV'];
  const N=28,sti={},vk={};if(ov.husk){[mi,ma]=ov.husk}else for(let i=0;i<=N;i++){k.still(stilling(ov,i/N));if(i%4===0)for(const n of F.LEDDNAVN)for(const s of['','V'])(vk[n+'|'+s]??=[]).push(F.vinkel(k,[n,s]).g);for(const a of['hand','foot','pelvis','head'])(sti[a]??=[]).push(k.punkt(a,a==='hand'?[-.262,.755,.066]:a==='head'?[0,1.7,0]:undefined));if(!ov.jevn)for(const a of['handV','footV'])(sti[a]??=[]).push(k.punkt(a,a==='handV'?[.262,.755,.066]:undefined));if(i%7===0)for(const a of L){const p=k.punkt(a,a==='head'?[0,1.6,0]:undefined).toArray();p.forEach((x,j)=>{mi[j]=Math.min(mi[j],x);ma[j]=Math.max(ma[j],x)})}}
  const lengde=a=>{let s=0;for(let i=1;i<a.length;i++)s+=a[i].distanceTo(a[i-1]);return s};if(!ov.husk){let b=['hand','foot','pelvis','head'].map(a=>[lengde(sti[a]),a]).sort((x,y)=>y[0]-x[0])[0];ov.sti0=null;const lv=Object.entries(vk).map(([n,a])=>[Math.max(...a)-Math.min(...a),n]).sort((x,y)=>y[0]-x[0])[0];ov.ledd0=!ov.hold&&lv[0]>=20?lv[1].split('|'):null;  if(b[0]>.05&&!ov.hold){ov.sti0=[sti[b[1]],sti[b[1]+'V']].filter(Boolean);if(ov.sti0[1]&&lengde(ov.sti0[1])<.05)ov.sti0.pop()}ov.husk=[mi,ma]}
  ov.sist=null;ov.ledd=iokt?null:ov.ledd0;ov.sti=iokt?null:ov.sti0;vifte.visible=!!ov.ledd;if(!iokt)F.stort(ov.ledd?'0°':'',ov.ledd?'vinkel':'',ov.ledd?'Vinkel i '+ov.ledd[0]:'');
  spor.forEach((s,i)=>{const p=ov.sti?.[i];s.visible=prikk[i].visible=!!p;if(p){s.geometry.dispose();s.geometry=new THREE.BufferGeometry().setFromPoints(p);s.geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(p.length*3),3));sporfarge(s)}});
  k.still(stilling(ov,0));U.bygg(ov.ting);ramme={t:new THREE.Vector3(...mi.map((x,a)=>(x+ma[a])/2)),r:Math.max(n?.2:.6,Math.hypot(...mi.map((x,a)=>ma[a]-x))/2+(n?.08:.07))};
  ov.boks={x:(ma[0]-mi[0])/2,y:(ma[1]-mi[1])/2,z:(ma[2]-mi[2])/2,m:ramme.t.clone()};if(iokt&&ov.ting.some(x=>['stang','smith','stangled'].includes(x[0])))ov.boks.x=Math.max(ov.boks.x,.72);ramme.t.y-=ramme.r*.17;ramme.r*=1.2;mål.az=nærmest(kam.az,ov.az);mål.el=8;passInn();t=0;knapp()}

// kameraet i treningsmodus: nytt utsnitt annenhver repetisjon, og nærbilde innimellom
function demoKamera(){const b=ov.boks;if(!b)return;rate=demo.fase==='gaa'?2:3;const s=demo.fase==='gaa'&&demo.ned<=0?[[0,1,8],[36,.92,5],[-32,.96,12],[14,.74,4]][((demo.tid?demo.n/8:demo.n/2)|0)%4]:[0,1,8];
  if(!demo.rort){mål.az=nærmest(kam.az,ov.az+s[0]);mål.el=s[2]}const w=Math.abs(Math.cos(mål.az*R))*b.x+Math.abs(Math.sin(mål.az*R))*b.z,p=ov.nær?.05:.09;if(!demo.rort||!demo.dsatt){mål.d=Math.max((b.y+p)/.60,(w+p)/cam.aspect*1.02)/Math.tan(HF())*s[1]+w*.5;demo.dsatt=true}mål.t.copy(b.m);mål.t.y-=mål.d*Math.tan(HF())*.20}
// ett løft: 1,6 s opp, 0,4 s pause, 2,8 s ned, 0,4 s pause
const TAKT=[1.6,.4,2.8,.4],SUM=5.2,glatt=x=>x*x*(3-2*x);
function takt(o,t){if(o.hold)return[.5-.5*Math.cos(t/SUM*2*Math.PI),'Hold spenningen'];if(o.jevn)return[.5-.5*Math.cos(t/SUM*2*Math.PI),o.id==='farmer'||o.id==='koffert'?'Rolige steg':'Bytt side rolig'];
  if(t<1.6)return[glatt(t/1.6),'Jobb'];if(t<2)return[1,'Hold'];if(t<4.8)return[1-glatt((t-2)/2.8),'Brems'];return[0,'Strekk']}
const hvileNå=()=>T.hvilIgjen();
// etter noen sekunder uten berøring står kameraet stille, og da tegnes ingenting. Det sparer batteri.
let våken=0,vugg=1;const vekk=()=>{våken=performance.now();skitten=true};for(const n of['pointerdown','pointermove','keydown','wheel','hashchange','resize','scroll'])addEventListener(n,vekk,{passive:true,capture:true});
// rommet står stille når kameraet gjør det. Da brukes forrige bilde av rommet, og bare figuren tegnes på nytt.
const romM=new Float32Array(17);let romN=0;
function romNytt(tving){cam.updateMatrixWorld();const e=cam.matrixWorld.elements,u=rom.u;let d=Math.abs(cam.fov-romM[16]);for(let i=0;i<16;i++)d=Math.max(d,Math.abs(e[i]-romM[i])*(i>11?.5:1));
  if(!tving&&d<2e-4&&++romN<10&&!(u.puls.value>0)&&!(u.bolgeR.value.w>0)&&u.pa.value>3)return false;romN=0;romM.set(e);romM[16]=cam.fov;return true}
function tegn(nå){
  requestAnimationFrame(tegn);if(v==='liste'&&!C.ny()||document.hidden||dekket){sist=nå;return}
  // står alt stille bortsett fra pusten i kameraet, holder det med halvparten så mange bilder
  const sover=nå-våken>(varme?14000:9000);if(hviler&&sover&&vugg<.004&&!skitten){sist=nå;return}
  if(hviler&&nå-sist<30)return;const dt=Math.min(.1,(nå-sist)/1000),rå=hviler?0:nå-sist;sist=nå;
  if(!drar){if(snurr)mål.az+=dt*24;else if(Math.abs(vaz)>.02){mål.az+=vaz*dt*60;vaz*=Math.pow(.93,dt*60)}else if(varme&&!rolig&&!iokt&&!sover)mål.az+=dt*12}
  vugg+=((sover&&hviler||ov&&nå-våken>5000?0:1)-vugg)*(1-Math.exp(-dt*(sover?1.6:3)));
  if(demo.paa)demoKamera();if(rundt)vis360();
  if(bruk&&valgt&&!ov){const c=k.sentrum(valgt,side);mål.t.lerp(c,1-Math.exp(-dt*5))}
  let rest=0,zv=0;for(const n of['az','el','d'])rest+=Math.abs(mål[n]-kam[n]);rest+=kam.t.distanceTo(mål.t)*20;
  if(rolig||drar){const f=rolig?1:1-Math.exp(-dt*22);for(const n of['az','el','d'])kam[n]+=(mål[n]-kam[n])*f;kam.t.lerp(mål.t,f);for(const n in fart_)fart_[n]=0}
  else{const d0=kam.d;for(const n of['az','el'])fjaer(kam,n,mål[n],rate,dt);const L={d:Math.log(kam.d)};fjaer(L,'d',Math.log(mål.d),rate,dt);kam.d=Math.exp(L.d);for(const n of['x','y','z'])fjaer(kam.t,n,mål.t[n],rate,dt,'t'+n);zv=Math.log(kam.d/d0)/Math.max(dt,.004)}
  // når kameraet stuper inn, åpner linsen seg og kantene strekkes
  if(!demo.paa)rate+=(6.5-rate)*(1-Math.exp(-dt*.5));fovK+=(Math.max(0,Math.min(1,(Math.abs(zv)-.7)/3.2))-fovK)*(1-Math.exp(-dt*9));fovB+=(FOV()-fovB)*(rolig?1:1-Math.exp(-dt*3.5));const fv=fovB+fovK*(C.ny()?9:15);if(Math.abs(cam.fov-fv)>.02){cam.fov=fv;cam.updateProjectionMatrix()}etter.sug.value=fovK*(zv<0?1:-1);
  hviler=!drar&&!rundt&&rest<(varme?6:.4)&&!ov&&!bruk&&!iokt&&k.sv==null&&!k.bt&&!gnist?.t;
  if(rolig&&!skitten&&rest<.01&&!(ov&&spiller))return;const nytt=skitten;skitten=false;
  if(ov){if(demo.paa)t=demo.steg(dt,t);else if(spiller){t=(t+dt*(iokt?(hvileNå()?.45:.85):fart))%SUM;$('skrubb').value=t/SUM*1000}const[q,n]=takt(ov,t);k.still(stilling(ov,q));U.oppdater();k.u.fase.value=ov.hold?.6+.4*q:q;if($('fase').textContent!==n)$('fase').textContent=n;if(demo.paa)demo.vis(q,n);
    if(ov.ledd){const a=F.vinkel(k,ov.ledd);vifte.sett(a,ov.nær?.07:.15);if(ov.sist!==a.g&&!demo.paa){ov.sist=a.g;if(C.ny()){if(nå-(ov.sk||0)>110){ov.sk=nå;visSkilt(a.g+'°','vinkel','Vinkel i '+ov.ledd[0])}}else{const s=$('stort');s.textContent=a.g+'°';s.style.setProperty('--w',(78+a.g*.25).toFixed(0))}}}
    ov.sti?.forEach((p,i)=>{const x=q*(p.length-1),a=Math.min(p.length-2,x|0);prikk[i].position.lerpVectors(p[a],p[a+1],x-a)})}
  else if(bruk&&valgt){if(!rolig)t=(t+dt)%SUM;const[q]=takt(bruk,t);k.still(stilling(bruk,q));U.oppdater();k.u.fase.value=q}
  else k.u.fase.value=valgt?.5+.5*Math.sin(nå/600):0;
  const T_=rolig?0:nå/1000;gnistSteg(dt);k.steg(rolig?9:dt,T_);stov.rotation.y=T_*.04;stov.position.y=Math.sin(T_*.3)*.06;
  const c=Math.cos(kam.el*R),az=(kam.az+(rolig||varme||rundt?0:v==='ark'?Math.sin(T_*.55)*7:rørt?0:Math.sin(T_*.45)*9)*vugg)*R;cam.position.set(kam.t.x+Math.sin(az)*c*kam.d,Math.min(C.ny()&&!rundt?2.8:99,Math.max(.03,kam.t.y+Math.sin(kam.el*R)*kam.d)),kam.t.z+Math.cos(az)*c*kam.d);cam.lookAt(kam.t);{const til=C.ny()&&(v==='liste'||varme&&!iokt)?.23*Math.min(1,cam.aspect):0;sideX+=(til-sideX)*(rolig?1:1-Math.exp(-dt*4));if(Math.abs(sideX)>.001)cam.translateX(-sideX*kam.d)}gulv.visible=cam.position.y>.05;{const g=ov&&!ov.nær||bruk?1.6:1;gulv.scale.setScalar(g);rom.u.ringR.value=.71*g;k.u.skiveR.value=.655*g}{const bunn=kam.t.y-Math.tan(cam.fov*R/2)*kam.d*1.08*Math.cos(kam.el*R)-Math.sin(Math.max(0,kam.el)*R)*.7;gulv.visible&&=bunn<.12||C.ny();k.speil.visible=speilOn&&gulv.visible&&k.sv==null;U.visSpeil(k.speil.visible);k.speilet(!!(ov||bruk)||kam.el>18);k.fin(kam.d*Math.tan(cam.fov*R/2)<.95)}if(rom.g.visible){const s=skiltT==='vinkel'&&ov?.skilt||SKILT[!skiltT&&v!=='kropp'?'side':skiltT]||SKILT[''];rom.u.rest.value=T.hvileDel();rom.steg(rolig?9:dt,T_,cam,kam.t,az,s[0],s[1],s[2]||0,sideX*kam.d)}$('bak').style.transform=v==='kropp'||demo.paa?`translate3d(${(-Math.sin(az-Math.round(az/Math.PI)*Math.PI)*12).toFixed(1)}px,${((kam.el-mål.el)*1.2).toFixed(1)}px,0)`:'';for(const b of gulv.buer)b.rotation.z=T_*b.fart+b.fart*20;skann.visible=k.sv!=null;if(k.sv!=null)skann.position.y=k.sv;k.belys(ren,az,ov?midtS.copy(ramme.t):midtS.set(0,.88,0),ov?Math.max(1.05,ramme.r*1.05):1.02,skyggeOn);etter.tegn(sc,cam,romNytt(nytt));{const s=$('scene');pekere.oppdater(cam,az,lag,v==='kropp'&&!rundt&&kam.d<mål.d*1.12+.2&&mål.d>(C.ny()?1.9:3.4)&&k.sv==null,s.clientWidth,s.clientHeight,navH+84)}
  // senk oppløsningen hvis telefonen sliter
  if(rå>23&&rå<400)treg++;else treg=Math.max(0,treg-.6);if(treg>45&&kval<4){treg=0;kvalitet(kval+1);try{localStorage.setItem('ma-kval',JSON.stringify({n:kval,d:Date.now()}))}catch{}}
}
/* ---------- neonglød: lyse partier hentes ut, viskes ut i to størrelser og legges oppå ---------- */
function glødkjede(){const mk=(n,o)=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:n,samples:n?4:0,...o}),A=mk(true),B=[0,1,2,3].map(()=>mk(false)),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),s=new THREE.Scene(),c=new THREE.Camera();q.frustumCulled=false;s.add(q);
  const VX='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',mat=(f,un)=>new THREE.ShaderMaterial({vertexShader:VX,fragmentShader:'varying vec2 u;uniform sampler2D t;uniform vec2 d;'+f,uniforms:{t:{value:null},d:{value:new THREE.Vector2()},...un},depthTest:false,depthWrite:false});
  const lys=mat('void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 a=texture2D(t,u+d*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)).rgb;float m=max(a.r,max(a.g,a.b)),n=min(a.r,min(a.g,a.b));c+=a*smoothstep(.52,.95,m)*smoothstep(.15,.6,(m-n)/(m+.01));}gl_FragColor=vec4(c*.25,1.);}');
  const visk=mat('void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
  const slå=mat('uniform sampler2D b1,b2;uniform float asp,sug,film;void main(){vec4 a=texture2D(t,u);if(abs(sug)>.02){vec2 r=(u-vec2(.5,.54))*sug*-.26;float w=1.;for(int i=1;i<9;i++){a+=texture2D(t,u+r*float(i)/8.);w+=1.;}a/=w;}vec3 g=(texture2D(b1,u).rgb*.34+texture2D(b2,u).rgb*.55)*(1.-.85*max(a.r,max(a.g,a.b)));vec3 f=a.rgb+g;if(film>.5){vec2 q=(u-vec2(.5,.52))*vec2(min(asp*1.25,1.),1.);f*=1.-.42*smoothstep(.30,1.05,dot(q,q)*vec2(2.6,1.).x)*smoothstep(1.,.62,u.y);f+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.010;}gl_FragColor=vec4(f,clamp(a.a+max(g.r,max(g.g,g.b))*.5,0.,1.));}',{b1:{value:null},b2:{value:null},asp:{value:1},sug:{value:0},film:{value:1}});
  const gå=(m,fra,til,x,y)=>{q.material=m;m.uniforms.t.value=fra.texture;m.uniforms.d.value.set(x,y);ren.setRenderTarget(til);ren.render(s,c)};
  // rommet bak figuren: egen scene med færre piksler. Det sparer mye arbeid og gir samme dybde som et kamera med kort skarphet.
  const D=new THREE.WebGLRenderTarget(4,4,{samples:4}),sb=new THREE.Scene(),dug=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{value:D.texture},d:{value:new THREE.Vector2()}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:'varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){gl_FragColor=vec4((texture2D(t,u+d*vec2(.9,.4)).rgb+texture2D(t,u+d*vec2(-.4,.9)).rgb+texture2D(t,u+d*vec2(-.9,-.4)).rgb+texture2D(t,u+d*vec2(.4,-.9)).rgb)*.25,1.);}',depthTest:false,depthWrite:false}));dug.frustumCulled=false;dug.renderOrder=-20;
  return{sug:slå.uniforms.sug,film:slå.uniforms.film,async varm(sc,cam){const p=[];ren.setRenderTarget(D);p.push(ren.compileAsync(sb,cam));ren.setRenderTarget(A);p.push(ren.compileAsync(sc,cam));for(const[m,r]of[[lys,B[0]],[visk,B[1]],[slå,null]]){q.material=m;ren.setRenderTarget(r);p.push(ren.compileAsync(s,c))}ren.setRenderTarget(null);await Promise.all(p)},bak(g,sc){sb.add(g);sc.add(dug)},str(w,h){A.setSize(w,h);const m=.58;D.setSize(Math.max(4,w*m|0),Math.max(4,h*m|0));dug.material.uniforms.d.value.set(1/D.width,1/D.height);B.forEach((b,i)=>b.setSize(Math.max(2,w>>(i<2?2:4)),Math.max(2,h>>(i<2?2:4))));slå.uniforms.asp.value=w/h},
    tegn(sc,cam,nytt){if(nytt){ren.setClearColor(0,1);ren.setRenderTarget(D);ren.clear();ren.render(sb,cam)}ren.setRenderTarget(A);ren.setClearColor(0,0);ren.clear();ren.render(sc,cam);gå(lys,A,B[0],1/A.width,1/A.height);gå(visk,B[0],B[1],1/B[0].width,0);gå(visk,B[1],B[0],0,1/B[0].height);
      gå(visk,B[0],B[2],1/B[2].width,0);gå(visk,B[2],B[3],0,1/B[2].height);gå(visk,B[3],B[2],2/B[2].width,0);gå(visk,B[2],B[3],0,2/B[2].height);slå.uniforms.b1.value=B[0].texture;slå.uniforms.b2.value=B[3].texture;gå(slå,A,null,0,0)}}}
/* ---------- fingre og mus ---------- */
let hviler=false,sistT=0,rundt=false,snurr=false;
/* ---------- 360 grader: figuren i full skjerm, og du kan se den fra alle kanter ---------- */
const VIS=[['Foran',0,6],['Side',90,6],['Bak',180,6],['Ovenfra',null,84]];
function sett360(på){if(rundt===på||!k)return;rundt=på;document.body.classList.toggle('rundt',på);$('rundt').hidden=!på;vaz=0;rørt=true;
  if(på){sett360.f={az:mål.az,el:mål.el};snurr=!rolig;mål.el=8;$('rspill').hidden=!ov;$('rtittel').textContent=ov?ov.navn:valgt?M[valgt].n:'Hele kroppen';$('rlukk').focus({preventScroll:true})}else{snurr=false;Object.assign(mål,{az:nærmest(kam.az,sett360.f.az),el:sett360.f.el})}
  rate=4;if(C.ny()){if(på)rom.skilt.visible=false;else{rom.nk='';visSkilt(...F.skilt.nå)}}størrelse();vis360();skitten=true}
function vis360(){const a=((mål.az%360)+360)%360|0,s=$('rvri');if(document.activeElement!==s||snurr||drar)s.value=a;$('rgrad').textContent=a+'°';$('rsnurr').setAttribute('aria-pressed',snurr)}
function styr360(){$('rvis').append(...VIS.map(([n,az,h])=>{const b=el('button',n,'kn',{type:'button'});b.onclick=()=>{snurr=false;vaz=0;if(az!=null)mål.az=nærmest(kam.az,az);mål.el=h;rate=4;skitten=true;vis360()};return b}));
  $('rvri').oninput=e=>{snurr=false;vaz=0;mål.az=nærmest(mål.az,+e.target.value);skitten=true;vis360()};$('rsnurr').onclick=()=>{snurr=!snurr;vaz=0;skitten=true;vis360()};$('rlukk').onclick=()=>sett360(false);$('snu').onclick=$('r360').onclick=()=>sett360(true);
  $('rspill').onclick=()=>{$('spill').click();ikon360()};addEventListener('keydown',e=>{if(e.key==='Escape'&&rundt)sett360(false)});ikon360()}
const ikon360=()=>{$('rspill').innerHTML=spiller?IK.pause:IK.spill;$('rspill').setAttribute('aria-label',spiller?'Pause':'Spill av')};let drar=false,rørt=false,flyttet=0,knip=0;const pek=new Map();
function styring(){const c=$('c');
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);pek.set(e.pointerId,[e.clientX,e.clientY]);if(pek.size===1)flyttet=0;else flyttet=99;drar=rørt=demo.rort=true;vaz=0;knip=0});
  c.addEventListener('pointermove',e=>{const p=pek.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];
    if(pek.size===1){flyttet+=Math.abs(dx)+Math.abs(dy);mål.az-=dx*.45;vaz=-dx*.45*.6;mål.el=Math.max(-80,Math.min(88,mål.el+dy*.3));snurr=false}
    p[0]=e.clientX;p[1]=e.clientY;
    if(pek.size===2){const[a,b]=[...pek.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(knip)mål.d=Math.max(.35,Math.min(9,mål.d*knip/d));knip=d;const s=kam.d*.00055;mål.t.y=Math.max(0,Math.min(1.8,mål.t.y+dy*s*.5));mål.t.addScaledVector(new THREE.Vector3(Math.cos(kam.az*R),0,-Math.sin(kam.az*R)),-dx*s*.5)}});
  const slutt=e=>{if(!pek.delete(e.pointerId))return;knip=0;if(!pek.size){drar=false;if(e.type==='pointerup'&&flyttet<9)trykk(e)}};c.addEventListener('pointerup',slutt);c.addEventListener('pointercancel',slutt);
  c.addEventListener('wheel',e=>{e.preventDefault();rørt=true;mål.d=Math.max(.35,Math.min(9,mål.d*Math.exp(e.deltaY*.0012)));skitten=true},{passive:false});
  c.addEventListener('keydown',e=>{const x={ArrowLeft:['az',-15],ArrowRight:['az',15],ArrowUp:['el',10],ArrowDown:['el',-10],'+':['d',-.4],'-':['d',.4]}[e.key];if(!x)return;e.preventDefault();rørt=true;mål[x[0]]+=x[1];mål.el=Math.max(-80,Math.min(80,mål.el));mål.d=Math.max(.35,mål.d)})}
function trykk(e){if(ov||varme&&v!=='ark')return;const b=$('c').getBoundingClientRect(),h=k.pek(ren,cam,(e.clientX-b.left)|0,(e.clientY-b.top)|0,b.width,b.height);skitten=true;$('bein').hidden=true;if(h)velgStr(h.id,h.side)}
function velgStr(id,sd){if(M[id]){side=sd;if(!rolig&&!ov){k.støt(midten(id,sd));if(C.ny())rom.blink(.4)}navigator.vibrate?.(8);if(valgt===id&&v==='ark'&&!varme)return;if(v==='ark'&&!varme)location.replace('#m-'+url(id));else location.hash='m-'+url(id)}
  else if(BEIN[id]&&v==='kropp'){const x=$('bein');x.replaceChildren(el('b',BEIN[id][0]),BEIN[id][1]);x.hidden=false}}

/* ---------- sider ---------- */
const el=(n,tx,kl,att)=>{const x=document.createElement(n);if(tx!=null)x.append(...[].concat(tx));if(kl)x.className=kl;for(const a in att)x.setAttribute(a,att[a]);return x};
const KOL=16,ARK=103,bilde=(o,nr)=>{const n2=o.i>=ARK,b=el('span',null,'tb'+(n2?' to':''),{'aria-hidden':'true'}),rader=Math.ceil((n2?O.length-ARK:ARK)*2/KOL);if(nr)b.append(el('span',nr,'nr'));for(const q of[1,0]){const i=(o.i-(n2?ARK:0))*2+q,x=el('i');x.style.backgroundPosition=`${i%KOL/(KOL-1)*100}% ${(i/KOL|0)/(rader-1)*100}%`;b.append(x)}return b};T.hjelp.bilde=id=>bilde(oid[id]);
/* Bilde av hver muskel (muskler.webp, laget med verktoy/s3_muskler.js): 10 per rad, i samme rekkefølge som muskler.js */
const MNR=Object.keys(M),mbilde=id=>{const i=MNR.indexOf(id),x=el('span',null,'mb',{'aria-hidden':'true'});x.style.backgroundPosition=`${i%10/9*100}% ${(i/10|0)/(Math.ceil(MNR.length/10)-1)*100}%`;return x};
const mflis=(id,tx,c='',rm)=>el('a',[mbilde(id),rm||'',el('b',M[id].n),el('small',tx)],'mfl '+c,{href:'#m-'+url(id)});
const STYRKE={V:3,S:2,E:2,O:3,M:2,A:1},merke=ty=>el('span',[el('i',[1,2,3].map(n=>el('u',null,n<=STYRKE[ty]?'p':'')),null,{'aria-hidden':'true'}),BEV[ty]],'bev '+(ty==='V'?'V':''));
const plate=(o,nr,tx,ty)=>el('a',[bilde(o,nr),el('h3',o.navn),el('p',tx),merke(ty)],'plate',{href:'#o-'+url(o.id)});
const under=(o,sam)=>sam?`${o.sosken.length} varianter`:o.prim.slice(0,2).map(i=>M[i].n).join(', ');
const flis=(o,sam,f)=>{const x=el(f?'button':'a',[bilde(o),el('h3',sam?o.fam:o.navn),el('p',under(o,sam),sam?'sam':null)],'flis',f?{type:'button'}:{href:'#o-'+url(o.id)});if(f){x.onclick=()=>f(o);x.dataset.id=o.id}return x};
/* Øvelsene, der varianter av samme øvelse er samlet på én flis. Søk eller valgt utstyr viser hver variant for seg. */
const UTSTYR=[['Stang',o=>o.ting.some(t=>['stang','ez','hex','tstang','stangled'].includes(t[0]))],['Manualer',o=>/anual|ettlebell/.test(o.utstyr)&&o.ting.some(t=>['hantel','kettle','hantelto'].includes(t[0]))],['Smith',o=>o.ting.some(t=>t[0]==='smith')],['Maskin',o=>/askin/.test(o.utstyr)&&!/Kabel|Smith/.test(o.utstyr)],['Kabel',o=>/abel/.test(o.utstyr)],['Uten utstyr',o=>/^Kroppsvekt/.test(o.utstyr)||o.utstyr==='Stang'&&o.ting.some(t=>t[0]==='fast')]];
function fliser(q,gr,ut,f){const l=O.filter(o=>(gr==='Alle'||o.g===gr||o.sosken&&!q&&!ut&&oid[o.sosken[0]].g===gr)&&(!q||treff(o,q))&&(!ut||UTSTYR.find(u=>u[0]===ut)[1](o)));if(q||ut)return l.map(o=>flis(o,false,f));
  const sett=new Set,r=[];for(const o of l){if(!o.fam){r.push(flis(o,false,f));continue}if(sett.has(o.fam))continue;sett.add(o.fam);const h=oid[o.sosken[0]];r.push(flis(h,!f,f))}return r}
const knapprad=(l,valgt_,f,lb)=>{const d=el('div',null,'filter',{role:'group','aria-label':lb});for(const g of l){const b=el('button',g,'kn',{type:'button','aria-pressed':g===valgt_()});b.onclick=()=>{f(g);for(const x of d.children)x.setAttribute('aria-pressed',x.textContent===valgt_())};d.append(b)}return d};
const GR=()=>['Alle',...GRUPPER.filter(g=>O.some(o=>o.g===g))];
function ark_(tittel,innhold){const d=$('velger'),lk=el('button','Lukk','kn',{type:'button'}),lukk=()=>d.close();lk.onclick=lukk;d.classList.add('lav');d.replaceChildren(el('div',[el('h2',tittel),lk],'dtopp'),...innhold);if(!d.open)d.showModal();d.scrollTop=0;return lukk}
function velgVariant(o,f){const lukk=ark_(o.fam,[el('p','Musklene er stort sett de samme. Velg etter utstyret som er ledig, og det du liker best.','dim'),el('div',o.sosken.map(i=>{const x=oid[i],b=el('button',[bilde(x),el('span',[el('b',x.vn),el('small',x.v||x.utstyr)])],'vrad'+(i===o.valgt_?' na':''),{type:'button'});b.onclick=()=>{lukk();f(x)};return b}))])}
const variantrad=o=>o.fam?el('div',o.sosken.map(i=>el('a',oid[i].vn,null,{href:'#o-'+url(i),...(i===o.id?{'aria-current':'page'}:{})})),'varianter',{role:'group','aria-label':'Varianter'}):'';
const kilde=n=>{const s=K[n];return el('li',[el('a',s.n,null,{href:s.u,target:'_blank',rel:'noopener'}),' ',merke(s.t),el('p',s.f),C.ny()?el('a','Se mer om studien','tilmag',{href:'#f-'+n}):''],'kilde')};
function muskelark(m){const a=$('ark');if(C.ny())return muskelarkNy(m,a);const uk=T.settUka(valgt);a.replaceChildren(el('h1',m.n),el('p',m.l,'latin'),el('p',m.i),T.rangFor(valgt)||'',...(m.x?[]:[el('div',[el('div',[el('b',uk.toLocaleString('nb-NO')),el('span',uk>=10?'sett siste 7 dager. Ukemålet er nådd.':'av 10 sett siste 7 dager')]),el('i',el('i',null,uk>=10?'nok':'',{style:`width:${Math.min(100,uk*10)}%`}))],'ukem')]),el('h2','Bevegelser'),el('div',m.b.map(x=>el('span',x)),'chips'),
  el('dl',[['Nerve',m.v,'nerve'],['Utspring',m.u],['Feste',m.f]].map(([n,x,c])=>el('div',[el('dt',n),el('dd',x)],c)),'fakta'));
  {const sm=sammen(valgt);if(sm.length)a.append(el('h2','Jobber sammen med'),el('div',sm.map(([i,n])=>mflis(i,n+' felles øvelser')),'mstripe'))}
  if(m.x)a.append(el('h2','Trening'),el('p',m.x));
  else{a.append(el('h2','Fem beste øvelser'),el('div',m.o.map((e,i)=>plate(oid[e[0]],i+1,e[3],e[1])),'plater'));const ks=[...new Set(m.o.map(e=>e[2]).filter(Boolean))];if(ks.length)a.append(el('h2','Studiene bak'),el('ul',ks.map(kilde)));
    a.append(el('p','Rekkefølgen er en vurdering: vekststudier teller mest, så målt muskelaktivitet, så hvordan muskelen er festet.','dim'))}}
// muskler som oftest er med i de samme øvelsene
function sammen(id){const n={};for(const o of O){const l=[...o.prim,...o.sek];if(l.includes(id))for(const i of l)if(i!==id)n[i]=(n[i]||0)+1}return Object.entries(n).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,4)}
function ovelsesark(o){const a=$('ark'),[s,r]=[o.reps.split(' × ')[0],o.reps.split(' × ').slice(1).join(' × ')],mus=(l,c,t)=>l.map(i=>mflis(i,t,c));
  const tid=/sek|hold/.test(o.reps);
  a.replaceChildren(el('h1',o.navn),variantrad(o),el('p',o.v||o.utstyr,'latin'),el('div',[[s,'sett'],(/ per /.test(r)&&!tid&&!/steg/.test(r)?[r.replace(/ per .*/,''),'reps'+r.match(/ per .*/)[0]]:[r,tid||/steg/.test(r)?'per sett':'repetisjoner']),...(tid?[]:[['2–4 sek','på vei tilbake']])].map(([b,x])=>el('div',[el('b',b),x])),'sett'),
  el('div',[trenknapp(o),leggtil(o)]),T.utvikling(o.id)||'',T.rangKrav(o.id)||'',el('h2','Slik gjør du'),el('ol',o.steg.map(x=>el('li',el('span',x))),'steg'),el('p',[el('b','Vanlig feil: '),o.feil],'feilen'),
  el('h2','Muskler som jobber'),el('div',[...mus(o.prim,'p','Hovedmuskel'),...mus(o.sek,'s','Hjelper til')],'mstripe'));
  const br=[];for(const i in M)for(const e of M[i].o)if(e[0]===o.id&&e[2])br.push(e[2]);const ks=[...new Set(br)];
  a.append(el('h2','Hvorfor den er med'));if(ks.length)a.append(el('ul',ks.map(kilde)));else if(o.v)a.append(el('p','Dette er en variant av '+(o.sosken[0]===o.id?'øvelsen':oid[o.sosken[0]].navn.toLowerCase())+'. Når frivekter og maskiner er sammenlignet, vokser musklene omtrent like mye. Du blir sterkest i den varianten du trener.'),el('ul',[kilde('hau')]));else a.append(el('p','Det er ikke funnet noen god vekststudie på akkurat denne øvelsen. Den er valgt fordi bevegelsen følger oppgaven til muskelen.'))}
const leggtil=o=>{const b=el('button',T.aktiv()?.ov.some(x=>x.id===o.id)?'Gå til økten':T.aktiv()?'Legg til i økten':'Start økt med denne','kn bred');b.onclick=()=>T.leggTil(o.id);return b};
const trenknapp=o=>{const b=el('button','Tren sammen','kn hoved');b.onclick=()=>location.hash='d-'+url(o.id);return b};
// velg en øvelse til økten
function velgOvelse(ferdig,med=[]){const d=$('velger'),inn=el('input',null,null,{type:'search',placeholder:'Søk etter øvelse eller muskel','aria-label':'Søk',id:'velgsok'}),ut=el('div',null,'fliser'),lk=el('button','Lukk','kn',{type:'button'}),legg=el('button','','kn hoved',{type:'button'}),bunn=el('div',legg,'vbunn');lk.onclick=()=>d.close();let gr='Alle',ty=null;const valg=[];
  // trykk på flere øvelser, og legg til alle på én gang
  const merk=()=>{for(const x of ut.children){const n=valg.indexOf(x.dataset.id);x.setAttribute?.('aria-pressed',n>=0);x.dataset.nr=n<0?'':n+1}bunn.hidden=!valg.length;legg.textContent=`Legg til ${valg.length===1?'1 øvelse':valg.length+' øvelser'}`};
  const f=o=>{const i=valg.indexOf(o.id);i<0?valg.push(o.id):valg.splice(i,1);navigator.vibrate?.(8);merk()},vis=()=>{ut.replaceChildren(...fliser(norm(inn.value.trim()),gr,ty,f));for(const x of ut.children)if(med.includes(x.dataset.id)){x.disabled=true;x.classList.add('med')}if(!ut.children.length)ut.append(el('p','Ingen treff. Prøv et kortere ord.'));merk()};
  legg.onclick=()=>{d.close();ferdig([...valg])};
  inn.oninput=vis;d.classList.remove('lav');d.replaceChildren(el('div',[el('h2','Velg øvelser'),lk],'dtopp'),inn,knapprad(GR(),()=>gr,g=>{gr=g;vis()},'Kroppsdel'),knapprad(UTSTYR.map(u=>u[0]),()=>ty,g=>{ty=ty===g?null:g;vis()},'Utstyr'),ut,bunn);vis();if(!d.open)d.showModal();d.scrollTop=0}
Object.assign(T.hjelp,{nytt:()=>rute(),varme:(x,t='',l='')=>{varme=x;if(k&&v==='ark'){farger();F.stort(t,'',l);vekk()}},ark:ark_,varianter:(o,f)=>{o={...o,valgt_:o.id};velgVariant(o,x=>f(x.id))},effekt,pling:()=>{demo.pip(880,.3);setTimeout(()=>demo.pip(880,.3),350)},
  tall:(t,l='',slag)=>{if(!iokt)return;F.stort(t,'okt',l);if(slag&&!rolig){const s=$('stort');s.getAnimations().forEach(a=>a.cancel());s.animate([{transform:'scale(1.07)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.16,1,.3,1)'})}},
  figur:vei=>{const id=T.øktOv();ov=id?oid[id]:null;if(!k)return;if(ov){visOvelse();skjulHjelp();if(vei&&!rolig){kam.az=mål.az-vei*75;kam.d=mål.d*1.18;fart_.az=vei*120;rate=5}}else{U.bygg([]);k.hvile();farger();ramme={t:new THREE.Vector3(0,.86,0),r:1};passInn()}skitten=true}});
function skjulHjelp(){vifte.visible=false;spor.concat(prikk).forEach(x=>x.visible=false)}
const treff=(o,q)=>norm([o.navn,o.utstyr,...o.prim.concat(o.sek).map(i=>M[i].n+M[i].l)].join(' ')).includes(q);
const norm=s=>s.toLowerCase();
function liste(slag,nk){const L=$('liste');let gr='Alle',ty=null;
  if(slag==='forskning'){if(!C.ny())forskning(L);else if(studier().G[nk])studier().guide(L,nk);else studier().vis(L,knapprad);return}
  const øv=slag==='ovelser',inn=el('input',null,null,{type:'search',placeholder:øv?'Søk øvelse, utstyr eller muskel':'Søk etter muskel, latin eller nerve','aria-label':'Søk'}),ut=el('div',null,øv?'fliser':'');
  const vis=()=>{const q=norm(inn.value.trim());ut.replaceChildren();let n=0;
    if(øv){const l=fliser(q,gr,ty);n=l.length;ut.append(...l)}
    else{const rm=T.rangmerker();for(const g of GRUPPER){if(gr!=='Alle'&&g!==gr)continue;const l=Object.entries(M).filter(([,m])=>m.g===g&&(!q||norm(m.n+' '+m.l+' '+m.v).includes(q)));if(!l.length)continue;n++;ut.append(el('h2',g,'gruppe'),el('div',l.map(([i,m])=>mflis(i,m.l,'',rm(i))),'mfliser'))}}
    if(!n)ut.append(el('p','Ingen treff. Prøv et kortere ord.'));F.titler()};
  inn.oninput=vis;L.replaceChildren(el('h1',øv?'Øvelser':'Muskler'),inn,knapprad(øv?GR():['Alle',...GRUPPER],()=>gr,g=>{gr=g;vis()},'Kroppsdel'),øv?knapprad(UTSTYR.map(u=>u[0]),()=>ty,g=>{ty=ty===g?null:g;vis()},'Utstyr'):'',ut);vis()}
/* studiene som firkanter, og én side for hver */
const studier=()=>studier.s??=new Studier({el,K,M,oid,bilde,merke,url,om:omModellen});
function muskelarkNy(m,a){const uk=T.settUka(valgt),fremst=m.o[0]?oid[m.o[0][0]]:null;
  a.replaceChildren(el('h1',m.n),vendekort(el,[el('p',m.l,'latin'),el('p',m.i,'gjor'),el('div',m.b.map(x=>el('span',x)),'chips')],[el('dl',[['Nerve',m.v,'nerve'],['Utspring',m.u],['Feste',m.f]].map(([n,x,c])=>el('div',[el('dt',n),el('dd',x)],c)),'fakta')]),
    ...(m.x?[]:[T.rangFor(valgt)||'',el('div',[el('div',[el('b',uk.toLocaleString('nb-NO')),el('span',uk>=10?'sett siste 7 dager. Ukemålet er nådd.':'av 10 sett siste 7 dager')]),el('i',el('i',null,uk>=10?'nok':'',{style:`width:${Math.min(100,uk*10)}%`}))],'ukem')]));
  if(m.x)a.append(el('h2','Trening'),el('p',m.x));
  else{a.append(el('h2','Fem beste øvelser'),el('div',m.o.map((e,i)=>plate(oid[e[0]],i+1,e[3],e[1])),'plater'));const ks=[...new Set(m.o.map(e=>e[2]).filter(Boolean))];if(ks.length)a.append(el('h2','Studiene bak'),el('ul',ks.map(kilde)));a.append(el('p','Rekkefølgen er en vurdering: vekststudier teller mest, så målt muskelaktivitet, så hvordan muskelen er festet.','dim'))}
  const sm=sammen(valgt);if(sm.length)a.append(el('h2','Jobber sammen med'),el('div',sm.map(([i,n])=>mflis(i,n+' felles øvelser')),'mstripe'))}
function omModellen(){const l=(t,u)=>el('a',t,null,{href:u,target:'_blank',rel:'noopener'});return el('p',['Musklene og beina bygger på ',l('Z-Anatomy','https://www.z-anatomy.com/'),' (The open source atlas of anatomy, CC BY-SA 4.0) og BodyParts3D (The Database Center for Life Science, CC BY-SA 2.1 Japan), hentet fra prosjektet ',l('3d-anatomy','https://github.com/nqwrc/3d-anatomy'),' (CC BY-NC-SA 4.0). Modellen er forenklet, fargelagt, gjort bevegelig og har fått et glatt hode uten ansikt. Formen på hodet og ørene bygger på MakeHuman (CC0). Den endrede modellen deles med samme lisenser, og ikke til kommersiell bruk. 3D-visningen bruker three.js (MIT).'])}
function forskning(L){const b=(h,...p)=>[el('h2',h),...p.map(x=>typeof x==='string'?el('p',x):x)];
  L.replaceChildren(el('h1','Forskning'),el('p','Slik er øvelsene valgt, og hvor sikkert det er.'),
  ...b('Hva merkene betyr',el('dl',[['Vekststudie','Folk trente i flere uker, og muskelen ble målt før og etter. Det sterkeste grunnlaget her.'],['Treningsstudie','Folk trente i flere uker, men studien målte styrke eller balanse, ikke vekst.'],['Oversikt over studier','Flere studier er samlet og sammenlignet. Noen handler om vekst og styrke, andre om muskelaktivitet.'],['Måling av aktivitet','Elektroder viser hvor hardt muskelen jobber (EMG). Høy aktivitet betyr ikke alltid mer vekst.'],['Måling av muskler','Bilder fra MR viser hvor store musklene er. Det sier ikke hvordan du bør trene.'],['Ut fra anatomien','Ingen god studie på akkurat dette. Valgt fordi bevegelsen passer med festet til muskelen.']].map(([a,c])=>el('div',[el('dt',a),el('dd',c)])),'fakta')),
  ...b('Slik bygger du muskler',el('ol',RÅD.map(([a,b])=>el('li',el('span',a+'. '+b))),'steg')),
  ...b('Når du bør være forsiktig','Appen er generell informasjon og erstatter ikke helsepersonell. Stopp hvis noe gjør skarpt vondt. Snakk med lege eller fysioterapeut ved skade, nummenhet eller sykdom. Start alltid nakkeøvelser uten vekt.'),
  ...b('Alle studiene',el('ul',Object.keys(K).map(kilde)),'Mange av studiene er små og bruker utrente personer. Forskjeller på noen få prosent kan være tilfeldige.'),
  ...b('Om modellen',el('p',['Musklene og beina bygger på ',el('a','Z-Anatomy',null,{href:'https://www.z-anatomy.com/',target:'_blank',rel:'noopener'}),' (The open source atlas of anatomy, CC BY-SA 4.0) og BodyParts3D (The Database Center for Life Science, CC BY-SA 2.1 Japan), hentet fra prosjektet ',el('a','3d-anatomy',null,{href:'https://github.com/nqwrc/3d-anatomy',target:'_blank',rel:'noopener'}),' (CC BY-NC-SA 4.0). Modellen er forenklet, fargelagt, gjort bevegelig og har fått et glatt hode uten ansikt. Formen på hodet og ørene bygger på MakeHuman (CC0). Den endrede modellen deles med samme lisenser, og ikke til kommersiell bruk. 3D-visningen bruker three.js (MIT).']),'Når figuren beveger seg, er formen på musklene en tilnærming. Noen små muskler er samlet i grupper.'))}
const IK={spill:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="4"/></svg>'};
function knapp(){$('spill').innerHTML=spiller?IK.pause:IK.spill;$('spill').setAttribute('aria-label',spiller?'Pause':'Spill av')}
let dybde=0,rull={};
function rute(){
  if(rundt)sett360(false);iokt=false;const h=decodeURIComponent(location.hash.slice(1))||'kropp',[a,b]=[h.slice(0,2),h.slice(2).replace(/-/g,'_')];
  if(v==='liste')rull[forrige]=scrollY;varme=null;if(forrige==='okt'&&h!=='okt')T.lukkRed();if($('velger').open)$('velger').close();
  if(a!=='d-')demo.stopp();isoler=false;bruk=null;const fraKropp=v==='kropp';
  if(a==='m-'&&M[b]){v='ark';if(ov||valgt!==b){ov=null;valgt=b}muskelark(M[b]);if(fraKropp)rate=3.4}
  else if(a==='d-'&&oid[b]){v='ark';ov=oid[b];$('ark').replaceChildren();spiller=true}
  else if(a==='o-'&&oid[b]){v='ark';ov=oid[b];ovelsesark(ov)}
  else if(a==='f-'&&C.ny()&&studier().finn(b)?.ob){v='ark';ov=studier().finn(b).ob;valgt=null;spiller=!rolig;studier().side($('ark'),b)}
  else if(['muskler','ovelser','forskning'].includes(h)||a==='f-'){v='liste';ov=null;if(C.ny())valgt=null;liste(a==='f-'?'forskning':h,b)}
  else if(h==='rang'){v='ark';ov=valgt=null;const R=T.rangNå();varme={maks:1,rang:R.mus,hel:R.hel};for(const m in R.mus)varme[m]=1;T.rangside($('ark'))}
  else if(h==='trening'||a==='h-'){v='ark';ov=valgt=null;const x=h==='trening'?T.uka():[T.finn(h.slice(2))].filter(Boolean);varme=T.volum(x);varme.maks=h==='trening'?10:3;h==='trening'?T.oversikt($('ark')):T.detalj($('ark'),h.slice(2))}
  else if(h==='okt'){v='ark';ov=valgt=null;varme=null;iokt=T.visFigur();T.økt($('ark'),velgOvelse);const id=T.øktOv();if(iokt&&id)ov=oid[id];else varme=T.øktVarme()}
  else if(h.startsWith('plan-')&&P.åpne(h.slice(5))){v='ark';ov=valgt=null;varme=P.planVarme();P.bygger($('ark'),velgOvelse)}
  else{v='kropp';ov=valgt=null}
  document.body.dataset.v=v;document.body.dataset.s=a==='f-'?'forskning':h.split('-')[0];document.body.classList.toggle('iokt',iokt);document.body.classList.toggle('iliste',h==='okt'&&!iokt&&T.harØkt());oktMål();$('hkropp').hidden=v!=='kropp';$('tilbake').hidden=v!=='ark'||h==='trening'||h==='okt';$('spiller').hidden=$('fase').hidden=!ov||a==='d-'||iokt;if(a==='d-')$('tilbake').hidden=true;$('r360').hidden=!(v==='ark'&&(ov||valgt)&&a!=='d-'&&!iokt&&!varme);$('mknapp').hidden=!(valgt&&v==='ark'&&!ov&&!varme);mknapper();$('temaer').hidden=true;document.body.classList.toggle('demo',a==='d-');$('bein').hidden=true;
  const tab=v==='kropp'||(a==='m-')?'kropp':a==='o-'||a==='d-'?'ovelser':h==='okt'||h==='rang'||a==='h-'||a==='pl'?'trening':a==='f-'?'forskning':h;for(const x of document.querySelectorAll('nav a'))x.getAttribute('href')==='#'+tab?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current');
  $('scene').style.transform=$('scene').style.opacity='';if(forrige!==h)scrollTo(0,v==='liste'&&rull[h]||0);
  if(k){størrelse();if(ov){visOvelse();if(iokt){skjulHjelp();if(forrige!==h&&!rolig)rate=3.6}if(a==='d-'){vifte.visible=false;spor.concat(prikk).forEach(x=>x.visible=false);ov.sti=null;if(ov.ting.some(x=>x[0]==='stang'||x[0]==='smith'))ov.boks.x=Math.max(ov.boks.x,.74);demo.dsatt=false;demo.start(ov)}}else if(valgt&&v==='ark')visMuskel();else if(v==='kropp'||varme||v==='liste'&&C.ny()){U.bygg([]);spor.concat(prikk,vifte).forEach(x=>x.visible=false);k.hvile();farger();if(varme?.rang)F.stort(varme.hel==null?'Rang':RNAVN[nivå(varme.hel)]);else if(iokt)F.stort('');else if(h==='okt')F.stort(T.øktTall()[0],'',T.øktTall()[1]);else if(a==='pl')F.stort(...F.skilt.nå);else if(varme){const s=h==='trening'&&T.spill();F.stort(s?.xp?'Nivå '+s.n:s?'Trening':'','','')}else if(v==='liste')F.stort({muskler:'Muskler',ovelser:'Øvelser'}[h]||'Forskning');else F.stort('Muskelatlas');if(C.ny()){const z={kropp:0,muskler:90,ovelser:-90,forskning:0,trening:180}[document.body.dataset.s];if(z!=null&&forrige!==h)mål.az=nærmest(kam.az,z);vaz=0}ramme={t:new THREE.Vector3(0,varme?.8:v==='liste'?.86:C.ny()?.74:.70,0),r:1};mål.el=varme?6:C.ny()?2:4;passInn()}}
  document.body.classList.toggle('bak',v!=='liste');F.titler();F.meny();dekket=false;forrige=h;mini();skjermlås()}
/* ---------- linja over menyen: økta som pågår, eller snarvei til å starte den neste ---------- */
let startSynlig=true,startK=null;const startO=new IntersectionObserver(l=>{startSynlig=l.at(-1).isIntersecting;mini()},{rootMargin:'0px 0px -96px'});
function mini(){const x=$('mini'),h=location.hash,p=T.pågår(),tr=h==='#trening',nk=tr?document.querySelector('#ark .neste .hoved'):null;if(nk!==startK){startO.disconnect();startK=nk;startSynlig=true;if(nk)startO.observe(nk)}
  const vis=tr?!!nk&&!startSynlig:!!p&&!['#okt'].includes(h)&&!/^#(d-|plan-)/.test(h);document.body.classList.toggle('mini',vis&&!tr);x.hidden=!vis;if(!vis)return;x.classList.toggle('klar',tr&&!p);
  const n=tr&&!p?nk.textContent==='Start økten'?'Start '+nk.closest('.neste').querySelector('h2').textContent:nk.textContent:p.navn,u=p?`${p.tid}, ${p.gjort} av ${p.alle} sett`:'';if(x.dataset.t===n+u)return;x.dataset.t=n+u;
  x.replaceChildren(el('span',[el('b',n),...(u?[el('small',u)]:[])]),...(p?[el('span','Fortsett','fs')]:[]));x.style.setProperty('--g',p&&p.alle?p.gjort/p.alle:0)}
$('mini').onclick=e=>{if(startK&&location.hash==='#trening'){e.preventDefault();startK.click()}};setInterval(()=>{if(!document.hidden&&!$('mini').hidden)mini()},1000);
// skjermen holdes våken mens økta er åpen, der nettleseren tillater det
let lås=null,låsØ=false;async function skjermlås(){const vil=location.hash==='#okt'&&!!T.aktiv()&&!document.hidden;if(!vil){lås?.release().catch(()=>{});lås=null;return}if(lås||låsØ)return;låsØ=true;try{const l=await navigator.wakeLock?.request('screen');if(l){lås=l;l.addEventListener('release',()=>{if(lås===l)lås=null})}}catch{}låsØ=false;if(lås&&location.hash!=='#okt')skjermlås()}
document.addEventListener('visibilitychange',()=>skjermlås());
let forrige='';
// figuren får plassen som er igjen over panelet i økta
const oktRO=new ResizeObserver(()=>oktMål());let oktEl=null;
function oktMål(){const x=iokt?document.querySelector('#ark .obunn'):null;if(x!==oktEl){if(oktEl)oktRO.unobserve(oktEl);oktEl=x;if(x)oktRO.observe(x)}if(x)document.body.style.setProperty('--okh',x.offsetHeight+'px')}
// pakk ut småbildene mens ingenting skjer, så listene åpner uten hakk
function bilderKlare(){const c=getComputedStyle(document.documentElement);for(const n of['--sprite','--sprite2']){const u=c.getPropertyValue(n).match(/url\(["']?(.+?)["']?\)/);if(u){const i=new Image;i.src=u[1];i.decode?.().catch(()=>{});(bilderKlare.l??={})[n]=i}}}
function mknapper(){$('isoler').setAttribute('aria-pressed',isoler&&!bruk);$('ibruk').setAttribute('aria-pressed',!!bruk);$('ibruk').hidden=!(valgt&&M[valgt].o?.length)}
$('isoler').onclick=()=>{if(bruk){bruk=null;isoler=true;visMuskel()}else{isoler=!isoler;farger()}mknapper();skitten=true};
$('ibruk').onclick=()=>{rate=3.4;if(bruk){bruk=null;isoler=false;visMuskel()}else{bruk=oid[M[valgt].o[0][0]];isoler=true;t=0;farger();mål.az=nærmest(kam.az,bruk.az);mål.el=8;mål.d=avstand(Math.max(ramme.r*1.5,bruk.nær?.2:.5))}mknapper();skitten=true};
const over=t=>el('p',t,'fover');
function temavelger(){$('temaer').replaceChildren();
if(C.ny())$('temaer').append(over('Lys i rommet'));for(const[n,t]of Object.entries(C.TEMA)){if(!!t.ny!==C.ny())continue;const b=el('button',[el('i',null,null,{style:`background:conic-gradient(${t.prove[2]} 0 25%,${t.prove[1]} 0 50%,${t.prove[0]} 0)`}),t.navn],null,{'data-t':n});b.onclick=()=>byttTema(n);$('temaer').append(b)}if(C.ny()){$('temaer').append(over('Farge på modellen'));for(const[n,x]of Object.entries(C.KROPP)){const b=el('button',[el('i',null,'kf',{style:`--c:${x.prove}`}),x.navn],null,{'data-k':n});b.onclick=()=>{C.velgKropp(n);navigator.vibrate?.(8);if(k){k.tema(C.nå());farger();k.støt(new THREE.Vector3(0,1.1,.1))}temaknapp()};$('temaer').append(b)}}temaknapp()}
function temaknapp(){for(const b of $('temaer').querySelectorAll('[data-k]'))b.setAttribute('aria-pressed',b.dataset.k===C.kropp());for(const b of $('temaer').querySelectorAll('[data-t]'))b.setAttribute('aria-pressed',b.dataset.t===C.navn())}temavelger();
function byttTema(n){if(n===C.navn())return;navigator.vibrate?.(8);C.velg(n);temaknapp();bilderKlare();if(k){tema3d();farger()}F.meny()}
$('palett').onclick=()=>{const x=$('temaer');x.hidden=!x.hidden;$('palett').setAttribute('aria-expanded',!x.hidden)};
$('dlukk').onclick=()=>{if(dybde>0){dybde-=2;history.back()}else location.hash='o-'+url(ov.id)};$('dlyd').onclick=()=>demo.byttLyd();$('dmin').onclick=()=>demo.juster(-1);$('dplus').onclick=()=>demo.juster(1);$('dkjor').onclick=()=>{t=0;demo.dsatt=false;demo.kjør()};
$('dpause').onclick=()=>{demo.pause=!demo.pause;demo.pauseknapp()};$('dslutt').onclick=()=>demo.ferdig();$('dlogg').onclick=()=>demo.logg();$('dikke').onclick=()=>demo.klar();$('dneste').onclick=()=>{T.hoppHvile();demo.nesteKlar()};$('dokt').onclick=()=>{location.hash='okt'};
addEventListener('hashchange',()=>{dybde++;rute()});
// bytte mellom varianter skal ikke lage en lang rekke av tilbake-steg
$('ark').addEventListener('click',e=>{const x=e.target.closest('.varianter a');if(!x)return;e.preventDefault();if(!x.hasAttribute('aria-current')){const y=scrollY;location.replace(x.href);requestAnimationFrame(()=>scrollTo(0,y))}});
$('tilbake').onclick=()=>{if(dybde>0){dybde-=2;history.back()}else location.hash='kropp'};
styr360();
for(const b of document.querySelectorAll('[data-l]'))b.onclick=()=>{if(lag===+b.dataset.l||!k)return;k.svf=0;const før=(k.avslutt(),k.mål.slice());lag=+b.dataset.l;lagknapp();farger();if(!rolig)k.sveip(før);$('bein').hidden=true;skitten=true};
function lagknapp(){for(const b of document.querySelectorAll('[data-l]'))b.setAttribute('aria-pressed',+b.dataset.l===lag)}lagknapp();
$('spill').onclick=()=>{spiller=!spiller;knapp();skitten=true};$('skrubb').oninput=e=>{spiller=false;t=e.target.value/1000*SUM*.9999;knapp();skitten=true};
$('fart').onclick=()=>{fart=fart===1?.5:1;$('fart').textContent=fart===1?'1×':'0,5×'};
// panelet glir over figuren, og figuren trekker seg bakover i rommet
let dekket=false;
let rulV=0;addEventListener('scroll',()=>{if(rulV)return;rulV=requestAnimationFrame(()=>{rulV=0;dekket=v==='ark'&&!iokt&&innerWidth<900&&scrollY>$('ark').offsetTop-4||v==='liste'&&C.ny()&&scrollY>innerHeight*.42;if(v!=='ark'&&!(v==='liste'&&C.ny())||iokt||innerWidth>=900&&v==='ark'||rolig)return;const y=Math.min(1,scrollY/(innerHeight*.5));$('scene').style.transform=y?`translateY(${-y*34}px) scale(${1+y*.16})`:'';$('scene').style.opacity=1-y*.75})},{passive:true});
// kort og knapper heller mot fingeren
let hel=null;const slipp=()=>{if(hel){hel.style.transform='';hel=null}};
if(!rolig){addEventListener('pointerdown',e=>{const x=e.target.closest?.('.plate,.flis,.plan');if(!x||e.target.closest('input,.kn:not(.plan),a:not(.plate,.flis)'))return;const r=x.getBoundingClientRect();hel=x;x.style.transform=`perspective(600px) rotateY(${((e.clientX-r.left)/r.width-.5)*14}deg) rotateX(${-((e.clientY-r.top)/r.height-.5)*12}deg) scale(.98)`});for(const n of['pointerup','pointercancel','scroll'])addEventListener(n,slipp,{passive:true})}
const mål_=()=>{navH=document.querySelector('nav').clientHeight;F.meny();F.titler()};addEventListener('resize',()=>{mål_();if(k&&v==='kropp')F.stort('Muskelatlas')});mål_();document.fonts?.ready.then(()=>{mål_();if(k&&v!=='liste'&&!ov&&!iokt)rute()});
T.hvileknapper();rute();T.start(ny=>{const h=location.hash;if(h==='#trening'||h==='#rang'&&(ny||!$('ark').contains(document.activeElement))||h.startsWith('#h-'))rute();else if(h==='#okt'&&!(document.activeElement?.tagName==='INPUT')&&!$('velger').open)rute()});
try{
  k=await lastKropp(p=>{$('pst').textContent=Math.round(p*100);$('last').style.setProperty('--p',p)});
  await new Promise(r=>setTimeout(r));bygg3d();styring();rute();k.hopp();Object.assign(kam,{az:mål.az,el:mål.el,d:mål.d});kam.t.copy(mål.t);if(!rolig){if(C.ny()){rom.tenn();fovB=66;kam.az=mål.az-(v==='kropp'?0:30);kam.el=3;kam.d=6.6;kam.t.set(0,1.0,0);rate=1.15}else if(v==='kropp'){kam.az=mål.az-62;kam.el=-6;kam.d=.62;kam.t.set(-.06,1.34,.08);rate=1.5;k.svf=.62}else{kam.az-=50;kam.d*=.55;rate=3}}
  // første gang bygges musklene opp på skjelettet, ovenfra og ned
  if(!rolig&&v==='kropp'&&!C.ny()){const f=k.mål.slice();for(const s of k.S)if(s.t!=='b')for(let i=0;i<2;i++)f[(k.sid[s.id]*2+i)*4+3]=0;k.sveip(f);k.svf=.62}await Promise.race([etter.varm(sc,cam).catch(e=>console.warn(e)),new Promise(r=>setTimeout(r,4000))]);sist=performance.now();requestAnimationFrame(tegn);await new Promise(r=>{requestAnimationFrame(()=>requestAnimationFrame(r));setTimeout(r,1200)});
  $('last').classList.add('ferdig');(window.requestIdleCallback||setTimeout)(()=>k.grov('lod.bin').then(()=>k.grov('lod2.bin',1)).then(()=>skitten=true).catch(e=>console.warn(e)),{timeout:2500});setTimeout(bilderKlare,3500);setTimeout(()=>$('last').hidden=true,600);window.__k={k,kam,get U(){return U},mål,ren,demo,vinkel:(id,s)=>{valgt=id;k.hvile();farger();return finnVinkel(id,s).slice(1)}};
}catch(f){console.error(f);$('ltekst').textContent='3D-modellen lot seg ikke vise på denne enheten. Du kan fortsatt lese om musklene og øvelsene.';const b=el('button','Fortsett uten 3D','kn');b.onclick=()=>{$('last').hidden=true;location.hash='muskler'};$('last').append(b)}
