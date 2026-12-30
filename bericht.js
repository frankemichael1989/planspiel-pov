/* ---------- PDF-Bericht zur Auswertung ---------- */
// jsPDF wird erst beim ersten Bericht geladen. Die Daten stellt auswertung.js zusammen.
const JSPDF='lib/jspdf.umd.min.js';
let jspdfDa=null;
const jspdfLaden=()=>window.jspdf?Promise.resolve():jspdfDa||=new Promise((ok,no)=>{const s=document.createElement('script'),fehl=()=>{clearTimeout(t);s.remove();jspdfDa=null;no({code:'jspdf'})},t=setTimeout(fehl,20000);s.src=JSPDF;s.onload=()=>{if(!window.jspdf)return fehl();clearTimeout(t);ok()};s.onerror=fehl;document.head.append(s)});
// Die Standardschriften kennen nur WinAnsi. Alles andere wird ersetzt oder weggelassen
const WINANSI='€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ',ERSATZ={'−':'-','‐':'-','‑':'-','‒':'-','―':'-','×':'x','→':'->','←':'<-','↔':'<->','≥':'>=','≤':'<=','≈':'ca. ','≠':'!=','ł':'l','Ł':'L','đ':'d','Đ':'D','ı':'i'};
const pdfText=s=>String(s??'').replace(/ ?(?![©®™])\p{Extended_Pictographic}[\ufe0f\u200d\p{Emoji_Modifier}]*/gu,'').normalize('NFC').replace(/\r\n?/g,'\n').replace(/[\t\u00a0\u2000-\u200a\u202f]/g,' ').replace(/(?![©®™])[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}]|[\u00ad\u200b-\u200f\u2028-\u202e\u2060\ufe0f\ufeff\u20e3]/gu,'').replace(/[^\n\x20-\x7e\xa1-\xff]|×/gu,c=>{if(ERSATZ[c]!=null)return ERSATZ[c];if(WINANSI.includes(c))return c;const b=c.normalize('NFD').replace(/\p{M}/gu,'');return/^[\x20-\x7e\xa1-\xff]+$/.test(b)?b:/\p{M}|\p{C}/u.test(c)?'':'?'});

function berichtBauen(d){const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true}),L=18,B=174,UNTEN=277,OBEN=18;let y=OBEN;
 const schrift=(pt,fett,f=[25,28,31])=>{doc.setFont('helvetica',fett?'bold':'normal');doc.setFontSize(pt);doc.setTextColor(...f)},seite=()=>{doc.addPage();y=OBEN},platz=h=>{if(y+h>UNTEN)seite()};
 const brechen=(t,w)=>doc.splitTextToSize(pdfText(t),w),linie=(yy,g=200,d=.2)=>{doc.setDrawColor(g);doc.setLineWidth(d);doc.line(L,yy,L+B,yy)};
 const kopf=t=>{y+=5;schrift(13,true);doc.text(pdfText(t),L,y+4.6);y+=7;linie(y,60,.5);y+=1.5};
 // Freier Text, Zeile für Zeile, damit beim Seitenwechsel nichts abgeschnitten wird
 const absatz=(titel,t,pt=10.5)=>{schrift(pt);const z=brechen(t,B),h=pt*.47;if(titel){platz(14.5+Math.min(z.length,3)*h);kopf(titel);y+=1}schrift(pt);for(const q of z){platz(h);doc.text(q,L,y+h*.75);y+=h}y+=1};
 // Tabelle: spalten [{w, h: Überschrift, fett}], Zeilen als Listen von Texten. Die Überschrift des Abschnitts bleibt bei der ersten Zeile
 const tabelle=(titel,spalten,zeilen,{pt=9.5,farbe}={})=>{const lh=pt*.45,pad=1.8,mitKopf=spalten.some(s=>s.h),kh=mitKopf?6.5:0;
  const zellen=r=>spalten.map((s,i)=>{schrift(pt,s.fett);return brechen(r[i],s.w-3)}),th=()=>{if(!mitKopf)return;doc.setFillColor(232,234,236);doc.rect(L,y,B,kh,'F');schrift(8.5,true);let x=L;for(const s of spalten){doc.text(pdfText(s.h),x+1.5,y+4.4);x+=s.w}y+=kh};
  const Z=zeilen.map(zellen),hoch=c=>Math.max(1,...c.map(z=>z.length));if(!Z.length)return;const erst=Math.min(hoch(Z[0]),6)*lh+pad*2;
  if(titel){platz(14+kh+erst);kopf(titel)}else platz(kh+erst);th();
  Z.forEach((c,ri)=>{let ab=0;const n=hoch(c),ganz=Math.floor((UNTEN-OBEN-kh-pad*2)/lh);
   while(ab<n){let frei=Math.floor((UNTEN-y-pad*2)/lh);if(frei<1||n-ab>frei&&(n<=ganz||frei<3)){seite();th();frei=Math.floor((UNTEN-y-pad*2)/lh)}
    const k=Math.min(n-ab,frei);let x=L;spalten.forEach((s,i)=>{schrift(pt,s.fett,farbe?.(ri,i));c[i].slice(ab,ab+k).forEach((q,j)=>doc.text(q,x+1.5,y+pad+lh*(j+.75)));x+=s.w});y+=k*lh+pad*2;ab+=k}
   linie(y)})};
 const zeiten=(titel,l,wer)=>tabelle(titel,[{w:18,h:'Zeit',fett:true},...(wer?[{w:28,h:'Von'}]:[]),{w:wer?128:156,h:'Ereignis'}],l.map(e=>[mmss(e.at),...(wer?[e.w||'']:[]),e.t]));
 doc.setProperties({title:pdfText('Auswertung '+d.name)});
 schrift(10,false,[90,95,100]);doc.text('Auswertung der Übung',L,y+3);y+=6;schrift(19,true);for(const z of brechen(d.name,B)){platz(8);doc.text(z,L,y+6);y+=8}
 schrift(10.5);y+=1;doc.text(pdfText(`Datum: ${d.datum}      Dauer: ${d.dauer}${d.laeuft?'      Die Übung läuft noch.':''}`),L,y+4);y+=6;linie(y,60,.8);y+=1;
 if(d.lage||d.start.length){schrift(10.5);platz(14.5+10);kopf('Lage zu Beginn');y+=1;if(d.lage)absatz('',d.lage);if(d.start.length)tabelle('',[{w:40,fett:true},{w:134}],d.start)}
 if(d.kennzahlen.length){const k=[];for(let i=0;i<d.kennzahlen.length;i+=2)k.push([...d.kennzahlen[i],...(d.kennzahlen[i+1]||['',''])]);tabelle('Kennzahlen',[{w:56},{w:31,fett:true},{w:56},{w:31,fett:true}],k)}
 const W={ja:['Erreicht',[20,105,45]],teils:['Teilweise',[140,90,0]],nein:['Nicht erreicht',[170,20,30]],'':['Nicht bewertet',[90,95,100]]};
 tabelle('Lernziele',[{w:136,h:'Lernziel'},{w:38,h:'Bewertung',fett:true}],d.ziele.map(z=>[z.t+(z.n?.trim()?'\nBemerkung: '+z.n.trim():''),W[z.u||''][0]]),{pt:10,farbe:(r,i)=>i?W[d.ziele[r].u||''][1]:undefined});
 const erg={ja:'Erfolg',teils:'Teilweise',nein:'Nicht erreicht'}[d.ergebnis],fazit=d.fazit.trim();
 if(erg||fazit){schrift(10.5);platz(14.5+16);kopf('Gesamtergebnis');y+=1.5;if(erg){schrift(12,true);doc.text(erg,L,y+4);y+=7}if(fazit)absatz('',fazit)}
 if(d.lm)massnPdf(d.lm,tabelle);
 zeiten('Lageverlauf',d.verlauf);
 const M=d.massnahmen.filter(m=>m[1].length);if(M.length){platz(42);kopf('Maßnahmen');for(const[t,l]of M){platz(24);y+=2.5;schrift(11,true);doc.text(pdfText(t),L,y+4);y+=6;zeiten('',l,true)}}
 tabelle('Patienten',[{w:16,h:'Patient',fett:true},{w:30,h:'Zustand'},{w:48,h:'Sichtung'},{w:16,h:'Zeit'},{w:64,h:'Transport'}],d.patienten);
 zeiten('Notizen',d.notizen);
 const n=doc.getNumberOfPages(),fuss=brechen(d.name,130)[0];for(let i=1;i<=n;i++){doc.setPage(i);linie(284);schrift(8.5,false,[90,95,100]);doc.text(fuss,L,289);doc.text(`Seite ${i} von ${n}`,L+B,289,{align:'right'})}
 return doc}

// Liefert die Meldung für die Anzeige, Fehler werden geworfen
async function berichtSpeichern(d){await jspdfLaden();const doc=berichtBauen(d),name=d.name.toLowerCase().replace(/[äöüß]/g,c=>({ä:'ae',ö:'oe',ü:'ue',ß:'ss'})[c]).normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'uebung';
 await downloads.save({filename:`auswertung-${name}-${d.tag}.pdf`,data:doc.output('blob')});return'Der PDF-Bericht ist gesichert.'}
const berichtFehler=x=>x?.code==='jspdf'?'Der PDF-Baustein konnte nicht geladen werden. Bitte Internetverbindung prüfen und noch einmal versuchen.':x?.code==='declined'?'Nicht gesichert. Du hast das Speichern abgebrochen.':x?.code==='rate_limited'?'Gerade ist schon eine Abfrage offen. Bitte kurz warten und noch einmal versuchen.':'Sichern ist hier nicht möglich. Bitte öffne die Seite im Browser am Computer.';
