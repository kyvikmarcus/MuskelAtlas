// Kroppen: leser modellen, setter leddstillinger og tegner muskler, bein og utstyr.
import * as THREE from './three.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),v3=a=>V(a[0],a[1],a[2]),RAD=Math.PI/180;
const T3=THREE;

export async function lastKropp(fremdrift){
  const mp=fetch('kropp.json').then(r=>r.json()),svar=await fetch('kropp.bin'),meta=await mp;
  let n=0;const teller=new TransformStream({transform(b,c){n+=b.length;fremdrift?.(Math.min(1,n/meta.bytes));c.enqueue(b)}});
  const buf=await new Response(svar.body.pipeThrough(teller).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return new Kropp(meta,buf);
}

/* Tabellene ligger som forskjeller, én byte-rad om gangen, så fila blir liten. */
function pakkUt(meta,buf){const b=new Uint8Array(buf),{nv,ni}=meta;let o=0;
  const u16=(n)=>{const a=new Uint16Array(n);for(let i=0;i<n;i++)a[i]=b[o+i]|b[o+n+i]<<8;o+=n*2;return a};
  const d16=n=>{const a=u16(n),r=new Int16Array(n);let s=0;for(let i=0;i<n;i++)r[i]=s=(s+a[i])<<16>>16;return r};
  const d8=(n,k,K)=>{const r=new K(n*k);for(let c=0;c<k;c++){let s=0;for(let i=0;i<n;i++)r[i*k+c]=s=(s+b[o++])&255}return r};
  const r8=(n,k)=>{const r=new Uint8Array(n*k);for(let c=0;c<k;c++)for(let i=0;i<n;i++)r[i*k+c]=b[o++];return r};
  const kode=u16(ni),idx=new Uint32Array(ni);let h=0;for(let i=0;i<ni;i++){const x=h-kode[i];idx[i]=x;if(x===h)h++}
  return{idx,p:[d16(nv),d16(nv),d16(nv)],n:[d16(nv),d16(nv)],f:[d16(nv),d16(nv),d16(nv)],s:d8(nv,1,Uint8Array),se:d8(nv,2,Uint8Array),jx:r8(nv,4),jw:r8(nv,4)}}

const LEDD=`
uniform highp sampler2D ledd;uniform highp sampler2D tilstand;uniform float fase,skala;
in vec4 pos;in vec4 nf;in vec4 sene;in uvec4 jx;in vec4 jw;
mat4 L(uint i){int k=int(i)*4;return mat4(texelFetch(ledd,ivec2(k,0),0),texelFetch(ledd,ivec2(k+1,0),0),texelFetch(ledd,ivec2(k+2,0),0),texelFetch(ledd,ivec2(k+3,0),0));}
mat4 hud(){return L(jx.x)*jw.x+L(jx.y)*jw.y+L(jx.z)*jw.z+L(jx.w)*max(0.,1.-jw.x-jw.y-jw.z);} // den siste vekten er resten; jw.w forteller hvor tett fibrene ligger
vec3 okt(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec3(v.x<0.?-1.:1.,v.y<0.?-1.:1.,0.).xy;return normalize(v);}
`;
const VS=LEDD+`
out vec3 vN,vP,vB,vF;out vec3 vS;flat out vec3 vM;flat out vec4 vC;flat out vec4 vE;flat out float vId;
void main(){
  int id=int(pos.w+.5);vId=float(id);
  vC=texelFetch(tilstand,ivec2(id,0),0);vE=texelFetch(tilstand,ivec2(id,1),0);vM=texelFetch(tilstand,ivec2(id,2),0).xyz;
  if(vC.a<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 p=pos.xyz*skala,n=okt(nf.xy);mat4 m=hud();
  vB=p;vF=vec3(nf.zw*32767.,sene.z*65280.+sene.w*255.-32768.)*skala;vS=vec3(sene.xy,(jw.w*255.-128.)/32.);
  p+=n*vE.y*(1.-sene.x)*fase*.0045;
  vec4 w=m*vec4(p,1.);vP=w.xyz;vN=mat3(m)*n;
#ifdef SPEIL
  w.y=-w.y;
#endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FELLES=`precision highp float;precision highp sampler3D;precision highp sampler2DShadow;
in vec3 vN,vP,vB,vF;in vec3 vS;flat in vec3 vM;flat in vec4 vC;flat in vec4 vE;flat in float vId;out vec4 ut;`;
/* Muskelen er bygd av bunter, tråder og fine striper langs fibrene. Senene er hvite og blanke. */
const FS=FELLES+`
uniform float tid,fase,skyggePaa;uniform sampler3D stoy;uniform sampler2DShadow skygge;uniform mat4 lysM;uniform vec3 lys1,kantA,kantB,fA,fB,om0,om1,hinne;uniform float sveip,ekte;uniform vec4 bolge;
// støy med ferdig stigning: x er høyden, yz er hvor fort den endrer seg fra piksel til piksel
vec3 st1(vec3 q,vec3 qx,vec3 qy,float m,float o){vec4 t=textureLod(stoy,q*m+o,0.)-.5;vec3 g=t.gba*96.*m;return vec3(t.r,dot(g,qx),dot(g,qy));}
vec3 traad(vec3 q,vec3 qx,vec3 qy,float br,float o){float k=-log2(48.*br)-(vE.w>1.5?0.:vS.z),n=floor(k),t=smoothstep(.3,.7,k-n);vec3 x=vec3(0.);
  if(t<1.)x+=st1(q,qx,qy,exp2(n),o)*(1.-t);if(t>0.)x+=st1(q,qx,qy,exp2(n+1.),o)*t;return x/sqrt(1.-2.*t*(1.-t));}
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d);}
void main(){
#ifdef SVEIP
  if(vE.z>.5&&(vE.z>1.5)==(vP.y<sveip))discard; // 1 forsvinner over linjen, 2 dukker opp over den
#endif
  vec3 E=normalize(cameraPosition-vP),Ng=normalize(vN);if(dot(Ng,E)<0.)Ng=-Ng;
  float type=vE.w,ao=vS.y;                      // 0 bein, 1 muskel, 2 glatt hode
  vec3 farge=vC.rgb,N=Ng;float ru=.5,F0=.04,tm=0.,fib=.5,silke=0.;vec2 hg=vec2(0.);vec3 T=vec3(0.);
  float dim=clamp(max(farge.r,max(farge.g,farge.b))*1.9,.22,1.);
  if(type>.5&&type<2.5){ // muskel og sene
    // vF er lik langs hele fiberen. Bredden på buntene følger skjermen, så retningen synes både nær og langt unna.
    vec3 q=vF+vB*.006,qx=dFdx(q),qy=dFdy(q);float px=max(length(dFdx(vP)),length(dFdy(vP))),br=max(.0030,px*4.4),fi=max(.00075,px*1.7),B=smoothstep(.0044,.0016,fi);
    vec3 a=traad(q,qx,qy,br,0.),b=B>0.?traad(q,qx,qy,fi,.37)*B:vec3(0.);
    float u=min(abs(a.x)/.15,1.),fure=1.-u*u*(3.-2.*u),df=-6.*u*(1.-u)/.15*sign(a.x);     // furen mellom to bunter
    if(type>1.5){float s=vS.x*.8;a*=s;b*=s;fure*=s;df*=s;}
    fib=clamp(.62+a.x*.16+b.x*.62-fure*.13,0.,1.);
    hg=(a.yz*(.30-.20*df))*min(br,.0050)*.62+b.yz*1.05*min(fi,.0022)*.62;
    // retningen fibrene går på flaten: den veien vF endrer seg minst. Brukes til silkeglansen.
    {float A=dot(qx,qx),B2=dot(qx,qy),C=dot(qy,qy),l=.5*(A+C-sqrt((A-C)*(A-C)+4.*B2*B2));vec2 e=abs(A-l)>abs(C-l)?vec2(-B2,A-l):vec2(C-l,-B2);T=dFdx(vP)*e.x+dFdy(vP)*e.y;float L=length(T);T=L>1e-12?T/L:vec3(0.);silke=L>1e-12?1.:0.;}
    tm=type>1.5?0.:smoothstep(.28,.74,vS.x+a.x*.22+b.x*.55);hg*=mix(1.,.45,tm);
    float h=fract(sin(floor(vId*.5)*12.9898)*43758.5),h2=fract(h*57.31);
    vec3 f0=farge*(.90+.20*h)*vec3(1.,1.+(h2-.5)*.36,1.+(h2-.5)*.36);
    vec3 mu=f0*mix(.62,1.17,smoothstep(.22,.92,fib));mu=mix(mu,hinne*dim*.60,smoothstep(.74,1.,fib)*.10);
    vec3 se=mix(hinne,f0*1.2+.1,.14)*dim*(.74+.30*fib);silke*=1.-tm*.55;
    farge=mix(mu,se,tm);if(ekte>.5&&type<1.5)farge*=mix(vec3(.93,1.10,1.06),vec3(1.),tm)*mix(mix(vec3(.60,.34,.34),vec3(.70,.56,.48),tm),vec3(1.),smoothstep(.02,.78,ao));ru=mix(.44,.36,tm);F0=mix(.034,.055,tm);
    if(type>1.5){ // ansiktet: matt og jevnt, med lepper, bryn og en lys sene over issen. Tonen ligger i vS.z
      float t=vS.z,le=smoothstep(.0,.9,-t),is=smoothstep(.9,1.7,t+a.x*1.1+b.x*2.2*min(t,1.)),k=texture(stoy,vB*30.).r;silke*=vS.x*.7;
      vec3 hy=farge*mix(vec3(1.),vec3(1.04,1.,.98),1.-vS.x)*(.96+.08*k);hy=mix(hy,hy*vec3(.86,.74,.74),le);farge=mix(hy,mix(hinne,f0,.22)*dim*(.70+.22*fib),is*.8);ru=mix(.46,.54,k);F0=.034;}
  }else if(type>3.5){ // brusk og bindevev i ansiktet
    float a=texture(stoy,vB*7.).r,c=texture(stoy,vB*26.).r;farge*=(.72+.30*a+.22*c)*mix(vec3(.80,.52,.42),vec3(1.),smoothstep(.15,.85,ao));ru=.40;fib=.5;
  }else if(type>2.5){ // øyet: senehinne, iris med tråder og pupill
    vec3 d=normalize(vB-vM);float r=length(d.xy)/.46,v=atan(d.y,d.x);float ir=smoothstep(1.03,.97,r)*step(0.,d.z),s=texture(stoy,vec3(v*1.9,r*.12,.4)).r;
    float mk=smoothstep(.98,.72,r)*(1.-.55*smoothstep(.70,.40,r));
    farge=mix(vec3(.50,.45,.42)-vec3(.0,.06,.07)*smoothstep(1.1,2.1,r),mix(vec3(.075,.040,.022),vec3(.26,.145,.075),s*.7+.3*mk)*mix(.45,1.,smoothstep(1.0,.80,r)),ir)*(1.-smoothstep(.42,.36,r)*ir*.96);
    farge*=mix(.35,1.,smoothstep(.95,.25,d.y));ru=.14;F0=.045;fib=.5;
  }else if(type<.5){float a=texture(stoy,vB*5.).r,c=texture(stoy,vB*24.).r;if(ekte>.5){float g=texture(stoy,vB*1.3).r;farge*=(.62+.34*a+.22*c)*mix(vec3(1.),vec3(1.02,.90,.72),smoothstep(.35,.75,g)*.7)*mix(vec3(.72,.52,.38),vec3(1.),pow(ao,.7));ru=.44;}else farge*=.80+.20*a+.14*c;if(ekte<.5)ru=.52;}
  // relieff fra høyden i mønsteret
  vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,Ng),r2=cross(Ng,dx);float det=dot(dx,r1);
  vec3 g=sign(det)*(hg.x*r1+hg.y*r2);N=normalize(max(abs(det),1e-12)*Ng-g*1.0);
  if(dot(N,E)<.02)N=normalize(N+E*(.02-dot(N,E)));
  if(type<1.5||type>2.5){vec3 n1=dFdx(N),n2=dFdy(N);ru=sqrt(ru*ru+min((dot(n1,n1)+dot(n2,n2))*.18,.20));} // blanke punkter som er mindre enn en piksel, blir matte i stedet for å glitre
  float sk=1.;if(skyggePaa>.5&&!(type>1.5&&type<2.5)){vec3 s=(lysM*vec4(vP+Ng*.006,1.)).xyz*.5+.5;float e=1./1024.;
    if(dot(Ng,lys1)>-.15)sk=.25*(texture(skygge,s+vec3(e,e,-.0012))+texture(skygge,s+vec3(-e,e,-.0012))+texture(skygge,s+vec3(e,-e,-.0012))+texture(skygge,s+vec3(-e,-e,-.0012)));}
  float o=ekte>.5?mix(.03,1.,pow(ao,1.75)):mix(.07,1.,pow(ao,1.35)),nl=dot(N,lys1),nv=max(dot(N,E),.02),fr=pow(1.-nv,5.);
  float d=clamp((nl+.12)/1.12,0.,1.)*mix(ekte>.5?.07:.16,1.,sk);
  vec3 om=mix(om0,om1,.5+.5*N.y);
  vec3 c=farge*(ekte>.5?vec3(1.08,1.03,.96)*d*1.34*mix(.50,1.,o)+om*o*.66:vec3(1.06,1.03,.98)*d*1.16*mix(.55,1.,o)+om*o);
  // blanke flater: hovedlys og to smale lysbokser som speiler seg
  vec3 H=normalize(lys1+E),R=reflect(-E,N);float gl=min(ggx(max(dot(N,H),0.),ru),6.)*max(nl,0.)*sk;
  float bA=smoothstep(.80,.97,dot(R,kantA)),bB=smoothstep(.84,.98,dot(R,kantB)),tak=smoothstep(.45,.95,R.y);
  float f=F0+(1.-F0)*fr*(1.-ru);
  c+=(vec3(1.)*gl*(F0*1.9)+f*(mix(fA,vec3(1.),.28)*bA*2.6+mix(fB,vec3(1.),.35)*bB*2.0+mix(fA,vec3(.9),.45)*tak*.5))*o;
  if(silke>0.){float th=dot(T,H),k=sqrt(max(1.-th*th,0.)),tb=dot(T,normalize(kantA+E)),kb=sqrt(max(1.-tb*tb,0.));c+=(ekte>.5?farge*.60+hinne*.016:farge*.62+hinne*.055)*(pow(k,26.)*smoothstep(-.1,.6,nl)*mix(.35,1.,sk)*.62+pow(kb,20.)*.16)*silke*o*(.55+.75*fib);}
  float kantlys=1.;
  if(ekte>.5){ // lyset går litt inn i kjøttet, listene i rommet farger sidene, og taklampene speiler seg i den våte hinnen
    kantlys=.42;float sk2=mix(.45,1.,sk);if(type>.5&&type<2.5)c+=farge*vec3(1.5,.42,.30)*smoothstep(-.45,.05,nl)*(1.-smoothstep(.05,.55,nl))*.34*o*sk2;
    c+=farge*(fA*(.35+.65*dot(N,kantA))*step(-.54,dot(N,kantA))*1.05+fB*max(.12+.88*dot(N,kantB),0.)*mix(type>1.5&&type<2.5?.40:.58,.34,tm))*o;
    // tynn, våt hinne over muskelen: skarpe glimt som følger formen, ikke hver fiber
    if(type>.5&&type<1.5){vec3 Nh=normalize(mix(Ng,N,.42));float gh=min(ggx(max(dot(Nh,H),0.),.23),9.)*max(dot(Nh,lys1),0.)*sk;vec3 Rh=reflect(-E,Nh);c+=(vec3(1.,.97,.93)*gh*.030+mix(fA,vec3(1.),.5)*smoothstep(.90,.985,dot(Rh,kantA))*.10+mix(fB,vec3(1.),.4)*smoothstep(.92,.99,dot(Rh,kantB))*.09)*o*(1.-tm*.4);}
    vec2 tv=R.xz/max(R.y,.15);float lampe=(type>1.5&&type<2.5?0.:1.)*smoothstep(.10,.02,abs(abs(fract(tv.x*.9)-.5)-.25))*smoothstep(.25,.6,R.y);c+=vec3(.95,1.,1.)*(lampe*.30+smoothstep(.2,1.,R.y)*.05)*(F0*2.4+f)*o*mix(.4,1.,fib)*sk2;}
  // neonlys i kantene: blått fra den ene siden, gull fra den andre
  float ka=pow(1.-max(dot(Ng,E),0.),2.6);
  c+=(fA*smoothstep(-.1,.9,dot(Ng,kantA))*1.5+fB*smoothstep(.1,.95,dot(Ng,kantB))*.8+fA*.16)*ka*(.15+.85*o)*mix(.55,1.,dim)*kantlys;
  float glod=vE.x;
  if(glod>.001){float b=smoothstep(.95,1.,sin(vP.y*14.-tid*2.2)*.5+.5);c+=vC.rgb*glod*(.12+.34*fib*fase+.30*b)*(1.-.45*ekte)*fib*(1.-tm*.6)*(.35+.65*o)+vC.rgb*ka*glod*.8;if(ekte>.5)c*=mix(1.,mix(.35+.62*smoothstep(.30,.92,fib),.85,tm),min(glod*2.2,1.));}
  // bølgen som går ut fra muskelen du trykker på
  if(bolge.w>0.){float d=distance(vP,bolge.xyz)-bolge.w;c+=mix(fA,vec3(1.),.35)*(exp(-abs(d)*42.)*1.1+(d<0.?exp(d*9.)*.35:0.))*fib*max(0.,1.-bolge.w/1.1);}
#ifdef SVEIP
  {float s=vP.y-sveip;c+=mix(fA,vec3(1.),.2)*(exp(-abs(s)*150.)*1.6+(s>0.?exp(-s*13.)*.55*(.4+fib):0.));}
#endif
  c=max(c,0.);float m=max(c.r,max(c.g,c.b));if(m>.72)c*=(.72+(1.-exp(-(m-.72)/.42))*.28)/m;   // myk topp som holder på fargen
  c=pow(c,vec3(1./1.85));if(ekte>.5)c=mix(c,c*c*(3.-2.*c),.34);ut=vec4(c,1.);
}`;
/* Speilbildet i den blanke skiven: enklere lys, klippet til det du ville sett gjennom skiven. */
const MFS=FELLES+`uniform vec3 lys1,kantA,kantB,fA,fB,om1,hinne;uniform float skiveR;
void main(){vec3 q=vec3(vP.x,-vP.y,vP.z),h=cameraPosition+(q-cameraPosition)*(cameraPosition.y/(cameraPosition.y-q.y));if(length(h.xz)>skiveR||vP.y<0.)discard;
  vec3 N=normalize(vN),E=normalize(vec3(cameraPosition.x,-cameraPosition.y,cameraPosition.z)-vP);if(dot(N,E)<0.)N=-N;float k=pow(1.-max(dot(N,E),0.),2.4),o=.25+.75*vS.y;
  vec3 f=vE.w>.5?mix(vC.rgb,hinne*max(vC.r,max(vC.g,vC.b)),vS.x*.8):vC.rgb;vec3 c=f*(1.1*max(dot(N,lys1),0.)+om1*(.5+.5*N.y))*o+(fA*max(dot(N,kantA),0.)*1.4+fB*max(dot(N,kantB),0.)*.8)*k*o+vC.rgb*vE.x*.4;
  ut=vec4(pow(min(c,1.),vec3(1./1.85))*exp(-vP.y*.85),1.);}`;
// valgt muskel lyser svakt gjennom det som ligger foran
const SFS=FELLES+`uniform vec3 fB;uniform float ekte;void main(){if(vE.x<.45)discard;vec3 E=normalize(cameraPosition-vP);float kant=pow(1.-abs(dot(normalize(vN),E)),2.2);ut=vec4(mix(fB,vec3(1.),.2)*(.5+kant),(.07+.40*kant)*(1.-.62*ekte));}`;
const PFS=FELLES+`void main(){ut=vec4((vId+1.)/255.,0.,0.,1.);}`;
const DVS=LEDD+`uniform mat4 lysM;void main(){int id=int(pos.w+.5);if(texelFetch(tilstand,ivec2(id,0),0).a<.02){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=lysM*(hud()*vec4(pos.xyz*skala,1.));}`;

export class Kropp{
  constructor(meta,buf){
    this.meta=meta;const{nv,ni,npv,npi,sc}=meta,D=pakkUt(meta,buf);
    // ledd: høyre/midt først, så venstre speil
    this.J=[];this.gg={};const nr={};meta.joints.forEach(([n,p,at],i)=>{nr[n]=i;this.J.push({n,p:p?nr[p]:-1,at:v3(at)})});
    const sp=this.J.map((j,i)=>{if(Math.abs(j.at.x)<1e-6)return i;return -1});
    this.nr=nr;const m0=this.J.length;for(let i=0;i<m0;i++)if(sp[i]<0){sp[i]=this.J.length;const j=this.J[i];this.J.push({n:j.n+'V',p:sp[j.p],at:V(-j.at.x,j.at.y,j.at.z)});nr[j.n+'V']=sp[i]}
    const N=nv+npv,P=new Int16Array(N*4),Nf=new Int16Array(N*4),Se=new Uint8Array(N*4),Jx=new Uint8Array(N*4),Jw=new Uint8Array(N*4),I=new Uint32Array(ni+npi);
    for(let k=0;k<N;k++){const v=k>=nv,i=v?k-nv:k,t=v?-1:1,q=k*4;P[q]=D.p[0][i]*t;P[q+1]=D.p[1][i];P[q+2]=D.p[2][i];P[q+3]=D.s[i]*2+(v?1:0);
      Nf[q]=D.n[0][i]*t;Nf[q+1]=D.n[1][i];Nf[q+2]=D.f[0][i]*t;Nf[q+3]=D.f[1][i];const z=D.f[2][i]+32768;Se[q+2]=z>>8;Se[q+3]=z&255;Se[q]=D.se[i*2];Se[q+1]=D.se[i*2+1];
      for(let a=0;a<4;a++){const j=D.jx[i*4+a];Jx[q+a]=v?sp[j]:j;Jw[q+a]=D.jw[i*4+a]}}
    const idx=D.idx;I.set(idx);for(let i=0;i<npi;i+=3){I[ni+i]=idx[i]+nv;I[ni+i+1]=idx[i+2]+nv;I[ni+i+2]=idx[i+1]+nv}
    const g=this.geo=new T3.BufferGeometry();g.setIndex(new T3.BufferAttribute(I,1));
    const att=(n,a,nm,int)=>{const b=new T3.BufferAttribute(a,4,nm);if(int)b.gpuType=T3.IntType;g.setAttribute(n,b)};
    att('pos',P,false);att('nf',Nf,true);att('sene',Se,true);att('jx',Jx,false,true);att('jw',Jw,true);
    this.S=meta.s;this.sid={};this.S.forEach((x,i)=>this.sid[x.id]=i);
    const ns=this.S.length*2;this.ns=ns;const c=new Float64Array(ns*4);for(let i=0;i<N;i++){const h=P[i*4+3]*4;for(let a=0;a<3;a++)c[h+a]+=P[i*4+a]*sc;c[h+3]++}
    const nl=this.J.length;this.lt=new Float32Array(nl*16);this.leddTex=new T3.DataTexture(this.lt,nl*4,1,T3.RGBAFormat,T3.FloatType);
    this.st=new Float32Array(ns*3*4);this.mål=new Float32Array(ns*2*4);for(let i=0;i<ns;i++)for(let a=0;a<3;a++)this.st[(ns*2+i)*4+a]=c[i*4+a]/(c[i*4+3]||1);this.stTex=new T3.DataTexture(this.st,ns,3,T3.RGBAFormat,T3.FloatType);
    // hvor stor hver struktur er, og hvilke trekanter den eier
    this.str=new Float32Array(ns);for(let i=0;i<N;i++){const s=P[i*4+3],h=(ns*2+s)*4,d=Math.hypot(P[i*4]*sc-this.st[h],P[i*4+1]*sc-this.st[h+1],P[i*4+2]*sc-this.st[h+2]);if(d>this.str[s])this.str[s]=d}
    this.biter=Array.from({length:ns},()=>[]);for(let i=0,s=-1,b;i<I.length;i+=3){const x=P[I[i]*4+3];if(x!==s){s=x;b=[i,0];this.biter[s].push(b)}b[1]+=3}
    // skyggen trenger bare det som ligger ytterst og beina
    const dg=this.dgeo=new T3.BufferGeometry(),ytre=[];for(let i=0;i<I.length;i+=3){const x=this.S[P[I[i]*4+3]>>1];if((x.lag===0||x.lag===3))ytre.push(I[i],I[i+1],I[i+2])}dg.setIndex(new T3.BufferAttribute(new Uint32Array(ytre),1));for(const n in g.attributes)dg.setAttribute(n,g.attributes[n]);
    this.lys=new T3.Matrix4();
    this.u={ledd:{value:this.leddTex},tilstand:{value:this.stTex},fase:{value:0},tid:{value:0},skala:{value:sc},stoy:{value:stoy()},skygge:{value:null},skyggePaa:{value:0},sveip:{value:9},ekte:{value:0},bolge:{value:new T3.Vector4()},skiveR:{value:.655},...Object.fromEntries(['fA','fB','om0','om1','hinne','gulvA','gulvB','gulvL'].map(n=>[n,{value:V()}])),lysM:{value:this.lys},lys1:{value:V(.45,.8,.75).normalize()},kantA:{value:V(-.8,.2,-.5).normalize()},kantB:{value:V(.8,.1,-.6).normalize()}};
    const mat=(f,v=VS,o)=>new T3.ShaderMaterial({glslVersion:T3.GLSL3,vertexShader:v,fragmentShader:f,uniforms:this.u,side:T3.DoubleSide,...o});
    this.mat=[mat(FS,VS,{side:T3.FrontSide})];this.smat=[mat(FS,VS,{defines:{SVEIP:1}})];this.pmat=mat(PFS);this.speil=new T3.Mesh(g,[mat(MFS,VS,{defines:{SPEIL:1}})]);this.speil.frustumCulled=false;this.speil.renderOrder=-3;this.dmat=mat('void main(){}',DVS,{colorWrite:false});this.mesh=new T3.Mesh(g,this.mat);this.mesh.frustumCulled=false;
    // egen geometri med samme tabeller: tegner bare de valgte musklene en gang til
    const sg=this.sgeo=new T3.BufferGeometry();sg.setIndex(g.index);for(const n in g.attributes)sg.setAttribute(n,g.attributes[n]);
    const sm=mat(SFS,VS,{transparent:true,depthWrite:false,depthFunc:T3.GreaterDepth,side:T3.FrontSide,blending:T3.AdditiveBlending});this.spok=new T3.Mesh(sg,[sm]);this.spok.renderOrder=2;this.spok.frustumCulled=false;
    this.skyggeting=new T3.Group();this.G=this.J.map(()=>({q:new T3.Quaternion(),p:V()}));
    this.hvile();
  }
  tema(t){this.u.ekte.value=t.ny?1:0;for(const n of['fA','fB','om0','om1','hinne','gulvA','gulvB','gulvL'])this.u[n].value.set(...t[n])}
  // midten av en muskel når kroppen beveger seg
  sentrum(id,s){const i=(this.ns*2+this.sid[id]*2+s)*4;let j=(this.hl??={})[id+s];if(j==null){const n={},jx=this.geo.attributes.jx.array;for(const[a,m]of this.biter[this.sid[id]*2+s])for(let q=a;q<a+m;q+=31){const x=jx[this.geo.index.array[q]*4];n[x]=(n[x]||0)+1}j=this.hl[id+s]=+Object.entries(n).sort((a,b)=>b[1]-a[1])[0][0]}
    const g=this.G[j];return V(this.st[i],this.st[i+1],this.st[i+2]).sub(this.J[j].at).applyQuaternion(g.q).add(g.p)}
  støt(p){this.u.bolge.value.set(p.x,p.y,p.z,.001);this.bt=.001}
  // grovere utgave av de samme musklene, til hele kroppen på avstand, skyggen og speilbildet
  async grov(fil,bare){const sv=await fetch(fil);if(!sv.ok)throw Error(fil);const b=new Uint8Array(await new Response(sv.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),d=new DataView(b.buffer),np=d.getUint32(0,true),n=d.getUint32(4,true),nv=this.meta.nv,I=new Uint32Array(n+np);let f=0;
    for(let i=0;i<n;i++){const z=b[8+i]|b[8+n+i]<<8|b[8+2*n+i]<<16;I[i]=f+=z>>>1^-(z&1)}for(let i=0;i<np;i+=3){I[n+i]=I[i]+nv;I[n+i+1]=I[i+2]+nv;I[n+i+2]=I[i+1]+nv}
    const g=new T3.BufferGeometry(),P=this.geo.attributes.pos.array,B=Array.from({length:this.ns},()=>[]),Y=[];g.setIndex(new T3.BufferAttribute(I,1));for(const a in this.geo.attributes)g.setAttribute(a,this.geo.attributes[a]);
    for(let i=0,s=-1,q;i<I.length;i+=3){const x=P[I[i]*4+3];if(x!==s){s=x;q=[i,0];B[s].push(q)}q[1]+=3;const{lag:l,id}=this.S[x>>1];if((l===0||l===3))Y.push(I[i],I[i+1],I[i+2])}
    if(bare){this.mgeo=g;this.mbiter=B;this.legg=new T3.BufferGeometry();this.legg.setIndex(g.index);for(const a in g.attributes)this.legg.setAttribute(a,g.attributes[a]);this.speil.geometry=g}else{this.dgeo.setIndex(new T3.BufferAttribute(new Uint32Array(Y),1));this.lgeo=g;this.lbiter=B;if(!this.mgeo)this.speil.geometry=g}this.synlig()}
  fin(ja){const g=ja||!this.lgeo?this.geo:this.lgeo;if(this.mesh.geometry!==g)this.mesh.geometry=g}
  // tegn bare strukturene som er på nå
  synlig(){this.pose=(this.pose||0)+1;this.grupper(this.geo,this.biter);if(this.lgeo)this.grupper(this.lgeo,this.lbiter);if(this.mgeo){this.grupper(this.mgeo,this.mbiter);this.grupper(this.legg,this.mbiter,.62)}}
  // når figuren står og kameraet er lavt, er det bare leggene som synes i speilbildet
  speilet(alt){if(!this.mgeo)return;const g=alt?this.mgeo:this.legg;if(this.speil.geometry!==g)this.speil.geometry=g}
  grupper(g,biter,topp=9){const on=[],y=this.ns*8+1;for(let s=0;s<this.ns;s++)if(this.mål[s*4+3]>.02&&this.st[y+s*4]-this.str[s]<topp)on.push(...biter[s]);on.sort((a,b)=>a[0]-b[0]);g.clearGroups();let u=null;for(const[a,n]of on){if(u&&u[0]+u[1]===a)u[1]+=n;else{if(u)g.addGroup(u[0],u[1],0);u=[a,n]}}if(u)g.addGroup(u[0],u[1],0)}
  // bytt lag med en skannelinje ovenfra: det gamle forsvinner og det nye bygges opp over linjen
  sveip(før){const m=this.mål,s=this.st,A=this.ns*4;let n=0;for(let i=0;i<A;i+=4){const a=før[i+3]>.02,b=m[i+3]>.02;if(a===b)continue;n++;const z=a?1:2;if(a)for(let j=0;j<4;j++)m[i+j]=s[i+j]=før[i+j];else for(let j=0;j<4;j++)s[i+j]=m[i+j];m[A+i+2]=s[A+i+2]=z}
    if(!n)return;this.u.sveip.value=this.sv=1.86;this.mesh.material=this.smat;this.synlig()}
  avslutt(){if(this.sv==null)return;this.sv=null;const m=this.mål,A=this.ns*4;for(let i=0;i<A;i+=4){if(m[A+i+2]===1)m[i+3]=this.st[i+3]=0;m[A+i+2]=this.st[A+i+2]=0}this.mesh.material=this.mat;this.synlig()}
  // hvilke muskler som skal skinne gjennom
  gjennom(ider){const g=this.sgeo;g.clearGroups();for(const id of ider)for(let s=0;s<2;s++)for(const[a,n]of this.biter[this.sid[id]*2+s]||[])g.addGroup(a,n,0);this.spok.visible=g.groups.length>0}
  // studiolys som følger kameraet, og skyggen fra hovedlyset
  belys(renderer,az,midt,r,skygge){if(skygge&&this.srt&&(this.tur=!this.tur))return;
    // står figuren stille, trenger ikke lyset og skyggen nye beregninger før kameraet har flyttet seg litt
    const f=this.sf,ro=this.pose+'|'+r.toFixed(3)+'|'+skygge+midt.y.toFixed(3);if(f&&f.ro===ro&&Math.abs(az-f.az)<.03)return;this.sf={ro,az};const u=this.u,d=(x,y,z)=>{const c=Math.cos(az),s=Math.sin(az);return V(x*c+z*s,y,-x*s+z*c).normalize()};
    u.lys1.value.copy(d(-.55,.80,.72));u.kantA.value.copy(d(-.86,.12,-.42));u.kantB.value.copy(d(.88,.22,-.40));u.skyggePaa.value=skygge?1:0;if(!skygge)return;
    if(!this.srt){this.srt=new T3.WebGLRenderTarget(1024,1024,{depthTexture:new T3.DepthTexture(1024,1024,T3.UnsignedIntType)});this.srt.depthTexture.compareFunction=T3.LessEqualCompare;this.srt.depthTexture.magFilter=this.srt.depthTexture.minFilter=T3.LinearFilter;this.sk=new T3.OrthographicCamera();this.ss=new T3.Scene();this.sm=new T3.Mesh(this.dgeo,this.dmat);this.sm.frustumCulled=false;this.ss.add(this.sm,this.skyggeting)}
    const k=this.sk;k.left=k.bottom=-r;k.right=k.top=r;k.near=.1;k.far=r*2+2.2;k.position.copy(midt).addScaledVector(u.lys1.value,r+1.1);k.lookAt(midt);k.updateProjectionMatrix();k.updateMatrixWorld();this.lys.multiplyMatrices(k.projectionMatrix,k.matrixWorldInverse);
    u.skygge.value=null;const før=renderer.getRenderTarget();renderer.setRenderTarget(this.srt);renderer.clear();renderer.render(this.ss,k);renderer.setRenderTarget(før);u.skygge.value=this.srt.depthTexture}
  farge(id,rgb,{a=1,glod=0,bul=0,hol=0,side=-1}={}){const s=this.sid[id];if(s==null)return;const t=this.S[s].t;
    for(let k=0;k<2;k++){if(side>=0&&side!==k)continue;const i=(s*2+k)*4,j=i+this.ns*4;this.mål.set([...rgb,a],i);this.mål.set([glod,bul,hol,t==='b'?0:t==='h'?2:t==='e'?3:t==='v'?4:1],j)}}
  steg(dt,tid){if(this.bt){this.bt+=dt*1.15;if(this.bt>1.1)this.bt=0;this.u.bolge.value.w=this.bt}if(this.sv!=null){this.u.sveip.value=this.sv-=dt*(this.svf||1.25);if(this.sv<-.05)this.avslutt()}const f=1-Math.exp(-dt*9);let ny=false;for(let i=0;i<this.mål.length;i++){const d=this.mål[i]-this.st[i];if(!d)continue;ny=true;this.st[i]=i%4===3||Math.abs(d)<5e-4?this.mål[i]:this.st[i]+d*f}if(ny)this.stTex.needsUpdate=true;this.u.tid.value=tid}
  hopp(){this.st.set(this.mål);this.stTex.needsUpdate=true}
  opp(){const m=new T3.Matrix4(),t=V(),en=V(1,1,1);this.J.forEach((j,i)=>{const g=this.G[i];t.copy(j.at).applyQuaternion(g.q).negate().add(g.p);m.compose(t,g.q,en);m.toArray(this.lt,i*16)});this.leddTex.needsUpdate=true;this.pose=(this.pose||0)+1}
  hvile(){this.J.forEach((j,i)=>{this.G[i].q.identity();this.G[i].p.copy(j.at)});this.opp()}
  pek(renderer,camera,x,y,b,h){ // hvilken struktur ligger under punktet
    const rt=this.rt||(this.rt=new T3.WebGLRenderTarget(1,1)),sc=this.ps||(this.ps=new T3.Scene());
    camera.setViewOffset(b,h,x,y,1,1);const p=this.mesh.parent,mm=this.mesh.material;this.mesh.material=this.pmat;sc.add(this.mesh);
    const cc=renderer.getClearColor(new T3.Color()),ca=renderer.getClearAlpha();renderer.setRenderTarget(rt);renderer.setClearColor(0,1);renderer.clear();renderer.render(sc,camera);
    const px=new Uint8Array(4);renderer.readRenderTargetPixels(rt,0,0,1,1,px);renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);camera.clearViewOffset();this.mesh.material=mm;p.add(this.mesh);
    if(!px[0])return null;const i=px[0]-1;return{id:this.S[i>>1].id,t:this.S[i>>1].t,side:i&1};
  }

  /* ---------- stilling ----------
     r: posisjon til bekkenet, v: [framover, vri, side] grader for hele kroppen
     s: [bøy, vri, side] for ryggen, n: samme for nakken
     arm: {h:[x,y,z] grep, e:[…] albuens retning} eller {u:[…] overarm, f:[…] underarm}; t: tommelens retning, w: håndledd, g: grep 0–1, hf: fingerretning, sk:[løft, fram]
     bein: {b:[x,z] tåball, y, p: hæl opp i grader, o: tær ut, k:[…] knærnes retning} eller {u, f, an: ankel}
     Alt gjelder høyre side (x utover fra kroppen), venstre speiles, eller får egne verdier i armV/beinV. */
  still(P){
    const J=this.J,G=this.G,nr=this.nr,Q=(x,y,z)=>new T3.Quaternion().setFromEuler(new T3.Euler(x*RAD,y*RAD,z*RAD,'YXZ'));
    const sett=(n,q)=>{const i=nr[n],j=J[i],g=G[i];if(j.p<0)return;const p=G[j.p];g.p.copy(j.at).sub(J[j.p].at).applyQuaternion(p.q).add(p.p);g.q.copy(q)};
    const rel=(n,q)=>sett(n,G[J[nr[n]].p].q.clone().multiply(q));
    const v=P.v||[0,0,0],s=P.s||[0,0,0],n=P.n||[0,0,0];
    G[0].q.copy(Q(v[0],v[1],v[2]));G[0].p.copy(v3(P.r||[0,.86,-.005]));
    const del=[.36,.34,.3];['sp1','sp2','sp3'].forEach((k,i)=>rel(k,Q(s[0]*del[i],s[1]*[.15,.35,.5][i],s[2]*del[i])));
    const dn=[.3,.35,.35];['neck1','neck2','head'].forEach((k,i)=>rel(k,Q(n[0]*dn[i],n[1]*dn[i],n[2]*dn[i])));
    for(const sd of['','V']){
      const m=sd?-1:1,x=a=>V(-a[0]*m,a[1],a[2]); // x utover: høyre side ligger på −x
      const at=k=>J[nr[k+sd]].at,spq=(ax,a)=>new T3.Quaternion().setFromAxisAngle(V(ax[0],ax[1]*m,ax[2]*m).normalize(),a*RAD);
      /* arm */
      const A={...(P.arm||{}),...(sd&&P.armV||{})},a0=at('fore').clone().sub(at('arm')),L1=a0.length(),f0=at('hand').clone().sub(at('fore')),L2=f0.length();a0.normalize();f0.normalize();
      const ch=G[nr.sp3].q,chi=ch.clone().invert(),fr=A.c?nr[A.c===1?'sp3':A.c]:-1;let t;const rot=a=>{const w=x(a).normalize();return fr<0?w:w.applyQuaternion(G[fr].q)};t=rot(A.t||[1,0,0]);const e=rot(A.e||[0,0,-1]);
      const t0=V(-m,0,0),gr=grepet(A.g,m);this.gg[sd]=A.g;gr.sub(at('hand'));
      let u=A.u?rot(A.u):V(0,-1,0),f=A.f?rot(A.f):V(0,-1,0),nn=V(-1,0,0),Rh=new T3.Quaternion(),mål=A.h?x(A.h):null;const feil=V(),h1=V(-.98,.19*m,0).normalize(),rf=at('rad').clone().sub(at('fore')),hr=at('hand').clone().sub(at('rad'));if(mål&&fr>=0)mål.sub(J[fr].at).applyQuaternion(G[fr].q).add(G[fr].p);
      // der hånda faktisk havner: spolebeinet ruller rundt albuebeinet når håndflaten vris
      const faktisk=(S,u,f,t)=>S.clone().addScaledVector(u,L1).add(rf.clone().applyQuaternion(basis(f0,h1,f,nn))).add(hr.clone().applyQuaternion(basis(f0,t0,f,t))).add(gr.clone().applyQuaternion(Rh));
      for(let it=0;it<(mål?9:A.x?6:2);it++){
        const uc=u.clone().applyQuaternion(chi),el=Math.acos(Math.max(-1,Math.min(1,-uc.y)))/RAD,sk=A.sk||[0,0];
        const løft=Math.max(0,el-25)*.11+sk[0],fram=uc.z*Math.sin(el*RAD)*13+sk[1],opp=Math.max(0,el-30)*.27;
        rel('clav'+sd,spq([0,1,0],fram).multiply(spq([0,0,-1],løft)));
        rel('scap'+sd,spq([0,1,0],fram*.35).multiply(spq([.35,0,-1],opp-løft*.5)));
        const j=nr['arm'+sd],pj=J[j].p,S=J[j].at.clone().sub(J[pj].at).applyQuaternion(G[pj].q).add(G[pj].p);
        if(mål){const w=mål.clone().add(feil).sub(gr.clone().applyQuaternion(Rh)),d=w.clone().sub(S);let D=Math.min(d.length(),(L1+L2)*.9995);D=Math.max(D,.13);d.normalize();
          const c=(L1*L1+D*D-L2*L2)/(2*L1*D),b=e.clone().addScaledVector(d,-e.dot(d)).normalize();
          u=d.clone().multiplyScalar(c).addScaledVector(b,Math.sqrt(Math.max(0,1-c*c)));f=d.multiplyScalar(D).addScaledVector(u,-L1).normalize();nn=V().crossVectors(b,u).normalize()}
        else nn=akse(u.normalize(),f.normalize(),A.n?rot(A.n).multiplyScalar(-m):(()=>{const c=V().crossVectors(e,u);return A.e&&c.length()>.3?c:V(-1,0,0).applyQuaternion(V3Q(V(0,0,1).applyQuaternion(ch),u)).applyQuaternion(ch)})());
        // hendene holder samme bredde på stanga gjennom hele bevegelsen
        if(A.x&&!mål){f.x+=(-A.x*m-faktisk(S,u,f,t).x)/L2;f.normalize()}
        // vinklet grep på EZ-stang: tommelen heller tt grader ut av stangretningen
        if(A.tt){const g=Math.sign(A.t[0]),o=V(0,f.z,-f.y).normalize(),a=A.tt*RAD;t=V(-g*m*Math.cos(a),o.y*Math.sin(a),o.z*Math.sin(a))}
        const h=A.hf?rot(A.hf):f.clone();
        // et fast grep ligger langs stanga: håndleddet tar opp det som mangler, inntil 34 grader
        Rh=basis(f0,t0,h,t);const sg=Math.max(0,Math.min(1,((A.g??0)-.5)/.4));if(sg){const R2=basis(t0,f0,t,h),vri=Rh.angleTo(R2)/RAD;Rh.slerp(R2,sg*Math.min(1,34/Math.max(vri,.01)))}
        if(A.w)Rh.premultiply(new T3.Quaternion().setFromAxisAngle(t0.clone().applyQuaternion(Rh),A.w*RAD*m));
        if(mål)feil.copy(S).addScaledVector(u,L1).addScaledVector(f,L2).add(gr.clone().applyQuaternion(Rh)).sub(faktisk(S,u,f,t));
      }
      const h0=V(-.98,.19*m,0).normalize(),Ru=basis(a0,h0,u,nn),Rf=basis(f0,h0,f,nn),Rr=basis(f0,t0,f,t);
      // hold underarmsrotasjonen innenfor det et ledd klarer
      sett('arm'+sd,Ru);sett('armH'+sd,midt(G[nr['scap'+sd]].q,Ru,a0,m,-130));
      sett('fore'+sd,Rf);sett('foreH'+sd,mid(Ru,Rf));sett('rad'+sd,Rr);sett('radH'+sd,midt(Rf,Rr,f0,m,-250));sett('hand'+sd,Rh);
      const kl=A.kl,g=kl?-.22:A.g??0;for(let k=2;k<6;k++)GRIP[k-2].forEach((a,i)=>rel(`f${k}${i+1}${sd}`,spq([-.975,0,-.2],a*g)));
      const tg=A.tm??(A.g===undefined?0:g),T=kl?[-13,9,27,3,-7]:[-16,19,-5,24,24].map(a=>a*tg);rel('f11'+sd,spq([1,0,0],T[0]).multiply(spq([0,1,0],T[1])).multiply(spq([0,0,1],T[2])));rel('f12'+sd,spq([.163,.372,.914],T[3]));rel('f13'+sd,spq([.184,.404,.896],T[4])); // kl: klypegrep, strake fingre mot tommelen
      /* bein */
      const B={...(P.bein||{b:[.11,.075]}),...(sd&&P.beinV||{})},th=at('shin').clone().sub(at('thigh')),l1=th.length(),sh=at('foot').clone().sub(at('shin')),l2=sh.length();th.normalize();sh.normalize();
      const hj=nr['thigh'+sd],HP=J[hj].at.clone().sub(J[0].at).applyQuaternion(G[0].q).add(G[0].p),k=x(B.k||[Math.tan((B.o??8)*RAD),0,1]).normalize();
      let bu,bf,bn,Rfo,Rto;
      if(B.b||B.a){
        const yaw=spq([0,1,0],-(B.o??8)),pit=spq([1,0,0],B.p||0);Rfo=yaw.clone().multiply(pit);if(B.fv){Rfo=Q(B.fv[0],B.fv[1]*-m,B.fv[2]*-m);if(B.fy)Rfo.multiply(spq([0,1,0],-B.fy))}
        let an;if(B.a)an=x(B.a);else{const ball=x([B.b[0],.02+(B.y||0),B.b[1]]);an=ball.clone().add(at('foot').clone().sub(at('toes')).applyQuaternion(Rfo))}
        Rto=(B.p||0)>0&&!B.a?yaw:Rfo;
        const d=an.sub(HP);let D=Math.min(d.length(),(l1+l2)*.9995);d.normalize();const c=(l1*l1+D*D-l2*l2)/(2*l1*D),b=k.clone().addScaledVector(d,-k.dot(d)).normalize();
        bu=d.clone().multiplyScalar(c).addScaledVector(b,Math.sqrt(Math.max(0,1-c*c)));bf=d.multiplyScalar(D).addScaledVector(bu,-l1).normalize();bn=V().crossVectors(b,bu).normalize();
      }else{bu=x(B.u).normalize();bf=x(B.f).normalize();bn=akse(bu,bf,V(1,0,0).applyQuaternion(G[0].q))}
      const k0=V(1,0,0),Rt=basis(th,k0,bu,bn),Rs=basis(sh,k0,bf,bn);
      if(!Rfo){Rfo=Rs.clone().multiply(spq([1,0,0],B.an||0)).multiply(spq([0,0,-1],B.inv||0));Rto=Rfo.clone().multiply(spq([1,0,0],B.te||0))}
      sett('thigh'+sd,Rt);sett('thighH'+sd,mid(G[0].q,Rt));sett('shin'+sd,Rs);sett('shinH'+sd,mid(Rt,Rs));sett('foot'+sd,Rfo);sett('toes'+sd,Rto);
    }
    this.opp();
  }
  punkt(ledd,lok){const g=this.G[this.nr[ledd]],j=this.J[this.nr[ledd]];return (lok?v3(lok).sub(j.at):V()).applyQuaternion(g.q).add(g.p)}
  grep(v){const m=v?-1:1,n=v?'handV':'hand';return{p:this.punkt(n,grepet(this.gg[v?'V':''],m).toArray()),t:V(-m,0,0).applyQuaternion(this.G[this.nr[n]].q),q:this.G[this.nr[n]].q}}
}
// hvor mye hvert fingerledd bøyes for å ligge rundt en stang på 29 mm (peke-, lang-, ring- og lillefinger), regnet ut fra huden på hånda
const GRIP=[[72,42,68],[72,80,68],[68,86,50],[44,92,24]];
// midten av det hånda holder: i en lukket hånd ligger stanga mot håndflaten, i en åpen hånd litt lenger ut
function grepet(g,m){const a=Math.max(0,Math.min(1,((g??0)-.2)/.3));return V(-.262*m,.755+.037*a,.066-.0043*a)}
// lite støyfelt som ligger på skjermkortet og kan gjentas i alle retninger
// tilfeldig støy i tre dimensjoner: r er verdien, gba er stigningen langs hver akse
function stoy(){const n=48,v=new Uint8Array(n**3),d=new Uint8Array(n**3*4);let s=7;for(let i=0;i<v.length;i++){s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0;v[i]=((s^s>>>13)>>>0)%256}
  const w=[1,n,n*n];for(let i=0;i<v.length;i++){d[i*4]=v[i];for(let a=0;a<3;a++){const c=(i/w[a]|0)%n,p=i+((c+1)%n-c)*w[a],m=i+((c+n-1)%n-c)*w[a];d[i*4+1+a]=Math.round((v[p]-v[m])/4+127.5)}}
  const t=new T3.Data3DTexture(d,n,n,n);t.format=T3.RGBAFormat;t.wrapS=t.wrapT=t.wrapR=T3.RepeatWrapping;t.minFilter=T3.LinearMipmapLinearFilter;t.magFilter=T3.LinearFilter;t.generateMipmaps=true;t.unpackAlignment=1;t.needsUpdate=true;return t}
const V3Q=(a,b)=>new T3.Quaternion().setFromUnitVectors(a,b);
// leddaksen i kne og albue. Er leddet bøyd, gir de to knoklene aksen. Er det nesten strakt, er den aksen bare støy, og da brukes retningen kroppen tilsier (n).
function akse(u,f,n){const h=n.clone().addScaledVector(u,-n.dot(u)).normalize(),c=V().crossVectors(u,f),l=c.length(),x=Math.max(0,Math.min(1,(l-.10)/.34)),w=c.dot(h)<0&&l<.35?0:x*x*(3-2*x);return w>0?h.lerp(c.divideScalar(l||1),w).normalize():h}
// halvveis mellom to stillinger, men med vridningen rundt knokkelen (akse x) holdt i ett vindu fra «fra» og 360 grader opp, så huden ikke hopper til motsatt side
function midt(a,b,x,m,fra){const r=a.clone().invert().multiply(b),t=2*Math.atan2(r.x*x.x+r.y*x.y+r.z*x.z,r.w)*m/RAD,s=Math.floor((t-fra)/360)%2?-1:1;return new T3.Quaternion(a.x+s*b.x,a.y+s*b.y,a.z+s*b.z,a.w+s*b.w).normalize()}
function mid(a,b){return a.clone().slerp(b,.5)}
function basis(a0,b0,a,b){const f=(a,b)=>{const y=b.clone().addScaledVector(a,-a.dot(b));if(y.lengthSq()<1e-6)y.set(a.y,-a.x,.1).addScaledVector(a,-(a.y*a.x-a.x*a.y+.1*a.z));y.normalize();const z=V().crossVectors(a,y);return new T3.Matrix4().makeBasis(a,y,z)};
  return new T3.Quaternion().setFromRotationMatrix(f(a,b).multiply(f(a0,b0).transpose()))}
