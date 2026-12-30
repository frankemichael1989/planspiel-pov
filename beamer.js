/* ---------- Beamer: die Lage für den Lehrsaal, nur lesend ---------- */
// Ein großes Feld in 3D (World), die übrigen als Aufsicht. Gezeigt wird nur, was die Teilnehmer sehen: Sichtung statt Zustand, nur eingespielte Lagen
const BM_SK=['#6b7278','#c8141d','#8a6700','#24733a','#1c59b0','#1c1e20','#62676b'];
const BM_ORG={r:'#b5121b',w:'#a3151d',k:'#7d1a4a',d:'#0f6d80',m:'#0f6d80',p:'#14509f',q:'#14509f',t:'#1d3f91',h:'#a3151d',i:'#a3151d',z:'#454c53',s:'#2b2f33',o:'#8a4300',g:'#6b5600',b:'#414a33',n:'#454c53'};
const BM_FARBEN=['#e5383b','#2f7de0','#2b9348','#f4a100','#9d4edd','#00a6a6'];
function beamer(gid){const A=$('#app');A.className='bm-seite';
 let g=null,cars=[],pats=[],zones=[],lagen=[],leute=[],zu=false,gv,mapped='',licht='',wetterSig='',sigs={},bekannt=null,banner=[],bannerUhr=0,ruhe=0,takt=0,voll=null,vf=false,maus=null,haupt=null,optSig='',weg=false;
 const SP='planspiel-beamer';let cfg={n:0,gross:0,inh:{}};try{const c=JSON.parse(localStorage.getItem(SP+':'+gid));if(c&&typeof c==='object')cfg={n:clamp(num(c.n)|0,0,6),gross:clamp(num(c.gross)|0,0,5),inh:c.inh&&typeof c.inh==='object'?c.inh:{}}}catch{}
 const merken=()=>{try{localStorage.setItem(SP+':'+gid,JSON.stringify(cfg))}catch{}};
 A.innerHTML=`<header class="bm-kopf"><div class="bm-nm" id="gn">Wird geladen …</div><span class="bm-status" id="bs" hidden></span><span class="bm-wx" id="bw"></span><span class="clock bm-uhr" id="ck" role="timer" aria-label="Übungszeit">00:00</span></header>
 <main class="bm-felder"><div class="bm-welt"></div>${[0,1,2,3,4,5].map(i=>`<section class="bm-feld" data-f="${i}" hidden><canvas width="2" height="2" aria-hidden="true"></canvas><div class="bm-titel"><i></i><b></b><span></span></div><div class="bm-wahl bm-bed"><select aria-label="Inhalt von Feld ${i+1}"></select><button data-a="gross">In 3D zeigen</button><button data-a="voll">Vollbild</button></div></section>`).join('')}<div class="src bm-quelle" hidden></div></main>
 <div class="bm-banner" role="status" hidden></div>
 <nav class="bm-leiste bm-bed" aria-label="Anzeige"><button data-a="zurueck">Zurück</button><span>Felder</span><div class="bm-zahl" role="group" aria-label="Zahl der Felder">${[1,2,3,4,5,6].map(n=>`<button data-n="${n}" aria-pressed="false">${n}</button>`).join('')}</div>${sichtKnopf('zwei','2D-Draufsicht')}${sichtKnopf('tz','Taktische Zeichen: aus')}<button data-a="vf">Bildschirm füllen (F)</button></nav>`;
 const felder=[...A.querySelectorAll('.bm-feld')].map(el=>({el,cv:el.querySelector('canvas'),sel:el.querySelector('select'),titel:el.querySelector('.bm-titel'),sig:'',zeit:0,offen:false}));
 // Hilfen aus team.js, falls dort etwas fehlt, gilt die einfache Regel
 const abs=()=>typeof abschnitte==='function'?abschnitte(zones):zones.filter(z=>z.z==='abs');
 const drin=(a,o)=>typeof imAbschnitt==='function'?imAbschnitt(a,o):o.ab?o.ab===a.id:inZ(a,o);
 const rolle=p=>typeof sicht==='function'?sicht(p,zones):p.rolle==='al'?{alles:false,a:abs().find(a=>a.id===p.ab)||null}:{alles:true,a:null};
 const farbe=a=>{const F=typeof ABF!=='undefined'&&ABF.length?ABF:BM_FARBEN,f=F[Math.abs(num(a.f)|0)%F.length],c=Array.isArray(f)?f.find(x=>/^#/.test(x)):f?.c||f;return/^#[0-9a-f]{6}$/i.test(c)?c:BM_FARBEN[Math.abs(num(a.f)|0)%BM_FARBEN.length]};
 const zeit=()=>g?gameTime(g):0,hier=()=>{const t=zeit();return cars.filter(c=>c.st==='on'||c.st==='go'&&num(c.eta)<=t)},liegt=()=>pats.filter(p=>p.st==='on').map(p=>patOrt(p,zeit()));
 const da=()=>lagen.filter(l=>l.st==='da').sort((a,b)=>num(a.at)-num(b.at));
 // Patienten aus Szenario und Lagen stehen als eigene Dokumente bereit. Kartenelemente mit Personen oder Fahrzeugen nie zeigen
 const objekte=()=>[...(g?.map||[]),...da().flatMap(l=>l.els||[])].filter(e=>e&&e.k!=='person'&&e.k!=='wagen');
 const anzahl=()=>cfg.n||clamp(1+abs().length,1,6);
 const grossF=()=>cfg.gross<anzahl()?cfg.gross:0;
 const wunsch=i=>cfg.inh[i]||(i&&abs()[i-1]?'a:'+abs()[i-1].id:'g');
 // Was ein Feld zeigt: Titel, Abschnitt (Rahmen) und ob nur dessen Kräfte zu sehen sind
 const inhalt=i=>{const k=wunsch(i),a=k.startsWith('a:')&&abs().find(a=>a.id===k.slice(2));if(a)return{k,titel:a.n||'Abschnitt',zusatz:'',a,nur:false};
  const p=k.startsWith('p:')&&leute.find(p=>p.id===k.slice(2));if(p){const s=rolle(p),r=ROLLEN[p.rolle]||'Teilnehmer';return{k,titel:p.name||'Ohne Namen',zusatz:s.alles?r:`${r}, ${s.a?s.a.n:'noch ohne Abschnitt'}`,a:s.a||null,nur:!s.alles&&!!s.a}}
  return{k:'g',titel:'Gesamtlage',zusatz:'',a:null,nur:false}};
 const ids=x=>x.nur?new Set([...hier(),...liegt()].filter(o=>drin(x.a,o)).map(o=>o.id)):null;
 // Ausschnitt in Kartenkoordinaten
 const rahmen=x=>{const geo=ORT(g?.geo);let l=[];
  if(x.a){const a=x.a;l=[[a.x,a.y],[a.x+a.w,a.y+a.h]];for(const o of[...hier(),...liegt()])if(o.ab===a.id)l.push([o.x,o.y])}
  else{for(const o of[...hier(),...liegt()])l.push([o.x,o.y]);for(const z of zones)l.push([z.x,z.y],[num(z.x)+num(z.w),num(z.y)+num(z.h)]);for(const e of objekte())if(e.k==='fire'||e.k==='crash')l.push([e.x,e.y])
   if(!l.length){const s=g?.spawn;if(geo&&s)l=[[s.x,s.y]];else l=[[0,0],[W,H]]}}
  const X=l.map(p=>num(p[0])),Y=l.map(p=>num(p[1])),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),min=x.a?520:geo?1600:900,
   w=Math.max(min,(x1-x0)*1.16+90),h=Math.max(min*.62,(y1-y0)*1.16+90);return{x:(x0+x1-w)/2,y:(y0+y1-h)/2,w,h}};
 const plaetze=()=>{const on=hier(),pon=liegt(),A2=abs(),note=z=>{const a=pon.filter(p=>z.z==='abs'?drin(z,p):inZ(z,p)).length,i=on.filter(c=>z.z==='abs'?drin(z,c):inZ(z,c)),b=fzg(i);return(a?` · ${a} Pat.`:'')+(b?` · ${b} Fzg.`:'')};
  return[...A2.map(a=>({x:num(a.x),y:num(a.y),w:num(a.w),h:num(a.h),c:farbe(a),d:'#24282c',t:(a.n||'Abschnitt')+note(a),abs:1})),...zoneView(zones.filter(z=>z.z!=='abs').map(z=>({...z,note:note(z)})))]};
 // Beschriftungen der kleinen Felder werden selbst gezeichnet, damit sie bei jeder Größe lesbar sind
 function malen(f,k,a,x,klein){const{ppu}=a,cw=f.cv.width,d=f.dpr,hoch=f.cv.height/d,px=clamp(Math.round(hoch/24),14,20)*d,P=(X,Y)=>[(X-a.x)*ppu,(Y-a.y)*ppu],voll=[];
  const kopf=f.titel.getBoundingClientRect(),r=f.el.getBoundingClientRect();voll.push([0,0,(kopf.right-r.left)*d,(kopf.bottom-r.top)*d]);
  k.textBaseline='middle';const frei=b=>b[0]>=0&&b[1]>=0&&b[2]<=cw&&b[3]<=f.cv.height&&!voll.some(v=>b[0]<v[2]&&b[2]>v[0]&&b[1]<v[3]&&b[3]>v[1]);
  const schild=(t,col,stellen,muss)=>{k.font=`700 ${px}px "Barlow Semi Condensed",Barlow,Arial,sans-serif`;const w=k.measureText(t).width+px*.7,h=px*1.35;
   let b=stellen(w,h).map(([X,Y])=>[X,Y,X+w,Y+h]).find(frei);if(!b){if(!muss)return;const[X,Y]=stellen(w,h)[0],bx=clamp(X,0,Math.max(0,cw-w)),by=clamp(Y,0,f.cv.height-h);b=[bx,by,bx+w,by+h]}
   voll.push(b);k.fillStyle=col;k.beginPath();k.roundRect(b[0],b[1],w,h,5*d);k.fill();k.lineWidth=d;k.strokeStyle='#ffffffb0';k.stroke();k.fillStyle='#fff';k.fillText(t,b[0]+px*.35,b[1]+h/2+d)};
  const Z=plaetze();for(const z of Z){const[X,Y]=P(z.x,z.y),w=z.w*ppu,h=z.h*ppu;k.fillStyle=z.c+(z.abs?'1f':'38');k.fillRect(X,Y,w,h);k.lineWidth=(z.abs?3:2)*d;k.strokeStyle=z.c;k.strokeRect(X,Y,w,h)}
  abMalen(k,P,ppu,d);
  const sicht2=x.nur?ids(x):null,pon=liegt().filter(p=>!sicht2||sicht2.has(p.id)),on=hier().filter(c=>!sicht2||sicht2.has(c.id));
  const punkte=pon.map(p=>{const[X,Y]=P(p.x,p.y),s=num(p.s),rr=px*.42;k.beginPath();k.arc(X,Y,rr,0,7);k.fillStyle=BM_SK[s]||BM_SK[0];k.fill();k.lineWidth=2*d;k.strokeStyle='#fff';k.stroke();voll.push([X-rr,Y-rr,X+rr,Y+rr]);return{p,X,Y,s,rr}});
  for(const{p,X,Y,s,rr}of punkte)schild('P'+num(p.no),BM_SK[s]||BM_SK[0],(w,h)=>[[X+rr+2,Y-h/2],[X-rr-2-w,Y-h/2],[X-w/2,Y+rr+2],[X-w/2,Y-rr-2-h]]);
  for(const z of Z){const[X,Y]=P(z.x,z.y),H2=z.h*ppu,B2=z.w*ppu;schild(z.t,z.abs?'#24282ce6':z.d,(w,h)=>[[X+4*d,Y+4*d],[X+B2-w-4*d,Y+4*d],[X+4*d,Y+H2-h-4*d],[X,Y-h-2],[X,Y+H2+2]])}
  // Taktische Zeichen wie im großen Feld: über den Fahrzeugen oder an ihrer Stelle
  const G=Math.round(px*1.9),zeichen=(q,X,Y,l)=>{const z=World.zeichenBild(q,G);if(!z)return null;const n=G+2*z.rand,y=z.nur?Y:Y-l-G/2;k.drawImage(z.bild,X-n/2,y-n/2,n,n);voll.push([X-G/2,y-G/2,X+G/2,y+G/2]);return z};
  for(const e of objekte())if(e.k==='fire'||e.k==='crash'){const[X,Y]=P(e.x,e.y);zeichen(e,X,Y,e.k==='fire'?px*.4:0)}
  const lage=new Map(on.map(c=>{const[X,Y]=P(c.x,c.y),l=Math.max(klein,(CAR[c.type]?.l||5)*K*ppu)*.3;return[c,zeichen(c,X,Y,l*.6)]}));
  for(const c of on){if(!c.label||CAR[c.type]?.m.ol)continue;const[X,Y]=P(c.x,c.y),z=lage.get(c),l=z?.nur?G/2:Math.max(klein,(CAR[c.type]?.l||5)*K*ppu)*.3;schild(c.label,CAR[c.type]?.m.tag||BM_ORG[CAR[c.type]?.c]||BM_ORG.n,(w,h)=>[[X-w/2,Y-l-h],[X-w/2,Y+l],[X+l,Y-h/2],[X-l-w,Y-h/2],[X-w/2,Y-l-2*h],[X-w/2,Y+l+h]])}
 }
 function aufsicht(i){const f=felder[i],x=inhalt(i),r=f.el.getBoundingClientRect();if(r.width<40||r.height<40)return;const d=Math.min(devicePixelRatio||1,1.5),cw=Math.round(r.width*d),ch=Math.round(r.height*d),q=rahmen(x),jz=performance.now();
  const sichtbar=ids(x),klein=34*d,
   // Große Gebiete bauen sich erst nach und nach auf, deshalb dort auch ohne Änderung nachsehen
   nach=ORT(g.geo)?Math.floor(jz/(jz-f.neu<30000?3000:15000)):g.bg?Math.floor(jz/10000):0;
  const sig=JSON.stringify([World.ansicht,cw,ch,x.k,x.titel,x.zusatz,q,sigs.cars,sigs.zonen,sichtbar&&[...sichtbar],mapped,licht,wetterSig,World.fassung,nach]);
  // Höchstens 2 Bilder je Sekunde, auf schwachen Rechnern seltener: die Aufsichten sollen nur etwa ein Viertel der Zeit brauchen
  if(sig===f.sig||f.offen||jz-f.zeit<clamp(felder.reduce((s,q)=>s+(q.ms||0),0)*4,500,4000))return;f.offen=true;f.zeit=jz;
  const puffer=f.puffer||=document.createElement('canvas');puffer.width=cw;puffer.height=ch;
  World.aufsicht(puffer,{...q,nur:sichtbar,min:klein},(k,a)=>{f.offen=false;if(zu||!a)return;f.dpr=d;if(f.cv.width!==cw||f.cv.height!==ch){f.cv.width=cw;f.cv.height=ch}const z=f.cv.getContext('2d');z.drawImage(puffer,0,0);malen(f,z,a,x,klein);f.sig=sig;f.ms=a.ms;f.stand=(f.stand||0)+1;f.el.dataset.stand=f.stand;f.el.dataset.ms=a.ms.toFixed(1)})}
 // Kamera des großen Felds: nur neu ausrichten, wenn sich der Ausschnitt deutlich ändert
 function kamera(x){const q=rahmen(x),b=$('.bm-welt').getBoundingClientRect();if(!b.width)return;const alt=haupt,s=[x.k,Math.round(b.width),Math.round(b.height),mapped?1:0].join();
  if(alt&&alt.s===s&&Math.max(Math.abs(q.x-alt.q.x),Math.abs(q.x+q.w-alt.q.x-alt.q.w))<alt.q.w*.14&&Math.max(Math.abs(q.y-alt.q.y),Math.abs(q.y+q.h-alt.q.y-alt.q.h))<alt.q.h*.14)return;
  haupt={s,q};const fk=Math.max(1,1.7/(b.width/b.height)),geo=ORT(g.geo),cx=q.x+q.w/2,cy=q.y+q.h/2,w=q.w*.55*fk,h=q.h*.55*fk;
  World.focus([{x:cx-w/2,y:cy-h/2},{x:cx+w/2,y:cy+h/2}],geo?2200:800)}
 function ordnen(){const n=anzahl(),G=grossF();if(voll!==null&&voll>=n)voll=null;const F=$('.bm-felder');F.dataset.n=n;F.classList.toggle('bm-einzeln',voll!==null);
  let p=1;felder.forEach((f,i)=>{f.el.hidden=i>=n;const gr=i===G,pos=gr?0:i<n?p++:0;f.el.className=`bm-feld bm-p${pos}${gr?' bm-gross':''}${voll===i?' bm-voll':''}`;f.el.querySelector('[data-a=gross]').hidden=gr;f.el.querySelector('[data-a=voll]').textContent=voll===i?'Zurück zu allen':'Vollbild'});
  F.classList.toggle('bm-gross-voll',voll===G);$$('[data-n]').forEach(b=>b.tagName==='BUTTON'&&b.setAttribute('aria-pressed',+b.dataset.n===n))}
 function wahl(){const A2=abs(),sig=JSON.stringify([A2.map(a=>[a.id,a.n]),leute.map(p=>[p.id,p.name,p.rolle]),felder.map((f,i)=>inhalt(i).k)]);
  if(sig===optSig||document.activeElement?.tagName==='SELECT')return;optSig=sig;
  const o=(v,t)=>`<option value="${esc(v)}">${esc(t)}</option>`,html=o('g','Gesamtlage')+(A2.length?`<optgroup label="Einsatzabschnitte">${A2.map(a=>o('a:'+a.id,a.n||'Abschnitt')).join('')}</optgroup>`:'')+(leute.length?`<optgroup label="Personen">${leute.map(p=>o('p:'+p.id,`${p.name||'Ohne Namen'} (${ROLLEN[p.rolle]||'Teilnehmer'})`)).join('')}</optgroup>`:'');
  felder.forEach((f,i)=>{f.sel.innerHTML=html;f.sel.value=inhalt(i).k})}
 function frame(){if(zu||!g)return;const t=zeit(),J=JSON.stringify;$('#ck').textContent=mmss(Math.max(0,t-999));
  const st=!g.running?(t>0?'Pausiert':'Noch nicht gestartet'):tempoVon(g)>1?`Zeitraffer ${tempoVon(g)}×`:'',S=$('#bs');S.hidden=!st;S.textContent=st;
  const on=hier(),pon=liegt(),s=J([on.map(c=>[c.id,c.type,c.x,c.y,c.r,c.label,c.fa,c.pf,c.gr,c.hu]),pon.map(p=>[p.id,p.x,p.y,num(p.s),p.au,p.ha,p.ab])]);
  if(s!==sigs.cars){const erst=!sigs.cars;sigs.cars=s;World.cars([...on,...pon.map(p=>({id:p.id,type:'pat',label:'P'+num(p.no),x:p.x,y:p.y,r:(num(p.no)*47)%180-90,kat:num(p.s),s:num(p.s),au:lookVon(p),ha:haltVon(p)}))],!erst)}
  const Z=plaetze(),zs=J(Z);if(zs!==sigs.zonen){sigs.zonen=zs;World.zones(Z.map(z=>({...z,ty:-30})))}
  abJetzt();ordnen();wahl();const n=anzahl(),G=grossF();
  for(let i=0;i<n;i++){const x=inhalt(i),f=felder[i],h=`<i style="background:${x.a?farbe(x.a):'transparent'}"${x.a?'':' hidden'}></i><b>${esc(x.titel)}</b>${x.zusatz?`<span>${esc(x.zusatz)}</span>`:''}`;if(f.kopf!==h){f.kopf=h;f.titel.innerHTML=h}
   if(f.k!==x.k){f.k=x.k;f.neu=performance.now();f.sig='';f.zeit=0;f.cv.getContext('2d').clearRect(0,0,f.cv.width,f.cv.height)}
   if(i===G){World.nur(ids(x));kamera(x);f.sig=''}else if(voll===null||voll===i)aufsicht(i)}}
 function karte(){if(!g)return;const m=JSON.stringify([objekte(),g.bg,g.mw,g.geo,gv]);if(m===mapped)return;const erst=!mapped||JSON.parse(mapped)[3]!==g.geo;mapped=m;gv??=g.view;const v=viewOf(g,gv,false),q=srcOf(g,v);paint({...g,map:objekte()},v);$('.bm-quelle').hidden=!q;$('.bm-quelle').textContent=q;if(erst){haupt=null;for(const f of felder)f.neu=performance.now()}}
 // Banner für neu eingespielte Lagen, mehrere nacheinander je 8 Sekunden
 function zeigeBanner(){if(bannerUhr)return;const l=banner.shift(),B=$('.bm-banner');if(!l){B.hidden=true;return}B.hidden=false;B.innerHTML=`<small>Neue Lage bei ${mmss(num(l.at))}</small><h2>${esc(l.t||'Meldung')}</h2>${l.txt?`<p>${esc(l.txt)}</p>`:''}`;bannerUhr=setTimeout(()=>{bannerUhr=0;if(!zu)zeigeBanner()},8000)}
 const wach=()=>{A.classList.remove('bm-ruhig');clearTimeout(ruhe);ruhe=setTimeout(()=>{if(document.activeElement?.tagName==='SELECT')return wach();if(A.contains(document.activeElement)&&document.activeElement.closest('.bm-bed'))document.activeElement.blur();A.classList.add('bm-ruhig')},4000)};
 const bewegt=e=>{if(e.type==='pointermove'){const p=e.screenX+','+e.screenY;if(p===maus)return;maus=p}wach()};
 const vollSetzen=i=>{voll=i;haupt=null;for(const f of felder)f.sig='';ordnen();frame()};
 const vfEnde=()=>{vf=false;try{if(document.fullscreenElement)document.exitFullscreen()?.catch?.(()=>{})}catch{}};
 const fuellen=()=>{if(vf){vfEnde();return vollSetzen(null)}vf=true;if(voll===null){const h=A.querySelector('.bm-feld:hover');vollSetzen(h?+h.dataset.f:grossF())}try{document.documentElement.requestFullscreen?.()?.catch?.(()=>{})}catch{}};
 const vfWechsel=()=>{if(!document.fullscreenElement&&vf&&!weg){vf=false;vollSetzen(null)}weg=false};
 const setzeZahl=n=>{cfg.n=n;merken();haupt=null;for(const f of felder)f.sig='';frame()};
 A.onclick=e=>{const b=e.target.closest('button'),el=e.target.closest('.bm-feld'),i=el?+el.dataset.f:null;
  if(b){const d=b.dataset;if(d.a==='zurueck'){let v='';try{v=sessionStorage.getItem('planspiel-beamer')||'';sessionStorage.removeItem('planspiel-beamer')}catch{}go(v===gid?'ausbilder-'+gid:'')}else if(d.n)setzeZahl(+d.n);else if(d.a==='vf')fuellen();else if(d.a==='voll'){if(voll===i){vfEnde();vollSetzen(null)}else vollSetzen(i)}else if(d.a==='gross'){cfg.gross=i;cfg.inh[i]=inhalt(i).k;merken();if(voll!==null)voll=i;vollSetzen(voll)}return}
  if(el&&!e.target.closest('select')){if(voll===i){vfEnde();vollSetzen(null)}else vollSetzen(i)}};
 A.onchange=e=>{const el=e.target.closest('.bm-feld');if(!el||e.target.tagName!=='SELECT')return;cfg.inh[el.dataset.f]=e.target.value;merken();e.target.blur();optSig='';frame();wach()};
 onkeydown=e=>{wach();if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='Escape'){e.target.blur?.();vfEnde();return vollSetzen(null)}if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(/^[1-6]$/.test(e.key))setzeZahl(+e.key);else if(e.key==='f'||e.key==='F'){e.preventDefault();if(!e.repeat)fuellen()}};
 World.open($('.bm-welt'),{live:false,schrift:1.4});World.map([]);World.light('tag');setWx();ordnen();wach();
 abSchau(()=>g?abBild(abQuellen(g,lagen),abVerlauf(g),zeit(),'teil'):[]);
 for(const t of['pointermove','pointerdown'])addEventListener(t,bewegt);document.addEventListener('fullscreenchange',vfWechsel);
 takt=setInterval(frame,250);
 leave=()=>{zu=true;clearInterval(takt);clearTimeout(ruhe);clearTimeout(bannerUhr);for(const t of['pointermove','pointerdown'])removeEventListener(t,bewegt);document.removeEventListener('fullscreenchange',vfWechsel);vfEnde();A.classList.remove('bm-ruhig')};
 watch(db.doc('games/'+gid),d=>{if(!d.exists){if(d.metadata.fromCache)return;toast('Diese Übung gibt es nicht mehr.');return go('')}const was=g;g=clone(d.data());$('#gn').textContent=g.name;
  const w=JSON.stringify(wxOf(g.wetter));if(w!==wetterSig){wetterSig=w;setWx(g.wetter)}$('#bw').textContent=wxKurz(g.wetter);
  if((g.light||'tag')!==licht){licht=g.light||'tag';World.light(licht)}if(!was)haupt=null;karte();frame()});
 const liste=(n,f)=>watch(db.collection(`games/${gid}/${n}`),s=>{f(s.docs.map(d=>({...d.data(),id:d.id})),s);frame()});
 liste('cars',l=>cars=l);liste('pats',l=>pats=l);liste('zones',l=>zones=l);liste('leute',l=>leute=l.sort((a,b)=>String(a.name).localeCompare(String(b.name),'de')));
 liste('lagen',(l,s)=>{lagen=l;const d=da();if(bekannt)for(const q of d)if(!bekannt.has(q.id)&&(q.t||q.txt))banner.push(q);if(bekannt||!s.metadata.fromCache)bekannt=new Set(d.map(q=>q.id));zeigeBanner();karte()})}
