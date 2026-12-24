// Tegner det du skal løfte: stanga med riktige skiver, manualen eller vektmagasinet.
const el=(n,k,t)=>{const x=document.createElement(n);if(k)x.className=k;if(t!=null)x.textContent=t;return x},nf=x=>x.toLocaleString('nb-NO',{maximumFractionDigits:2});
const SKIVER=[25,20,15,10,5,2.5,1.25],HØY={25:100,20:100,15:88,10:74,5:56,2.5:44,1.25:34};
/* Hva slags vekt øvelsen bruker, hvor mye stanga veier og hvor store hopp det er vanlig å ta. Stangvekter er de vanligste, men varierer mellom sentre. */
export function utstyr(o){const h=n=>o.ting.find(t=>t[0]===n);let t;
  if(t=h('stang'))return t[1]?{t:'stang',bar:10,n:'Kort stang',st:2.5}:{t:'stang',bar:20,n:'Stang',st:2.5};
  if(h('smith'))return{t:'stang',bar:20,n:'Smith-stang',st:2.5};if(h('stangled')||h('hex'))return{t:'stang',bar:20,n:'Stang',st:2.5};if(h('ez'))return{t:'stang',bar:10,n:'EZ-stang',st:2.5};if(h('tstang'))return{t:'stang',bar:0,ett:1,n:'Skiver',st:2.5};
  if(h('hantel')||h('kettle')||h('hantelto')||h('hammer')||h('skivehand'))return{t:'hantel',n:h('kettle')&&'kettlebellen'||h('skivehand')&&'skiva',st:0,to:(h('hantel')||h('hammer'))&&!(h('hantel')||[])[1]};
  if(['kabel','kabelstang','kabeltau','kabelfot','arm','svingarm','albueputer','fotplate','slede','plate','rull','pute'].some(h))return{t:'magasin',st:2.5};
  return{t:'kropp',st:2.5}}
export const hopp=(u,kg,ned)=>u.st||((ned?kg-.01:kg)>=10?2:1);
export function skiver(u,kg){let r=(kg-u.bar)/(u.ett?1:2);const l=[];for(const s of SKIVER)while(r>=s-1e-6&&l.length<9){l.push(s);r-=s}return{l,rest:Math.round(r*100)/100}}
/* gir et element med en sett(kg)-funksjon. Bare skivene som er nye, sklir inn på stanga. */
export function last(u){const b=el('div','last '+u.t),tx=el('p','ltx');let før=[];b.setAttribute('aria-hidden','true');
  if(u.t==='kropp'){b.sett=()=>{};b.hidden=true;return{b,tx}}
  if(u.t==='stang'){const v=el('div','sv'),h=el('div','sh');b.append(el('i','skaft'),v,h);
    b.sett=kg=>{const{l,rest}=skiver(u,kg||0);let lik=0;while(lik<l.length&&l[lik]===før[lik])lik++;const liten=l.length>6;
      for(const s of u.ett?[h]:[v,h]){while(s.children.length>lik)s.lastChild.remove();for(let i=lik;i<l.length;i++){const p=el('i','sk',l[i]>=10&&!liten?nf(l[i]):null);p.dataset.k=l[i];p.style.cssText=`height:${HØY[l[i]]}%;animation-delay:${(i-lik)*60}ms`;s.append(p)}s.classList.toggle('tett',liten)}før=l;
      tx.textContent=u.ett?`Skiver: ${l.length?l.map(nf).join(' + '):'ingen'}`:kg<u.bar?`${u.n} veier vanligvis ${u.bar} kg`:l.length?`${u.n} ${u.bar} kg, og ${l.map(nf).join(' + ')} på hver side${rest?' (mangler '+nf(rest*2)+')':''}`:`Bare ${u.n==='Smith-stang'?'Smith-stanga':u.n==='EZ-stang'?'EZ-stanga':'stanga'}, ${u.bar} kg`}}
  else if(u.t==='hantel'){const a=el('i','hv'),c=el('i','hv'),n=el('b');b.append(a,el('i','hs'),c);b.sett=kg=>{const q=Math.min(1,Math.sqrt((kg||0)/50));for(const x of[a,c]){x.style.setProperty('--q',q)}tx.textContent=u.to?'Vekta på én manual':'Vekta på '+(u.n||'manualen')}}
  else{const N=20,r=[...Array(N)].map(()=>el('i'));b.append(...r);b.sett=kg=>{const n=Math.max(1,Math.min(N,Math.round((kg||0)/5)));r.forEach((x,i)=>{x.className=i<n?i===n-1?'p pinne':'p':'';x.style.transitionDelay=i*8+'ms'});tx.textContent='Vekta du stiller inn på maskinen'}}
  return{b,tx}}
