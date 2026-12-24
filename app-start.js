// Gjør nettsiden til en app: virker uten nett, og viser hvordan du legger den på startsiden.
(()=>{
  const app=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches,iphone=/iPhone|iPad|iPod/.test(navigator.userAgent);
  // ny versjon tas i bruk med en gang den er lastet ned, men aldri midt i en økt
  if('serviceWorker'in navigator&&navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{const bytt=()=>{if(!/^#(okt|d-|plan-)/.test(location.hash)){removeEventListener('hashchange',bytt);location.reload()}};addEventListener('hashchange',bytt);bytt()},{once:true});
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(e=>console.warn(e));
  if(app)navigator.storage?.persist?.().catch(()=>{});
  document.addEventListener('gesturestart',e=>e.preventDefault());
  // appen på startsiden har sin egen lagring, så den må legges til før du begynner å logge
  if(iphone&&!app&&!sessionStorage.inst){const d=document.createElement('div');d.id='inst';d.setAttribute('role','dialog');d.setAttribute('aria-label','Legg til på Hjem-skjerm');
    d.innerHTML='<img src="ikon/muskelatlas-b-180.png" alt=""><h1>Legg Muskelatlas på startsiden</h1><p>Da åpnes den i fullskjerm og virker uten nett.</p><ol><li>Åpne denne siden i Safari og trykk på Del-knappen.</li><li>Velg «Legg til på Hjem-skjerm», og trykk «Legg til».</li><li>Åpne Muskelatlas fra ikonet før du logger den første økta.</li></ol><button type="button">Bare se på den her</button>';
    d.querySelector('button').onclick=()=>{sessionStorage.inst=1;d.remove()};document.body.append(d)}
})();
