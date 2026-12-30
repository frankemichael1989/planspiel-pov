/* Datenbank, Bildablage und Datei-Sicherung im Browser. Läuft auf jedem einfachen Webspace, ohne Konto und ohne eigenen Server.
   Alle Übungen liegen im Browser (IndexedDB), mehrere Fenster am selben PC gleichen sich über einen Kanal ab. */
const LOKAL=(()=>{
 const NAME='planspiel-pov',kopie=o=>JSON.parse(JSON.stringify(o)),fehler=code=>Object.assign(Error(code),{code});
 const istObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),mische=(a,n)=>{const r={...a};for(const k in n)r[k]=istObj(n[k])&&istObj(r[k])?mische(r[k],n[k]):n[k];return r};
 // Timer laufen weiter, wenn das Fenster verdeckt ist. Browser bremsen verdeckte Seiten sonst auf einen Takt je Minute
 {const S=setInterval.bind(window),C=clearInterval.bind(window),M=new Map();let w=null;
  try{w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'],{type:'text/javascript'})));w.onmessage=()=>{if(!document.hidden)return;const t=performance.now();for(const[i,e]of[...M])if(M.has(i)&&t-e.z>=e.ms){e.z=t;e.f()}}}catch{w=null}
  if(w){window.setInterval=(f,ms,...a)=>{const e={f:()=>f(...a),ms:Math.max(ms||0,50),z:performance.now()},i=S(()=>{if(document.hidden)return;e.z=performance.now();e.f()},ms);M.set(i,e);return i};window.clearInterval=i=>{M.delete(i);C(i)}}}

 /* Eigene Bilder liegen im Browser und werden unter /_blob/<Kennung> angesprochen. Karten, Schriften und Geräusche lädt die Seite ganz normal */
 const eigen=new Map(),pfad=u=>{const m=/^\/_blob\/([\w-]+)/.exec(String(u?.url||u));return m?'bild/'+m[1]:null};
 const netz=window.fetch.bind(window);
 window.fetch=(u,o)=>{const p=pfad(u);if(!p)return netz(u,o);const e=eigen.get(p);return Promise.resolve(e?new Response(e.blob,{status:200,headers:{'content-type':e.blob.type}}):new Response('',{status:404}))};
 const bildSofort=u=>eigen.get(pfad(u))?.url||u,bild=async u=>bildSofort(u);
 const merkeBild=(i,blob)=>{const p='bild/'+i;if(!eigen.has(p))eigen.set(p,{blob,url:URL.createObjectURL(blob)})};

 /* Datenbank: Spiegel im Speicher, dauerhaft in IndexedDB, andere Fenster erfahren Änderungen über einen Kanal */
 const D=new Map(),hoerer=new Set(),meta={fromCache:false,hasPendingWrites:false};let idb=null,kanal=null,dauerhaft=true;
 const ober=p=>p.slice(0,p.lastIndexOf('/')),snap=p=>({id:p.slice(p.lastIndexOf('/')+1),exists:D.has(p),data:()=>D.has(p)?kopie(D.get(p)):undefined,metadata:meta});
 const liste=c=>{const docs=[...D.keys()].filter(k=>ober(k)===c).sort().map(snap);return{docs,size:docs.length,empty:!docs.length,metadata:meta}};
 const setze=(p,d)=>{if(d===null)D.delete(p);else D.set(p,d);for(const h of[...hoerer])if(h.pfad===p||h.pfad===ober(p))h.los()};
 const laden=()=>new Promise((ok,no)=>{const r=indexedDB.open(NAME,1);r.onupgradeneeded=()=>{r.result.createObjectStore('doks');r.result.createObjectStore('bilder')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(fehler('blocked'))});
 const alles=s=>new Promise((ok,no)=>{const l=[],r=idb.transaction(s).objectStore(s).openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return ok(l);l.push([c.key,c.value]);c.continue()};r.onerror=()=>no(r.error)});
 // Lesen, Zusammenführen und Schreiben in einem Schritt, damit sich zwei Fenster nicht überschreiben
 const schreibe=(p,op,d)=>new Promise((ok,no)=>{let neu;const rechne=alt=>op==='delete'?null:op==='set'?kopie(d):alt===undefined?undefined:mische(alt,kopie(d)),fertig=()=>{setze(p,neu);kanal?.postMessage({p,d:neu});ok()};
  if(!idb){neu=rechne(D.get(p));return neu===undefined?no(fehler('invalid_argument')):fertig()}
  const t=idb.transaction('doks','readwrite'),s=t.objectStore('doks'),r=s.get(p);r.onsuccess=()=>{neu=rechne(r.result);if(neu===undefined)return t.abort();if(neu===null)s.delete(p);else s.put(neu,p)};
  t.oncomplete=fertig;t.onabort=()=>no(fehler(neu===undefined?'invalid_argument':t.error?.name==='QuotaExceededError'?'quota_exceeded':'unavailable'))});
 const lausche=(p,lies,n)=>{let an=true,offen=false;const h={pfad:p,los(){if(offen)return;offen=true;queueMicrotask(()=>{offen=false;if(an)n(lies())})}};hoerer.add(h);h.los();return()=>{an=false;hoerer.delete(h)}};
 const db={doc:p=>({get:async()=>snap(p),set:d=>schreibe(p,'set',d),update:d=>schreibe(p,'update',d),delete:()=>schreibe(p,'delete'),acquire:async o=>({acquired:true,expiresAt:new Date(Date.now()+o.ttlMs).toISOString()}),onSnapshot:n=>lausche(p,()=>snap(p),n)}),
  collection:c=>({get:async()=>liste(c),onSnapshot:n=>lausche(c,()=>liste(c),n)})};
 const assets={upload:async b=>{const i='eigen-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
  if(idb)await new Promise((ok,no)=>{const t=idb.transaction('bilder','readwrite');t.objectStore('bilder').put(b,i);t.oncomplete=ok;t.onabort=()=>no(fehler(t.error?.name==='QuotaExceededError'?'quota_exceeded':'unavailable'))});merkeBild(i,b);kanal?.postMessage({b:i,blob:b});return{id:i}}};
 const downloads={save:async({filename,data})=>{const a=document.createElement('a'),u=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'application/json'}));a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}};
 const bereit=(async()=>{const vor=[];let da=false;const nimm=m=>{if(m.b)merkeBild(m.b,m.blob);else setze(m.p,m.d)};
  try{kanal=new BroadcastChannel(NAME);kanal.onmessage=e=>da?nimm(e.data):vor.push(e.data)}catch{kanal=null}
  try{idb=await laden();idb.onversionchange=()=>idb.close();const[d,b]=await Promise.all([alles('doks'),alles('bilder')]);for(const[k,v]of d)D.set(k,v);for(const[k,v]of b)merkeBild(k,v);navigator.storage?.persist?.().catch(()=>{})}catch(e){console.warn('Kein dauerhafter Speicher',e);idb=null;dauerhaft=false}
  da=true;vor.forEach(nimm)})();
 window.claude={use:async n=>{await bereit;return{db,assets,downloads}[n]||null}};

 /* Zweites Fenster am selben PC statt zweitem Gerät */
 const lage=()=>/^#(ausbilder|teilnehmer)-([a-z0-9]+)$/.exec(location.hash);
 const fenster=z=>{const m=lage();if(!m)return;window.name||='planspiel-'+m[1]+'-'+m[2];const w=open(location.href.split('#')[0]+'#'+z+'-'+m[2],'planspiel-'+z+'-'+m[2],'popup,width='+Math.min(1280,screen.availWidth)+',height='+Math.min(820,screen.availHeight));if(w)w.focus();else toast('Der Browser hat das zweite Fenster verhindert. Bitte erlaube Pop-ups für diese Seite.')};
 addEventListener('DOMContentLoaded',()=>{document.body.classList.add('lokal');
  setInterval(()=>{const m=lage(),k=document.querySelector('.play .top #ck');if(m&&k&&!document.getElementById('lk-f')){const b=document.createElement('span');b.id='lk-f';for(const[z,n]of m[1]==='ausbilder'?[['teilnehmer','Teilnehmer-Fenster'],['beamer','Beamer']]:[['ausbilder','Ausbilder-Fenster']]){const x=document.createElement('button');x.textContent=n;x.title='Öffnet ein weiteres Fenster an diesem PC';x.onclick=e=>{e.stopPropagation();fenster(z)};b.append(x)}k.before(b)}
   // Lagen, Fahrzeiten und Patientenverläufe steuert das Fenster des Ausbilders
   const g=m&&m[1]==='teilnehmer'&&D.get('games/'+m[2]),fehlt=!!g&&g.running&&Date.now()-(g.lz||g.since||0)>75000;let h=document.getElementById('lk-h');if(fehlt&&!h&&k){h=document.createElement('div');h.id='lk-h';h.className='pan';h.setAttribute('role','status');h.innerHTML='<span>Das Fenster des Ausbilders ist zu. Ohne es kommen keine Lagen und Meldungen.</span><button class="main">Ausbilder-Fenster öffnen</button>';h.onclick=e=>{if(e.target.closest('button')){e.stopPropagation();fenster('ausbilder')}};document.body.append(h)}else if(!fehlt&&h)h.remove();
   const s=document.getElementById('lk-s');if(s&&!dauerhaft)s.textContent='Achtung: Dieser Browser speichert hier nichts dauerhaft. Bitte nutze Edge oder Chrome und kein privates Fenster.'},500)});
 return{bild,bildSofort}})();
