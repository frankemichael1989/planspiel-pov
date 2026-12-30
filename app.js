function route(){if(!db)return;subs.forEach(u=>u());subs=[];clearInterval(tick);leave?.();leave=null;onkeydown=null;const a=$('#app');a.onclick=a.oninput=a.onsubmit=a.onchange=null;scrollTo(0,0);
 const m=location.hash.slice(1).match(/^(szenario|ausbilder|teilnehmer|region|auswertung|wiedergabe|beamer)-([a-z0-9]+)$/);if(!m)home();else if(m[1]==='szenario')editor(m[2]);else if(m[1]==='region')region(m[2]);else if(m[1]==='auswertung')auswertung(m[2]);else if(m[1]==='wiedergabe')wiedergabe(m[2]);else if(m[1]==='beamer')beamer(m[2]);else game(m[2],m[1]==='ausbilder')}
addEventListener('hashchange',route);
// Mausrad blättert Reiter und Karten seitlich
addEventListener('wheel',e=>{const r=e.target.closest?.('.reiter,.cards');if(r&&!e.shiftKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)&&r.scrollWidth>r.clientWidth){r.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
(async()=>{const say=t=>{$('#boot p').textContent=t};
 try{const c=document.createElement('canvas');if(!c.getContext('webgl2')&&!c.getContext('webgl'))throw 0}catch{return say('Dieser Browser kann keine 3D-Grafik anzeigen. Bitte aktiviere die Hardwarebeschleunigung oder nutze einen aktuellen Browser wie Chrome, Edge oder Safari.')}
 const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):null;
 [db,assets,downloads]=await Promise.all([use('db'),...['assets','downloads'].map(n=>Promise.race([Promise.resolve(use(n)),new Promise(r=>setTimeout(()=>r(null),6000))])),Promise.race([Promise.all(['600 30px Barlow','700 30px Barlow','600 20px "Saira Semi Condensed"'].map(f=>document.fonts.load(f))).catch(()=>{}),new Promise(r=>setTimeout(r,2500))])]);
 if(db){await Promise.race([uhrStellen(),new Promise(r=>setTimeout(r,3000))]);route()}else say('Die gespeicherten Übungen sind hier nicht erreichbar. Bitte öffne die Seite in Edge oder Chrome neu.')})();
