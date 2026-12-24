// Tren sammen: figuren gjør settet med deg, teller, og settet kan logges etterpå.
import*as F from'./form.js';import*as T from'./trening.js';import{emblem,tekst}from'./rang.js';import MU from'./muskler.js';
const $=i=>document.getElementById(i),SUM=5.2,les=(n,s)=>{try{return JSON.parse(localStorage.getItem(n))??s}catch{return s}},skriv=(n,v)=>{try{localStorage.setItem(n,JSON.stringify(v))}catch{}};
const FASE={Jobb:'Løft','Hold':'Hold',Brems:'Brems',Strekk:'Strekk'};
export class Demo{
  constructor(){this.paa=false;this.lyd=les('ma-lyd',true);this.maal={}}
  start(o){this.o=o;this.paa=true;const tid=/sek\.?( per (side|bein))?$/.test(o.reps)&&!/× \d+ sek/.test(o.reps),steg=/steg/.test(o.reps),tall=o.reps.split(' × ')[1].match(/\d+/g).map(Number);
    this.tid=tid;this.holdSek=o.hold&&!tid?+(o.reps.match(/(\d+) sek/)||[0,5])[1]:0;this.enhet=tid?'sekunder':steg?'steg':'repetisjoner';this.per=(o.reps.match(/per (side|arm|bein)/)||[])[1];this.maks=tid?120:50;
    this.mål_=this.maal[o.id]??tall[0];this.sett=0;$('dnavn').textContent=o.navn;$('demo').hidden=false;document.body.classList.add('demo');this.lydknapp();this.klar();
    navigator.wakeLock?.request('screen').then(l=>{this.lås=l;if(!this.paa)l.release()}).catch(()=>{})}
  stopp(){if(!this.paa)return;this.paa=false;$('demo').hidden=true;document.body.classList.remove('demo');this.lås?.release?.().catch?.(()=>{});this.lås=null;try{speechSynthesis.cancel()}catch{}}
  side(n){for(const x of['klar','gaa','ferdig','hvil'])$('d-'+x).hidden=x!==n;this.fase=n;document.body.dataset.demo=n}
  /* --- før settet --- */
  klar(){this.side('klar');this.n=0;this.rort=false;this.ned=0;this.tegnMål();$('dsett').textContent=this.sett?`Sett ${this.sett+1}`:'Anbefalt '+this.o.reps;$('dhint').textContent=this.o.steg[0]}
  tegnMål(){F.stort(String(this.mål_),'rep');$('dmaal').textContent=this.mål_;$('denhet').textContent=this.enhet+(this.per?' per '+this.per:'')}
  juster(d){this.mål_=Math.max(1,Math.min(this.maks,this.mål_+d*(this.tid?5:1)));this.maal[this.o.id]=this.mål_;this.tegnMål()}
  kjør(){this.lydpå();this.n=0;this.rort=false;this.brukt=0;this.ned=3.001;this.pause=false;this.side('gaa');this.pauseknapp();$('dfase').textContent='Gjør deg klar';this.sf='';$('dfase').style.fontVariationSettings='"wdth" 78';this.w=0;$('dhint').textContent=this.o.steg[1]||this.o.steg[0];
    $('dstrek').replaceChildren(...Array.from({length:this.tid?20:this.mål_},()=>document.createElement('i')))}
  /* --- kalles hvert bilde, gir tida i bevegelsen tilbake --- */
  steg(dt,t){
    if(this.fase==='hvil'){const s=T.hvilIgjen();if(s!==this.sh){this.sh=s;if(s>0)F.stort(String(s),'rep');else this.nesteKlar()}}
    if(this.fase!=='gaa')return this.fase==='klar'?(t+dt*.8)%SUM:0;
    if(this.pause)return t;
    if(this.ned>0){const før=Math.ceil(this.ned);this.ned-=dt;const n=Math.ceil(this.ned);if(før!==n||før===4||this.sn!==n){this.sn=n;if(n>0){F.stort(String(n),'rep');this.pip(440,.09)}else{this.sn=null;this.teller();this.pip(880,.22)}}return 0}
    if(this.tid){this.brukt+=dt;const n=Math.min(this.mål_,this.brukt|0);if(n!==this.n){this.n=n;this.teller();const r=this.mål_-n;if(r===10)this.si('Ti igjen');else if(r<=3&&r>0)this.pip(440,.08)}if(n>=this.mål_)this.ferdig();return(t+dt)%SUM}
    if(this.holdSek){const L=this.holdSek+2;this.brukt+=dt;if(this.brukt>=L){this.brukt=0;this.ny()}this.q=this.brukt/L;return Math.min(this.brukt/(this.holdSek+.0),1)*SUM*.999}
    const ny=t+dt;if(t<1.6&&ny>=1.6)this.pip(660,.05);if(ny>=SUM){this.ny();return this.fase==='gaa'?ny-SUM:0}return ny}
  ny(){this.n++;navigator.vibrate?.(14);if(this.n>=this.mål_)return this.ferdig();this.teller();const igjen=this.mål_-this.n;this.si(igjen===1?'Siste':String(this.n+1));const s=this.o.steg;$('dhint').textContent=igjen===1?'Siste. Hold formen helt ned.':this.n===2?'Unngå: '+this.o.feil:s[this.n%s.length]}
  teller(){F.stort(String(this.tid?this.mål_-this.n:this.n+1),'rep',this.tid?'':'av '+this.mål_);const b=$('dstrek').children,på=this.tid?this.n/this.mål_*b.length:this.n;for(let i=0;i<b.length;i++)b[i].className=i<på?'p':i===på&&!this.tid?'n':'';const s=$('stort');s.classList.remove('slag');void s.offsetWidth;s.classList.add('slag')}
  vis(q,navn){if(this.fase!=='gaa'||this.ned>0)return;const hold=this.holdSek&&this.q!=null,tx=hold?(this.q*(this.holdSek+2)<this.holdSek?'Hold':'Slipp'):this.tid?(this.o.hold?'Hold':'Rolig'):this.o.jevn?'Rolig':FASE[navn]||navn;
    if(this.sf!==tx){this.sf=tx;$('dfase').textContent=tx}const w=Math.round(78+(navn==='Brems'?1-q:q)*44);if(w!==this.w){this.w=w;$('dfase').style.fontVariationSettings=`"wdth" ${hold||this.tid?110:w}`}}
  pauseknapp(){$('dpause').textContent=this.pause?'Fortsett':'Pause'}
  /* --- etter settet --- */
  ferdig(){const n=this.tid?this.n:this.n;if(!n)return this.klar();this.side('ferdig');this.sett++;this.pip(660,.12);setTimeout(()=>this.pip(990,.3),130);this.si('Bra jobbet');navigator.vibrate?.([30,40,60]);F.stort(String(n),'rep');$('dres').textContent=`${n} ${n===1?({repetisjoner:'repetisjon',sekunder:'sekund'})[this.enhet]||this.enhet:this.enhet}`;const i=$('dkg');i.value='';i.placeholder=T.sisteKg(this.o.id)||'0';this.gjort=n;$('dkgr').hidden=this.tid&&!T.sisteKg(this.o.id)}
  logg(){const i=$('dkg'),x=parseFloat((i.value||i.placeholder).replace(',','.')),kg=isFinite(x)&&x>0&&x<=999?Math.round(x*100)/100:null;i.blur();const opp=T.loggSett(this.o.id,this.gjort,kg);this.sh=null;this.side('hvil');$('dhvil').textContent=`Settet er lagret i økten. Neste er sett ${this.sett+1}.`;const r=$('drang');r.hidden=!opp.length;if(opp.length){r.replaceChildren(emblem(opp[0].x,'snurr'),`${MU[opp[0].m].n} er nå ${tekst(opp[0].x)}`);navigator.vibrate?.([30,40,30,40,80]);this.pip(990,.25);setTimeout(()=>this.pip(1320,.4),140)}}
  nesteKlar(){this.pip(880,.3);this.klar()}
  /* --- lyd --- */
  lydknapp(){$('dlyd').setAttribute('aria-pressed',this.lyd);$('dlyd').setAttribute('aria-label',this.lyd?'Slå av lyd':'Slå på lyd')}
  byttLyd(){this.lyd=!this.lyd;skriv('ma-lyd',this.lyd);this.lydknapp();if(this.lyd){this.lydpå();this.pip(660,.1)}else try{speechSynthesis.cancel()}catch{}}
  lydpå(){if(!this.lyd)return;try{this.ac??=new(window.AudioContext||window.webkitAudioContext)();this.ac.resume();this.stemme=speechSynthesis.getVoices().find(v=>/^(nb|no)/i.test(v.lang));if(this.stemme){const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}}catch{}}
  pip(f,s){if(!this.lyd||!this.ac)return;const a=this.ac,o=a.createOscillator(),g=a.createGain(),n=a.currentTime;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.16,n+.01);g.gain.exponentialRampToValueAtTime(.0005,n+s+.08);o.connect(g).connect(a.destination);o.start(n);o.stop(n+s+.1)}
  si(t){if(!this.lyd||!this.stemme)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=this.stemme;u.lang=this.stemme.lang;u.rate=1.1;speechSynthesis.speak(u)}catch{}}
}
