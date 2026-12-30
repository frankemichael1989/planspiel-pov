/* ---------- Auswertung für die Nachbesprechung ---------- */
const GR=[['','Alles'],['fu','Funk'],['pa','Patienten'],['kr','Kräfte'],['pl','Plätze'],['la','Lagen'],['no','Notizen']];
// Zu hoch oder zu niedrig lässt sich nur zwischen SK I, SK II, SK III und Betroffen sagen
const STUFE={1:4,2:3,3:2,6:1},urteil=(s,k)=>s===k?['Richtig','gut']:STUFE[s]&&STUFE[k]?STUFE[s]>STUFE[k]?['Zu hoch eingestuft','hoch']:['Zu niedrig eingestuft','tief']:['Abweichend','hoch'];
const AW_U=[['ja','Erreicht'],['teils','Teilweise'],['nein','Nicht erreicht']],AW_E=[['ja','Erfolg'],['teils','Teilweise'],['nein','Nicht erreicht']],AW_M=['Kräfte','Plätze','Sichtung und Versorgung','Transport','Funk'];
const awWahl=(l,art,titel)=>`<div class="aw-wahl" role="group" aria-label="${titel}">${l.map(([k,t])=>`<button type="button" data-${art}="${k}" aria-pressed="false">${t}</button>`).join('')}</div>`;

function auswertung(gid){const D={cars:[],pats:[],msgs:[],lagen:[],log:[]},da=new Set(),A=$('#app');let g=null,f='',zeilen=[],F=null,start=null,weg=false,uhr=null,ver=0,laeuft=0;
 // Eingaben des Ausbilders. "offen" merkt sich, was noch nicht gespeichert ist: Das gewinnt gegen eintreffende Stände
 let E={ziele:[],ergebnis:'',fazit:''};const offen=new Map();A.className='home';
 A.innerHTML=`<div class="stage"></div><main class="menu form"><div class="aw-oben"><div class="row"><button data-a="home">Zurück</button><div class="grow"><h1 style="font-size:32px">Auswertung</h1><div class="mute" id="an">Wird geladen …</div></div></div><div class="row aw-akt"><button data-a="wieder">Wiedergabe</button><button class="main" data-a="pdf" ${downloads?'':'hidden'}>PDF-Bericht</button><button data-a="copy">Protokoll kopieren</button></div><p class="mute" id="aw-ps" role="status">${downloads?'':'Ein PDF-Bericht lässt sich in dieser Ansicht nicht sichern. Bitte öffne die Seite im Browser am Computer.'}</p></div>
 <section class="pan box"><h2>Kennzahlen</h2><dl class="kz aw-kz" id="kz"></dl></section><section class="pan box"><h2>Lage zu Beginn</h2><div id="aw-start" class="aw-start"></div></section><section class="pan box"><h2>Lageverlauf</h2><ol class="zl" id="aw-lv"></ol></section>
 <section class="pan box"><h2>Maßnahmen</h2><div>${AW_M.map((t,i)=>`<details class="aw-m"><summary>${t} <span id="aw-mn${i}"></span></summary><ol class="zl" id="aw-m${i}"></ol></details>`).join('')}</div></section><section class="pan box"><h2>Patienten</h2><div id="pt"></div></section>
 <section class="pan box"><h2>Lernziele</h2><p class="mute" id="aw-leer" hidden>Für diese Übung ist noch kein Lernziel eingetragen.</p><div id="aw-z"></div><form id="aw-neu" class="row"><input id="aw-nt" class="grow" maxlength="200" autocomplete="off" aria-label="Weiteres Lernziel" placeholder="Weiteres Lernziel"><button>Hinzufügen</button></form></section>
 <section class="pan box"><h2>Gesamtergebnis</h2>${awWahl(AW_E,'e','Gesamtergebnis')}<label>Fazit<textarea id="aw-fz" rows="5" maxlength="5000" placeholder="Was lief gut? Was übt ihr beim nächsten Mal?"></textarea></label><p class="mute" id="aw-st" role="status"></p></section>
 <section class="pan box"><h2>Zeitleiste</h2><div class="row" id="fi" role="group" aria-label="Zeitleiste filtern">${GR.map(x=>`<button data-f="${x[0]}" aria-pressed="${x[0]===''}">${x[1]}</button>`).join('')}</div><ol class="zl" id="zl"></ol></section></main>`;
 kulisse();
 const wer={a:'Ausbilder',t:'Teilnehmer'},z=v=>v==null?'–':mmss(num(v)),tagText=t=>new Date(t).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'});
 const li=(l,k)=>l.map(e=>`<li class="g-${k||e.k}"><time>${mmss(e.at)}</time><div>${e.w?`<small>${esc(e.w)}</small>`:''}<span class="aw-t">${esc(e.t)}</span></div></li>`).join('');
 const nachZeit=l=>l.sort((a,b)=>a.at-b.at||a.ts-b.ts);

 /* Fakten aus der Übung, für die Seite und den Bericht */
 const fakten=()=>{const P=[...D.pats].sort((a,b)=>num(a.no)-num(b.no)),T=D.log.filter(l=>l.k==='tr'),S=D.log.filter(l=>l.k==='pa'&&l.p),min=l=>l.length?Math.min(...l):null,
   erste=S.map(l=>num(l.at)),funk=D.msgs.filter(m=>m.from==='t'&&!m.an),letzte=p=>S.filter(l=>l.p===p.id).sort((a,b)=>num(b.at)-num(a.at)||num(b.ts)-num(a.ts))[0],anf=p=>min(S.filter(l=>l.p===p.id).map(l=>num(l.at))),ges=P.filter(p=>num(p.s)),alle=P.length&&ges.length===P.length&&P.every(p=>anf(p)!=null)?Math.max(...P.map(anf)):null,
   ok=p=>{const l=letzte(p);return num(p.s)===(l?num(l.kat):num(p.kat))};
  const kz=[['Dauer der Übung',z(gameTime(g))],['Erste Meldung an die Leitstelle',z(min(funk.map(m=>num(m.at))))],['Erste Sichtung',z(min(erste))],['Alle Patienten gesichtet',z(alle)],['Erster Transport',z(min(T.map(l=>num(l.at))))],['Letzter Transport',z(T.length?Math.max(...T.map(l=>num(l.at))):null)],['Richtig gesichtet',P.length?`${ges.filter(ok).length} von ${P.length}`:'–'],['Transportiert',P.length?`${P.filter(p=>p.st==='tr').length} von ${P.length}`:'–']];
  const pat=P.map(p=>{const l=letzte(p),k=l?num(l.kat):num(p.kat),u=num(p.s)?urteil(num(p.s),k):null,t=T.filter(t=>t.p===p.id).pop();return{no:num(p.no),k,spaeter:p.kat!==k?num(p.kat):null,s:num(p.s),u,zeit:l?z(l.at):'–',kh:p.st==='tr'?p.kh:'',ab:p.st==='tr'&&t?`${t.veh}, ab ${z(t.at)}`:''}});
  // Zu Beginn: aus dem ersten Zwischenstand. Ohne ihn zählt der letzte Stand, das steht dann dabei
  const s=start||g,geaendert=m=>!start&&m?' (zuletzt)':'',wx=D.log.some(l=>l.k==='la'&&/^Wetter:/.test(l.t))||D.lagen.some(l=>l.st==='da'&&Object.values(l.w||{}).some(v=>v!=='')),
   li_=D.log.some(l=>l.k==='la'&&/^Tageszeit:/.test(l.t))||D.lagen.some(l=>l.st==='da'&&l.light);
  const beginn=[...(s.word?[['Stichwort'+geaendert(D.msgs.some(m=>m.k==='word'&&m.st==='ok')),s.word]]:[]),['Wetter'+geaendert(wx),wxText(s.wetter)],['Tageszeit'+geaendert(li_),LIGHTS.find(l=>l[0]===(s.light||'tag'))?.[1]||'Tag']];
  const wem=l=>wer[l.w]+(l.vn?' '+l.vn:''),zustand=l=>l.k==='pa'&&!l.p&&/^Zustand /.test(l.t),eintrag=(l,w=wem(l))=>({at:num(l.at),ts:num(l.ts),w,t:l.t}),L=D.lagen.filter(l=>l.st==='da');
  const verlauf=nachZeit([...D.log.filter(l=>l.t&&(l.k==='la'||zustand(l))).map(l=>eintrag(l,'')),
   ...L.flatMap(l=>{const w=l.w||{},neu=[WX.find(x=>x[0]===w.art)?.[1],w.wind===''||w.wind==null?'':WIND[w.wind],LIGHTS.find(x=>x[0]===l.light)?.[1]].filter(Boolean).join(', '),inh=lagInh(l),n=l.t||'Meldung';
    return[{at:num(l.at),ts:0,t:[`Lage „${n}“ eingespielt.`,l.txt,inh&&`Auf der Karte: ${inh}.`,neu&&`Neu: ${neu}.`].filter(Boolean).join(' ')},...(l.ges!=null?[{at:num(l.ges),ts:0,t:`Lage „${n}“ nach ${mmss(num(l.ges)-num(l.at))} bestätigt.`}]:[])]}),
   ...D.msgs.filter(m=>m.from==='l'&&!L.some(l=>l.id===m.id)).map(m=>({at:num(m.at),ts:num(m.ts),t:m.t}))]);
  const ziel=l=>/ am Ziel: /.test(l.t||''),proto=(k,f=()=>true)=>nachZeit(D.log.filter(l=>l.k===k&&l.t&&f(l)).map(l=>eintrag(l,/eingetroffen|am Ziel|angekommen:/.test(l.t)?'':wem(l))));
  const mass=[proto('kr',l=>!ziel(l)),proto('pl'),proto('pa',l=>!zustand(l)),nachZeit([...T.map(l=>{const p=D.pats.find(p=>p.id===l.p);return{at:num(l.at),ts:num(l.ts),w:wem(l),t:`${l.veh}: Patient ${p?num(p.no):'?'} nach ${l.kh}.`}}),...proto('kr',ziel)]),
   nachZeit(D.msgs.filter(m=>m.from==='t'||m.from==='a').map(m=>({at:num(m.at),ts:num(m.ts),w:m.from==='a'?'Leitstelle':'Teilnehmer'+(m.vn?' '+m.vn:''),t:m.t})))];
  zeilen=nachZeit([...D.log.filter(l=>l.t).map(l=>({at:num(l.at),ts:num(l.ts),k:l.k,w:l.k==='no'?'Notiz':l.k==='ab'||l.k==='la'||/eingetroffen|am Ziel|angekommen:/.test(l.t)?'':wem(l),t:l.t})),...D.msgs.map(m=>({at:num(m.at),ts:num(m.ts),k:m.from==='l'?'la':'fu',w:m.from==='l'?'Eingespielt':m.from==='a'?'Leitstelle':'Teilnehmer'+(m.vn?' '+m.vn:''),t:m.t})),...D.lagen.filter(l=>l.ges!=null).map(l=>({at:num(l.ges),ts:0,k:'la',w:'Teilnehmer',t:`Lage „${l.t||'Meldung'}“ nach ${mmss(num(l.ges)-num(l.at))} bestätigt.`}))]);
  const ab=g.von?num(g.at):min(D.log.filter(l=>l.k==='ab'&&l.t==='Übung gestartet.'&&num(l.ts)).map(l=>num(l.ts)));
  return{kz,pat,beginn,lage:s.lage||'',verlauf,mass,notizen:proto('no'),wann:ab??num(g.at)}};

 const draw=()=>{if(!g||!$('#kz'))return;F=fakten();
  $('#an').textContent=`${g.name}, ${tagText(F.wann)}${g.running?'. Die Übung läuft noch.':''}`;
  $('#kz').innerHTML=F.kz.map(k=>`<div><dt>${k[0]}</dt><dd>${k[1]}</dd></div>`).join('');
  $('#aw-start').innerHTML=`<p class="aw-t">${esc(F.lage||'Keine Lagemeldung hinterlegt.')}</p><dl class="kz">${F.beginn.map(k=>`<div><dt>${k[0]}</dt><dd>${esc(k[1])}</dd></div>`).join('')}</dl>`;
  $('#aw-lv').innerHTML=li(F.verlauf,'la')||'<li class="mute">Die Lage blieb unverändert.</li>';
  const MK=['kr','pl','pa','kr','fu'];F.mass.forEach((l,i)=>{$('#aw-mn'+i).textContent=`(${l.length})`;$('#aw-m'+i).innerHTML=li(l,MK[i])||'<li class="mute">Nichts aufgezeichnet.</li>'});
  $('#pt').innerHTML=F.pat.length?`<div class="tw"><table><thead><tr><th>Patient</th><th>Zustand</th><th>Sichtung</th><th>Zeit</th><th>Transport</th></tr></thead><tbody>${F.pat.map(p=>`<tr><td><b>${p.no}</b></td><td><span class="dot k${p.k}"></span> ${KAT[p.k]}${p.spaeter!=null?`<small>später ${KAT[p.spaeter]}</small>`:''}</td><td>${p.u?`<span class="dot k${p.s}"></span> ${KAT[p.s]}<small class="u-${p.u[1]}">${p.u[0]}</small>`:'Nicht gesichtet'}</td><td class="z">${p.zeit}</td><td>${p.kh?`${esc(p.kh)}${p.ab?`<small>${esc(p.ab)}</small>`:''}`:'–'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">In dieser Übung gab es keine Patienten.</p>';
  const q=zeilen.filter(x=>!f||x.k===f);$('#zl').innerHTML=li(q)||'<li class="mute">Hier ist noch nichts aufgezeichnet.</li>'};

 /* Lernziele und Ergebnis. Vorhandene Felder werden nie neu aufgebaut, sonst ginge beim Tippen Text verloren */
 const setze=(el,v)=>{if(el!==document.activeElement&&el.value!==v)el.value=v},druck=(q,v)=>q.forEach(b=>b.setAttribute('aria-pressed',(b.dataset.u||b.dataset.e)===v));
 const zeigen=()=>{const B=$('#aw-z');if(!B)return;const alt=new Map([...B.children].map(n=>[n.dataset.zid,n]));
  for(const x of E.ziele){let n=alt.get(x.id);alt.delete(x.id);if(!n){n=document.createElement('div');n.className='aw-ziel';n.dataset.zid=x.id;n.innerHTML=`<div class="aw-kopf"><p class="aw-t"></p><button data-a="zweg">Entfernen</button></div>${awWahl(AW_U,'u','Bewertung')}<label>Bemerkung<textarea rows="2" maxlength="1000"></textarea></label>`;B.append(n)}
   n.querySelector('p').textContent=x.t;druck(n.querySelectorAll('[data-u]'),x.u);setze(n.querySelector('textarea'),x.n)}
  alt.forEach(n=>n.remove());$('#aw-leer').hidden=!!E.ziele.length;druck($$('[data-e]'),E.ergebnis);setze($('#aw-fz'),E.fazit)};
 const mischen=r=>{const lok=new Map(E.ziele.map(x=>[x.id,x])),Z=(r.ziele||[]).filter(x=>x?.id&&!offen.has('weg:'+x.id)).map(x=>({id:String(x.id),t:x.t||'',u:offen.has('u:'+x.id)?lok.get(x.id)?.u||'':x.u||'',n:offen.has('n:'+x.id)?lok.get(x.id)?.n||'':x.n||''}));
  E={ziele:[...Z,...E.ziele.filter(x=>offen.has('neu:'+x.id)&&!Z.some(y=>y.id===x.id))],ergebnis:offen.has('e')?E.ergebnis:r.ergebnis||'',fazit:offen.has('f')?E.fazit:r.fazit||''}};
 const stand=t=>{if($('#aw-st'))$('#aw-st').textContent=t};
 const flush=async()=>{clearTimeout(uhr);if(!offen.size||!g||weg||g.weg)return;const bis=new Map(offen),k=[...bis.keys()],d={};if(k.includes('e'))d.ergebnis=E.ergebnis;if(k.includes('f'))d.fazit=E.fazit;if(k.some(k=>k.includes(':')))d.ziele=clone(E.ziele);
  laeuft++;const ok=await write('games/'+gid,'update',d);laeuft--;if(ok)for(const[q,v]of bis)if(offen.get(q)===v)offen.delete(q);if(!laeuft)stand(!ok?'Nicht gespeichert':offen.size?'Speichert …':'Gespeichert')};
 const merken=(k,sofort)=>{offen.set(k,++ver);stand('Speichert …');clearTimeout(uhr);if(sofort)flush();else uhr=setTimeout(flush,600)};

 watch(db.doc('games/'+gid),d=>{if(!d.exists){if(d.metadata.fromCache)return;weg=true;toast('Diese Übung wurde gelöscht.');return go('')}g=clone(d.data());mischen(g);zeigen();draw()});
 for(const n in D)watch(db.collection(`games/${gid}/${n}`),s=>{D[n]=s.docs.map(d=>({...d.data(),id:d.id}));da.add(n);draw()});
 const anfang=db.collection(`games/${gid}/zs`).get().then(s=>{const q=staendeLesen(s.docs.map(d=>({...d.data(),id:d.id})))[0];if(q&&q.a<1000){start=q.g;draw()}}).catch(()=>{});
 massnAusw(()=>({g,D}));
 const sag=t=>{if($('#aw-ps'))$('#aw-ps').textContent=t};
 const pdf=async b=>{if(!g||da.size<5)return sag('Die Übung wird noch geladen. Bitte gleich noch einmal versuchen.');b.disabled=true;sag('Der PDF-Bericht wird erstellt …');flush();
  try{await anfang;F=fakten();const t=new Date(F.wann),zz=n=>String(n).padStart(2,'0');
   sag(await berichtSpeichern({name:g.name||'Übung',datum:tagText(F.wann),tag:`${t.getFullYear()}-${zz(t.getMonth()+1)}-${zz(t.getDate())}`,dauer:z(gameTime(g)),laeuft:g.running,lage:F.lage,start:F.beginn,kennzahlen:F.kz.slice(1),
    lm:massnBericht(g,D),
    ziele:clone(E.ziele),ergebnis:E.ergebnis,fazit:E.fazit,verlauf:F.verlauf,massnahmen:AW_M.map((n,i)=>[n,F.mass[i]]),notizen:F.notizen,
    patienten:F.pat.map(p=>[String(p.no),KAT[p.k]+(p.spaeter!=null?`\nspäter ${KAT[p.spaeter]}`:''),p.u?`${KAT[p.s]}\n${p.u[0]}`:'Nicht gesichtet',p.zeit,p.kh?p.kh+(p.ab?'\n'+p.ab:''):'–'])}))}catch(x){sag(berichtFehler(x))}b.disabled=false};
 A.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,zid=b.closest('[data-zid]')?.dataset.zid,x=E.ziele.find(x=>x.id===zid);if(d.a==='home')go('');else if(d.a==='wieder')go('wiedergabe-'+gid);else if(d.a==='pdf')pdf(b);
  else if(d.f!==undefined){f=d.f;$$('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.f===f));draw()}
  // Noch einmal antippen nimmt die Bewertung zurück
  else if(d.u&&x&&g){x.u=x.u===d.u?'':d.u;merken('u:'+x.id,true);zeigen()}else if(d.e&&g){E.ergebnis=E.ergebnis===d.e?'':d.e;merken('e',true);zeigen()}
  else if(d.a==='zweg'&&x)twice(b,()=>{E.ziele=E.ziele.filter(y=>y.id!==x.id);offen.delete('neu:'+x.id);merken('weg:'+x.id,true);zeigen()});
  else if(d.a==='copy'&&g){const zt=E.ziele.map(x=>`${x.t}: ${AW_U.find(u=>u[0]===x.u)?.[1]||'Nicht bewertet'}${x.n.trim()?`. ${x.n.trim()}`:''}`),erg=[AW_E.find(u=>u[0]===E.ergebnis)?.[1],E.fazit.trim()].filter(Boolean);
   const t=[`Auswertung: ${$('#an').textContent}`,'',...[...$$('#kz>div')].map(x=>`${x.children[0].textContent}: ${x.children[1].textContent}`),...(zt.length?['','Lernziele',...zt]:[]),...(erg.length?['','Gesamtergebnis',...erg]:[]),'','Patienten',...[...$$('#pt tbody tr')].map(r=>[...r.children].map(c=>c.innerText.trim().replace(/\s*\n\s*/g,', ')).join(' | ')),'','Zeitleiste',...zeilen.map(x=>`${mmss(x.at)}  ${x.w?x.w+': ':''}${x.t}`)].join('\n');
   let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch{}a.remove()}toast(ok?'Das Protokoll ist kopiert. Füge es zum Beispiel in Word ein.':'Kopieren ist in diesem Browser nicht möglich.')}};
 A.oninput=e=>{const t=e.target;if(!g)return;if(t.id==='aw-fz'){E.fazit=t.value;return merken('f')}const x=E.ziele.find(x=>x.id===t.closest('[data-zid]')?.dataset.zid);if(x&&t.tagName==='TEXTAREA'){x.n=t.value;merken('n:'+x.id)}};
 A.onchange=flush;
 A.onsubmit=e=>{e.preventDefault();const i=$('#aw-nt'),t=i.value.trim();if(!g||!t)return i.focus();const x={id:id(),t,u:'',n:''};E.ziele.push(x);i.value='';merken('neu:'+x.id,true);zeigen()};
 onpagehide=flush;leave=()=>{flush();onpagehide=null}}
