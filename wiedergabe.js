/* ---------- Wiedergabe einer Übung ---------- */
// Liest die Aufzeichnung einmal (protokoll.js) und zeigt jeden Zeitpunkt so wie auf der Übungsseite
const WG_TEMPI=[1,2,5,10,30],WG_ART={la:['L','Lage'],pa:['S','Sichtung'],tr:['T','Transport']};
function wiedergabe(gid){const A=$('#app');A.className='play wg-seite';
 let doc=null,staende=[],ev=[],log=[],zeilen=[],marken=[],S=null,K='',t=0,T0=0,T1=0,spielt=false,tempo=1,zuletzt=0,raf=0,zu=false,mapped='',gv,sigs={},licht='',akt=-1,fest=-1,breit=0,legtAn=false,ro=null;
 A.innerHTML=`<div class="top pan"><button data-a="zurueck">Zurück</button><div class="grow"><div class="nm" id="gn">Wird geladen …</div><div class="mute" id="gw">Wiedergabe</div></div>${viewSeg}<span class="clock wg-uhr" id="ck" role="timer" aria-label="Übungszeit">00:00</span></div>
 <div class="stage">${camBar}<div class="src" hidden></div><div class="wg-info pan" role="status"><p>Die Aufzeichnung wird geladen …</p></div></div>
 <div class="dock pan wg-dock" hidden><div class="wg-zeit"><div class="wg-marken" id="wm" role="group" aria-label="Wichtige Ereignisse"></div><input type="range" id="wr" class="wg-regler" step="100" aria-label="Zeitpunkt in der Übung"><div class="wg-skala mute"><span id="w0"></span><span class="wg-leg">${Object.entries(WG_ART).map(([k,[z,n]])=>`<span><i class="wg-${k}">${z}</i>${n}</span>`).join('')}</span><span id="w1"></span></div></div>
 <div class="wg-knoepfe"><div class="wg-lauf"><button data-a="m30" aria-label="30 Sekunden zurück">−30 s</button><button class="go" data-a="play" id="wp">Abspielen</button><button data-a="p30" aria-label="30 Sekunden vor">+30 s</button></div><div class="wg-tempo" role="group" aria-label="Tempo der Wiedergabe">${WG_TEMPI.map(v=>`<button data-v="${v}" aria-pressed="${v===1}">${v}×</button>`).join('')}</div><button class="main wg-neu" data-a="neu">Ab hier neu weiterspielen</button></div></div>
 <aside class="side pan wg-seitl" hidden><h2>Verlauf</h2><ol class="wg-liste" id="wl"></ol></aside>`;
 const da=()=>S.lagen.filter(l=>l.st==='da'),objekte=()=>[...(S.g.map||[]),...da().flatMap(l=>(l.els||[]).filter(e=>e.k!=='person'&&e.k!=='wagen'))],hier=()=>S.cars.filter(c=>c.st==='on'||c.st==='go'&&num(c.eta)<=t),liegt=()=>S.pats.filter(p=>p.st==='on').map(p=>patOrt(p,t));
 function show(){const g=S.g,v=viewOf(g,gv),q=srcOf(g,v);paint({...g,map:objekte()},v);setView(g,v);$('.src').hidden=!q;$('.src').textContent=q}
 const site=()=>{if(!S||!ORT(S.g.geo))return World.nav('home');const l=[...hier(),...liegt(),...S.zones,...objekte()].filter(p=>p.x!=null);World.focus(l.length?l:[S.g.spawn||{x:W/2,y:H/2}],4200)};
 // Zahl der Einträge bis zur Zeit x, die Liste ist sortiert
 const bis=(l,x,f)=>{let a=0,b=l.length;while(a<b){const m=a+b>>1;f(l[m])<=x?a=m+1:b=m}return a};
 // Stand nur neu berechnen, wenn ein Ereignis oder Zwischenstand dazukommt oder wegfällt. Karte und Figuren nur bei Änderung anfassen
 function bild(weich){if(zu||!S&&!staende.length)return;const k=bis(staende,t,s=>s.a)+'/'+bis(ev,t,e=>e.a),neu=k!==K,J=JSON.stringify;
  if(neu){K=k;S=standBei(staende,ev,t);const g=S.g,m=J([objekte(),g.bg,g.mw,g.geo]);if(m!==mapped){mapped=m;gv??=g.view;show()}
   if((g.light||'tag')!==licht){licht=g.light||'tag';World.light(licht)}const w=J(wxOf(g.wetter));if(w!==sigs.wx){sigs.wx=w;setWx(g.wetter)}
   $('#gw').textContent=['Wiedergabe',g.word,g.manv,wxKurz(g.wetter)].filter(Boolean).join(' · ')}
  const on=hier(),pon=liegt(),s=J([on.map(c=>[c.id,c.type,c.x,c.y,c.r,c.label,c.fa,c.pf,c.gr,c.hu]),pon.map(p=>[p.id,p.x,p.y,p.kat,p.s,p.au,p.ha])]);
  if(s!==sigs.cars){sigs.cars=s;World.cars([...on,...pon.map(p=>({id:p.id,type:'pat',label:'P'+num(p.no),x:p.x,y:p.y,r:(p.no*47)%180-90,kat:num(p.kat),s:num(p.s),au:lookVon(p),ha:haltVon(p)}))],!!weich)}
  if(neu||s!==sigs.zonen){sigs.zonen=s;World.zones(zoneView(S.zones.map(z=>{const drin=z.z==='abs'?imAbschnitt:inZ,a=pon.filter(p=>drin(z,p)).length,i=on.filter(c=>drin(z,c)),b=fzg(i),q=i.reduce((n,c)=>n+PERS(c.type),0);return{...z,note:(a?` · ${a} Pat.`:'')+(b?` · ${b} Fzg.`:'')+(q?` · ${q} Pers.`:'')}})))}
  abJetzt();anzeige()}
 const uhr=x=>mmss(Math.max(0,x-999));
 function anzeige(){const r=$('#wr');$('#ck').textContent=uhr(t);r.value=t;r.style.setProperty('--f',T1>T0?(t-T0)/(T1-T0):0);r.setAttribute('aria-valuetext',uhr(t));
  const i=fest>=0?fest:bis(zeilen,t,z=>z.at)-1;if(i===akt)return;const L=$('#wl'),li=L.children;
  for(let n=Math.max(0,Math.min(i,akt));n<=Math.max(i,akt)&&n<li.length;n++)li[n].classList.toggle('wg-spaeter',n>i);
  li[akt]?.firstChild.removeAttribute('aria-current');akt=i;const e=li[i];e?.firstChild.setAttribute('aria-current','true');L.scrollTop=e?e.offsetTop-L.clientHeight/2+e.offsetHeight/2:0}
 const plane=()=>{raf||=requestAnimationFrame(()=>{raf=0;bild()})};
 const laufen=an=>{spielt=an;zuletzt=performance.now();clearInterval(tick);tick=null;$('#wp').textContent=an?'Pause':'Abspielen';if(an)tick=setInterval(()=>{const j=performance.now();t=Math.min(T1,t+(j-zuletzt)*tempo);zuletzt=j;fest=-1;bild(true);if(t>=T1)laufen(false)},100)};
 const spiele=()=>{if(!spielt&&t>=T1){t=T0;fest=-1;bild()}laufen(!spielt)},zurZeit=(x,i=-1)=>{t=clamp(x,T0,T1);fest=i;zuletzt=performance.now();bild()};
 // Marken, die sich überdecken würden, teilen sich einen Knopf. Jedes Antippen geht zur nächsten darin
 let gruppen=[];
 function markiere(){const M=$('#wm'),w=M.clientWidth;if(!w||w===breit)return;breit=w;gruppen=[];
  for(const m of marken){const x=clamp(14+(T1>T0?(m.at-T0)/(T1-T0):0)*(w-28),22,w-22),g=gruppen[gruppen.length-1];g&&x-g.x<44?g.l.push(m):gruppen.push({x,l:[m]})}
  M.innerHTML=gruppen.map((g,i)=>{const arten=[...new Set(g.l.map(m=>m.k))],txt=g.l.length>1?`${g.l.length} Ereignisse ab ${uhr(g.l[0].at)}: ${arten.map(k=>WG_ART[k][1]).join(', ')}`:`${g.l[0].n} bei ${uhr(g.l[0].at)}`;return`<button class="wg-marke" data-c="${i}" style="left:${g.x}px" title="${esc(txt)}" aria-label="${esc(txt)}"><i class="wg-${arten.length>1?'mix':arten[0]}">${g.l.length>1?g.l.length:WG_ART[arten[0]][0]}</i></button>`}).join('')}
 const info=(html)=>{const e=$('.wg-info');e.hidden=!html;e.innerHTML=html||''};
 async function laden(){info('<p>Die Aufzeichnung wird geladen …</p>');
  try{const d=await db.doc('games/'+gid).get();if(zu)return;if(!d.exists){$('#gn').textContent='Übung nicht gefunden';return info('<p>Diese Übung gibt es nicht mehr.</p><button data-a="home">Zur Startseite</button>')}
   doc=clone(d.data());$('#gn').textContent=doc.name;
   const[E,Z,L,M,G]=await Promise.all(['ev','zs','log','msgs','lagen'].map(async n=>(await db.collection(`games/${gid}/${n}`).get()).docs.map(d=>({...d.data(),id:d.id}))));if(zu)return;
   staende=staendeLesen(Z);ev=ereignisseLesen(E);log=L;
   if(!staende.length)return info('<h2>Keine Aufzeichnung</h2><p>Für diese Übung wurde noch nichts aufgezeichnet. Übungen aus früheren Versionen der App haben keine Wiedergabe. Die Auswertung zeigt dir trotzdem den Verlauf.</p><button class="main" data-a="zurueck">Zur Auswertung</button>');
   // Das Ende ist der letzte Eintrag. Eine vergessene laufende Uhr verlängert die Wiedergabe nicht
   T0=staende[0].a;T1=[...staende,...ev].reduce((a,e)=>Math.max(a,e.a),T0);T1=[...L,...M].reduce((a,e)=>Math.max(a,num(e.at)),T1);t=T0;
   const wer={a:'Ausbilder',t:'Teilnehmer'},lg=G.filter(l=>l.st==='da');
   zeilen=[...L.filter(l=>l.t).map(l=>({at:num(l.at),ts:num(l.ts),k:l.k,w:l.k==='no'?'Notiz':l.k==='ab'||l.k==='la'||/eingetroffen|am Ziel|angekommen:/.test(l.t)?'':wer[l.w]+(l.vn?' '+l.vn:''),t:l.t})),...M.map(m=>({at:num(m.at),ts:num(m.ts),k:m.from==='l'?'la':'fu',w:m.from==='l'?'Eingespielt':m.from==='a'?'Leitstelle':'Teilnehmer'+(m.vn?' '+m.vn:''),t:m.t})),...lg.filter(l=>!l.t&&!l.txt).map(l=>({at:num(l.at),ts:0,k:'la',w:'',t:'Lage eingespielt.'}))].sort((a,b)=>a.at-b.at||a.ts-b.ts);
   const nr=p=>{const q=standBei(staende,ev,T1).pats.find(x=>x.id===p);return q?' von Patient '+num(q.no):''};
   marken=[...lg.map(l=>({at:num(l.at),k:'la',n:l.t?`Lage „${l.t}“`:'Lage'})),...L.filter(l=>l.k==='pa'&&l.p).map(l=>({at:num(l.at),k:'pa',n:'Sichtung'+nr(l.p)})),...L.filter(l=>l.k==='tr').map(l=>({at:num(l.at),k:'tr',n:'Transport'+nr(l.p)}))].filter(m=>m.at>=T0&&m.at<=T1).sort((a,b)=>a.at-b.at);
   $('#wl').innerHTML=zeilen.map((z,i)=>`<li class="wg-spaeter"><button class="wg-z g-${esc(z.k)}" data-i="${i}"><time>${uhr(z.at)}</time><span>${z.w?`<small>${esc(z.w)}</small>`:''}${esc(z.t)}</span></button></li>`).join('')||'<li class="mute">Kein Protokoll und kein Funkverkehr.</li>';
   const r=$('#wr');r.min=T0;r.max=T1;$('#w0').textContent=uhr(T0);$('#w1').textContent=uhr(T1);info('');$('.wg-dock').hidden=$('.wg-seitl').hidden=false;
   bild();site();ro=new ResizeObserver(markiere);ro.observe($('#wm'));markiere()
  }catch(e){console.warn(e);if(!zu)info('<h2>Nicht geladen</h2><p>Die Aufzeichnung konnte nicht geladen werden. Bitte prüfe die Verbindung.</p><div class="row"><button class="main" data-a="nochmal">Noch einmal versuchen</button><button data-a="zurueck">Zur Auswertung</button></div>')}}
 // Kopie ab dem gezeigten Zeitpunkt. Das Original bleibt unverändert
 async function weiter(b){if(legtAn||!S)return;laufen(false);bild();legtAn=true;b.disabled=true;b.textContent='Wird angelegt …';
  const s=standBei(staende,ev,t),g=doc.region?{...s.g,region:{...doc.region,...s.g.region}}:s.g;let n=null;
  try{n=await uebungAus({...s,g:{...g,ziele:doc.ziele||[]}},log,{name:`${doc.name} (ab ${uhr(t)})`,von:gid})}catch(e){console.warn(e)}
  legtAn=false;if(zu)return;if(n)return go('ausbilder-'+n);b.disabled=false;b.textContent='Ab hier neu weiterspielen';toast('Die neue Übung konnte nicht angelegt werden.')}
 World.open($('.stage'),{shift});leiste();World.map([]);World.light('tag');setWx();
 abSchau(()=>S?abBild(abQuellen(S.g,S.lagen),abVerlauf(S.g),t,'ab'):[]);
 A.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.a==='zurueck')go('auswertung-'+gid);else if(d.a==='home')go('');else if(d.a==='nochmal')laden();else if(d.cam==='site')site();else if(d.cam)World.nav(d.cam);else if(d.view){if(S){gv=d.view;show()}}
  else if(d.a==='play')spiele();else if(d.a==='m30')zurZeit(t-30000);else if(d.a==='p30')zurZeit(t+30000);else if(d.a==='neu')weiter(b);
  else if(d.v){tempo=+d.v;$$('[data-v]').forEach(x=>x.setAttribute('aria-pressed',x===b))}
  // Ein paar Zehntel Spielraum, damit die Änderung zum Eintrag schon zu sehen ist
  else if(d.i)zurZeit(zeilen[+d.i].at+200,+d.i);
  else if(d.c){const g=gruppen[+d.c],m=g.l.find(m=>m.at+200>t+1)||g.l[0];zurZeit(m.at+200)}};
 A.oninput=e=>{if(e.target.id!=='wr')return;t=+e.target.value;fest=-1;zuletzt=performance.now();anzeige();plane()};
 onkeydown=e=>{if(!S||e.altKey||e.ctrlKey||e.metaKey||/TEXTAREA|SELECT/.test(e.target.tagName))return;
  // Wer mit der Tastatur auf einem Knopf steht, löst mit der Leertaste diesen Knopf aus
  if(e.key===' '){if(e.target.closest?.('button')?.matches(':focus-visible'))return;e.preventDefault();if(!e.repeat)spiele()}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();zurZeit(t+(e.key==='ArrowLeft'?-30000:30000))}
  else if(KEYS[e.key]&&!e.key.startsWith('Arrow'))World.nav(KEYS[e.key])};
 leave=()=>{zu=true;cancelAnimationFrame(raf);ro?.disconnect()};
 laden()}
