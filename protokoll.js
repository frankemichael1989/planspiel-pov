/* ---------- Aufzeichnung einer Übung ---------- */
// Jede Änderung einer Übung läuft über write() in basis.js. Während eine Übung offen ist, merkt sich "schreiber" dort jede gespeicherte Änderung mit Übungszeit.
//   games/{id}/ev/{gerät}-{nr}   Ereignisse, gebündelt: {ev:[{a:Übungszeit, z:Uhrzeit, n:laufende Nummer, p:Ziel, o:'s'|'u'|'d', d:Daten}]}
//   games/{id}/zs/{sekunde}-…    vollständiger Zwischenstand, bei Bedarf in mehrere Teile zerlegt
const TEILE=['cars','pats','zones','lagen','msgs'],SAMMLUNGEN=[...TEILE,'log','ev','zs','leute','ich'];
const ZS_ABSTAND=300000,PAKET=40000,PAKET_ANZAHL=100,ZS_TEIL=60000,EV_GRENZE=200000,EV_VORLAUF=10000,ZS_ENDE=12*3600000;
// Von der Region ändern sich während der Übung nur die Kliniken, der Rest steht im Übungsdokument
const schlank=d=>d&&d.region?{...d,region:{khs:d.region.khs||[]}}:d;

function aufzeichnung(gid,{leitung,stand}){
 const geraet=id(),wurzel='games/'+gid,offen=new Map(),amWerk=new Set();
 let nr=0,paket=[],groesse=0,n=0,letzter=null,gesucht=false,noetig=false,aus=false,zu=false,rest=10;
 const zeit=()=>{const g=stand().g;return g?gameTime(g):0};
 // Je Dokument nur ein Schreibvorgang zur Zeit. Was währenddessen dazukommt, bleibt in "offen" und folgt beim nächsten Mal, nach dem Verlassen der Seite sofort
 const ablegen=async(pfad,d)=>{if(amWerk.has(pfad))return;amWerk.add(pfad);offen.delete(pfad);let ok=true;
  try{await db.doc(pfad).set(d())}catch{ok=false;if(!aus&&!offen.has(pfad))offen.set(pfad,d)}amWerk.delete(pfad);
  if(zu&&!aus&&offen.has(pfad)){if(ok)return ablegen(pfad,offen.get(pfad));if(rest-->0)setTimeout(sichern,3000)}};
 const sichern=()=>Promise.all([...offen].map(([p,d])=>ablegen(p,d)));
 const aufnehmen=e=>{if(aus)return;const l=JSON.stringify(e).length;if(l>EV_GRENZE){noetig=true;return}
  if(paket.length&&(groesse+l>PAKET||paket.length>=PAKET_ANZAHL)){nr++;paket=[];groesse=0}
  const p=paket;p.push(e);groesse+=l;offen.set(`${wurzel}/ev/${geraet}-${String(nr).padStart(4,'0')}`,()=>({ev:[...p]}));if(zu)sichern()};
 // Liefert eine Funktion, die nach erfolgreichem Speichern aufgerufen wird. Vor dem Start zählt nur der Zwischenstand
 const merken=(pfad,op,data)=>{if(aus||pfad!==wurzel&&!pfad.startsWith(wurzel+'/'))return null;const p=pfad===wurzel?'g':pfad.slice(wurzel.length+1);
  if(p==='g'?op==='delete'||data&&['lz','code'].includes(Object.keys(data).join()):!TEILE.includes(p.split('/')[0]))return null;const g=stand().g;if(!g||!(g.running||gameTime(g)>0||data?.running))return null;
  // Start und Pause gelten genau zu der Zeit, die sie festschreiben
  const e={a:p==='g'&&data?.running!=null?num(data.base):gameTime(g),z:jetzt(),n:n++,p,o:op[0]};if(op!=='delete')e.d=clone(p==='g'?schlank(data):data);return()=>aufnehmen(e)};
 const zwischenstand=()=>{const s=stand(),a=zeit();if(!s.g||!s.bereit||aus)return;letzter=a;gesucht=true;noetig=false;const t=JSON.stringify({...s,g:schlank(s.g)}),k=`${wurzel}/zs/${String(Math.floor(a/1000)).padStart(6,'0')}-${geraet}`,von=Math.ceil(t.length/ZS_TEIL),z=jetzt();
  for(let i=0;i<von;i++){const d={a,z,i,von,t:t.slice(i*ZS_TEIL,(i+1)*ZS_TEIL)};offen.set(k+'-'+i,()=>d)}};
 // Nach dem Öffnen einer begonnenen Übung zuerst nachsehen, welchen Zwischenstand es schon gibt
 const takt=async()=>{const s=stand();if(!leitung||aus||!s.bereit||!s.g?.running)return;const a=zeit();if(!(a>0)||a>ZS_ENDE)return;
  if(!gesucht){gesucht=true;try{const l=(await db.collection(wurzel+'/zs').get()).docs.map(d=>num(d.data().a));if(letzter==null&&l.length)letzter=Math.max(...l)}catch{gesucht=false}return}
  if(noetig||letzter==null||Math.floor(a/ZS_ABSTAND)>Math.floor(letzter/ZS_ABSTAND))zwischenstand()};
 const uhr=[setInterval(takt,1000),setInterval(sichern,3000)],weg=()=>{if(document.visibilityState==='hidden')sichern()};
 document.addEventListener('visibilitychange',weg);schreiber=merken;
 const halt=()=>{uhr.forEach(clearInterval);document.removeEventListener('visibilitychange',weg);if(schreiber===merken)schreiber=null};
 return{zwischenstand,sichern,
  // Übung wird gelöscht: nichts mehr schreiben
  still(ja){aus=ja;if(ja)offen.clear()},
  ende(){halt();zu=true;if(!aus)sichern()}}}

/* Aus der Aufzeichnung wieder einen Stand machen. Reine Funktionen ohne Datenbank */
// Wurde die Übungszeit zurückgestellt (rueck), rutschen die Änderungen aus der Zwischenzeit an diese Stelle
const ereignisseLesen=docs=>{const l=docs.flatMap(d=>d.ev||[]),R=l.filter(e=>e.p==='g'&&e.d?.rueck!=null);return l.map(e=>{const r=R.filter(r=>e.z<=r.z&&e.a>r.d.rueck).map(r=>r.d.rueck);return r.length?{...e,a:Math.min(...r)}:e}).sort((x,y)=>x.a-y.a||x.z-y.z||x.n-y.n)};
// docs: Dokumente mit id. Unvollständige Zwischenstände werden übergangen
const staendeLesen=docs=>{const m={};for(const d of docs)(m[d.id.replace(/-\d+$/,'')]??=[]).push(d);
 return Object.values(m).filter(l=>l.length===l[0].von).map(l=>{l.sort((x,y)=>x.i-y.i);return{a:l[0].a,z:l[0].z,...JSON.parse(l.map(d=>d.t).join(''))}}).sort((x,y)=>x.a-y.a||x.z-y.z)};
// Wie update() der Datenbank: Objekte werden zusammengeführt, alles andere ersetzt
const istObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const mischen=(alt,neu)=>{const r={...alt};for(const k in neu)r[k]=istObj(neu[k])&&istObj(r[k])?mischen(r[k],neu[k]):neu[k];return r};
// Stand zur Übungszeit t. Der Vorlauf fängt Änderungen anderer Geräte auf, die beim Zwischenstand noch unterwegs waren
const standBei=(staende,ereignisse,t)=>{const s=staende.filter(s=>s.a<=t).pop();if(!s)return null;let g=s.g;const T={};
 for(const k of TEILE)T[k]=new Map((s[k]||[]).map(d=>[d.id,d]));
 for(const e of ereignisse){if(e.a<s.a-EV_VORLAUF)continue;if(e.a>t)break;if(e.p==='g'){g=mischen(g,e.d);continue}
  const[k,i]=e.p.split('/');if(e.o==='d')T[k].delete(i);else if(e.o==='s')T[k].set(i,{...e.d,id:i});else if(T[k].has(i))T[k].set(i,mischen(T[k].get(i),e.d))}
 return{a:t,g,...Object.fromEntries(TEILE.map(k=>[k,[...T[k].values()]]))}};
