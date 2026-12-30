/* ---------- Sicherung ---------- */
// Freitext bleibt wie er ist, alle anderen Zeichenketten sind Kennungen
const FREI=new Set(['m','g','name','lage','t','txt','d','n','label','src','note','word','light','art']);
const putz=(v,k='',tief=0)=>v===null||typeof v==='boolean'?v:typeof v==='number'?(Number.isFinite(v)?v:0):typeof v==='string'?(FREI.has(k)?v.slice(0,5000):v.replace(/[^\w./-]/g,'').slice(0,200)):tief>8||typeof v!=='object'?null:Array.isArray(v)?v.map(x=>putz(x,k,tief+1)):Object.fromEntries(Object.entries(v).filter(([q])=>/^\w{1,40}$/.test(q)&&q!=='__proto__').map(([q,x])=>[q,putz(x,q,tief+1)]));
const sortiert=v=>Array.isArray(v)?v.map(sortiert):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortiert(v[k])])):v;
// Gleicher Inhalt, auch wenn das eigene Bild beim Einlesen eine neue Kennung bekommen hat (bgo)
const abdruck=o=>{const c=putz(clone(o)),b=c.bgo;for(const k of['id','at','bgo'])delete c[k];if(b&&b.neu===c.bg)c.bg=b.alt;return JSON.stringify(sortiert(c))};
const bildText=async i=>{const lies=b=>new Promise((ok,no)=>{const f=new FileReader;f.onload=()=>ok(f.result);f.onerror=no;f.readAsDataURL(b)});
 try{const q=await fetch('/_blob/'+i);if(!q.ok)throw 0;const b=await q.blob();if(!b.type.startsWith('image/'))throw 0;return await lies(b)}
 catch{const m=new Image;m.src=await LOKAL.bild('/_blob/'+i);await m.decode();const c=document.createElement('canvas');c.width=m.naturalWidth;c.height=m.naturalHeight;c.getContext('2d').drawImage(m,0,0);return c.toDataURL('image/jpeg',.92)}};
const zahl=(n,e,m)=>`${n} ${n===1?e:m}`;
async function sichern(S,RG){const bilder={},ohne=[];for(const x of S){const i=x.bg;if(i&&!bilder[i])try{bilder[i]=await bildText(i)}catch{ohne.push(x.name)}}
 const d=new Date,z=n=>String(n).padStart(2,'0');
 await downloads.save({filename:`planspiel-sicherung-${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}.json`,data:JSON.stringify({app:'planspiel-einsatzleitung',format:1,at:Date.now(),szenarien:S,regionen:RG,bilder})});
 return `Gesichert: ${zahl(S.length,'Szenario','Szenarien')} und ${zahl(RG.length,'Region','Regionen')}.`+(ohne.length?` Das eigene Kartenbild fehlt bei: ${ohne.join(', ')}.`:'')}
// Liest eine Sicherung ein. Vorhandenes wird nie überschrieben, Abweichendes kommt als Kopie dazu.
async function einlesen(text,S,RG){let q;try{q=JSON.parse(text)}catch{}
 if(q?.app!=='planspiel-einsatzleitung'||!Array.isArray(q.szenarien)||!Array.isArray(q.regionen))return'Das ist keine Sicherung aus dieser App. Es wurde nichts geändert.';
 if(num(q.format)>1)return'Diese Sicherung stammt aus einer neueren Fassung der App. Bitte die Seite neu laden und noch einmal versuchen.';
 const neu={s:0,r:0},regId={},ohne=[];let da=0,fehl=0;const zus=' (aus Sicherung)',ist=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const ablegen=async(art,alle,x)=>{const alt=/^\w{1,60}$/.test(x.id)?x.id:'',c=putz(x);delete c.id;c.name=String(c.name||'Ohne Namen').slice(0,200);const kopie={...c,name:c.name+zus},a=[abdruck(c),abdruck(kopie)],treffer=alle.find(o=>a.includes(abdruck(o)));
  if(treffer){da++;return[alt,treffer.id]}
  const belegt=!alt||alle.some(o=>o.id===alt),n=belegt?id():alt,e=belegt&&alt?kopie:c,bi=e.bg;
  if(bi){const m=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(q.bilder?.[bi]||'');try{if(!m||!assets)throw 0;const u=await assets.upload(new Blob([Uint8Array.from(atob(m[2]),z=>z.charCodeAt(0))],{type:m[1]}));e.bgo={alt:bi,neu:u.id};e.bg=u.id}catch{e.bg='';e.src='';ohne.push(e.name)}}
  if(await write(art+'/'+n,'set',{...e,at:num(x.at)||Date.now()})){alle.push({...e,id:n});neu[art==='regions'?'r':'s']++;return[alt,n]}fehl++;return[alt,'']};
 const R=[...RG],Z=[...S];
 for(const x of q.regionen)if(ist(x)){const c={...x};for(const k of['manv','words','khs'])c[k]=Array.isArray(c[k])?c[k].filter(ist):[];const[a,n]=await ablegen('regions',R,c);if(a&&n)regId[a]=n}
 for(const x of q.szenarien)if(ist(x)){const c={...x};for(const k of['map','cars','lagen'])if(k in c||k!=='lagen')c[k]=Array.isArray(c[k])?c[k].filter(ist):[];if(!ist(c.spawn))c.spawn={x:120,y:600};if(regId[c.region])c.region=regId[c.region];await ablegen('scenarios',Z,c)}
 return(neu.s||neu.r?`Eingelesen: ${zahl(neu.s,'Szenario','Szenarien')} und ${zahl(neu.r,'Region','Regionen')}.`:fehl?'':'Alles aus dieser Sicherung ist schon vorhanden.')+((neu.s||neu.r)&&da?` ${da} schon vorhanden.`:'')+(fehl?` ${zahl(fehl,'Eintrag konnte','Einträge konnten')} nicht gespeichert werden. Bitte die Datei noch einmal einlesen.`:'')+(ohne.length?` Ohne eigenes Kartenbild: ${ohne.join(', ')}.`:'')}

/* ---------- Hauptmenü ---------- */
// Übung samt Fahrzeugen, Patienten, Plätzen, Lagen, Funk und Protokoll löschen. Zuerst das Zeichen weg, damit offene Geräte nichts mehr aufzeichnen. Die Übung selbst zuletzt, damit sie nach einem Abbruch noch einmal gelöscht werden kann
const uebungWeg=async g=>{if(!await write('games/'+g,'update',{weg:true}))return false;for(const n of SAMMLUNGEN)for(let i=0;i<40;i++){let d;try{d=(await db.collection(`games/${g}/${n}`).get()).docs}catch{toast('Die Übung konnte nicht gelöscht werden. Bitte Verbindung prüfen und noch einmal versuchen.');return false}if(!d.length)break;if(!(await Promise.all(d.map(x=>write(`games/${g}/${n}/${x.id}`,'delete')))).every(Boolean))return false}return write('games/'+g,'delete')};
// Neue Übung aus einem Stand anlegen, für Spielstände und zum Weiterspielen ab einer Stelle. felder: name, stand (Name eines gespeicherten Spielstands)
const uebungAus=async(s,log,felder)=>{const n=id(),t=Math.max(0,Math.round(s.a)),{weg,lz,rueck,stand,ergebnis,fazit,id:_,...g}=s.g,l=[];if(g.ziele)g.ziele=g.ziele.map(z=>({id:z.id,t:z.t})); // Bewertungen gehören zur alten Übung

 for(const k of TEILE)for(const{id:i,...d}of s[k])l.push([`${k}/${i}`,d]);for(const{id:i,...d}of log)if(num(d.at)<=t)l.push(['log/'+i,d]);
 for(let i=0;i<l.length;i+=20)if(!(await Promise.all(l.slice(i,i+20).map(([p,d])=>write(`games/${n}/${p}`,'set',clone(d))))).every(Boolean))return null;
 return await write('games/'+n,'set',{...clone(g),running:false,base:t,since:0,at:Date.now(),code:neuCode(),...felder})?n:null};
// Alles zu einer gespeicherten Übung einmal lesen
const uebungLesen=async i=>{const d=await db.doc('games/'+i).get();if(!d.exists)return null;const g=clone(d.data()),r={a:gameTime(g),g};for(const k of[...TEILE,'log'])r[k]=(await db.collection(`games/${i}/${k}`).get()).docs.map(d=>({...d.data(),id:d.id}));return r};
const wann=t=>new Date(num(t)).toLocaleString('de-DE',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})+' Uhr';
