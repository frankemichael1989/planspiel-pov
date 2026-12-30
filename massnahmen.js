/* ---------- Lernmodi: Maßnahmenkatalog, Erkennung, Aufgabenliste (Präfix lm-) ---------- */
// Szenario und Übung tragen modus ('' freies Spiel, 'manv', 'rd', 'fw'), stufe und massn = die Anpassung der Liste {aus:[id], soll:{id:Minuten}, neu:[{id,n,soll}]}.
// Die Inhalte stützen sich auf die Quellen in LM_Q. Alle Sollzeiten sind Übungswerte, dafür gibt es keine Vorschrift.
const LM_MODI=[['','Freies Spiel'],['manv','MANV-Führung'],['rd','Rettungsdienst'],['fw','Feuerwehr']];
const LM_STUFEN={manv:[['orgl','Organisatorischer Leiter (OrgL)'],['lna','Leitender Notarzt (LNA)']],rd:[['rtw','Erster Rettungswagen (RTW)'],['nef','Erstes Notarzteinsatzfahrzeug (NEF)']],fw:[['gf','Gruppenführer'],['zf','Zugführer'],['el','Einsatzleiter'],['bm','Brandmeister (Führungsaufsicht)']]};
const LM_Q={f100:'FwDV 100 „Führung und Leitung im Einsatz“, Stand 1999 mit Änderungen 2005',f3:'FwDV 3 „Einheiten im Lösch- und Hilfeleistungseinsatz“, Stand 2008',
 nds:'RdErl. des Nds. Innenministeriums „Örtliche Einsatzleitung“ vom 3.11.2010 (Nds. MBl. 2011 S. 104)',goe:'Handbuch MANV Stadt und Landkreis Göttingen, Version 1.2 vom 20.6.2011',
 saar:'Rahmenkonzept MANV Saarland, Einsatzablauf Rettungsdienst, Version 3.3, Stand 03/2025',by:'Bayerische MAN-Richtlinie 2025, Checklisten Einsatztaktik',ueb:'Übungswert, ohne Beleg in den genannten Unterlagen'};

/* Erkennung aus Protokoll und Funk. Es zählen nur Handlungen der Teilnehmer (w 't'), nichts vom Ausbilder Vorbereitetes. Ergebnis: Übungszeit in ms oder null */
const lmMin=l=>l.length?Math.min(...l):null,lmZeit=l=>lmMin(l.map(e=>num(e.at)));
const lmLog=(log,k,re)=>lmZeit((log||[]).filter(l=>l.w==='t'&&l.k===k&&re.test(l.t||'')));
const lmFunk=(s,f)=>lmZeit((s.msgs||[]).filter(m=>m.from==='t'&&f(m,m.t||'')));
// Zur Leitstelle oder Einsatzleitung, ohne die selbst erzeugten Sprüche zu Nachforderung und Transport
const lmMeldung=(m,t)=>(!m.an||m.an==='el')&&m.k==='text'&&(!!m.vor||!/^Wir fordern| transportiert Patient /.test(t));
const lmPlatz=(...k)=>(s,log)=>lmMin(k.map(k=>lmLog(log,'pl',new RegExp('^'+ZN[k].n.replace(/[()]/g,'\\$&')+' eingerichtet\\.$'))).filter(v=>v!=null));
const lmSicht=(log,p)=>(log||[]).filter(l=>l.w==='t'&&l.k==='pa'&&l.p===p);
const lmStufeBei=(log,p,at)=>num(lmSicht(log,p).filter(l=>num(l.at)<=at).sort((a,b)=>num(a.at)-num(b.at)||num(a.ts)-num(b.ts)).pop()?.s);
const LM_AUTO={
 rm:['Erste Rückmeldung an die Leitstelle',s=>lmFunk(s,lmMeldung)],
 lage:['Lagemeldung mit Vorlage gesendet',s=>lmFunk(s,s.g&&!MASSN[s.g.modus]?lmMeldung:m=>m.vor==='lage')],
 manv:['MANV-Stufe ausgelöst',s=>lmFunk(s,m=>m.k==='manv')],
 nachf:['Kräfte nachgefordert',s=>lmFunk(s,(m,t)=>m.k==='manv'||m.k==='word'||/^Wir fordern/.test(t))],
 na:['Notarzt nachgefordert',s=>lmFunk(s,(m,t)=>/^Wir fordern.*\b(NEF|NAW|RTH)\b/.test(t))],
 arzt:['Notarzt an der Einsatzstelle',(s,log)=>lmMin([lmZeit((log||[]).filter(l=>l.k==='kr'&&/^(NEF|NAW|RTH)\b.* an der Einsatzstelle eingetroffen\.$/.test(l.t||''))),(s.cars||[]).some(c=>['nef','naw','rth'].includes(c.type)&&c.st==='on'&&!c.eta)?0:null].filter(v=>v!=null))],
 sicht1:['Erste Sichtung',(s,log)=>lmZeit((log||[]).filter(l=>l.w==='t'&&l.k==='pa'&&l.p))],
 sicht:['Alle Patienten gesichtet',(s,log)=>{const l=(s.pats||[]).map(p=>lmZeit(lmSicht(log,p.id)));return l.length&&l.every(v=>v!=null)?Math.max(...l):null}],
 pa:['Patientenablage eingerichtet',lmPlatz('pa')],
 bhp:['Behandlungsplatz eingerichtet',(s,log)=>lmMin([lmPlatz('bhp')(s,log),lmLog(log,'pl',/^Beh\.-Zelt.* aufgebaut\.$/)].filter(v=>v!=null))],
 br:['Bereitstellungsraum festgelegt',lmPlatz('br')],
 rmhp:['Rettungsmittelhalteplatz festgelegt',lmPlatz('rmhp')],
 lz:['Ladezone festgelegt',lmPlatz('lz')],
 el:['Einsatzleitung eingerichtet',lmPlatz('el')],
 absp:['Gefahren- oder Absperrbereich festgelegt',(s,log)=>lmMin([lmPlatz('gb','ab')(s,log),lmLog(log,'kr',/^Absperrband.* (ausgelegt|aufgebaut)/),lmLog(log,'la',/^Absperrband.* (ausgelegt|aufgebaut)/)].filter(v=>v!=null))],
 bst:['Betreuungsstelle eingerichtet',lmPlatz('bst','anl')],
 presse:['Pressesammelstelle festgelegt',lmPlatz('pr')],
 abs:['Einsatzabschnitte gebildet',(s,log)=>lmLog(log,'pl',/^Abschnitt.* eingerichtet\.$/)],
 schlauch:['Schlauchleitung ausgelegt',(s,log)=>lmLog(log,'kr',/^(?=.*(schlauch|leitung)).* ausgelegt \(/i)],
 trans1:['Erster Transport SK I',(s,log)=>lmZeit((log||[]).filter(l=>l.w==='t'&&l.k==='tr'&&lmStufeBei(log,l.p,num(l.at))===1))],
 trans12:['Alle SK I und SK II transportiert',(s,log)=>{const P=(s.pats||[]).filter(p=>[1,2].includes(num(p.s))),l=P.map(p=>p.st==='tr'?lmZeit((log||[]).filter(l=>l.k==='tr'&&l.p===p.id)):null);return P.length&&l.every(v=>v!=null)?Math.max(...l):null}]};
const MASSN_ALLE=Object.entries(LM_AUTO).map(([id,[n]])=>({id,n}));

/* Katalog. Zeile: id, Name, Phase, Sollzeit in Minuten ('' ohne), Quelle. Kennungen aus LM_AUTO erkennt die App selbst, alle anderen werden abgehakt */
const lmL=z=>z.map(([id,n,wo,soll,q])=>({id,n,wo,soll,q,auto:LM_AUTO[id]?.[1]||null}));
const MASSN={
 manv:{orgl:lmL([['eigen','Eigenschutz beachtet und Kennzeichnung angelegt','Ankunft','','nds saar'],['erk','Lage aus taktischer Sicht erkundet','Ankunft',5,'nds f100'],['rm','Erste Rückmeldung an die Leitstelle','Ankunft',5,'saar by'],['manv','MANV-Stufe ausgelöst oder bestätigt','Ankunft',5,'saar goe'],
   ['absp','Gefahren- oder Absperrbereich festgelegt','Raumordnung',10,'f100'],['pa','Patientenablage festgelegt','Raumordnung',10,'nds goe'],['br','Bereitstellungsraum festgelegt','Raumordnung',10,'saar goe'],['bhp','Behandlungsplatz festgelegt','Raumordnung',20,'nds goe'],['rmhp','Rettungsmittelhalteplatz festgelegt','Raumordnung',20,'goe'],['lz','Ladezone festgelegt','Raumordnung',25,'goe'],
   ['abs','Einsatzabschnitte gebildet','Führung',20,'f100'],['befehl','Aufträge an die Kräfte erteilt','Führung','','f100'],['lage','Lagemeldung mit Patientenzahlen gesendet','Führung',15,'f100 saar'],['trans1','Abtransport SK I begonnen','Transport',30,'nds']]),
  lna:lmL([['eigen','Eigenschutz beachtet und Kennzeichnung angelegt','Ankunft','','saar'],['uebern','Vom ersten Notarzt übernommen und mit OrgL abgestimmt','Ankunft',5,'by saar'],['erk','Lage aus medizinischer Sicht beurteilt','Ankunft',5,'nds f100'],['rm','Erste Rückmeldung an die Leitstelle','Ankunft',5,'saar by'],
   ['sicht1','Sichtung begonnen','Sichtung',5,'nds'],['sicht','Alle Patienten gesichtet','Sichtung',15,'nds'],['prio','Behandlungsprioritäten festgelegt','Versorgung','','nds goe'],['pa','Patientenablage eingerichtet','Versorgung',10,'goe'],['nachf','Ärzte und Rettungsmittel nachgefordert','Versorgung',10,'saar'],['bhp','Behandlungsplatz eingerichtet','Versorgung',20,'goe'],
   ['lage','Lagemeldung mit Patientenzahlen gesendet','Führung',15,'f100 saar'],['ziel','Transportprioritäten und Zielkliniken festgelegt','Transport','','nds goe'],['trans1','Erster Patient SK I abtransportiert','Transport',30,'nds'],['trans12','Alle SK I und SK II abtransportiert','Transport',60,'nds']])},
 rd:{rtw:lmL([['eigen','Eigenschutz beachtet','Ankunft','','by'],['stell','Fahrzeug sicher abgestellt und Abfahrt freigehalten','Ankunft','','saar by'],['erk','Einsatzstelle erkundet','Ankunft',2,'saar f100'],['rm','Lage auf Sicht an die Leitstelle','Ankunft',3,'saar by'],
   ['sicht1','Vorsichtung begonnen','Patienten',3,'saar by'],['na','Notarzt nachgefordert','Patienten',5,'ueb'],['nachf','Weitere Kräfte nachgefordert','Patienten',5,'saar'],['arzt','Notarzt an der Einsatzstelle','Patienten','','ueb'],['sicht','Alle Patienten gesichtet','Patienten',10,'saar'],['pa','Patientenablage festgelegt','Patienten',10,'saar by'],
   ['lage','Lagemeldung mit Patientenzahlen gesendet','Führung',10,'saar f100'],['ueber','An OrgL oder LNA übergeben','Führung','','by']]),
  nef:lmL([['eigen','Eigenschutz beachtet','Ankunft','','by'],['abspr','Mit erstem RTW und Feuerwehr abgestimmt','Ankunft',3,'saar by'],['erk','Medizinische Lage beurteilt','Ankunft',3,'by'],['rm','Rückmeldung an die Leitstelle','Ankunft',5,'saar'],
   ['sicht1','Sichtung begonnen','Patienten',3,'by'],['sicht','Alle Patienten gesichtet','Patienten',10,'saar'],['sofort','Lebensrettende Sofortmaßnahmen angeordnet','Patienten','','saar'],['pa','Patientenablage festgelegt','Patienten',10,'saar'],['nachf','Kräfte nachgefordert','Führung',8,'saar'],['lage','Lagemeldung mit Patientenzahlen gesendet','Führung',10,'saar f100'],
   ['trans1','Erster Patient SK I abtransportiert','Transport',25,'saar'],['ueber','An den LNA übergeben','Führung','','by saar']])},
 fw:{gf:lmL([['stell','Fahrzeug aufgestellt und Einsatzstelle gesichert','Ankunft','','f3'],['erk','Lage erkundet','Ankunft',3,'f3 f100'],['rm','Lage auf Sicht an die Leitstelle','Ankunft',3,'f100'],['befehl','Einsatzbefehl an die Mannschaft gegeben','Einsatz',5,'f3'],
   ['retten','Menschenrettung eingeleitet','Einsatz',5,'f3'],['sitr','Atemschutzüberwachung und Sicherheitstrupp sichergestellt','Einsatz','','f3'],['absp','Gefahren- oder Absperrbereich festgelegt','Einsatz',8,'f3'],['schlauch','Wasserversorgung aufgebaut','Einsatz',8,'f3'],['nachf','Weitere Kräfte nachgefordert','Führung',8,'f100'],['lage','Folgemeldung an die Leitstelle gesendet','Führung',10,'f100']]),
  zf:lmL([['erk','Lage erkundet und beurteilt','Ankunft',5,'f100'],['rm','Rückmeldung an die Leitstelle','Ankunft',5,'f100'],['befehl','Befehl an die Einheitsführer gegeben','Führung',8,'f3'],['abs','Einsatzabschnitte gebildet','Führung',10,'f100'],
   ['br','Bereitstellungsraum festgelegt','Raumordnung',10,'f100'],['absp','Gefahren- oder Absperrbereich festgelegt','Raumordnung',8,'f3'],['sitr','Sicherheitstrupps sichergestellt','Einsatz','','f3'],['schlauch','Wasserversorgung aufgebaut','Einsatz',10,'f3'],['nachf','Kräfte nachgefordert oder Stichwort erhöht','Führung',10,'f100'],
   ['abspr','Mit Rettungsdienst und Polizei abgestimmt','Führung','','f100'],['lage','Lagemeldung an die Leitstelle gesendet','Führung',15,'f100']]),
  el:lmL([['uebern','Einsatzleitung übernommen und bekanntgegeben','Ankunft',5,'f100'],['erk','Lage erkundet und beurteilt','Ankunft',8,'f100'],['rm','Rückmeldung an die Leitstelle','Ankunft',8,'f100'],['el','Einsatzleitung (Befehlsstelle) eingerichtet','Führung',10,'f100'],
   ['abs','Einsatzabschnitte gebildet','Führung',15,'f100'],['befehl','Aufträge an die Abschnittsleiter erteilt','Führung',15,'f100'],['absp','Gefahren- oder Absperrbereich festgelegt','Raumordnung',10,'f100'],['br','Bereitstellungsraum festgelegt','Raumordnung',15,'f100'],
   ['nachf','Kräfte nachgefordert oder Stichwort erhöht','Führung',15,'f100'],['lage','Lagemeldung an die Leitstelle gesendet','Führung',20,'f100'],['kontr','Lage erneut festgestellt und Aufträge kontrolliert','Führung',30,'f100']]),
  bm:lmL([['info','Lage beim Einsatzleiter erfragt','Ankunft',5,'f100'],['uebern','Über Übernahme der Einsatzleitung entschieden','Ankunft',10,'f100'],['el','Einsatzleitung (Befehlsstelle) eingerichtet','Führung',15,'f100'],['abs','Einsatzabschnitte gebildet','Führung',20,'f100'],
   ['br','Bereitstellungsraum festgelegt','Führung',20,'f100'],['nachf','Führungseinheit oder Kräfte nachgefordert','Führung',20,'f100'],['lage','Lagemeldung an die Leitstelle gesendet','Führung',20,'f100'],['abspr','Mit anderen Organisationen und Behörden abgestimmt','Führung','','f100'],
   ['presse','Pressesammelstelle festgelegt','Nachgeordnet',30,'ueb'],['abloes','Ablösung und Versorgung geplant','Nachgeordnet','','f100']])}};

/* Liste einer Übung oder eines Szenarios */
const lmStufe=x=>(LM_STUFEN[x?.modus]||[]).find(s=>s[0]===x.stufe)||LM_STUFEN[x?.modus]?.[0];
const lmKatalog=x=>MASSN[x?.modus]?.[lmStufe(x)[0]]||[];
const lmSoll=v=>v===''||v==null?'':clamp(num(v),0,600);
const massnListe=x=>{if(!MASSN[x?.modus])return[];const a=x.massn||{};return[...lmKatalog(x).filter(m=>!(a.aus||[]).includes(m.id)).map(m=>({...m,soll:lmSoll(a.soll&&m.id in a.soll?a.soll[m.id]:m.soll)})),...(a.neu||[]).filter(m=>m.n).map(m=>({id:m.id,n:m.n,wo:'Zusätzlich',soll:lmSoll(m.soll),auto:null}))]};
const lmTitel=x=>`${LM_MODI.find(m=>m[0]===x.modus)?.[1]}, ${lmStufe(x)[1]}`;
// Felder, die eine neue Übung aus dem Szenario übernimmt. Ohne Lernmodus bleibt alles wie bisher
const massnFelder=s=>MASSN[s?.modus]?{modus:s.modus,stufe:lmStufe(s)[0],...(s.massn?{massn:clone(s.massn)}:{})}:{};
// Früheste Zeit aus Erkennung und abgehaktem Eintrag
const massnErledigt=(id,stand,log)=>{const l=[LM_AUTO[id]?.[1](stand,log),lmZeit((log||[]).filter(l=>l.k==='lm'&&l.m===id))].filter(v=>v!=null);return lmMin(l)};
const lmUhr=ms=>mmss(Math.max(0,ms-999));

/* Vorlagen für die Meldung an die Leitstelle. Felder nach saar und by, Grundsätze für Meldungen nach f100 */
const LM_FELD={ort:['Einsatzstelle','Wo genau?'],was:['Lage','Was ist passiert?'],mensch:['Menschen','Wie viele sind betroffen oder in Gefahr?'],sk1:['SK I','Anzahl'],sk2:['SK II','Anzahl'],sk3:['SK III','Anzahl'],tot:['Verstorbene','Anzahl'],betr:['Betroffene','Anzahl'],gef:['Gefahren','Feuer, Verkehr, Gefahrstoff …'],tun:['Maßnahmen','Was läuft schon?'],weg:['Anfahrt','Wohin sollen nachrückende Kräfte?'],nach:['Nachforderung','Was brauchst du noch?']};
const LM_VORL={manv:[['auf','Lage auf Sicht',['ort','was','mensch','gef','weg','nach']],['lage','Lagemeldung MANV',['ort','was','sk1','sk2','sk3','tot','betr','gef','tun','weg','nach']]],
 rd:[['auf','Lage auf Sicht',['ort','was','mensch','gef','weg','nach']],['lage','Lagemeldung',['ort','was','sk1','sk2','sk3','tot','betr','tun','nach']]],
 fw:[['auf','Lage auf Sicht',['ort','was','mensch','gef','weg','nach']],['lage','Lagemeldung',['ort','was','mensch','gef','tun','nach']]]};
const lmSpruch=(titel,f)=>`${titel}. ${f.filter(x=>x[1].trim()).map(([n,v])=>`${n}: ${v.trim().replace(/[.\s]+$/,'')}.`).join(' ')}`;

/* ---------- Szenario-Editor ---------- */
let lmZeig=null;const massnNeu=()=>lmZeig?.(); // nach dem Einsetzen einer Vorlage
function massnEditor(szen,speichern){let box=null;lmZeig=()=>box?.isConnected&&zeigen();
 const uhr=setInterval(()=>{const s=szen(),vor=$('#aw-lz')?.closest('section');if(!s||!vor)return;clearInterval(uhr);box=document.createElement('section');box.id='lm-ed';vor.after(box);zeigen();
  box.onchange=aendern;box.oninput=tippen;box.onclick=druck},150);subs.push(()=>clearInterval(uhr));
 const anp=()=>{const s=szen();s.massn??={};s.massn.aus??=[];s.massn.soll??={};s.massn.neu??=[];return s.massn};
 function zeigen(){const s=szen(),m=MASSN[s.modus]?s.modus:'',a=s.massn||{},K=m?lmKatalog(s):[],q=[...new Set(K.flatMap(k=>k.q.split(' ')))];
  box.innerHTML=`<h2>Lernmodus</h2><label>Lernmodus<select id="lm-modus">${opt(LM_MODI,m)}</select></label>`+(!m?'<p class="mute">Im freien Spiel gibt es keine Aufgabenliste.</p>':`<label>Stufe<select id="lm-stufe">${opt(LM_STUFEN[m],lmStufe(s)[0])}</select></label><p class="mute">Erwartete Maßnahmen mit Sollzeit in Minuten. Die Sollzeiten sind Übungswerte. Abgewählte Punkte fallen weg.</p><div class="lm-liste">${K.map(k=>{const an=!(a.aus||[]).includes(k.id);return`<div class="lm-ez${an?'':' lm-weg'}"><label class="lm-an"><input type="checkbox" data-lman="${k.id}" ${an?'checked':''}><span>${esc(k.n)}<small>${k.auto?'Wird erkannt':'Zum Abhaken'}</small></span></label><input type="number" min="0" max="600" data-lmz="${k.id}" aria-label="Sollzeit in Minuten: ${esc(k.n)}" placeholder="Min." value="${a.soll&&k.id in a.soll?a.soll[k.id]:k.soll}"></div>`}).join('')}${(a.neu||[]).map((k,i)=>`<div class="lm-ez lm-eigen"><input data-lmn="${i}" maxlength="80" aria-label="Eigene Maßnahme" placeholder="Eigene Maßnahme" value="${esc(k.n)}"><input type="number" min="0" max="600" data-lme="${i}" aria-label="Sollzeit in Minuten" placeholder="Min." value="${k.soll??''}"><button type="button" data-lmx="${i}" aria-label="Eigene Maßnahme löschen">✕</button></div>`).join('')}</div><div><button type="button" data-lmneu>Maßnahme ergänzen</button></div><details class="lm-quellen"><summary>Quellen der Liste</summary><ul>${q.map(k=>`<li>${esc(LM_Q[k])}</li>`).join('')}</ul></details>`)}
 function aendern(e){const s=szen(),t=e.target;if(t.id==='lm-modus'||t.id==='lm-stufe'){if(t.id==='lm-modus'){s.modus=t.value;s.stufe=LM_STUFEN[t.value]?.[0][0]||''}else s.stufe=t.value;delete s.massn;speichern();zeigen();$('#'+t.id).focus()}
  else if(t.dataset.lman){const a=anp();a.aus=a.aus.filter(x=>x!==t.dataset.lman);if(!t.checked)a.aus.push(t.dataset.lman);t.closest('.lm-ez').classList.toggle('lm-weg',!t.checked);speichern()}}
 function tippen(e){const t=e.target,d=t.dataset;if(d.lmz)anp().soll[d.lmz]=lmSoll(t.value);else if(d.lmn!==undefined)anp().neu[+d.lmn].n=t.value;else if(d.lme!==undefined)anp().neu[+d.lme].soll=lmSoll(t.value);else return;speichern()}
 function druck(e){const b=e.target.closest('button');if(!b)return;if(b.dataset.lmneu!==undefined){anp().neu.push({id:'e_'+id(),n:'',soll:''});speichern();zeigen();$$('[data-lmn]')[anp().neu.length-1].focus()}else if(b.dataset.lmx!==undefined){anp().neu.splice(+b.dataset.lmx,1);speichern();zeigen()}}}

/* ---------- Übung: Teilnehmer und Ausbilder ---------- */
function massnSpiel(gid,boss,api){let log=[],logDa=false,box=null,form=null,tabKnopf=null,sig='',fsig='';
 watch(db.collection(`games/${gid}/log`),s=>{log=s.docs.map(d=>({...d.data(),id:d.id}));if(!s.metadata.fromCache)logDa=true;zeichne()});
 const uhr=setInterval(()=>zeichne(),500);subs.push(()=>clearInterval(uhr));
 const weg=()=>{box?.remove();form?.remove();tabKnopf?.remove();box=form=tabKnopf=null;sig=fsig=''};
 // Aufbau erst, wenn die Übung einen Lernmodus hat
 function bauen(g){if(box&&box.isConnected)return true;const tabs=$('.side .tabs');if(!tabs)return false;box=document.createElement('section');box.className='lm-box';box.onclick=druck;box.onchange=schalten;
  if(boss){const p=$('[data-p=lage]');if(!p)return false;p.prepend(box);return true}
  const p=document.createElement('div');p.dataset.p='lm';p.hidden=true;p.append(box);tabKnopf=document.createElement('button');tabKnopf.setAttribute('role','tab');tabKnopf.dataset.pane='lm';tabKnopf.setAttribute('aria-selected','false');tabKnopf.textContent='Aufgaben';
  tabs.classList.add('lm-fuenf');tabs.children[0].after(tabKnopf);$('.side').append(p);return true}
 function vorlage(g){const funk=$('[data-p=funk]');if(boss||!funk)return;if(form&&form.isConnected&&fsig===g.modus)return;form?.remove();fsig=g.modus;form=document.createElement('section');form.className='lm-meld';
  form.innerHTML=`<h2>Meldung nach Vorlage</h2><div class="lm-wahl" role="group" aria-label="Vorlage">${LM_VORL[g.modus].map(([k,n])=>`<button type="button" data-lmv="${k}" aria-pressed="false">${n}</button>`).join('')}</div><div class="lm-felder" hidden></div>`;funk.firstElementChild.after(form);
  let art='';const F=form.querySelector('.lm-felder');
  form.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const v=LM_VORL[g.modus];
   if(b.dataset.lmv){art=art===b.dataset.lmv?'':b.dataset.lmv;form.querySelectorAll('[data-lmv]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.lmv===art));F.hidden=!art;if(art)F.innerHTML=v.find(x=>x[0]===art)[2].map(k=>`<label class="${k.startsWith('sk')||k==='tot'||k==='betr'?'lm-kurz':''}">${LM_FELD[k][0]}<input data-lmf="${k}" maxlength="${k.startsWith('sk')||k==='tot'||k==='betr'?6:120}" ${k.startsWith('sk')||k==='tot'||k==='betr'?'inputmode="numeric"':''} autocomplete="off" placeholder="${LM_FELD[k][1]}"></label>`).join('')+'<button type="button" class="main" data-lms>Als Funkspruch senden</button>'}
   else if(b.dataset.lms!==undefined){const x=v.find(x=>x[0]===art),w=[...F.querySelectorAll('[data-lmf]')].map(i=>[LM_FELD[i.dataset.lmf][0],i.value]);if(!api.stand().g?.running)return toast('Die Übung läuft gerade nicht.');if(!w.some(y=>y[1].trim()))return toast('Fülle mindestens ein Feld aus.');b.disabled=true;
    if(await api.say(lmSpruch(x[1],w),{vor:x[0]})){toast('Die Meldung ist gesendet.');art='';F.hidden=true;F.innerHTML='';form.querySelectorAll('[data-lmv]').forEach(x=>x.setAttribute('aria-pressed','false'))}else b.disabled=false}};
  // Die Eingabetaste schickt nichts ab, das macht nur der Knopf
  form.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.preventDefault()}}
 function zeichne(){const S=api.stand(),g=S.g;if(!g)return;if(!MASSN[g.modus]||!boss&&api.rolle()==='al'){if(box||form){const offen=tabKnopf?.getAttribute('aria-selected')==='true';weg();if(offen)$('[data-pane=lage]')?.click()}return}
  if(!bauen(g))return;vorlage(g);const t=gameTime(g),hilfe=g.lmHilfe!==false,L=massnListe(g).map(m=>{const ab=log.find(l=>l.id==='lm-'+m.id),ist=massnErledigt(m.id,S,log);return{...m,ist,ab:!!ab,uf:ist==null&&m.soll!==''&&t>m.soll*60000}}).filter(m=>boss||hilfe||!m.auto);
  const s=JSON.stringify([g.modus,g.stufe,hilfe,logDa,L.map(m=>[m.id,m.n,m.soll,m.ist,m.ab,m.uf])]);if(s===sig)return;sig=s;const fokus=box.contains(document.activeElement)?document.activeElement.dataset.lmh:null;
  const fertig=L.filter(m=>m.ist!=null).length,zeile=m=>{const status=m.ist!=null?`Erledigt bei ${lmUhr(m.ist)}${m.soll!==''&&boss&&m.ist>m.soll*60000?', später als Soll':''}`:boss?m.uf?'Überfällig':'Offen':'',soll=m.soll!==''&&(boss||hilfe)?`Soll bis Minute ${m.soll}`:'',info=[soll,status||(!boss&&m.auto?'Wird von selbst erkannt':'')].filter(Boolean).join('. ');
   // Erkanntes kann nur der Ausbilder zusätzlich abhaken
   const tippbar=m.ab||m.ist==null&&(boss||!m.auto),innen=`<i aria-hidden="true">${m.ist!=null?'✓':''}</i><span><b>${esc(m.n)}</b><small>${info}</small></span>`,kl=`lm-z${m.ist!=null?' lm-ok':boss&&m.uf?' lm-uf':''}`;
   return tippbar?`<button type="button" class="${kl}" data-lmh="${esc(m.id)}" aria-pressed="${m.ist!=null}">${innen}</button>`:`<div class="${kl}">${innen}</div>`};
  const wo=[...new Set(L.map(m=>m.wo))];
  box.innerHTML=`<h2>Aufgaben</h2><p class="mute">${esc(lmTitel(g))}. ${boss?`${fertig} von ${L.length} erledigt${L.some(m=>m.uf)?`, ${L.filter(m=>m.uf).length} überfällig`:''}.`:hilfe?'Tippe an, was du erledigt hast.':'Die Merkhilfe ist ausgeschaltet. Hake ab, was du erledigt hast.'}</p>${boss?`<label class="lm-an lm-schalter"><input type="checkbox" data-lmhilfe ${hilfe?'checked':''}><span>Merkhilfe für den Teilnehmer<small>Aus: nur Punkte zum Abhaken, ohne Sollzeiten</small></span></label>`:''}${wo.map(w=>`<h3>${esc(w)}</h3>${L.filter(m=>m.wo===w).map(zeile).join('')}`).join('')||'<p class="mute">Keine Punkte zum Abhaken.</p>'}`;
  if(fokus)box.querySelector(`[data-lmh="${fokus}"]`)?.focus({preventScroll:true})}
 function druck(e){const b=e.target.closest('[data-lmh]');if(!b)return;const S=api.stand(),g=S.g,i=b.dataset.lmh,m=massnListe(g).find(m=>m.id===i);if(!m||!logDa)return;if(!g.running&&!(boss&&gameTime(g)>0))return toast('Die Übung läuft gerade nicht.');
  // Feste Kennung: zwei Geräte haken denselben Punkt nie doppelt ab
  const alt=log.find(l=>l.id==='lm-'+i);if(alt){log=log.filter(l=>l!==alt);write(`games/${gid}/log/lm-${i}`,'delete')}else{const at=gameTime(g);log=[...log,{id:'lm-'+i,k:'lm',m:i,at,w:boss?'a':'t'}];api.pro('lm',`Abgehakt: ${m.n}.`,{m:i},'lm-'+i)}zeichne()}
 function schalten(e){if(!e.target.matches('[data-lmhilfe]'))return;const an=e.target.checked;write('games/'+gid,'update',{lmHilfe:an})}
}

/* ---------- Auswertung und PDF ---------- */
// Zeilen: Maßnahme, Soll, Ist, Ergebnis. null ohne Lernmodus
function massnBericht(g,D){if(!MASSN[g?.modus])return null;const stand={g,...D},laeuft=!!g.running,z=massnListe(g).map(m=>{const ist=massnErledigt(m.id,stand,D.log);return{n:m.n,soll:m.soll===''?'–':m.soll+' Min.',ist:ist==null?'–':lmUhr(ist),e:ist==null?laeuft?'offen':'vergessen':m.soll!==''&&ist>m.soll*60000?'spät':'ok'}});
 return{titel:lmTitel(g),zeilen:z,hinweis:`${z.filter(x=>x.ist!=='–').length} von ${z.length} Maßnahmen erledigt. Die Sollzeiten sind Übungswerte.`}}
const LM_ERG={ok:'Erledigt','spät':'Erledigt, nach der Sollzeit',vergessen:'Vergessen',offen:'Noch offen'};
function massnAusw(stand){let box=null,sig='';
 const uhr=setInterval(()=>{const{g,D}=stand(),vor=$('#kz')?.closest('section');if(!g||!vor)return;const b=massnBericht(g,D),s=JSON.stringify(b);if(s===sig&&(!b||box?.isConnected))return;sig=s;box?.remove();box=null;if(!b)return;
  box=document.createElement('section');box.className='pan box lm-ausw';box.innerHTML=`<h2>Erwartete Maßnahmen</h2><p class="mute">${esc(b.titel)}. ${b.hinweis}</p><div class="tw"><table><thead><tr><th>Maßnahme</th><th>Soll</th><th>Ist</th><th>Ergebnis</th></tr></thead><tbody>${b.zeilen.map(x=>`<tr class="lm-${x.e==='spät'?'spaet':x.e}"><td>${esc(x.n)}</td><td class="z">${x.soll}</td><td class="z">${x.ist}</td><td>${LM_ERG[x.e]}</td></tr>`).join('')}</tbody></table></div>`;vor.after(box)},400);subs.push(()=>clearInterval(uhr))}
const massnPdf=(b,tabelle)=>tabelle(`Erwartete Maßnahmen: ${b.titel}`,[{w:92,h:'Maßnahme'},{w:20,h:'Soll'},{w:18,h:'Ist',fett:true},{w:44,h:'Ergebnis'}],[...b.zeilen.map(x=>[x.n,x.soll,x.ist,LM_ERG[x.e]]),[b.hinweis,'','','']],{farbe:(r,i)=>i===3?{ok:[20,105,45],'spät':[140,90,0],vergessen:[170,20,30]}[b.zeilen[r]?.e]:undefined});
