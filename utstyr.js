// Utstyret: stål og mørkt glass med lysende kanter, tegnet i samme stil som resten.
import * as THREE from './three.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),RAD=Math.PI/180;
export class Utstyr{
  constructor(k){this.k=k;this.g=new THREE.Group();this.opp=[];
    // blanke flater med samme lys som kroppen: hovedlys, blå og varm kant
    const L=k.u,flate=(farge,ru,al=1,me=0)=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{lys1:L.lys1,kantA:L.kantA,kantB:L.kantB,fA:L.fA,fB:L.fB,skygge:L.skygge,skyggePaa:L.skyggePaa,lysM:L.lysM,ekte:L.ekte,stoy:L.stoy,f:{value:new THREE.Vector3(...farge)},ru:{value:ru},al:{value:al},me:{value:me}},transparent:al<1,depthWrite:al===1,
      vertexShader:'out vec3 n,w,l;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;l=position;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader:`precision highp float;precision highp sampler2DShadow;precision highp sampler3D;in vec3 n,w,l;out vec4 ut;uniform vec3 lys1,kantA,kantB,fA,fB,f;uniform float ru,al,me,skyggePaa,ekte;uniform sampler2DShadow skygge;uniform sampler3D stoy;uniform mat4 lysM;
      void main(){vec3 N=normalize(n),E=normalize(cameraPosition-w);if(dot(N,E)<0.)N=-N;
        if(ekte>.5&&me<.5)N=normalize(N+(texture(stoy,l*9.).gba-.5)*.10*ru);
        vec3 R=reflect(-E,N);float fr=pow(1.-max(dot(N,E),0.),4.),nl=max(dot(N,lys1),0.),sk=1.;
        if(skyggePaa>.5){vec3 s=(lysM*vec4(w+N*.018,1.)).xyz*.5+.5;float e=1.4/1024.;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.)sk=.25*(texture(skygge,s+vec3(e,e,-.003))+texture(skygge,s+vec3(-e,e,-.003))+texture(skygge,s+vec3(e,-e,-.003))+texture(skygge,s+vec3(-e,-e,-.003)));}
        vec3 a=mix(fA,vec3(1.),.15)*smoothstep(.6,.98,dot(R,kantA)),b=mix(fB,vec3(1.),.25)*smoothstep(.7,.98,dot(R,kantB)),c;float hs=pow(max(dot(R,lys1),0.),mix(60.,10.,ru));
        if(me>.5&&ekte>.5){ // stål: speiler lyset i rommet
          c=f*(mix(.10,.95,smoothstep(-.35,.85,R.y))+nl*.35*sk)+vec3(1.)*(hs*.9*sk+smoothstep(.90,.97,R.y)*.22)+a*.75+b*.55+fA*fr*.35;
        }else{c=f*(.22+.9*nl*mix(.18,1.,sk)+.18*N.y)*(ekte>.5?1.25:1.);c+=(vec3(1.)*hs*.75*sk*(ekte>.5?.45:1.)+a*(.18+fr)+b*(.06+fr))*(1.-ru*.6)+fA*fr*(ekte>.5?.22:.5);}
        if(ekte>.5)c*=mix(.55,1.,smoothstep(-.02,.45,w.y));
        c=pow(clamp(c,0.,1.),vec3(1./1.85));if(ekte>.5)c=mix(c,c*c*(3.-2.*c),.25);ut=vec4(c,al);}`});
    this.glass=flate([.05,.10,.22],.55,.62);this.metall=flate([.42,.47,.55],.15,1,1);this.skive=flate([.030,.055,.12],.5);this.ramme=flate([.050,.052,.058],.30);this.tre=flate([.27,.175,.095],.75);
    this.hvit=new THREE.LineBasicMaterial({color:0xdfeaff,transparent:true,opacity:.75});this.blaa=new THREE.LineBasicMaterial({color:0x4b9dff,transparent:true,opacity:.65});
    this.lys=new THREE.MeshBasicMaterial({color:0xe8f0ff})}
  tema(t){const e=!!t.ny;this.glass.uniforms.al.value=e?1:.62;this.glass.transparent=!e;this.glass.depthWrite=e;this.glass.needsUpdate=true;this.hvit.opacity=e?.10:.75;this.blaa.opacity=e?.16:.65;this.lys.color.set(e?0x8d9698:0xe8f0ff);this.glass.uniforms.f.value.set(...t.glass);this.skive.uniforms.f.value.set(...t.skive);this.blaa.color.set(t.neon)}
  // avrundet boks: polstring får myke kanter, stål får små
  boks(w,h,d,m){const mi=Math.min(w,h,d),post=!m&&Math.max(w,h,d)>.5&&[w,h,d].filter(x=>x<=.12).length>1,r=Math.min(mi*.46,m||post?.007:.024),K=3,n=2*K+1,g=new THREE.BoxGeometry(w,h,d,n,n,n),p=g.attributes.position,q=g.attributes.normal,H=[w/2,h/2,d/2],P=[0,0,0],I=[0,0,0];
    for(let i=0;i<p.count;i++){for(let j=0;j<3;j++){const u=Math.round((p.getComponent(i,j)/H[j]+1)/2*n);P[j]=u<=K?-H[j]+r*u/K:H[j]-r*(n-u)/K;I[j]=Math.max(-H[j]+r,Math.min(H[j]-r,P[j]))}
      const v=V(P[0]-I[0],P[1]-I[1],P[2]-I[2]).normalize();p.setXYZ(i,I[0]+v.x*r,I[1]+v.y*r,I[2]+v.z*r);q.setXYZ(i,v.x,v.y,v.z)}
    return new THREE.Mesh(g,m||(post?this.ramme:this.glass))}
  dreid(pr,m,seg=44){return new THREE.Mesh(new THREE.LatheGeometry(pr.map(([x,y])=>new THREE.Vector2(x,y)),seg),m)}
  // vektskive: gummi med kant, innfelt felt og nav i stål
  vekt(r,t){const g=new THREE.Group(),h=t/2,e=Math.min(.007,h*.5),i=h*.62;
    g.add(this.dreid([[.027,-i],[r*.40,-i],[r*.44,-h*.9],[r*.50,-h*.9],[r*.54,-i],[r*.80,-i],[r*.84,-h],[r-e,-h],[r-e*.3,-h+e*.3],[r,-h+e],[r,h-e],[r-e*.3,h-e*.3],[r-e,h],[r*.84,h],[r*.80,i],[r*.54,i],[r*.50,h*.9],[r*.44,h*.9],[r*.40,i],[.027,i]],this.skive));
    const nav=Math.max(.034,r*.22);g.add(this.dreid([[.022,-h*1.12],[nav,-h*1.12],[nav+.003,-h*.9],[nav+.003,h*.9],[nav,h*1.12],[.022,h*1.12]],this.metall,32));return g}
  sylinder(r,len,m,l,seg=28){if(m===this.skive&&r>=.09&&len<=.045)return this.vekt(r,len);const e=Math.min(r*.22,len*.2,.006);return this.dreid([[0,-len/2],[r-e,-len/2],[r,-len/2+e],[r,len/2-e],[r-e,len/2],[0,len/2]],m,Math.max(seg,20))}
  strek(m=this.lys,r=.0035){const x=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,6),m);x.sett=(a,b)=>{x.position.copy(a).add(b).multiplyScalar(.5);const d=b.clone().sub(a),n=d.length();x.scale.set(1,Math.max(n,.001),1);x.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())};return x}
  // stang med tykke, dreide ender, og låser utenpå skivene
  stang(len,r){const g=new THREE.Group();g.add(this.sylinder(.0125,len-.3,this.metall));if(r)for(const s of[-1,1]){const y=q=>s*(len/2-q),del=(rr,l,q,m=this.metall)=>{const x=this.sylinder(rr,l,m);x.position.y=y(q);g.add(x)};
      del(.0215,.21,.085);del(.031,.016,.178);[0,.041].forEach((o,i)=>{const p=this.vekt(r*(i?.8:1),.036);p.position.y=y(.142-o);g.add(p)});del(.034,.024,.068,this.skive);del(.026,.008,.052)}return g}
  // sekskantede manualer med fasede kanter og riflet grep
  hantel(){const g=new THREE.Group();g.add(this.sylinder(.0135,.17,this.metall));const gr=this.dreid([[.014,-.05],[.0165,-.02],[.0165,.02],[.014,.05]],this.metall,20);g.add(gr);for(const s of[-1,1]){const h=.038,r=.064,p=this.dreid([[0,-h],[r*.80,-h],[r,-h+.014],[r,h-.014],[r*.80,h],[0,h]],this.skive,6);p.geometry=p.geometry.toNonIndexed();p.geometry.computeVertexNormals();p.position.y=s*.115;const nv=this.sylinder(.026,.080,this.metall);nv.position.y=s*.115;g.add(p,nv)}return g}
  // understell til benker: bein ned til gulvet med tverrfot
  bein(punkt){const st=this.strek(this.ramme,.024),f=this.boks(.40,.045,.07,this.ramme),oppd=()=>{const p=punkt();st.sett(p,V(p.x,.03,p.z));st.visible=f.visible=p.y>.1;f.position.set(p.x,.0225,p.z)};return[st,f,oppd]}
  leddpos(l,lok,v){const m=v?-1:1;return this.k.punkt(l+v,[lok[0]*m,lok[1],lok[2]])}
  bygg(liste,pose0){
    this.g.traverse(x=>x.geometry?.dispose());this.g.clear();this.opp=[];const k=this.k,U=this.opp,add=o=>(this.g.add(o),o),yx=(o,a)=>o.quaternion.setFromUnitVectors(V(0,1,0),a.clone().normalize());
    const R=()=>k.G[0],mid=()=>{const a=k.grep(''),b=k.grep('V');return[a,b,a.p.clone().add(b.p).multiplyScalar(.5),b.p.clone().sub(a.p)]};
    const tårn=p=>{const s=add(this.boks(.09,2.3,.09));s.position.set(p.x,1.15,p.z);const h=add(this.sylinder(.045,.03,this.skive,this.hvit,24));h.position.copy(p);h.rotation.z=Math.PI/2};
    const følg=(p,q,o,lok)=>{o.position.copy(lok).applyQuaternion(q).add(p);o.quaternion.copy(q)};
    for(const[t,...a]of liste){
      if(t==='stang'){const o=add(this.stang(a[0]?1.15:1.72,a[0]?.12:.19));U.push(()=>{const[,,c,d]=mid();o.position.copy(c);yx(o,d)})}
      if(t==='stangled'){const o=add(this.stang(1.72,.19));o.rotation.z=Math.PI/2;U.push(()=>o.position.copy(k.punkt(a[0],a[1])))}
      if(t==='hantel')for(const v of a[0]==='h'?['']:['','V']){const o=add(this.hantel());U.push(()=>{const h=k.grep(v);o.position.copy(h.p);yx(o,h.t)})}
      if(t==='hammer')for(const v of['','V']){const o=add(new THREE.Group()),s=this.sylinder(.012,.3,this.metall),h=this.sylinder(.04,.07,this.skive,this.hvit,6);s.position.y=.09;h.position.y=.24;o.add(s,h);U.push(()=>{const h=k.grep(v);o.position.copy(h.p);yx(o,h.t)})}
      if(t==='kabel'){for(const v of a[1]==='h'?['']:['','V']){const p=V((v?1:-1)*a[0][0],a[0][1],a[0][2]);tårn(p);const l=add(this.strek()),h=add(this.sylinder(.014,.13,this.metall));U.push(()=>{const g=k.grep(v);l.sett(p,g.p);h.position.copy(g.p);yx(h,g.t)})}}
      if(t==='kabelstang'||t==='kabeltau'){const p=V(...a[0]);tårn(p);const l=add(this.strek());
        if(t==='kabeltau'||a[1]==='V'){const e=[add(this.strek(this.metall,.009)),add(this.strek(this.metall,.009))];U.push(()=>{const[x,y,c]=mid(),n=c.clone().add(p.clone().sub(c).normalize().multiplyScalar(.13));l.sett(p,n);e[0].sett(n,x.p);e[1].sett(n,y.p)})}
        else{const o=add(this.strek(this.metall,.013));U.push(()=>{const[x,y,c,d]=mid();d.normalize().multiplyScalar(.1);l.sett(p,c);o.sett(x.p.clone().sub(d),y.p.clone().add(d))})}}
      if(t==='kabelfot'||t==='strikkfot'){const p=V(-a[0][0],a[0][1],a[0][2]);if(t==='kabelfot')tårn(p);const l=add(this.strek(this.lys,t==='kabelfot'?.0035:.006)),r=add(new THREE.Mesh(new THREE.TorusGeometry(t==='kabelfot'?.048:.052,.007,8,28),this.lys));
        U.push(()=>{const f=t==='kabelfot'?k.punkt('shin',[-.07,.13,-.04]):k.punkt('foot',[-.095,.035,.045]);l.sett(p,f);r.position.copy(f);r.quaternion.copy(k.G[k.nr[t==='kabelfot'?'shin':'foot']].q).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),t==='kabelfot'?Math.PI/2:0))})}
      if(t==='rygg'){const o=add(this.boks(.3,.86,.07));U.push(()=>følg(R().p,R().q,o,V(0,.3,-.165)));if(!liste.some(x=>['slede','fotplate'].includes(x[0]))){const b=add(this.boks(.07,.80,.04,this.ramme));U.push(()=>følg(R().p,R().q,b,V(0,.3,-.218)));for(const y of[-.02,.62]){const[a1,a2,f]=this.bein(()=>{const p=V(0,y,-.225).applyQuaternion(R().q).add(R().p),opp=Math.abs(V(0,1,0).applyQuaternion(R().q).y);if(opp>.8&&y<0)p.y=0;return p});add(a1);add(a2);U.push(f)}}}
      if(t==='bryst'){const len=.6*(a[0]||1),o=add(this.boks(.3,len,.07));U.push(()=>følg(R().p,R().q,o,V(0,a[0]?.0:.27,.165)))}
      if(t==='sete'){const o=add(this.boks(.4,.07,.42));U.push(()=>o.position.set(0,R().p.y-.135,R().p.z+.11));const s=add(this.boks(.12,1,.12));U.push(()=>{const h=Math.max(.05,R().p.y-.17);s.scale.y=h;s.position.set(0,h/2,R().p.z+.08)})}
      if(t==='boks'){const[px,py,pz]=a[0],[w,h,d]=a[1],vri=(a[2]||0)*RAD,kasse=w===.7,benk=h>.38&&h<.48&&!kasse&&d<1.2;const o=add(this.boks(w,benk?.085:h,d,kasse?this.tre:h<.06&&py<.2?this.ramme:undefined));o.position.set(px,benk?py+h/2-.0425:py,pz);o.rotation.x=vri;
        if(benk||h<=.1&&py>.3&&py<1.2){const l=Math.max(w,d)>.6,lz=d>w;for(const s of l?[-1,1]:[0]){const[a1,a2,f]=this.bein(()=>V(px+(lz?0:s*w*.34),benk?py+h/2-.08:py-.04,pz+(lz?s*d*.34:0)));add(a1);add(a2);if(!lz&&l)a2.rotation.y=Math.PI/2;f()}}}
      if(t==='fast'){const o=add(this.sylinder(.015,a[2]?a[2]*1.8:1.3,this.metall));o.rotation.z=Math.PI/2;o.position.set(0,a[0],a[1]);for(const s of[-1,1]){const p=add(this.boks(.05,a[0],.05));p.position.set(s*(a[2]?a[2]*.9:.65),a[0]/2,a[1])}}
      if(t==='holme')for(const s of[-1,1]){const o=add(this.sylinder(.018,.75,this.metall));o.rotation.x=Math.PI/2;o.position.set(s*a[0],a[1],0);for(const z of[-.3,.3]){const p=add(this.boks(.045,a[1],.045));p.position.set(s*a[0],a[1]/2,z)}}
      if(t==='rull')for(const v of['','V']){const o=add(this.sylinder(.045,.17,this.skive,this.hvit,24));U.push(()=>{o.position.copy(this.leddpos(a[0],a[1],v));o.quaternion.copy(k.G[k.nr[a[0]+v]].q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2))})}
      if(t==='pute')for(const v of['','V']){const o=add(this.boks(.045,.2,.15,this.skive,this.hvit));U.push(()=>{o.position.copy(this.leddpos(a[0],a[1],v));o.quaternion.copy(k.G[k.nr[a[0]+v]].q)})}
      if(t==='fotplate'){const o=add(this.boks(.62,.035,.42));U.push(()=>{const x=k.punkt('foot',[-.085,-.012,.03]),y=k.punkt('footV',[.085,-.012,.03]);o.position.copy(x).add(y).multiplyScalar(.5);const q=k.G[k.nr.foot].q;const n=V(0,1,0).applyQuaternion(q);n.x=0;yx(o,n)})}
      if(t==='hjul'){const o=add(this.sylinder(.095,.04,this.skive,this.hvit,36)),s=add(this.strek(this.metall,.012));U.push(()=>{const[x,y,c,d]=mid();o.position.copy(c);yx(o,d);o.rotateY(c.z*10);d.normalize().multiplyScalar(.05);s.sett(x.p.clone().sub(d),y.p.clone().add(d))})}
      if(t==='hodeskive'){const o=add(this.sylinder(.11,.03,this.skive,this.hvit,36));U.push(()=>{o.position.copy(k.punkt('head',[0,1.655,a[0]>0?.125:-.115]));yx(o,V(0,.12,1).applyQuaternion(k.G[k.nr.head].q))})}
      if(t==='skivehand'){const o=add(this.sylinder(.13,.03,this.skive,this.hvit,36));U.push(()=>{const h=k.grep('');o.position.copy(h.p).add(V(0,-.12,0));yx(o,V(1,0,0))})}
      if(t==='smith'){const z=a[0]?k.punkt(a[0],a[1]).z:mid()[2].z,bar=add(this.stang(1.62,.19));bar.rotation.z=Math.PI/2;const vogn=[];
        for(const s of[-1,1]){const st=add(this.boks(.06,2.24,.08));st.position.set(s*.86,1.12,z-.09);const sk=add(this.sylinder(.012,2.16,this.metall));sk.position.set(s*.86,1.12,z);const fo=add(this.boks(.08,.05,1.1));fo.position.set(s*.86,.025,z-.05);const v=add(this.boks(.07,.12,.07,this.skive,this.hvit));v.position.set(s*.86,0,z);vogn.push(v)}
        const o=add(this.boks(1.78,.06,.08));o.position.set(0,2.24,z-.09);const ak=add(this.sylinder(.013,1.74,this.metall));ak.rotation.z=Math.PI/2;
        U.push(()=>{const c=a[0]?k.punkt(a[0],a[1]):mid()[2];bar.position.set(0,c.y,z);ak.position.set(0,c.y,z);for(const v of vogn)v.position.y=c.y})}
      if(t==='ez'){const g=add(new THREE.Group()),pt=[[-.52,0],[-.26,0],[-.2,.0],[-.12,.028],[-.04,-.012],[.04,-.012],[.12,.028],[.2,0],[.26,0],[.52,0]].map(p=>V(p[1],p[0],0));g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt,false,'catmullrom',.15),60,.012,8),this.metall));for(const s of[-1,1])for(const[y,r]of[[.36,.12],[.4,.095]]){const p=this.sylinder(r,.03,this.skive,this.hvit,36);p.position.y=s*y;g.add(p)}U.push(()=>{const[,,c,d]=mid();g.position.copy(c);yx(g,d)})}
      if(t==='hantelto'){const o=add(this.hantel());o.scale.setScalar(1.25);U.push(()=>{const[,,c]=mid(),e=k.punkt('fore').add(k.punkt('foreV')).multiplyScalar(.5),d=c.clone().sub(e).normalize();o.position.copy(c).addScaledVector(d,.05);yx(o,d)})}
      if(t==='arm'||t==='svingarm')for(const v of['','V']){const p=V((v?1:-1)*a[0][0],a[0][1],a[0][2]),l=add(this.strek(this.metall,.019)),h=add(this.sylinder(.016,.15,this.metall)),n=add(this.sylinder(.05,.05,this.skive,this.hvit,28));n.position.copy(p);if(t==='arm')n.rotation.z=Math.PI/2;
        const l2=t==='svingarm'&&add(this.strek(this.metall,.017)),st=add(this.boks(.07,p.y,.07));st.position.set(p.x,p.y/2,t==='arm'?p.z:p.z-.22);if(t==='svingarm'){const b=add(this.strek(this.metall,.02));b.sett(V(p.x,p.y-.02,p.z-.22),p)}
        U.push(()=>{const g=k.grep(v);h.position.copy(g.p);yx(h,g.t);if(l2){const q=V(g.p.x,p.y,g.p.z);l.sett(p,q);l2.sett(q,g.p)}else l.sett(p,g.p)})}
      if(t==='albueputer')for(const v of['','V']){const p=V((v?1:-1)*a[0][0],a[0][1],a[0][2]),l=add(this.strek(this.metall,.018)),o=add(this.boks(.06,.13,.16,this.skive,this.hvit)),st=add(this.boks(.07,p.y,.07));st.position.set(p.x,p.y/2,p.z);U.push(()=>{const e=k.punkt('fore'),s=k.punkt('arm'),u=e.clone().sub(s).normalize(),n=V((v?1:-1),0,0);n.addScaledVector(u,-n.dot(u)).normalize();if(n.lengthSq()<.5)n.set(0,1,0);o.position.copy(e).addScaledVector(u,-.05).addScaledVector(n,.075);o.quaternion.setFromUnitVectors(V((v?1:-1),0,0),n);l.sett(p,o.position)})}
      if(t==='tstang'){const p=V(...a[0]),l=add(this.strek(this.metall,.015)),h=add(this.strek(this.metall,.013)),sk=[.19,.15].map(r=>add(this.sylinder(r,.032,this.skive,this.hvit,40))),f=add(this.boks(.16,.08,.16));f.position.copy(p);U.push(()=>{const[x,y,c]=mid(),b=c.clone().add(V(0,-.05,0)),d=b.clone().sub(p).normalize(),e=b.clone().addScaledVector(d,.42);l.sett(p,e);h.sett(x.p,y.p);sk.forEach((s,i)=>{s.position.copy(b).addScaledVector(d,.25+i*.045);yx(s,d)})})}
      if(t==='hex'){const g=add(new THREE.Group()),P=[[.3,.22],[.3,-.22],[.12,-.42],[-.12,-.42],[-.3,-.22],[-.3,.22],[-.12,.42],[.12,.42]];P.forEach((p,i)=>{const q=P[(i+1)%8],s=this.strek(this.metall,.014);s.sett(V(p[0],-.06,p[1]),V(q[0],-.06,q[1]));g.add(s)});for(const s of[-1,1]){const h=this.strek(this.metall,.014);h.sett(V(s*.3,0,.09),V(s*.3,0,-.09));g.add(h);for(const z of[-.09,.09]){const b=this.strek(this.metall,.01);b.sett(V(s*.3,-.06,z),V(s*.3,0,z));g.add(b)}const e=this.strek(this.metall,.014);e.sett(V(s*.3,-.06,0),V(s*.74,-.06,0));g.add(e);for(const[x,r]of[[.5,.19],[.55,.15]]){const p=this.sylinder(r,.032,this.skive,this.hvit,40);p.rotation.z=Math.PI/2;p.position.set(s*x,-.06,0);g.add(p)}}U.push(()=>g.position.copy(mid()[2]))}
      if(t==='tverr')for(const s of[-1,1]){const o=add(this.sylinder(.015,.24,this.metall));o.rotation.x=Math.PI/2;o.position.set(s*a[0],a[1],0);const h=add(this.sylinder(.01,.08,this.metall));h.position.set(s*a[0],a[1]+.04,0)}
      if(t==='plate'){const o=add(this.boks(...a[1]));o.position.set(...a[0]);o.rotation.x=-a[2]*RAD}
      if(t==='slede'){const an=a[0]*RAD,d=V(0,Math.cos(an),-Math.sin(an)),n=V(0,Math.sin(an),Math.cos(an));for(const s of[-1,1]){const b=add(this.sylinder(.022,1.9,this.metall));yx(b,d);b.position.copy(R().p).add(V(s*.27,0,0)).addScaledVector(d,.32).addScaledVector(n,-.24);const p=add(this.boks(.11,.07,.2,this.skive,this.hvit));U.push(()=>følg(R().p,R().q,p,V(s*.14,.61,.0)))}}
      if(t==='kopp'){const o=add(this.hantel());o.scale.setScalar(1.25);U.push(()=>{const[,,c]=mid();o.position.copy(c).add(V(0,-.03,.0));yx(o,V(0,1,0).applyQuaternion(k.G[k.nr.sp3].q))})}
      if(t==='klemme'){const e=[add(this.strek(this.metall,.007)),add(this.strek(this.metall,.007))];U.push(()=>{const n=k.punkt('hand',[-.27,.80,.05]),a1=k.punkt('f32',[-.283,.722,.078]),b1=k.punkt('f12',[-.32,.80,.062]),s=V(0,-.10,0);e[0].sett(a1,n.clone().add(s));e[1].sett(b1,n.clone().add(s))})}
      if(t==='fingerring'){const lm=[...Array(5)].map(()=>add(this.strek(this.lys,.003)));U.push(()=>{const p=[k.punkt('f13',[-.333,.77,.07]),k.punkt('f23',[-.32,.708,.084]),k.punkt('f33',[-.287,.70,.092]),k.punkt('f43',[-.26,.705,.092]),k.punkt('f53',[-.23,.724,.08])];lm.forEach((l,i)=>l.sett(p[i],p[(i+1)%5]))})}
      if(t==='strikk'){const kne=a[0]==='thighkne',f=[add(this.strek(this.lys,.006)),add(this.strek(this.lys,.006))];U.push(()=>{const j='thigh',y=.52;[.045,-.075].forEach((z,i)=>f[i].sett(k.punkt(j,[-.13,y,z]),k.punkt(j+'V',[.13,y,z])))})}
    }
    this.oppdater()}
  oppdater(){for(const f of this.opp)f()}
}
/* ---------- mellomstillinger ---------- */
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
export const flett=(a,b)=>{const r={...a};for(const k in b)r[k]=obj(b[k])&&obj(r[k])?flett(r[k],b[k]):b[k];return r};
const inter=(L,w)=>{const a=L[0];if(typeof a==='number')return L.reduce((s,x,i)=>s+(x??a)*w[i],0);if(Array.isArray(a))return a.map((_,i)=>inter(L.map(x=>(x||a)[i]),w));if(obj(a)){const r={};for(const k of new Set(L.flatMap(x=>Object.keys(x||{})))){const v=L.map(x=>x?.[k]),f=v.find(x=>x!==undefined);r[k]=inter(v.map(x=>x===undefined?(typeof f==='number'?0:Array.isArray(f)&&'vnsr'.includes(k)?f.map(()=>0):f):x),w)}return r}return a};
export function stilling(o,q){const A=o._a||(o._a=flett(o.p,o.a)),B=o._b||(o._b=flett(o.p,o.b));if(!o.m)return inter([A,B],[1-q,q]);
  const M=o._m||(o._m=flett(flett(o.p,o.a),o.m));return inter([A,M,B],[2*(q-.5)*(q-1),4*q*(1-q),2*q*(q-.5)])}
