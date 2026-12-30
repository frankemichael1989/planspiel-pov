const $=(s,r=document)=>r.querySelector(s),$$=s=>document.querySelectorAll(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>'abcdefghijkmnpqrstuvwxyz23456789'[b%32]).join('');
const clone=o=>JSON.parse(JSON.stringify(o));
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
let tt;const toast=m=>{$('#toast').textContent=m;clearTimeout(tt);tt=setTimeout(()=>$('#toast').textContent='',4500)};
let db=null,assets=null,downloads=null,subs=[],tick=null,leave=null;
let schreiber=null; // zeichnet die Änderungen der offenen Übung auf, siehe protokoll.js
const chain={}; // je Dokument nur ein Schreibvorgang zur Zeit
const write=(path,op,data)=>{const fertig=schreiber?.(path,op,data);return chain[path]=(chain[path]||Promise.resolve()).then(()=>db.doc(path)[op](data)).then(()=>{fertig?.();return true},e=>{toast(e.code==='quota_exceeded'?'Der Speicher ist voll. Bitte alte Übungen löschen.':'Nicht gespeichert. Bitte noch einmal versuchen.');return false})};
// Gemeinsame Uhr: Der Versatz gleicht falsch gehende Geräteuhren aus. Die Datenbank nennt bei einer Reservierung deren Ablauf in Serverzeit
let versatz=0;const jetzt=()=>Date.now()+versatz;
const uhrStellen=async()=>{const pfad='uhr/'+id(),ttlMs=60000;try{const a=Date.now(),r=await db.doc(pfad).acquire({holder:'uhr',ttlMs}),b=Date.now(),e=Date.parse(r.expiresAt);
  // Lange Antwortzeiten machen die Messung ungenau, Stunden Abstand deuten auf eine Fehlmessung
  if(r.acquired&&e&&b-a<4000){const v=Math.round(e-ttlMs-(a+b)/2);if(Math.abs(v)>1500&&Math.abs(v)<43200000)versatz=v}db.doc(pfad).delete().catch(()=>{})}catch{}};
// Übungszeit in Millisekunden. tempo ist der Zeitraffer, ohne Angabe läuft sie in Echtzeit
const TEMPI=[1,2,5,10],tempoVon=g=>TEMPI.includes(g?.tempo)?g.tempo:1;
const gameTime=g=>num(g.base)+(g.running?Math.max(0,jetzt()-num(g.since))*tempoVon(g):0);
const nextLabel=(list,type)=>{const k=CAR[type].k,used=list.filter(c=>c.type===type).map(c=>c.label===k?1:num(String(c.label).split(' ').pop())),n=Math.max(0,...used)+1;return n===1&&FREI_TYP(type)?k:k+' '+n};
