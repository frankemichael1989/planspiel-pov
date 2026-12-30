// Frei platzierbare Objekte und Patienten: Karten, Aussehen, Hinweise
const KAT_WAHL=[1,2,3,4,5,6],patCards=()=>KAT_WAHL.map(k=>['p:'+k,KAT[k],`<img alt="" src="${World.thumbPat(k)}">`,`Patient, ${KAT[k]}${KATT[k]?', '+KATT[k]:''}`]),neuPat=k=>({kat:k,d:'',au:Math.floor(Math.random()*LOOK.length),ha:HALT0[k]||'liegt'});
const objKarten=(l,pre)=>l.map(c=>[pre+c[0],c[1].replace(/(mitarbeiter|manager|sanitäter|dienst|haltestelle|ablage|spritze|schläuche|einsatzzelt|stoffe|führer|rohrbruch|leitung)(?= |$)/g,'&shy;$1'),carImg(c[0]),c[2]]),objCards=(o,pre,alle=true)=>{const l=REIHEN(o,UNTER[o]?.[unterNr(o)]);return l&&objKarten(l.filter(c=>alle||!NUR_AUSB(c[0])),pre)};
// Bei den Organisationen sind zuerst die Fahrzeuge offen
const altEreignis=()=>[['crash'],['fire']][unterNr('Ereignisse')]||[];
const unterWahl={},unterNr=t=>unterWahl[t]??Math.max(0,(UNTER[t]||[]).findIndex(u=>u[1]===0)),unterZeigen=t=>{const u=$('.unter'),l=UNTER[t];u.hidden=!l;u.innerHTML=(l||[]).map((x,i)=>`<button role="tab" data-unter="${i}" aria-selected="${unterNr(t)===i}">${x[0]}</button>`).join('')};
// Eingestürzte Gebäude nehmen in den großen Gebieten den Platz des Kartengebäudes ein, auf dem sie liegen (hu)
const RUINE=t=>EIG(t)?.f==='ruine',ruineAuf=c=>{if(!RUINE(c.type))return{};const q=World.haus(c.x,c.y);return q?{...q,r:0}:c.hu?{hu:null}:{}};
// Objekte, die sich aufziehen lassen (gr: Länge und Breite). Nur angetippt gilt die übliche Größe
const AUF=t=>!!EIG(t)?.auf,aufObj=(a,b,t)=>{if(Math.hypot(b.x-a.x,b.y-a.y)<Math.max(14,World.px*8))return a;const e=boxOf(...aufzug(a,b,t));return{x:Math.round(e.x+e.w/2),y:Math.round(e.y+e.h/2),gr:[Math.round(e.w),Math.round(e.h)]}},meter=v=>(v/13).toFixed(v<130?1:0).replace('.',',').replace(',0','');
const neuObj=(list,t,p)=>{if(p.gr)return{type:t,label:nextLabel(list,t),r:0,...p};if(RUINE(t)){const q=World.haus(p.x,p.y,true);if(q)return{type:t,label:nextLabel(list,t),r:0,...q}}if(p.pf)return{type:t,label:nextLabel(list,t),x:p.x,y:p.y,r:0,pf:p.pf};const f=neuFa(t),m=EIG(t),g=m?.gl&&World.gleis(p.x,p.y,0,CAR[t].l*K);return{type:t,label:nextLabel(list,t),x:Math.round(p.x),y:Math.round(p.y),r:0,...(g||{}),...(f===null?{}:{fa:f})}};
const ausBar=c=>{const m=EIG(c.type);return!m?.x?'':(c.hu?'<span class="mute">Ersetzt ein Gebäude</span>':'')+(c.pf?`<span class="mute">${wegText(c)}</span>`:'')+(m.feuer?`<button data-a="fe">${num(c.fa)===1?'Wieder anzünden':'Feuer aus'}</button>`:'')+(c.gr?`<span class="mute">${meter(c.gr[0])} × ${meter(c.gr[1])} m</span>`:m.st?`<button data-a="st">Größe: ${['Klein','Mittel','Groß'][num(c.fa)]||'Mittel'}</button>`:'')+(m.starr&&!c.hu?'<button data-a="dl" aria-label="Um 5 Grad nach links drehen">−5°</button><button data-a="dr" aria-label="Um 5 Grad nach rechts drehen">+5°</button>':'')+(m.fa!=null?`<div class="farben" role="group" aria-label="Farbe">${FARBEN.map((f,i)=>`<button data-fa="${i}" style="--f:${f[1]}" title="${f[0]}" aria-label="${f[0]}" aria-pressed="${num(c.fa,m.fa)===i}"></button>`).join('')}</div>`:m.au?.length>1?'<button data-a="au">Anderes Aussehen</button>':'')};
const ausTun=(c,a)=>a==='dl'||a==='dr'?{r:(num(c.r)+(a==='dl'?355:5))%360}:a==='fe'?{fa:num(c.fa)===1?0:1}:a==='st'?{fa:(num(c.fa)+1)%3}:a==='au'?{fa:(num(c.fa)+1)%EIG(c.type).au.length}:null;
const patBar=e=>`<select id="eh" style="width:120px" aria-label="Haltung">${opt(HALT,haltVon(e))}</select><select id="ea" style="width:240px" aria-label="Aussehen">${opt(LOOK.map((l,i)=>[i,l[0]]),lookVon(e))}</select>`;
const fzg=l=>l.filter(c=>!FREI_TYP(c.type)).length;
// Stichworte nach Gruppen, mit dem ersten Meldebild; ein Stichwort, das die Region nicht mehr kennt, bleibt wählbar
const wortOpt=(l,v)=>{const o=w=>`<option value="${esc(w.n)}" ${w.n===v?'selected':''}>${esc(w.n)}${w.m?.[0]&&w.m[0]!==w.n?` · ${esc(w.m[0])}${w.m.length>1?' u. a.':''}`:''}</option>`,G=[...new Set(l.map(w=>w.g||''))];return(v&&!l.some(w=>w.n===v)?`<option value="${esc(v)}" selected>${esc(v)} (nicht in dieser Region)</option>`:'')+G.map(g=>{const t=l.filter(w=>(w.g||'')===g).map(o).join('');return g?`<optgroup label="${esc(g)}">${t}</optgroup>`:t}).join('')};
const wortText=(l,v)=>{const m=l?.find(w=>w.n===v)?.m||[];return m.length>1||m[0]&&m[0]!==v?'Meldebilder: '+m.join('; '):''};
const twice=(b,fn)=>{if(b.dataset.sure)return fn();const t=b.textContent;b.dataset.sure=1;b.textContent='Wirklich löschen?';setTimeout(()=>{delete b.dataset.sure;b.textContent=t},3500)};
const watch=(ref,next)=>{subs.push(ref.onSnapshot(next,()=>toast('Die Verbindung ist unterbrochen. Bitte die Seite neu laden.')))};
const go=h=>{location.hash=h};
// Hinweis zum gewählten Werkzeug, mit Knopf zum Beenden
const tipp=(t,ende)=>`<span>${esc(t)}</span>${ende?'<button data-a="ende">Fertig</button>':''}`;
const wide=()=>innerWidth>900,shift=()=>wide()?[190,60]:[0,0];
const IC={in:'M12 5v14M5 12h14',out:'M5 12h14',left:'M4 9a8.5 8.5 0 1 1 0 7M4 4v5h5',right:'M20 9a8.5 8.5 0 1 0 0 7M20 4v5h-5',top:'M4 4h16v16H4zM4 12h16M12 4v16',site:'M12 21s7-6.5 7-11.5a7 7 0 1 0-14 0C5 14.5 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',home:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'};
const CAMS=[['in','Näher heran'],['out','Weiter weg'],['left','Nach links drehen'],['right','Nach rechts drehen'],['top','Von oben ansehen'],['site','Zur Einsatzstelle'],['home','Ganze Karte']];
// Ansicht: 2D-Draufsicht und taktische Zeichen (aus, über den Fahrzeugen, nur Zeichen). Gilt je Gerät
const TZ_NAMEN=['aus','über den Fahrzeugen','nur Zeichen'],svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SICHT_IC={zwei:svg('<text x="12" y="17">2D</text>'),tz:[svg('<path d="M3 7h18v11H3zM3 18 12 7l9 11"/>'),svg('<path d="M5 2h14v9H5zM5 11l7-9 7 9M4 17h16v3H4z"/>'),svg('<path class="voll" d="M3 6h18v12H3z"/><path class="kontur" d="M3 18 12 6l9 12"/>')]};
const sichtKnopf=(k,t)=>`<button data-sicht="${k}" aria-label="${t}" title="${t}" aria-pressed="false">${k==='zwei'?SICHT_IC.zwei:SICHT_IC.tz[0]}</button>`;
function sichtZeigen(){const a=World.ansicht,tzDa=typeof tzVon==='function';
 $$('[data-sicht=zwei]').forEach(b=>b.setAttribute('aria-pressed',a.zwei));
 $$('[data-sicht=tz]').forEach(b=>{const t='Taktische Zeichen: '+TZ_NAMEN[a.tz];b.hidden=!tzDa;b.setAttribute('aria-pressed',a.tz>0);b.setAttribute('aria-label',t);b.title=t;b.innerHTML=SICHT_IC.tz[a.tz]});$$('[data-sicht=leg]').forEach(b=>b.hidden=!tzDa||!a.tz);
 $$('[data-cam=top]').forEach(b=>{const t=a.zwei?'Nach Norden ausrichten':'Von oben ansehen';b.setAttribute('aria-label',t);b.title=t;b.querySelector('path').setAttribute('d',a.zwei?'M12 3 6 20l6-4 6 4z':IC.top)})}
addEventListener('click',e=>{const b=e.target.closest?.('[data-sicht]');if(!b)return;e.stopPropagation();const a=World.ansicht;if(b.dataset.sicht==='zwei')World.setAnsicht({zwei:!a.zwei});else if(b.dataset.sicht==='leg')tzLegende();else{const tz=(a.tz+1)%3;World.setAnsicht({tz});toast('Taktische Zeichen: '+TZ_NAMEN[tz])}},true);
// Legende der Zeichen als eigenes Fenster
function tzLegende(){$('#tzleg')?.remove();const D=document.createElement('dialog');D.id='tzleg';D.className='pan';D.setAttribute('aria-label','Taktische Zeichen');
 D.innerHTML=`<div class="row"><h2 class="grow">Taktische Zeichen</h2><button class="zu" aria-label="Schließen">✕</button></div><p class="mute">Formen nach FwDV 100, Anlage 6. Farben und Kürzel sind Ergänzungen der App, die Anlage legt keine fest.</p><ul></ul>`;
 for(const[d,n]of TZ_LISTE){const l=document.createElement('li'),c=document.createElement('canvas'),t=document.createElement('span');c.width=c.height=96;tzZeichnen(c.getContext('2d'),d,48,48,92);t.textContent=n;l.append(c,t);D.querySelector('ul').append(l)}
 D.onclick=e=>{if(e.target===D||e.target.closest('.zu')){D.close();D.remove()}};D.onclose=()=>D.remove();document.body.append(D);D.showModal()}
addEventListener('hashchange',()=>$('#tzleg')?.close());
const ichBar=`<button data-ich="an" class="ich-los" title="Ich-Perspektive (V)">Selbst laufen</button><button data-ich="hier" title="In der Mitte des Bildes loslaufen">Hier loslaufen</button><button data-ton></button>`;
const camBar=`<div class="cam">${sichtKnopf('zwei','2D-Draufsicht')}${sichtKnopf('tz','Taktische Zeichen: aus')}${CAMS.map(([k,t])=>`<button data-cam="${k}" aria-label="${t}" title="${t}"><svg viewBox="0 0 24 24"><path d="${IC[k]}"/></svg></button>`).join('')}<button data-sicht="leg" hidden aria-label="Legende der taktischen Zeichen" title="Legende der taktischen Zeichen">${svg('<text x="12" y="18">?</text>')}</button></div>`;
// Große Originalkarten: Ansicht als 3D-Landschaft, Luftbild oder Straßenkarte
const VIEWS=[['3d','3D'],['luft','Luftbild'],['karte','Karte']],ORT=i=>ORTE.find(o=>o.id===i),viewSeg='<div class="seg modes" role="group" aria-label="Kartenansicht" hidden></div>';
// luft: false, wo Teilnehmer zusehen. Sie sollen sich vor Ort umsehen und kein Luftbild bekommen
const setView=(o,v,luft=true)=>{const g=ORT(o?.geo),m=$('.modes');m.hidden=!g;if(g)m.innerHTML=VIEWS.filter(x=>x[0]!=='luft'||g.luft&&luft).map(x=>`<button data-view="${x[0]}" aria-pressed="${x[0]===v}">${x[1]}</button>`).join('')};
const viewOf=(o,v,luft=true)=>v==='luft'&&(!luft||!ORT(o.geo)?.luft)?'3d':v||'3d';
const srcOf=(o,v)=>{const g=ORT(o.geo);return!g?o.src||'':v==='luft'?`© ${g.luft} (2026)${g.gross?', bearbeitet':' CC BY 4.0'}`:`© GeoBasis-DE / BKG (2026) CC BY 4.0${v==='3d'?', bearbeitet'+(g.luft?`; Farben © ${g.luft} (2026)`:''):''}`};
const paint=(o,v)=>World.map(o.map||[],o.bg,o.mw,ORT(o.geo),v);
const shiftAll=(o,dx,dy)=>{for(const e of[...o.map,...o.cars,o.spawn]){e.x=num(e.x)+dx;e.y=num(e.y)+dy;if('x2'in e){e.x2+=dx;e.y2+=dy}}};
const carImg=t=>`<img alt="" src="${World.thumbCar(CAR[t]?t:'rtw')}">`;
const zoneIc=z=>`<svg viewBox="0 0 60 40" style="width:76px;height:52px"><path d="M14 5H56L46 35H4z" fill="${ZN[z].c}55" stroke="${ZN[z].c}" stroke-width="3" stroke-linejoin="round"/></svg>`,zoneCards=()=>ZONES.map(z=>['z:'+z[0],z[1],zoneIc(z[0])]),zoneArt=z=>z?.z==='abs'?{n:abName(z),c:ABF[abfNr(z)],d:'#2b3036'}:ZN[z?.z],zoneName=z=>zoneArt(z)?.n||'Platz',
// Einsatzabschnitte liegen unter den Plätzen; a ist die Deckkraft der Fläche (ohne Angabe die übliche)
zoneView=l=>[...l].sort((a,b)=>(b.z==='abs')-(a.z==='abs')).filter(zoneArt).map(z=>{const m=zoneArt(z);return{z:z.z,x:z.x,y:z.y,w:z.w,h:z.h,c:m.c,d:m.d,t:m.n+(z.note||''),...(z.z==='abs'?{a:.07}:{})}});
// Übliche Größen in Karteneinheiten (13 = 1 m). Antippen setzt eine Fläche in dieser Größe, Aufziehen bestimmt sie selbst.
const FLAECHE={road:[520,0],lot:[260,180],house:[180,130],halle:[520,325],trees:[260,200],water:[260,180],'z:hlp':[325,325],'z:br':[455,234],'z:bhp':[390,260],'z:rmhp':[390,260]};
const aufzug=(a,b,t)=>{let dx=b.x-a.x,dy=b.y-a.y;const weg=t==='road';if(Math.hypot(dx,dy)>=Math.max(weg?40:14,World.px*8)){if(!weg){if(Math.abs(dx)<30)dx=dx<0?-30:30;if(Math.abs(dy)<30)dy=dy<0?-30:30}return[a,inside({x:a.x+dx,y:a.y+dy})]}
 const[w,h]=FLAECHE[t]||[234,156],f=t==='house'||t==='halle'?1:clamp(World.px*50/w,1,4),x=clamp(a.x-w*f/2,0,W-w*f),y=clamp(a.y-h*f/2,0,H-h*f);return[{x,y},{x:x+w*f,y:y+h*f}]};
const boxOf=(a,b)=>({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)}),inside=p=>({x:clamp(p.x,0,W),y:clamp(p.y,0,H)}),inZ=(z,p)=>p.x>=z.x&&p.x<=z.x+z.w&&p.y>=z.y&&p.y<=z.y+z.h;
const seg=v=>`<div class="seg" role="group" aria-label="Tageszeit">${LIGHTS.map(l=>`<button data-light="${l[0]}" aria-pressed="${l[0]===v}">${l[1]}</button>`).join('')}</div>`;
// Die Leiste unten ist je nach Fensterbreite ein- oder zweizeilig, alles darüber richtet sich nach ihrer Höhe
const leiste=()=>{const d=$('.dock');new ResizeObserver(()=>d.isConnected&&$('#app').style.setProperty('--dh',d.offsetHeight+'px')).observe(d)};
const OBJT=['Zelte','Sonstiges','Patienten','Zivil','Bahn','Luft'],reiter=(l,x='')=>`<div class="row ${x}reiter" role="tablist">${l.map(t=>`<button role="tab" data-tab="${t}">${t}</button>`).join('')}</div>`;
const setSeg=v=>$$('[data-light]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.light===v));
const KEYS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'l',ArrowRight:'r',w:'up',s:'down',a:'l',d:'r',q:'left',e:'right','+':'in','-':'out'};
const keys=f=>onkeydown=e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.altKey)return;if(!(e.ctrlKey||e.metaKey)&&KEYS[e.key]&&!e.target.closest?.('[role=tablist],.side,.cards')){World.nav(KEYS[e.key]);if(e.key.startsWith('Arrow'))e.preventDefault()}else f(e)};


// Patienten verbringen: x und y sind das Ziel, vx und vy der Ausgangspunkt, va und ve Beginn und Ende (Übungszeit), vn der Name des Ziels, vz das Zelt
const patOrt=(p,t)=>{const a=num(p.va),e=num(p.ve);if(!e||e<=t)return p;const f=e>a?clamp((t-a)/(e-a),0,1):1;return{...p,x:Math.round(num(p.vx)+(num(p.x)-num(p.vx))*f),y:Math.round(num(p.vy)+(num(p.y)-num(p.vy))*f),unterwegs:e}};
const PAT_ZELT=['zrot','zgelb','zgruen','zblau'],PAT_ZIEL=['pa','deko','bhp','bst','ueg','lz','tot'];
// Getragen wird mit etwa 1 m/s, dazu eine halbe Minute zum Aufnehmen
const tragezeit=m=>Math.round(clamp(30+m,30,900))*1000;
const patZiele=(zones,cars)=>[...PAT_ZIEL.flatMap(k=>zones.filter(z=>z.z===k).map((z,i,l)=>({id:'z'+z.id,n:ZN[k].n+(l.length>1?' '+(i+1):''),z}))),...PAT_ZELT.flatMap(k=>cars.filter(c=>c.type===k&&c.st==='on').map(c=>({id:'c'+c.id,n:c.label,c})))];
// Freie Stelle am Ziel: auf dem Platz in Reihen, beim Zelt davor in Reihen, damit jeder Patient antippbar bleibt
const patPlatz=(ziel,pats)=>{const frei=(x,y)=>!pats.some(p=>p.st==='on'&&Math.hypot(num(p.x)-x,num(p.y)-y)<30),z=ziel.z;
 if(z){for(let y=z.y+26;y<=z.y+z.h-16;y+=36)for(let x=z.x+24;x<=z.x+z.w-18;x+=36)if(frei(x,y))return{x:Math.round(x),y:Math.round(y)};return{x:Math.round(z.x+z.w/2),y:Math.round(z.y+z.h/2)}}
 const c=ziel.c,a=num(c.r)*Math.PI/180,l=CAR[c.type].l*K,b=num(EIG(c.type)?.b,5)*K/2;for(let r=0;r<4;r++)for(let i=0;i<4;i++){const u=-l/2+18+i*Math.max(34,(l-36)/3),v=b+26+r*36,x=Math.round(c.x+u*Math.cos(a)-v*Math.sin(a)),y=Math.round(c.y+u*Math.sin(a)+v*Math.cos(a));if(frei(x,y))return{x,y}}return{x:Math.round(c.x),y:Math.round(c.y+b+26)}};
const ZU_KNOPF='<button class="zu" data-a="zu" aria-label="Schließen" title="Schließen">✕</button>';
