/* ---------- Rollen, Einsatzabschnitte und Beitritt ---------- */
const ROLLEN={teil:'Teilnehmer',orgl:'OrgL',lna:'LNA',al:'Abschnittsleiter'};
// Farben der Einsatzabschnitte (f ist die Nummer darin)
const ABF=['#3d8bff','#2fbf5f','#ffc21f','#e655c4','#19c2d6','#ff7f27','#9d7bff','#f4f4f4'],ABFN=['Blau','Grün','Gelb','Pink','Türkis','Orange','Violett','Weiß'];
const abfNr=z=>clamp(Math.round(num(z?.f)),0,ABF.length-1),abschnitte=zones=>(zones||[]).filter(z=>z.z==='abs');
const abName=a=>a?.n||'Abschnitt';
// Zugeordnet (ab) zählt vor der Lage auf der Karte
const imAbschnitt=(a,o)=>o.ab?o.ab===a.id:inZ(a,o);
// person leer: Ausbilder oder Teilnehmer ohne Beitritt
const sicht=(person,zones)=>person?.rolle==='al'?{alles:false,a:abschnitte(zones).find(z=>z.id===person.ab)||null}:{alles:true,a:null};
const nextAbschnitt=zones=>{const l=abschnitte(zones),n=Math.max(0,...l.map(z=>num((/^Abschnitt (\d+)$/.exec(z.n||'')||[])[1])))+1,frei=ABF.findIndex((_,i)=>!l.some(z=>abfNr(z)===i));return{n:'Abschnitt '+n,f:frei<0?l.length%ABF.length:frei}};
// Ein Abschnitt ist größer als ein Platz, wenn man ihn nur antippt
FLAECHE['z:abs']=[520,390];
const absKarte=()=>['z:abs','Einsatz&shy;abschnitt',`<svg viewBox="0 0 60 40" style="width:76px;height:52px"><path d="M14 5H56L46 35H4z" fill="${ABF[0]}1f" stroke="${ABF[0]}" stroke-width="3" stroke-dasharray="7 4" stroke-linejoin="round"/></svg>`];
const feuerwehrFzg=t=>CAR[t]?.org==='Feuerwehr'&&!FREI_TYP(t);

/* Gerät: bleibt über das Neuladen gleich, soweit der Browser etwas behalten darf */
let merkAblage=null;
const ablage=()=>{if(merkAblage)return merkAblage;for(const n of['localStorage','sessionStorage'])try{const s=window[n];s.setItem('planspiel-test','1');s.removeItem('planspiel-test');return merkAblage={get:k=>s.getItem(k),set:(k,v)=>{try{s.setItem(k,v)}catch{}},del:k=>s.removeItem(k)}}catch{}const m=new Map;return merkAblage={get:k=>m.get(k)??null,set:(k,v)=>m.set(k,v),del:k=>m.delete(k)}};
const geraetId=()=>{let g=ablage().get('planspiel-geraet');if(!g){g=id();ablage().set('planspiel-geraet',g)}return g};
const beiMarke=gid=>'planspiel-bei-'+gid;

/* Übungscode und QR-Code */
const CODE_Z='ABCDEFGHJKMNPQRSTUVWXYZ23456789',neuCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),b=>CODE_Z[b%CODE_Z.length]).join('');
const appLink=()=>location.href.split('#')[0];
let qrLaedt=null;
const qrBibliothek=()=>window.qrcode?Promise.resolve(window.qrcode):qrLaedt||=new Promise((ok,nein)=>{const s=document.createElement('script');s.src='';s.onload=()=>window.qrcode?ok(window.qrcode):nein();s.onerror=nein;document.head.append(s)}).catch(()=>{qrLaedt=null;return null});
// Ohne Netz bleibt das Feld leer, dann reicht der Code
const qrZeigen=async el=>{const q=await qrBibliothek();if(!q||!el.isConnected||el.firstChild)return;const c=q(0,'M');c.addData(appLink());c.make();el.innerHTML=c.createSvgTag({cellSize:4,margin:8,scalable:true});el.firstChild?.setAttribute('role','img');el.firstChild?.setAttribute('aria-label','QR-Code mit dem Link zur App')};
