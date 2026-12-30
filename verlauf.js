/* ---------- Dynamik: Patientenverlauf und Folgen von Maßnahmen (Präfix vv-) ---------- */
// Patient auf der Karte: vp = Stufen [{m (Minuten seit Auftauchen oder letzter Änderung), kat, d}], vh = was den Verlauf aufhält.
// In der Übung zusätzlich: vi = erledigte Stufen, vb = Beginn der laufenden Stufe (Übungszeit ms), vs = aufgehalten bei, vw = seit der letzten Sichtung verändert.
// Lage: bed = {m: Maßnahme, art: 'fehlt' | 'getan'}. 'fehlt' kommt zur Minute min, wenn die Maßnahme bis dahin fehlt, 'getan' min Minuten nach der Maßnahme.
// Nur die Seite des Ausbilders ändert etwas. Zeiten und Befunde sind Übungswerte.
const VV_HALT=[['','Nur Abtransport hält an'],['sicht','Sichtung hält an'],['pa','Patientenablage hält an'],['bhp','Behandlungsplatz hält an']];
const VV_BEFUND={1:'Reagiert kaum noch, atmet schnell und flach, Puls kaum tastbar.',2:'Starke Schmerzen, blass und kaltschweißig, noch ansprechbar.',3:'Leichte Beschwerden, ansprechbar, gehfähig.',5:'Keine Atmung, kein Puls.'};
const VV_MAX=3,VV_BED=[['','Nach Zeit oder von Hand'],['fehlt','Wenn eine Maßnahme fehlt'],['getan','Wenn eine Maßnahme erledigt ist']];
const vvSchlechter=k=>({3:2,2:1,1:5,6:3}[num(k,2)]||1);
const vvStufen=e=>(Array.isArray(e?.vp)?e.vp:[]).filter(x=>x&&VV_BEFUND[num(x.kat)]).slice(0,VV_MAX).map(x=>({m:clamp(num(x.m,10),1,600),kat:num(x.kat),d:String(x.d||'').slice(0,200)}));
// Felder für einen Patienten, der bei at (Übungszeit) in der Übung auftaucht
const vvFelder=(e,at)=>{const vp=vvStufen(e);return vp.length?{vp,vh:VV_HALT.some(h=>h[0]===e.vh)?e.vh:'',vi:0,vb:Math.max(0,num(at))}:{}};
// Nächste Stufe oder null, wenn nichts mehr kommt
const vvNaechste=p=>{const x=p?.st==='on'&&p.vs==null?vvStufen(p)[num(p.vi)]:null;return x?{...x,at:num(p.vb)+x.m*60000}:null};
// Der Ausbilder setzt den Zustand von Hand: die Stufenuhr beginnt neu, Stufen ohne weitere Verschlechterung fallen weg
const VV_SCHWERE={6:0,3:1,2:2,1:3,4:3,5:4},vvHand=(p,k,t)=>{const n=vvNaechste(p);return!n?{}:VV_SCHWERE[n.kat]>VV_SCHWERE[k]?{vb:t}:{vp:[],vi:0}};
const vvImPlatz=(z,p)=>p.x>=z.x&&p.x<=z.x+z.w&&p.y>=z.y&&p.y<=z.y+z.h;
function vvHaelt(p,s,t){if(!p.vh)return false;if(p.vh==='sicht')return num(p.s)>0;if(num(p.ve)>t)return false;
 const zelt=p.vz&&s.cars.find(c=>c.id===p.vz);if(zelt&&Math.hypot(num(zelt.x)-num(p.x),num(zelt.y)-num(p.y))<260)return true;
 return s.zones.some(z=>(p.vh==='pa'?['pa','bhp']:['bhp']).includes(z.z)&&vvImPlatz(z,p))}
// Rein: was ist bei t fällig? null, {vs} oder die neuen Felder samt Zeitpunkt
function vvSchritt(p,s,t){const n=vvNaechste(p);if(!n)return null;if(vvHaelt(p,s,t))return{halt:true,at:t,u:{vs:t}};if(n.at>t)return null;
 return{at:n.at,von:num(p.kat),u:{kat:n.kat,d:n.d||VV_BEFUND[n.kat],vi:num(p.vi)+1,vb:n.at,...(num(p.s)?{vw:1}:{})}}}
// Rein: 'da' einspielen, 'ent' entfällt, '' noch warten
function vvLageFaellig(l,s,log,t){const b=l.bed;if(!b?.m||l.st)return'';const ist=massnErledigt(b.m,s,log),leer=l.min===''||l.min==null;
 if(b.art==='getan')return ist!=null&&t>=ist+num(l.min)*60000?'da':'';
 if(leer)return'';const bis=num(l.min)*60000;return ist!=null&&ist<=bis?'ent':t>=bis?'da':''}
const vvName=(m,x)=>massnListe(x||{}).find(k=>k.id===m)?.n||MASSN_ALLE.find(k=>k.id===m)?.n||'Maßnahme';
const vvBedText=(l,x)=>!l.bed?.m?'':l.bed.art==='getan'?`${num(l.min)?num(l.min)+' Min. nach':'Sobald erledigt'}: ${vvName(l.bed.m,x)}`:l.min===''||l.min==null?`Wenn fehlt: ${vvName(l.bed.m,x)}. Die Minute ist noch offen`:`Nur wenn bis Minute ${num(l.min)} fehlt: ${vvName(l.bed.m,x)}`;

/* Editor: Verlauf des angetippten Patienten */
const vvKatWahl=v=>opt([1,2,3,5].map(k=>[k,'auf '+KAT[k]]),v);
function vvEditorBar(e){const l=vvStufen(e);return`<div class="vv-ed${l.length?"":" vv-leer"}">${l.map((x,i)=>`<div class="vv-st"><label>${i?'Danach nach':'Ändert sich nach'} Min.<input type="number" min="1" max="600" data-vv="m" data-n="${i}" value="${x.m}"></label><select data-vv="kat" data-n="${i}" aria-label="Neuer Zustand">${vvKatWahl(x.kat)}</select><input class="vv-d" maxlength="200" data-vv="d" data-n="${i}" aria-label="Neuer Befund" placeholder="${esc(VV_BEFUND[x.kat])}" value="${esc(x.d)}"><button data-vvk="weg" data-n="${i}" aria-label="Stufe entfernen" title="Stufe entfernen">✕</button></div>`).join('')}<div class="vv-st">${l.length<VV_MAX&&num(l.length?l[l.length-1].kat:e.kat,2)!==5?`<button data-vvk="neu">${l.length?'Weitere Stufe':'Verschlechterung planen'}</button>`:''}${l.length?`<select data-vv="halt" aria-label="Was hält den Verlauf auf?">${opt(VV_HALT,e.vh||'')}</select>`:''}</div></div>`}
function vvEditor(api){const P=$('.pick'),fertig=neu=>{api.save();if(neu)api.bar()};
 const eingabe=e=>{const t=e.target,k=t.dataset?.vv,p=api.patient();if(!k||!p)return;e.stopPropagation();if(e.type==='input'&&k!=='d')return;
  if(e.type==='change'&&k==='d')return;if(k!=='d')api.mark();
  if(k==='halt')p.vh=t.value;else{const l=vvStufen(p),x=l[+t.dataset.n];if(!x)return;if(k==='d')x.d=t.value;else if(k==='kat')x.kat=+t.value;else{if(t.value==='')return api.bar();x.m=clamp(num(t.value),1,600)}p.vp=l}
  t.blur&&k!=='d'&&t.blur();fertig(k==='kat')};
 P.addEventListener('change',eingabe);P.addEventListener('input',eingabe);
 P.addEventListener('click',e=>{const b=e.target.closest('[data-vvk]'),p=api.patient();if(!b||!p)return;e.stopPropagation();api.mark();const l=vvStufen(p);
  if(b.dataset.vvk==='neu'){l.push({m:10,kat:vvSchlechter(l.length?l[l.length-1].kat:p.kat),d:''});p.vh??=''}else l.splice(+b.dataset.n,1);
  if(l.length)p.vp=l;else{delete p.vp;delete p.vh}fertig(true)})}
// Editor: Auslöser einer Lage. Eigene Aufgaben des Lernmodus stehen mit zur Wahl
function vvLage(l,i,s){const b=l.bed||{},a=b.art||'',eigen=massnListe(s).filter(m=>!m.auto&&!MASSN_ALLE.some(x=>x.id===m.id)).map(m=>[m.id,m.n+' (abgehakt)']);
 const L=[...MASSN_ALLE.map(m=>[m.id,m.n]),...eigen];if(b.m&&!L.some(x=>x[0]===b.m))L.push([b.m,'Nicht mehr in der Aufgabenliste']);
 return`<label>Auslöser<select data-vvl="art" data-i="${i}">${opt(VV_BED,a)}</select></label>${a?`<label>Maßnahme<select data-vvl="m" data-i="${i}">${opt(L,b.m||'')}</select></label><p class="mute">${a==='fehlt'?'Die Minuten unten sagen, bis wann die Maßnahme erledigt sein muss. Sonst kommt die Lage als Folge.':'Die Minuten unten sagen, wie lange nach der Maßnahme die Lage kommt.'}</p>`:''}`}
function vvLageEingabe(s,t){const l=s.lagen[+t.dataset.i];if(!l)return false;if(t.dataset.vvl==='art'){if(!t.value)delete l.bed;else{l.bed={m:l.bed?.m||'pa',art:t.value};if(t.value==='fehlt'&&(l.min===''||l.min==null))l.min=10}}else l.bed={...l.bed,m:t.value};return true}

/* Übung */
// Zusatz in der Patientenliste. Den Verlauf sieht nur der Ausbilder, alle sehen, dass eine Sichtung überholt ist
const vvKurz=(p,boss)=>{if(p.st!=='on')return'';const n=boss&&vvNaechste(p);return(p.vw?'. Zustand verändert, erneut sichten':'')+(n?`. ${KAT[n.kat]} in <span data-eta="${n.at}"></span>`:boss&&p.vs!=null?'. Verlauf aufgehalten':'')};
const vvSig=p=>[p.vw,p.vi,p.vb,p.vs,(p.vp||[]).length];
function vvSpielBar(p){if(p.st!=='on')return'';const n=vvNaechste(p),k=num(p.kat,2);if(n)return`<div class="vv-st"><span>${KAT[n.kat]} in <b data-eta="${n.at}"></b></span><button data-vvk="jetzt">Jetzt ändern</button><button data-vvk="halt">Aufhalten</button></div>`;
 if(k===5)return'';const z=vvSchlechter(k);return`<div class="vv-st">${p.vs!=null?'<span class="mute">Verlauf aufgehalten</span>':''}<select data-vv="plan" aria-label="Verschlechterung planen">${opt([['','Verschlechterung planen'],...[2,5,10,15,20,30].map(m=>[m,`${KAT[z]} in ${m} Min.`])],'')}</select></div>`}
function vvUebung(api){const lief=new Set();
 const melde=(p,x)=>{const z=Math.round(x.at);api.pro('pa',`Zustand von Patient ${num(p.no)} ${x.von===x.u.kat?`verschlechtert sich, bleibt ${KAT[x.von]}`:`ändert sich von ${KAT[x.von]} auf ${KAT[x.u.kat]}`}.`,{at:x.at},`${p.id}vv${z}`);
  if(x.u.vw)api.write(`games/${api.gid}/msgs/${p.id}vv${z}`,'set',{from:'l',k:'text',t:`Rückmeldung von der Einsatzstelle: Der Zustand von Patient ${num(p.no)} hat sich verändert. Bitte erneut sichten.`,at:x.at,ts:jetzt()})};
 const setzen=(p,u)=>{Object.assign(p,u);api.write(`games/${api.gid}/pats/${p.id}`,'update',u)};
 const P=$('.pick'),gewaehlt=()=>api.stand().pats.find(p=>p.id===World.sel);
 if(api.boss){P.addEventListener('change',e=>{if(e.target.dataset?.vv!=='plan')return;e.stopPropagation();const p=gewaehlt(),m=num(e.target.value),t=api.stand().t;e.target.blur();if(!p||!m)return;const z=vvSchlechter(p.kat);
   setzen(p,{vp:[{m,kat:z,d:''}],vh:'',vi:0,vb:t,vs:null});api.pro('ab',`Verschlechterung von Patient ${num(p.no)} geplant: ${KAT[z]} in ${m} Min.`);api.neu()});
  P.addEventListener('click',e=>{const b=e.target.closest('[data-vvk]'),p=gewaehlt();if(!b||!p)return;e.stopPropagation();const t=api.stand().t,n=vvNaechste(p);if(!n)return api.neu();
   if(b.dataset.vvk==='halt'){setzen(p,{vs:t});api.pro('ab',`Verlauf von Patient ${num(p.no)} aufgehalten.`)}else{const x=vvSchritt({...p,vh:'',vb:Math.floor(t)-n.m*60000},api.stand(),t);melde(p,x);setzen(p,x.u)}api.neu()})}
 // Läuft im Takt der Übung, nur beim Ausbilder und erst, wenn alle Daten da sind
 return{takt(){const s=api.stand(),t=s.t;if(!api.boss||!s.g?.running||!s.bereit||!s.log)return;let neu=false;
  for(const p of s.pats)for(let i=0;i<VV_MAX;i++){const x=vvSchritt(p,s,t);if(!x)break;if(x.halt)api.pro('ab',`Verlauf von Patient ${num(p.no)} aufgehalten.`,{},`${p.id}vh${num(p.vi)}-${Math.round(num(p.vb))}`);else melde(p,x);setzen(p,x.u);neu=true;if(x.halt)break}
  for(const l of s.lagen){if(lief.has(l.id))continue;const f=vvLageFaellig(l,s,s.log,t);if(!f)continue;lief.add(l.id);const n=vvName(l.bed.m,s.g);
   if(f==='da'){api.pro('ab',l.bed.art==='getan'?`Folge der Maßnahme „${n}“: ${l.t||'Meldung'}.`:`Folge, weil bis Minute ${num(l.min)} fehlte: ${n}.`,{},l.id+'vf');api.einspielen(l)}
   else{l.st='ent';api.write(`games/${api.gid}/lagen/${l.id}`,'update',{st:'ent'});api.pro('ab',`Folge abgewendet, rechtzeitig erledigt: ${n}.`,{},l.id+'vf')}neu=true}
  if(neu)api.neu()}}}
