/* Planspiel Einsatzleitung: Menü, Szenario-Editor, Ausbilder- und Teilnehmeransicht */
const SAMPLE={name:'Beispiel: Unfall auf der Landstraße',lage:'Zwei PKW sind auf der Kreuzung am Ortsrand zusammengestoßen. Mehrere Personen sind verletzt, eine ist eingeklemmt. Aus einem Motorraum steigt Rauch auf.',light:'tag',spawn:{x:120,y:600},map:[
{k:'water',x:1080,y:700,w:480,h:270},{k:'trees',x:40,y:40,w:430,h:300},{k:'trees',x:60,y:720,w:420,h:240},{k:'trees',x:1290,y:40,w:270,h:170},
{k:'road',x:0,y:500,x2:1600,y2:500},{k:'road',x:760,y:0,x2:760,y2:1000},{k:'lot',x:930,y:290,w:300,h:130},
{k:'house',x:930,y:80,w:190,h:140,t:'Gasthof'},{k:'house',x:1310,y:290,w:200,h:120,t:'Werkstatt'},{k:'house',x:540,y:640,w:130,h:160,t:'Wohnhaus'},
{k:'crash',x:725,y:480,r:20},{k:'crash',x:815,y:535,r:-160},{k:'fire',x:845,y:520},
{k:'person',x:690,y:432,kat:1,d:'Im Fahrzeug eingeklemmt, nicht ansprechbar, atmet schnell und flach.'},{k:'person',x:680,y:575,kat:2,d:'Oberschenkel gebrochen, starke Schmerzen, ansprechbar.'},{k:'person',x:870,y:595,kat:2,d:'Bauchschmerzen, blass, ansprechbar, Puls 110.'},{k:'person',x:930,y:575,kat:3,d:'Unterarm gebrochen, gehfähig.'},{k:'person',x:850,y:440,kat:3,d:'Prellungen und Schnittwunden, gehfähig.'}],
cars:[{type:'hlf20',label:'HLF 20 1',x:520,y:522,r:0},{type:'rtw',label:'RTW 1',x:350,y:522,r:0}]};
// Plätze der Einsatzstelle: Kennung, Name, Kartenfarbe, dunkle Farbe für die Beschriftung
const ZONES=[['br','Bereitstellungsraum','#2f7de0','#1b57a6'],['pa','Patientenablage','#ff7a2e','#b04a0c'],['bhp','Behandlungsplatz','#ff4650','#b5121b'],['rmhp','Rettungsmittelhalteplatz','#2fb7c9','#11707e'],['lz','Ladezone','#e6f24a','#666d00'],['hlp','Hubschrauberlandeplatz','#f6b91a','#8a6100'],['el','Einsatzleitung (ÖEL)','#ffffff','#3b4046'],['ueg','Übergabepunkt','#ff9ec4','#a1366a'],['bst','Betreuungsstelle','#58c46a','#26743a'],['anl','Anlaufstelle Betroffene','#9be08f','#3e7a33'],['tot','Ablage Verstorbene','#33363a','#1c1e20'],['gb','Gefahrenbereich','#ff2020','#a30000'],['ab','Absperrbereich','#ffd23c','#7f6400'],['deko','Dekontaminationsplatz','#b07cf0','#6b35b3'],['pr','Pressesammelstelle','#b7bec5','#555c63']];
const ZN=Object.fromEntries(ZONES.map(z=>[z[0],{n:z[1],c:z[2],d:z[3]}]));
const KAT=['Ungesichtet','SK I','SK II','SK III','SK IV','Verstorben','Betroffen'],KATT=['','akut vital bedroht','schwer verletzt','leicht verletzt','abwartende Behandlung','','unverletzt'];
// Vorlage. Stichworte (stichworte.js), Fahrzeuge, Fahrzeiten und Kapazitäten sind Beispielwerte.
const REGION={name:'Region Göttingen',eta:8,
words:KRL,
manv:[['MANV 10',5,10,{orgl:1,lna:1,rtw:4,ktw:1,nef:2}],['MANV 20',11,20,{orgl:1,lna:1,elw1:1,rtw:7,ktw:3,nef:3,gwsan:1,rth:1}],['MANV 50',21,50,{orgl:1,lna:1,elw1:1,rtw:12,ktw:8,nef:5,gwsan:2,mtf:2,rth:2}],['MANV über 50',51,999,{orgl:1,lna:1,elw1:2,rtw:18,ktw:12,nef:8,gwsan:4,mtf:4,rth:3}]].map(m=>({n:m[0],von:m[1],bis:m[2],cars:m[3]})),
khs:[['Universitätsmedizin Göttingen',15,6,4,6,10],['Ev. Krankenhaus Göttingen-Weende',15,'',1,3,8],['Helios Klinik Northeim',25,'',1,2,6],['Helios Klinik Herzberg/Osterode',35,'',1,2,6],['Krankenhaus St. Martini Duderstadt',35,'',0,2,5],['Eichsfeld Klinikum Heiligenstadt',35,'',1,2,5],['Asklepios Harzklinik Goslar',60,15,1,3,6],['Klinikum Kassel',45,12,3,5,8]].map(k=>({n:k[0],min:k[1],fl:k[2],k1:k[3],k2:k[4],k3:k[5]}))};
const pack=c=>Object.entries(c||{}).filter(([t,n])=>CAR[t]&&num(n)>0).map(([t,n])=>`${num(n)} ${CAR[t].k}`).join(', ')||'keine Fahrzeuge';
const TOOLS=[['sel','Auswählen'],['road','Straße'],['lot','Platz'],['house','Gebäude'],['halle','Lagerhalle'],['trees','Bäume'],['water','Wasser'],['crash','Unfall-PKW'],['fire','Feuer'],['person','Patient'],['text','Beschriftung'],['spawn','Anfahrt']],DRAG=['road','lot','house','halle','trees','water'],NAME=Object.fromEntries(TOOLS);
const LIGHTS=[['tag','Tag'],['abend','Abend'],['nacht','Nacht']];

// Wetter und eingespielte Lagen
const WX=[['klar','Klar'],['wolken','Bewölkt'],['regen','Regen'],['gewitter','Gewitter'],['nebel','Nebel'],['schnee','Schnee']],WIND=['Windstill','Mäßiger Wind','Starker Wind','Sturm'],AUS=[[0,'Nord'],[45,'Nordost'],[90,'Ost'],[135,'Südost'],[180,'Süd'],[225,'Südwest'],[270,'West'],[315,'Nordwest']],WXN=Object.fromEntries(WX),AUSN=Object.fromEntries(AUS);
const wxOf=w=>({art:WXN[w?.art]?w.art:'klar',wind:clamp(num(w?.wind,1),0,3),aus:AUSN[w?.aus]?+w.aus:270,temp:clamp(num(w?.temp,15),-30,45)});
const wxKurz=w=>`${WXN[wxOf(w).art]}, ${wxOf(w).temp} °C`.replace('-','−'),wxText=w=>(w=wxOf(w),`${wxKurz(w)}, ${w.wind?`${['','mäßiger Wind','starker Wind','Sturm'][w.wind]} aus ${AUSN[w.aus]}`:'windstill'}`);
const opt=(l,v)=>l.map(([k,t])=>`<option value="${k}" ${String(k)===String(v)?'selected':''}>${t}</option>`).join('');
const wxBox=()=>`<h2>Wetter</h2><div class="seg" role="group" aria-label="Wetter">${WX.map(x=>`<button data-wx="${x[0]}">${x[1]}</button>`).join('')}</div><div class="wxr"><label>Wind<select data-w="wind">${opt(WIND.map((t,i)=>[i,t]))}</select></label><label>Wind aus<select data-w="aus">${opt(AUS)}</select></label><label>Grad °C<input type="number" min="-30" max="45" data-w="temp"></label></div>`;
const setWx=w=>{w=wxOf(w);World.wetter(w);$$('[data-wx]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.wx===w.art));$$('[data-w]').forEach(i=>{if(i!==document.activeElement||i.tagName==='SELECT')i.value=w[i.dataset.w]})};
// Bei Schnee muss es kalt sein, bei Regen und Gewitter nicht frieren
const wxArt=(w,a)=>{w={...wxOf(w),art:a};if(a==='schnee'&&w.temp>1)w.temp=-2;if((a==='regen'||a==='gewitter')&&w.temp<1)w.temp=8;return w};
const wxFeld=(w,d)=>d.dataset.w==='temp'?(d.value===''?null:wxOf({...wxOf(w),temp:Math.round(num(d.value))})):wxOf({...wxOf(w),[d.dataset.w]:+d.value});
const wxMit=(w,x)=>{let n=x?.art?wxArt(w,x.art):wxOf(w);if(x&&x.wind!==''&&x.wind!=null)n.wind=+x.wind;if(x&&x.aus!==''&&x.aus!=null)n.aus=+x.aus;return n};
const keinFlug=w=>['nebel','gewitter'].includes(wxOf(w).art)||wxOf(w).wind===3;
const LEGT=['crash','fire','person','text'];
const lagInh=l=>{const e=l.els||[],n=k=>e.filter(x=>x.k===k).length,q=[['person','Patient','Patienten'],['fire','Feuer','Feuer'],['crash','Unfall-PKW','Unfall-PKW'],['text','Beschriftung','Beschriftungen'],['wagen','Objekt','Objekte'],['quelle','Ausbreitung','Ausbreitungen']].filter(x=>n(x[0])).map(x=>`${n(x[0])} ${x[n(x[0])>1?2:1]}`);const w=l.w||{};if(w.art)q.push(WXN[w.art]);if(w.wind!==''&&w.wind!=null)q.push(WIND[w.wind]);if(w.aus!==''&&w.aus!=null)q.push('Wind aus '+AUSN[w.aus]);if(l.light)q.push(LIGHTS.find(x=>x[0]===l.light)?.[1]);return q.filter(Boolean).join(', ')};

