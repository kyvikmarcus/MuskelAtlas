// Treningsrommet i det nye designet: et kvadratisk rom med LED-lister rundt portaler, tak og gulv.
// Lyset regnes ut fra avstanden til listene (ingen lyskart), og gulvet speiler listene ved å følge strålen til veggen.
import*as THREE from'./three.js';
const HV=3.4,TAK=2.95,GULV=-.066;           // halv bredde, takhøyde, gulvhøyde
export const LYS=`
uniform vec3 led1,led2,ledH,base;uniform highp sampler3D stoy;uniform float pa,tid,puls,rest;uniform float ringR;uniform vec4 bolgeR;
const float HV=${HV.toFixed(2)},TAK=${TAK.toFixed(2)},GU=${GULV.toFixed(3)};
float T(vec3 p){return texture(stoy,p).r;}
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
// hver lampe tennes til sin tid når rommet åpnes, med et lite blaff
float tenn(float n){float t=pa-n;return t<=0.?0.:t>.35?1.:step(.35,fract(t*11.+n*7.))*.8;}
float segm(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float strek(float d,float w){return exp(-d*d/(w*w))*(.02/(w+.006));}
// hvor langt rundt rommet et punkt er, 0..1. Taklisten slukker rundt rommet mens pausen går.
float rundt(vec3 p){return fract(atan(p.x,-p.z)/6.28318+.5);}
float hvil(vec3 p){return rest<0.?1.:mix(.05,1.,1.-smoothstep(rest-.01,rest+.01,rundt(p)));}
vec2 hexk(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 h=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 q=vec4(p-h.xy*s,p-(h.zw+.5)*s);return dot(q.xy,q.xy)<dot(q.zw,q.zw)?q.xy:q.zw;}
float hexd(vec2 p){p=abs(p);return .5-max(dot(p,vec2(.5,.8660254)),p.x);}
// lyset som listene sender ut, sett rett på: på vegg (u langs veggen, y) og i tak
vec3 vegglys(vec3 p,float side,float u,float y,float b){float a=abs(u),w=.013+b;
  vec3 c=led1*strek(segm(vec2(a,y),vec2(1.12,GU),vec2(1.12,2.42)),w)*tenn(.25+side*.13)+led1*strek(segm(vec2(a,y),vec2(0.,2.42),vec2(1.12,2.42)),w)*tenn(.45+side*.13);
  c+=led2*strek(abs(y-TAK+.07),w)*tenn(.9+a*.12)*hvil(p);c+=led2*strek(abs(a-HV),w)*.8*tenn(1.1);return c;}
vec3 taklys(vec2 p,float b){vec2 q=p*1.05;float d=hexd(hexk(q))/1.05;vec2 id=floor(q-hexk(q)+.5);float r=max(abs(p.x),abs(p.y));return ledH*strek(d,.014+b)*tenn(.1+hash(id)*1.3)*(1.-smoothstep(2.55,2.75,r));}
// lys som treffer en flate
vec3 bidrag(vec3 p,vec3 n,vec3 a,vec3 b){vec3 d=b-a;vec3 c=a+d*clamp(dot(p-a,d)/dot(d,d),0.,1.),v=c-p;float l=dot(v,v);return vec3((.25+.75*max(dot(n,v*inversesqrt(l+1e-4)),0.))/(l*1.5+.045));}
vec3 belys(vec3 p,vec3 n){vec3 q=p,m=n;if(abs(p.x)>abs(p.z)){q=p.zyx;m=n.zyx;}if(q.z>0.){q.z=-q.z;m.z=-m.z;}if(q.x<0.){q.x=-q.x;m.x=-m.x;}
  float t1=tenn(.4),t2=tenn(1.1);vec3 c=led1*(bidrag(q,m,vec3(1.12,GU,-HV+.03),vec3(1.12,2.42,-HV+.03))+.6*bidrag(q,m,vec3(-1.12,2.42,-HV+.03),vec3(1.12,2.42,-HV+.03)))*.105*t1;
  c+=led2*(bidrag(q,m,vec3(-HV,TAK-.07,-HV+.03),vec3(HV,TAK-.07,-HV+.03))*hvil(p)+bidrag(q,m,vec3(HV,GU,-HV),vec3(HV,TAK,-HV))*.8)*.085*t2;
  c+=ledH*(.055+.085*max(n.y,0.))*tenn(.7)*(1.-.075*dot(p.xz,p.xz));
  // en lyskaster rett over skiven holder midten av rommet lys og lar resten ligge i mørket
  c+=ledH*.42*exp(-dot(p.xz,p.xz)*1.5)*max(n.y,0.)*tenn(.6);
  // skiven i midten lyser på gulvet og på det som står nær
  vec2 r=p.xz;float dr=length(r)-ringR;c+=led1*.055/(dr*dr*6.+(p.y-GU)*(p.y-GU)*6.+.05)*t1;
  if(bolgeR.w>0.){float s=length(p.xz)-bolgeR.w;c+=mix(led2,vec3(1.),.3)*exp(-s*s*14.)*bolgeR.x;}
  // mørkere inn mot kantene og under utstyret langs veggene
  float kx=HV-max(abs(p.x),abs(p.z)),gv=p.y-GU;if(n.y>.5){c*=(1.-.62*exp(-kx*4.5))*(1.-.58*smoothstep(1.35,.15,kx)*smoothstep(1.35,.75,abs(q.x)));}else if(n.y<-.5)c*=1.-.45*exp(-kx*4.);else if(kx<.02)c*=(1.-.50*exp(-gv*5.))*(1.-.30*exp(-(HV-abs(q.x))*4.));
  return c*(1.02+puls);}
// det som ses i en blank flate: listene på veggen eller lampene i taket, mer uskarpt jo lenger unna
vec3 speilet(vec3 w,vec3 R,float b){vec3 t=(vec3(R.x>0.?HV:-HV,R.y>0.?TAK:GU,R.z>0.?HV:-HV)-w)/(R+vec3(1e-5));float tt=min(t.x,min(t.y,t.z));vec3 h=w+R*tt;float bl=b+tt*b*.9;float side=t.x<t.z?(R.x>0.?1.:3.):(R.z>0.?2.:0.);
  return tt==t.y?(R.y>0.?taklys(h.xz,bl):vec3(0.)):vegglys(h,side,t.x<t.z?h.z:h.x,h.y,bl);}
vec3 ut3(vec3 c){float m=max(c.r,max(c.g,c.b));if(m>.72)c=mix(c*(.72+(1.-exp(-(m-.72)/.42))*.28)/m,vec3(1.),clamp((m-1.1)*.16,0.,.75));return pow(max(c,0.),vec3(1./1.85));}
`;
const ROMV='out vec3 w;out vec3 nn;void main(){nn=normal;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
const ROMF=`precision highp float;in vec3 w,nn;out vec4 ut;${LYS}
void main(){vec3 E=normalize(cameraPosition-w),n=-normalize(nn),c;
  if(n.y>.5){ // gulv: gummifliser med farget granulat, slitte felt og speilbildet av listene
    float fw=fwidth(w.x)+fwidth(w.z);vec2 fl=w.xz/1.02+.5,f=abs(fract(fl)-.5)*1.02;float fd=.51-max(f.x,f.y),fuge=1.-smoothstep(.0025,.005+fw,fd),bev=1.-smoothstep(.0,.022+fw,fd);
    float n1=T(vec3(w.xz*3.1,.2)),n2=T(vec3(w.xz*.42,.7)),n3=T(vec3(w.xz*.13,.4)),naer=1.-smoothstep(.006,.03,fw),flis=hash(floor(fl));
    float slitt=smoothstep(.40,.72,n2*.6+n3*.5);vec3 al=base*(.23+.20*(n1-.5)*naer+.10*flis+.10*slitt);
    vec2 g1=floor(w.xz*150.);float k1=hash(g1),fl1=step(.965,k1)*naer;al=mix(al,mix(base*1.7,led2*.35+base*.8,step(.985,k1)),fl1*.75);
    c=al*belys(w,n);vec3 N=normalize(vec3((n1-.5)*.030*naer,1.,(T(vec3(w.zx*3.1,.8))-.5)*.030*naer));vec3 R=reflect(-E,N);
    float ru=mix(.030,.075,slitt);vec3 g=speilet(w,R,ru);
    float F=(.10+.80*pow(1.-max(E.y,0.),4.5))*mix(1.,.55,slitt);c+=g*F*(1.-.85*fuge);c*=1.-.70*fuge-.16*bev;
  }else if(n.y<-.5){float n1=T(w.xzx*vec3(.5,.5,.0)+.1);c=base*(.15+.12*n1)*belys(w,n);c+=taklys(w.xz,0.)*1.30+taklys(w.xz,.07)*.55;}
  else{bool x=abs(n.x)>.5;float u=x?w.z:w.x,side=x?(w.x>0.?1.:3.):(w.z>0.?2.:0.),a=abs(u);float fw=fwidth(u),fy=fwidth(w.y);
    float inne=step(a,1.12)*step(w.y,2.42);vec3 lb=belys(w,n);
    if(inne>.5){ // røykfarget speil med fuger
      vec2 m=abs(fract(vec2(u/.745+.5,(w.y-GU)/1.24))-.5);float sf=smoothstep(.0,.004+fw,.745*(.5-m.x))*smoothstep(.0,.004+fy,1.24*(.5-m.y));
      vec3 R=reflect(-E,n);float n2=T(vec3(u*.35,w.y*.35,side*.2));c=base*.05*lb+speilet(w,R,.016+.03*smoothstep(.5,.8,n2))*(.20+.5*pow(1.-max(dot(E,n),0.),4.));c=c*mix(.35,1.,sf)+led1*.012;
    }else if(a>2.42){ // betong med støpeskjøter og hull etter forskalingen
      float n1=T(vec3(u,w.y,side)*.9),n2=T(vec3(u,w.y,side+.3)*.16),n3=T(vec3(u,w.y,side)*5.);vec2 q=vec2(a-2.42,w.y-GU),m=vec2(q.x,mod(q.y,1.2));float skj=1.-smoothstep(.003,.006+fy,min(m.y,1.2-m.y));
      float hull=smoothstep(.022,.014,length(m-vec2(.24,.3)))+smoothstep(.022,.014,length(m-vec2(.24,.9)));
      c=base*(.34+.20*(n1-.5)+.42*(n2-.5)+.13*(n3-.5))*lb*(1.-.55*skj)*(1.-.7*hull);
    }else{ // stående trespiler foran sort filt
      float s=u/.088,f=fract(s),id=floor(s),nq=smoothstep(.02,.07,fw/.088*.088*3.);float sp=smoothstep(.0,.05+fw*11.,f-.24)*smoothstep(.0,.05+fw*11.,.98-f),kant=(f-.61)/.37;
      float aar=T(vec3(id*.37+u*.6,w.y*.16,side*.3+f*.10)),fin=T(vec3(id*.71+u*3.,w.y*.7,.5));vec3 tre=vec3(.080,.060,.050)*(.62+.55*aar+.32*(fin-.5)+.22*hash(vec2(id,side)));
      float run=1.-.42*kant*kant*(1.-nq);c=mix(base*.030,tre*2.2*run,mix(sp,.70,nq))*lb;}
    // aluminiumsprofilen som LED-listen ligger i
    float pr=segm(vec2(a,w.y),vec2(1.12,GU),vec2(1.12,2.42));pr=min(pr,segm(vec2(a,w.y),vec2(0.,2.42),vec2(1.12,2.42)));c=mix(c,vec3(.10,.105,.11)*(lb+.15),smoothstep(.030+fw,.026,pr)*.8);
    c*=1.-.6*smoothstep(.105+fy,.10,w.y-GU);
    c+=vegglys(w,side,u,w.y,0.)*1.5+vegglys(w,side,u,w.y,.055)*.62;}
  // litt dis i lufta, så det som er lengst unna blir mykere
  float d=length(cameraPosition-w);c=mix(c,(led1*.022+led2*.010+ledH*.008)*tenn(.8),1.-exp(-d*.035));
  ut=vec4(ut3(c),1.);}`;
const TV='in vec3 farge;out vec3 w,n,f;void main(){vec4 q=instanceMatrix*vec4(position,1.);w=q.xyz;n=mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));f=farge;gl_Position=projectionMatrix*viewMatrix*q;}';
// utstyr langs veggene. Det som havner mellom kameraet og figuren, vises ikke.
const TF=`precision highp float;in vec3 w,n,f;out vec4 ut;${LYS}
void main(){float cl=length(cameraPosition.xz);if(cl>1.4&&dot(w.xz,cameraPosition.xz)/cl>min(cl-.9,1.1))discard;
  vec3 E=normalize(cameraPosition-w),N=normalize(n);if(dot(N,E)<0.)N=-N;float metall=step(.34,f.g),n1=T(w*4.),n2=T(w*.8);
  vec3 al=f*(metall>.5?1.:(.72+.40*n1+.22*n2));vec3 lb=belys(w+N*.02,N);vec3 c=al*lb*mix(2.1,.75,metall);float k=pow(1.-max(dot(N,E),0.),4.);
  vec3 R=reflect(-E,normalize(N+(n1-.5)*mix(.10,.03,metall)));vec3 g=speilet(w,R,mix(.09,.045,metall));
  c+=g*mix(vec3(.10+.45*k),f*1.5+k*.4,metall)+ledH*smoothstep(.2,1.,R.y)*mix(.018,.16,metall)*tenn(.6)+led1*k*.05;
  float d=length(cameraPosition-w);c=mix(c,(led1*.022+led2*.010+ledH*.008)*tenn(.8),1.-exp(-d*.035));ut=vec4(ut3(c),1.);}`;

export class Rom{
  constructor(stoy){this.g=new THREE.Group();const u=this.u={stoy,led1:{value:new THREE.Vector3},led2:{value:new THREE.Vector3},ledH:{value:new THREE.Vector3},base:{value:new THREE.Vector3},pa:{value:9},tid:{value:0},puls:{value:0},rest:{value:-1},bolgeR:{value:new THREE.Vector4},ringR:{value:.71}};
    const boks=new THREE.BoxGeometry(HV*2,TAK-GULV,HV*2);boks.translate(0,(TAK+GULV)/2,0);
    this.vegger=new THREE.Mesh(boks,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:u,vertexShader:ROMV,fragmentShader:ROMF,side:THREE.BackSide}));this.vegger.renderOrder=-8;this.g.add(this.vegger);
    this.ting();
    // lyskjeglen fra lyskasteren i taket: svak dis som er tettest øverst og myk i kantene
    this.kjegle=new THREE.Mesh(new THREE.CylinderGeometry(.20,.98,TAK-GULV-.02,40,1,true),new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:u,transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
      vertexShader:'out vec3 w,n;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader:`precision highp float;in vec3 w,n;out vec4 ut;uniform vec3 ledH,led1;uniform highp sampler3D stoy;uniform float pa,tid;void main(){vec3 E=normalize(cameraPosition-w);float k=abs(dot(normalize(n),E)),h=clamp(w.y/2.9,0.,1.),s=texture(stoy,vec3(w.x*.35,w.y*.22-tid*.006,w.z*.35)).r;
        float a=smoothstep(.0,.85,k)*mix(.05,1.,h*h)*(.82+.36*s)*clamp((pa-.6)*1.5,0.,1.);ut=vec4(mix(ledH,led1,.22*(1.-h))*a*.30,0.);}`}));
    this.kjegle.position.y=(TAK+GULV)/2;this.kjegle.renderOrder=-3;this.g.add(this.kjegle);this.skilt=this.lagSkilt();this.g.add(this.skilt)}
  ting(){const D={b:[],s:[],h:[],k:[],t:[]},m=new THREE.Matrix4,q=new THREE.Quaternion,P=new THREE.Vector3,S=new THREE.Vector3,ak=new THREE.Vector3(0,1,0);let vegg=0;
    // u langs veggen, y opp, d ut fra veggen. b boks, s sylinder, h sekskant, k kule, t ring
    const legg=(t,u,y,d,a,b,c,f,rot)=>{q.setFromEuler(rot||new THREE.Euler());const l=new THREE.Matrix4().compose(P.set(u,y,-HV+d),q,S.set(a,b,c));m.makeRotationAxis(ak,-vegg*Math.PI/2);D[t].push([l.premultiply(m).clone(),f])};
    const staal=[.070,.074,.080],mork=[.055,.058,.062],gummi=[.030,.032,.034],kr=[.46,.48,.50],roed=[.115,.017,.015],blaa=[.015,.030,.085],gul=[.135,.088,.018],groenn=[.013,.052,.026],tre=[.075,.055,.040],skinn=[.050,.047,.048];
    const E=(x,y=0,z=0)=>new THREE.Euler(x,y,z),ror=(u,y,d,l,r,f,rx=0,rz=0,t='s')=>legg(t,u,y,d,r,l,r,f,E(rx,0,rz));
    // vektskive på langs av u (akse 'u') eller ut fra veggen (akse 'd'): kant, innfelt midte, ring og nav
    const skive=(u,y,d,r,b,f,akse='u',s=1)=>{const rx=akse==='d'?Math.PI/2:0,rz=akse==='u'?Math.PI/2:0,o=(n,l,rr,ff)=>akse==='u'?ror(u+s*n,y,d,l,rr,ff,0,rz):ror(u,y,d+s*n,l,rr,ff,rx);o(0,b,r,f);o(b*.04,b*1.06,r*.80,f.map(x=>x*.55));o(b*.06,b*1.10,r*.46,f);o(b*.1,b*1.16,r*.22,kr)};
    // vegg 0: knebøystativ med stang
    for(const s of[-1,1]){for(const d of[.35,.95]){legg('b',s*.62,1.12,d,.075,2.3,.075,staal);for(let i=0;i<9;i++)ror(s*.62,.5+i*.17,d+.038,.004,.011,[.004,.004,.004],Math.PI/2)}
      legg('b',s*.62,2.24,.65,.075,.075,.67,staal);legg('b',s*.62,.03,.65,.10,.07,1.05,staal);legg('b',s*.62,.6,.65,.05,.05,.55,staal);legg('b',s*.62,1.30,1.04,.10,.05,.14,mork);legg('b',s*.62,1.36,1.10,.10,.10,.025,mork);
      ror(s*.62,.75,.30,.001,.001,mork);for(const[i,y]of[[0,.55],[1,1.05]])skive(s*.72,y,.62,.225-.03*i,.07,i?blaa:gummi,'u',s)}
    legg('b',0,2.24,.95,1.3,.09,.05,staal);ror(0,2.30,.66,1.2,.017,kr,0,Math.PI/2);legg('b',0,2.24,.35,1.3,.075,.075,staal);
    ror(0,1.36,1.04,1.31,.0145,kr,0,Math.PI/2);for(const s of[-1,1]){ror(s*.885,1.36,1.04,.42,.025,kr,0,Math.PI/2);ror(s*.672,1.36,1.04,.022,.038,kr,0,Math.PI/2);skive(s*.725,1.36,1.04,.225,.062,roed,'u',s);skive(s*.790,1.36,1.04,.225,.050,blaa,'u',s);skive(s*.842,1.36,1.04,.17,.036,gummi,'u',s);ror(s*.885,1.36,1.04,.035,.036,staal,0,Math.PI/2)}
    // vegg 1: manualstativ, med speil bak
    vegg=1;for(const s of[-1,1]){legg('b',s*1.02,.60,.42,.06,1.24,.09,staal);legg('b',s*1.02,.02,.48,.08,.06,.62,staal)}
    for(let r=0;r<3;r++){const y0=.27+r*.38,d0=.42+(1-r)*.09;for(const z of[-.10,.10])legg('b',0,y0,d0+z,2.0,.045,.03,staal);for(let i=0;i<7;i++){const u=-.84+i*.28,R=.054+(6-i)*.004+(2-r)*.011,y=y0+.02+R,d=d0;ror(u,y,d,.13,.015,kr,Math.PI/2);for(const s of[-1,1]){ror(u,y,d+s*.105,.085,R,gummi,Math.PI/2,0,'h');ror(u,y,d+s*.1485,.004,R*.55,kr,Math.PI/2)}}}
    // vegg 2: kabelapparat med vektmagasin
    vegg=2;for(const s of[-1,1]){for(const x of[-.14,.14])legg('b',s*.78+x,1.12,.42,.05,2.3,.10,staal);legg('b',s*.78,.05,.42,.36,.10,.40,mork);for(let i=0;i<14;i++)legg('b',s*.78,.15+i*.056,.42,.21,.048,.10,i<9?[.055,.058,.062]:mork);for(const x of[-.07,.07])ror(s*.78+x,1.2,.42,2.0,.009,kr);ror(s*.78,1.55,.42,1.3,.004,kr);legg('b',s*.78,1.45,.54,.13,.17,.08,staal);ror(s*.78,1.45,.62,.03,.055,mork,0,Math.PI/2);ror(s*.78,1.24,.63,.34,.005,kr);legg('t',s*.78,1.03,.63,.055,.055,.055,kr);legg('b',s*.78,.565,.475,.05,.014,.01,roed)}
    legg('b',0,2.22,.42,1.9,.10,.10,staal);for(let i=0;i<5;i++)ror(-.44+i*.22,2.12,.46,.16,.017,kr,0,Math.PI/2);
    // vegg 3: benk, kettlebells og vektskiver på tapper
    vegg=3;legg('b',0,.455,1.12,.29,.075,.84,skinn);legg('b',0,.60,.62,.29,.075,.52,skinn,E(-.62));legg('b',0,.40,.95,.07,.05,1.2,staal);for(const d of[.48,1.46]){legg('b',0,.21,d,.07,.40,.07,staal);legg('b',0,.03,d,.56,.06,.07,staal)}
    for(const s of[-1,1]){legg('b',s*.72,1.10,.06,.09,2.1,.09,staal);for(let i=0;i<4;i++)skive(s*.72,1.92-i*.46,.16,.225-i*.03,.07,[roed,blaa,gul,gummi][i],'d'),ror(s*.72,1.92-i*.46,.20,.24,.024,kr,Math.PI/2)}
    for(let i=0;i<5;i++){const r=.075+i*.011,u=-.40+i*.21,f=[gul,roed,blaa,groenn,gummi][i];legg('k',u,r-.01,.36,r,r,r,gummi);ror(u,.012,.36,.024,r*.75,gummi);legg('t',u,r*2.05,.36,r*.62,r*.70,r*.62,f)}
    // hjørner: hoppekasser i tre, stenger i holder, medisinballer, boksesekk
    for(vegg=0;vegg<4;vegg++){legg('b',2.52,.23,.62,.60,.60,.60,tre);legg('b',2.55,.72,.60,.46,.38,.46,tre.map(x=>x*.8));ror(-2.5,.10,.24,.34,.10,mork);for(let i=0;i<3;i++){ror(-2.40-i*.10,1.12,.24,2.05,.0145,kr,.03*(i-1));ror(-2.40-i*.10,1.95,.24,.42,.025,kr,.03*(i-1))}
      if(vegg%2){for(let i=0;i<3;i++)legg('k',-1.62-(i%2)*.30,.13+(i>1?.22:0),.50,.15-i*.012,.15-i*.012,.15-i*.012,[gummi,[.13,.022,.02],mork][i])}else{ror(-1.85,1.25,.95,1.15,.17,[.10,.016,.014]);ror(-1.85,1.72,.95,.06,.172,mork);ror(-1.85,2.40,.95,1.1,.008,kr)}}
    // under taket: bjelker og ventilasjonsrør
    vegg=0;for(const x of[-1.7,1.7])legg('b',x,TAK-.09,HV,.12,.18,HV*2,mork);ror(-2.55,TAK-.26,HV,HV*2,.17,[.075,.080,.086],Math.PI/2);for(let i=0;i<6;i++)ror(-2.55,TAK-.26,.5+i*1.15,.03,.182,staal,Math.PI/2);
    const mat=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:this.u,vertexShader:TV,fragmentShader:TF}),geo={b:new THREE.BoxGeometry(1,1,1),s:new THREE.CylinderGeometry(1,1,1,28),h:new THREE.CylinderGeometry(1,1,1,6),k:new THREE.SphereGeometry(1,20,14),t:new THREE.TorusGeometry(1,.17,8,22)};this.inst=[];
    for(const n in D){const x=new THREE.InstancedMesh(geo[n],mat,D[n].length),f=new Float32Array(D[n].length*3);D[n].forEach(([m,c],i)=>{x.setMatrixAt(i,m);f.set(c,i*3)});geo[n].setAttribute('farge',new THREE.InstancedBufferAttribute(f,3));x.frustumCulled=false;x.renderOrder=-9;this.g.add(x);this.inst.push(x)}}
  /* LED-skilt som henger bak figuren og følger etter kameraet */
  lagSkilt(){const cv=this.cv=document.createElement('canvas');cv.width=1024;cv.height=320;const t=this.tx=new THREE.CanvasTexture(cv);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1,320/1024),new THREE.ShaderMaterial({uniforms:{t:{value:t},plate:{value:new THREE.Vector2}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;uniform vec2 plate;void main(){vec3 c=texture2D(t,u).rgb;float a=0.;if(plate.x>0.){vec2 q=abs(u-.5)*vec2(1.,.3125)-plate+.018;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.018;a=smoothstep(.002,-.002,d)*.86;c+=vec3(.012,.012,.014)*a+vec3(.16)*smoothstep(.004,.0,abs(d+.002));}gl_FragColor=vec4(c,max(a,max(c.r,max(c.g,c.b))));}',depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));
    m.renderOrder=-5;m.frustumCulled=false;m.visible=false;m.az=0;return m}
  skriv(t,liten,farge,tavle){const nk=[t,liten,farge,this.font].join('|');if(nk===this.nk)return;this.nk=nk;this.skilt.visible=!!(t||liten);const c=this.cv.getContext('2d'),W=1024,H=320,ty=this.font;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.fillStyle='#000';c.fillRect(0,0,W,H);c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';
    if(t){let s=liten?200:230;c.font=`700 ${s}px ${ty}`;const w=c.measureText(t).width;s=Math.min(s,s*(tavle?860:930)/w);this.skilt.material.uniforms.plate.value.set(tavle?Math.min(.497,s/(liten?200:230)*w/2048+.055):0,s*.00062);c.font=`700 ${s}px ${ty}`;const y=(liten?205:H/2)+s*(liten?0:.36);c.shadowColor=farge;
      // et rundt glassrør i hver bokstav: mettet farge i kanten, lysere mot midten, og skinn rundt
      c.fillStyle=farge;for(const b of[70,34,14]){c.shadowBlur=b;c.fillText(t,W/2,y)}c.shadowBlur=0;
      const g=c.createLinearGradient(0,y-s*.75,0,y);g.addColorStop(0,'#ffffff52');g.addColorStop(.45,'#ffffff85');g.addColorStop(1,'#ffffff30');c.fillStyle=g;c.fillText(t,W/2,y);c.save();c.globalCompositeOperation='source-atop';c.strokeStyle=farge;c.lineWidth=Math.max(3,s*.05);c.globalAlpha=.75;c.strokeText(t,W/2,y);c.restore()}
    if(liten){c.font=`600 62px ${ty}`;const w=c.measureText(liten).width;if(w>1000)c.font=`600 ${62*1000/w}px ${ty}`;c.shadowColor=farge;c.shadowBlur=16;c.fillStyle='#fff';c.fillText(liten,W/2,285);c.shadowBlur=0}
    this.tx.needsUpdate=true}
  tema(t){for(const n of['led1','led2','ledH','base'])this.u[n].value.set(...t.rom[n])}
  steg(dt,T,cam,mål,az,bredde,opp,ox=0,sx=0){const u=this.u;u.tid.value=T;if(u.pa.value<9)u.pa.value+=dt;if(u.puls.value>0)u.puls.value=Math.max(0,u.puls.value-dt*2.2*Math.max(.3,u.puls.value));if(u.bolgeR.value.w>0){u.bolgeR.value.w+=dt*4.2;if(u.bolgeR.value.w>6)u.bolgeR.value.w=0}
    const s=this.skilt;if(s.visible){const d=Math.atan2(Math.sin(az-s.az),Math.cos(az-s.az));s.az+=d*(1-Math.exp(-dt*7));const a=s.az,D=cam.position.distanceTo(mål),bak=Math.min(2.2,D*.62),h=Math.tan(cam.fov*Math.PI/360)*(D+bak)*2;const A=Math.min(cam.aspect,opp>.3?.6:1.1),x=ox*h*A*(1+.4*Math.min(1,Math.max(0,cam.aspect-1.05)*2.5))-sx;s.position.set(mål.x-Math.sin(a)*bak+Math.cos(a)*x,mål.y+h*opp,mål.z-Math.cos(a)*bak-Math.sin(a)*x);s.scale.setScalar(h*A*bredde);s.rotation.set(0,a,0)}}
  tenn(){this.u.pa.value=0}
  blink(k=1){this.u.puls.value=.9*k;this.u.bolgeR.value.set(1.6*k,0,0,.2)}
}
