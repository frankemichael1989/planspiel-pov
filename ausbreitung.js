/* ---------- Ausbreitung: Rauch, Gefahrstoff, Feuer, Gewässer ---------- */
// Lehrmodelle, alle Längen und Geschwindigkeiten sind Übungswerte. Belegt sind nur:
//   FwDV 500: Gefahrenbereich 50 m, Absperrbereich 100 m. vfdb-RL 10/05: Keule mit 90 Grad in Windrichtung, ohne Wind rundum.
//   DWA-M 720-1: Einbringwinkel und Länge der Ölsperre nach der Fließgeschwindigkeit.
// Quelle q: {k:'quelle',id,art,x,y,staerke 1..3,start,stop,sicht} (start und stop in Übungszeit ms)
//   Feuer zusätzlich lo:[[Übungszeit, Löschfahrzeuge in Reichweite]]. Gewässer: pf (Linie in Fließrichtung, relativ zu x,y), v (m/s), br (Breite m), vl:[[Übungszeit, v]]
const AB_M=13, AB_AB=300000; // Karteneinheiten je Meter. Eine alte Fahne löst sich in 5 Minuten auf
const AB_ART={rauch:'Rauch',gas:'Gefahrstoff',feuer:'Brandausbreitung',wasser:'Gewässer'},AB_GR=['Klein','Mittel','Groß'];
// Keule: Öffnung in Grad, größte Länge, Anfangslänge, ohne Wind größter Radius (alles m, je Stärke)
const AB_FAHNE={gas:{o:90,max:[200,500,1000],an:100,rund:[150,300,500]},rauch:{o:45,max:[150,400,800],an:30,rund:[50,100,200]}};
const AB_ZUG=[12,60,120,180]; // Meter je Minute für Windstill, mäßig, stark, Sturm
const AB_FEUER={an:[4,6,10],tempo:[1.5,3,5],max:[30,80,200]};
const abZahl=(v,d)=>v!==''&&v!=null&&Number.isFinite(+v)?+v:d,abSt=q=>Math.max(1,Math.min(3,Math.round(abZahl(q.staerke,2))));
const abPunkt=(q,grad,m)=>{const a=grad*Math.PI/180;return[Math.round(q.x+Math.sin(a)*m*AB_M),Math.round(q.y-Math.cos(a)*m*AB_M)]};
const abBogen=(q,von,bis,m,n)=>Array.from({length:n+1},(_,i)=>abPunkt(q,von+(bis-von)*i/n,m));
const abKreis=(q,m)=>abBogen(q,0,360,m,40).slice(0,40);
const AB_HIMMEL=['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'],abNach=g=>AB_HIMMEL[Math.round(g/45)%8];
// Windverlauf: entweder ein Wetter oder eine Liste [{a,wind,aus}]
const abWind=w=>{const l=Array.isArray(w)&&w.length?[...w].sort((x,y)=>x.a-y.a):[{...(Array.isArray(w)?{}:w),a:0}];return l.map(e=>({a:abZahl(e.a,0),w:Math.max(0,Math.min(3,abZahl(e.wind,1))),aus:abZahl(e.aus,270)}))};
const abBei=(l,x,d)=>{let v=d;for(const e of l){if(e[0]>x)break;v=e[1]}return v};

function abFahne(q,wind,t,ende){const M=AB_FAHNE[q.art],i=abSt(q)-1,H=abWind(wind),P=new Map();let letzte;
 // Jede Richtung bekommt ihre eigene Fahne. Bei Winddrehung bleibt die alte stehen und wird kürzer, die neue wächst ab der Quelle
 H.forEach((h,n)=>{const a=Math.max(n?h.a:-1e15,q.start),b=Math.min(H[n+1]?.a??1e15,ende);if(!(b>=a)||(H[n+1]?.a??1e15)<=a)return;letzte=h.w?(h.aus+180)%360:'rund';const d=h.w?(h.aus+180)%360:null,k=d??'rund',alt=P.get(k),
   rest=alt?alt.l*Math.max(0,1-(a-alt.b)/AB_AB):0,max=(d===null?M.rund:M.max)[i],von=Math.max(rest,d===null?Math.min(M.an,max):M.an);
  P.set(k,{d,b,l:Math.max(rest,Math.min(max,von+AB_ZUG[h.w]*(b-a)/60000))})});
 const F=[];let haupt=null;
 for(const[k,p]of P){const aktiv=p.b>=t&&k===letzte,l=aktiv?p.l:p.l*Math.min(1,1-(t-p.b)/AB_AB);if(!(l>5))continue;const polygon=p.d===null?abKreis(q,l):[[Math.round(q.x),Math.round(q.y)],...abBogen(q,p.d-M.o/2,p.d+M.o/2,l,M.o/5)];
  F.push({art:aktiv?q.art:q.art+'alt',polygon,n:'',l,d:p.d});if(aktiv)haupt={l,d:p.d}}
 return{F:F.sort((a,b)=>b.art.length-a.art.length),haupt}}

function abBrand(q,wind,t){const i=abSt(q)-1,H=abWind(wind),lo=q.lo||[],ende=Math.min(t,q.stop??t),N=32,R=Array(N).fill(AB_FEUER.an[i]);let aus=false,lage='wächst';
 const marken=[...new Set([q.start,...H.map(h=>h.a),...lo.map(e=>e[0]),ende])].filter(x=>x>=q.start&&x<=ende).sort((a,b)=>a-b);
 for(let n=1;n<marken.length&&!aus;n++){const a=marken[n-1],min=(marken[n]-a)/60000,h=H.filter(h=>h.a<=a).pop()||H[0],fz=abBei(lo,a,0),d=(h.aus+180)%360;
  for(let k=0;k<N;k++){const c=Math.cos((k*360/N-d)*Math.PI/180),f=!h.w?1:c>0?1+h.w*c*c:1-.5*c*c;
   R[k]=!fz?Math.min(AB_FEUER.max[i],R[k]+AB_FEUER.tempo[i]*f*min):fz<=i?R[k]:Math.max(0,R[k]-2*AB_FEUER.tempo[i]*min)}
  aus=Math.max(...R)<.5}
 const fz=abBei(lo,ende,0);if(fz)lage=fz<=i?'steht':'schrumpft';
 // Vom Ausbilder gelöscht: die Fläche geht in 2 Minuten zurück
 const q2=q.stop!=null&&q.stop<=t?Math.max(0,1-(t-q.stop)/120000):1;
 const rad=R.map(r=>r*q2),max=Math.max(...rad);if(aus||max<.5)return{F:[],max:0,lage:'aus'};
 return{F:[{art:'feuer',polygon:rad.map((r,k)=>abPunkt(q,k*360/N,r)),n:''}],max,lage:q2<1?'wird gelöscht':lage,fz}}

// Linie ab q in Metern: Punkte, Längen und ein Punkt mit Richtung in der Entfernung s
function abLinie(q){const f=q.pf?.length>=4?q.pf:[0,0,100*AB_M,0],P=[];for(let i=0;i<f.length;i+=2)P.push([q.x+f[i],q.y+f[i+1]]);const S=[0];for(let i=1;i<P.length;i++)S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])/AB_M);
 return{P,S,L:S[S.length-1],bei(s){let i=1;while(i<S.length-1&&S[i]<s)i++;const l=S[i]-S[i-1]||1,u=Math.max(0,Math.min(1,(s-S[i-1])/l)),a=P[i-1],b=P[i],dx=(b[0]-a[0])/(l*AB_M),dy=(b[1]-a[1])/(l*AB_M);return{x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,dx,dy}}}}
const abTempo=q=>Math.max(0,Math.min(5,abZahl(q.v,.5))),abBreite=q=>Math.max(1,Math.min(500,abZahl(q.br,10)));
const abWeg=(q,a,b)=>{const l=q.vl||[],m=[a,...l.map(e=>e[0]).filter(x=>x>a&&x<b),b];let s=0;for(let i=1;i<m.length;i++)s+=abBei(l,m[i-1],abTempo(q))*(m[i]-m[i-1])/1000;return s};
function abWasser(q,t){const G=abLinie(q),br=abBreite(q),vorn=Math.min(G.L,abWeg(q,q.start,t)),hinten=q.stop!=null&&q.stop<t?abWeg(q,q.stop,t):0,F=[];
 if(vorn-hinten>.5){const stellen=[hinten,...G.S.filter(s=>s>hinten&&s<vorn),vorn];for(let s=hinten+10;s<vorn;s+=Math.max(10,(vorn-hinten)/40))stellen.push(s);stellen.sort((a,b)=>a-b);
  const L=[],R=[];for(const s of stellen){const p=G.bei(s),w=br*(.3+.7*Math.min(1,s/100))/2*AB_M;L.push([Math.round(p.x-p.dy*w),Math.round(p.y+p.dx*w)]);R.unshift([Math.round(p.x+p.dy*w),Math.round(p.y-p.dx*w)])}F.push({art:'wasser',polygon:[...L,...R],n:''});
  // Pfeile zeigen die Fließrichtung
  const ab=Math.max(25,(vorn-hinten)/6),gr=Math.max(3,br*.3);for(let s=hinten+ab/2;s<vorn;s+=ab){const p=G.bei(s),P=(u,v)=>[Math.round(p.x+p.dx*AB_M*u-p.dy*AB_M*v),Math.round(p.y+p.dy*AB_M*u+p.dx*AB_M*v)];F.push({art:'pfeil',polygon:[P(gr,0),P(-gr,gr*.8),P(-gr*.3,0),P(-gr,-gr*.8)],n:''})}}
 return{F,vorn,L:G.L,weg:vorn-hinten<=.5}}
const abKomma=v=>String(Math.round(v*100)/100).replace('.',',');
// Ölsperre nach DWA-M 720-1, Werte wie in der Lehrunterlage FE 6 500 902 (LFV Sachsen)
const abSperre=(v,br)=>{const[w,f]=v<=.25?['etwa 45 Grad',1.5]:v<=1.5?['etwa 20 Grad',2]:['weniger als 20 Grad',3];return{winkel:w,faktor:f,laenge:Math.round(f*br),text:`Ölsperre schräg zur Strömung stellen, Winkel ${w}. Benötigte Länge etwa ${Math.round(f*br)} m, das ist das ${abKomma(f)}fache der Gewässerbreite (DWA-M 720-1).`}};

/* Reine Funktion: aus gespeicherten Daten und Übungszeit die Flächen */
function ausbreitung(q,wetter,t){const leer=text=>({flaechen:[],text});
 if(q.start==null||t<q.start)return leer('Noch nicht gestartet.');
 const steht=q.stop!=null&&q.stop<=t;
 if(q.art==='wasser'){const r=abWasser(q,t),v=abBei(q.vl||[],t,abTempo(q));if(r.weg&&steht)return leer('Der Austritt ist gestoppt. Die Fahne ist aus dem gezogenen Abschnitt abgeflossen.');
  return{flaechen:r.F,text:`Die Front ist ${Math.round(r.vorn)} m weit${r.vorn>=r.L?' und hat das Ende der Linie erreicht':''}. Fließgeschwindigkeit ${abKomma(v)} m/s.${steht?' Der Austritt ist gestoppt.':''} ${abSperre(v,abBreite(q)).text}`}}
 if(q.art==='feuer'){const r=abBrand(q,wetter,t);return r.F.length?{flaechen:r.F,text:`Das Feuer ${r.lage}. Größte Ausdehnung ${Math.round(r.max)} m vom Brandherd (Übungswert). Löschfahrzeuge in Reichweite: ${r.fz||0}, zum Zurückdrängen nötig: ${abSt(q)}.`}:leer('Das Feuer ist aus.')}
 if(!AB_FAHNE[q.art])return leer('');
 const{F,haupt}=abFahne(q,wetter,t,Math.min(t,q.stop??t));
 const fest=q.art==='gas'?[{art:'absperr',polygon:abKreis(q,100),n:''},{art:'gefahr',polygon:abKreis(q,50),n:''}]:steht&&!F.length?[]:[{art:'gefahr',polygon:abKreis(q,[15,25,40][abSt(q)-1]),n:''}];
 const zug=!haupt?'':haupt.d===null?`Ohne Wind breitet sich ${q.art==='gas'?'der Stoff':'der Rauch'} rundum aus, Radius ${Math.round(haupt.l)} m.`:`Die Keule ist ${Math.round(haupt.l)} m lang und zieht nach ${abNach(haupt.d)}.${q.art==='gas'?' Ihr Winkel von 90 Grad folgt der vfdb-Richtlinie 10/05.':''}`;
 return{flaechen:[...(q.art==='gas'?fest:[]),...F,...(q.art==='rauch'&&!steht?fest:[])],text:[q.art==='gas'?'Gefahrenbereich 50 m und Absperrbereich 100 m (FwDV 500).':'',zug,steht?`${q.art==='gas'?'Der Austritt':'Der Rauch'} ist gestoppt.`:'','Die Länge ist ein Übungswert.'].filter(Boolean).join(' ')}}

/* ---------- Quellen einer Übung ---------- */
// Definitionen liegen auf der Karte (g.map), in eingespielten Lagen oder, während der Übung gesetzt, in g.abq[id].neu. g.abq[id] überschreibt den Zustand
const abId=e=>e.id||`${e.art}-${e.x}-${e.y}`;
function abQuellen(g,lagen){const S=g?.abq||{},l=[...(g?.map||[]).filter(e=>e.k==='quelle').map(e=>[e,0]),...(lagen||[]).filter(x=>x.st==='da').flatMap(x=>(x.els||[]).filter(e=>e.k==='quelle').map(e=>[e,abZahl(x.at,0)])),...Object.values(S).filter(x=>x.neu&&!x.weg).map(x=>[x.neu,null])];
 return l.map(([e,at])=>{const i=abId(e),{neu,weg,...z}=S[i]||{};return weg?null:{...e,start:e.auto===false?null:at,...z,id:i}}).filter(Boolean)}
const abVerlauf=(g)=>g?.abw?.length?g.abw:g?.wetter||{};
const abInnen=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(a[1]>y!==b[1]>y&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
// Was steht in der Fläche? Der Absperrbereich zählt nicht mit
const abDrin=(F,o)=>F.some(f=>f.art!=='absperr'&&f.art!=='pfeil'&&abInnen(f.polygon,+o.x,+o.y));
const abLoeschFzg=t=>/^(hlf|lf|mlf|stlf|tsf|klf|tlf|flf)/.test(t);
const abInReichweite=(q,cars,max)=>cars.filter(c=>abLoeschFzg(c.type)&&Math.hypot(c.x-q.x,c.y-q.y)/AB_M<=max+40).length;

/* ---------- Zeichnen ---------- */
// Farbe, Deckkraft, Rand
const AB_STIL={rauch:['#2f3238',.46,'#d9dde2'],rauchalt:['#2f3238',.2],gas:['#c6e000',.36,'#f2ff5a'],gasalt:['#c6e000',.16],gefahr:['#ff2020',.2,'#ff2020'],absperr:['#ffd23c',.05,'#ffd23c'],feuer:['#ff6a00',.55,'#c01000'],wasser:['#2a1505',.62,'#ffa630'],pfeil:['#ffd9a0',.95]};
const AB_NAME={rauch:'Rauch',gas:'Gefahrstoff',feuer:'Feuer',wasser:'Verschmutzung'};
const abSpeicher=new Map();
function abRechnen(q,w,t){const k=JSON.stringify([q,w,t]);let r=abSpeicher.get(k);if(!r){if(abSpeicher.size>60)abSpeicher.clear();abSpeicher.set(k,r=ausbreitung(q,w,t))}return r}
// Gerechnet wird in Schritten von 3 Sekunden, aber nie vor der letzten gespeicherten Änderung, sonst bliebe sie bei pausierter Übung unsichtbar
const abJetztZeit=(q,w,t)=>Math.max(Math.floor(t/3000)*3000,...[q.start,q.stop,...(Array.isArray(w)?w.map(e=>e.a):[]),...(q.lo||[]).map(e=>e[0]),...(q.vl||[]).map(e=>e[0])].filter(x=>x!=null&&x<=t));
// wer: 'teil' sieht nur freigegebene Flächen, 'ab' sieht alle samt Quelle, 'bau' ist die Vorschau im Editor
function abBild(quellen,wetter,t,wer){const out=[];for(const q of quellen){if(wer==='teil'&&!q.sicht)continue;
  const tt=wer==='bau'?600000:abJetztZeit(q,wetter,t),r=abRechnen(wer==='bau'?{...q,start:0,stop:null,lo:[],vl:[]}:q,wetter,tt),n=r.flaechen.length;
  for(const f of r.flaechen){const[c,a,rand]=AB_STIL[f.art];out.push({p:f.polygon,c,a,r:rand})}
  const zusatz=wer==='bau'?', Vorschau nach 10 Min.':wer==='ab'&&!n?(q.start==null||t<q.start?', wartet':', beendet'):wer==='ab'&&!q.sicht?', nur Ausbilder':'';
  if(wer==='teil'&&!n)continue;
  if(wer!=='teil')out.push({p:abKreis(q,4),c:AB_STIL[q.art==='wasser'?'wasser':q.art==='feuer'?'feuer':q.art][0],a:.9,r:'#ffffff'});
  out.push({t:`${AB_NAME[q.art]||''}, Übungswert${zusatz}`,l:[q.x,q.y],lc:q.art==='wasser'?'#5a3410':q.art==='feuer'?'#9a2a00':q.art==='gas'?'#4d5800':'#2f3238'})}
 return out}
let abFn=null;
// Jede Seite meldet, woher die Flächen kommen. World.open setzt das zurück
const abSchau=f=>{abFn=f;abJetzt()},abJetzt=()=>{if(abFn)World.wolken(abFn())},abNeu=()=>{abFn=null};
if(typeof document!=='undefined')setInterval(()=>{if(!document.hidden)abJetzt()},1000);
// Beamer: Flächen auf die Aufsicht malen
function abMalen(k,P,ppu,d){for(const f of World.wolkenListe){if(!f.p)continue;k.beginPath();f.p.forEach((p,i)=>{const[X,Y]=P(p[0],p[1]);i?k.lineTo(X,Y):k.moveTo(X,Y)});k.closePath();k.globalAlpha=f.a;k.fillStyle=f.c;k.fill();k.globalAlpha=1;if(f.r){k.lineWidth=2*d;k.strokeStyle=f.r;k.stroke()}}}

/* ---------- Bedienung ---------- */
const abIcon=a=>`<svg viewBox="0 0 24 24">${{rauch:'<path d="M7 19a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.4A4.5 4.5 0 0 1 17 19z" fill="#aeb4ba"/>',gas:'<path d="M12 3 22 20H2z" fill="#d6e62a"/><path d="M11 9h2v6h-2zm0 7.5h2v2h-2z" fill="#1c1f22"/>',feuer:'<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 4 2-2 2-6 1-9z" fill="#ff7a1a"/>',wasser:'<path d="M2 8q5-4 10 0t10 0M2 14q5-4 10 0t10 0M2 20q5-4 10 0t10 0" fill="none" stroke="#4aa8ff" stroke-width="2.2"/>'}[a]}</svg>`;
if(typeof UNTER!=='undefined')UNTER.Ereignisse?.push(['Ausbreitung',[]]);
// Die Listen aus daten.js gibt es erst, wenn alle Skripte geladen sind
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',()=>{LEGT.push('quelle');NAME.quelle='Ausbreitung';for(const a in AB_ART)NAME['ab:'+a]=AB_ART[a]});
const abKarten=tab=>tab==='Ereignisse'&&UNTER[tab]?.[unterNr(tab)]?.[0]==='Ausbreitung'?Object.entries(AB_ART).map(([a,n])=>['ab:'+a,a==='feuer'?'Brand&shy;ausbreitung':n,abIcon(a),n]):[];
const abTipp=t=>t==='ab:wasser'?'Gewässer: Ziehe mit dem Finger am Gewässer entlang, in Fließrichtung. Beginne an der Austrittsstelle.':`${AB_ART[t.slice(3)]}: Tippe auf die Stelle, an der es beginnt.`;
const abNeueQuelle=(art,p)=>({k:'quelle',id:id(),art,staerke:2,sicht:false,x:Math.round(p.x),y:Math.round(p.y),...(art==='wasser'?{v:.5,br:10}:{})});
// Werkzeug auf der Karte: Punkt antippen, beim Gewässer eine Linie ziehen
function abZeichner(setzen){let weg=null;return{
 down(tool,p){weg=null;if(!tool.startsWith('ab:'))return false;if(tool!=='ab:wasser')return'tap';World.pick(null);weg=[p];return true},
 tap(tool,p){setzen(abNeueQuelle(tool.slice(3),p))},
 drag(p){if(!weg)return false;wegZu(weg,p);World.marks(null,{k:'weg',pts:weg});return true},
 up(p){if(!weg)return false;const w=weg;weg=null;World.marks();if(!p)return true;wegZu(w,p);const a=w[0];
  if(w.length<2||Math.hypot(w[w.length-1].x-a.x,w[w.length-1].y-a.y)<15*AB_M){toast('Ziehe eine längere Linie entlang des Gewässers.');return true}
  let tol=8,l=wegGlatt(w,tol);while(l.length>40)l=wegGlatt(w,tol*=1.6);const q=abNeueQuelle('wasser',a);q.pf=l.flatMap(o=>[Math.round(o.x-q.x),Math.round(o.y-q.y)]);setzen(q);return true}}}
const abUmkehren=q=>{const f=q.pf||[],n=f.length-2;if(n<2)return;const x=f[n],y=f[n+1],r=[];for(let i=n;i>=0;i-=2)r.push(f[i]-x,f[i+1]-y);q.x+=x;q.y+=y;q.pf=r};
const abFelder=(q,z='')=>q.art!=='wasser'?`<label>Stärke<select ${z} data-ab="staerke">${opt(AB_GR.map((n,i)=>[i+1,n]),abSt(q))}</select></label>`:`<label>Fließt mit m/s<input ${z} type="number" min="0" max="5" step="0.05" data-ab="v" value="${abTempo(q)}"></label><label>Breite in m<input ${z} type="number" min="1" max="500" data-ab="br" value="${abBreite(q)}"></label>`;
// Leiste im Editor für die angetippte Quelle
function abEditorBar(q,lw){return`<span class="nm">${AB_ART[q.art]}</span>${abFelder(q)}<label>Beginn<select data-ab="auto">${opt([['1','Von selbst'],['0','Ausbilder startet']],q.auto===false?'0':'1')}</select></label>${lw}<button data-ab="sicht" aria-pressed="${!!q.sicht}">Teilnehmer sehen die Fläche</button>${q.art==='wasser'?'<button data-ab="um">Richtung umkehren</button>':''}<button data-a="rm">Entfernen</button>${ZU_KNOPF}`}
function abEditorEingabe(q,t){const k=t.dataset.ab;if(k==='auto')q.auto=t.value==='1';else if(k==='staerke')q.staerke=+t.value;else if(t.value!=='')q[k]=+t.value.replace(',','.');abJetzt()}
function abEditorKlick(q,k){if(k==='sicht')q.sicht=!q.sicht;else if(k==='um')abUmkehren(q);abJetzt()}

/* Übung: der Ausbilder setzt, startet und stoppt. Nur er schreibt Zeitgesteuertes (Windverlauf und Löschfahrzeuge) */
function abUebung({boss,gid,stand,hot}){
 const quellen=()=>{const s=stand();return s.g?abQuellen(s.g,s.lagen):[]};
 abSchau(()=>{const s=stand();return s.g?abBild(quellen(),abVerlauf(s.g),s.t,boss?'ab':'teil'):[]});
 const zug=abZeichner(q=>{const s=stand();q.sicht=false;aendern(q.id,{neu:q,start:s.t},`${AB_ART[q.art]} auf die Karte gesetzt.`);World.marks();toast('Die Fläche sieht der Teilnehmer erst, wenn du sie im Reiter Lagen freigibst.');hot('ein')});
 if(!boss)return{zug,takt:abJetzt};
 const box=document.createElement('section');box.className='ab-teil';box.innerHTML='<h2>Ausbreitung</h2><div></div>';$('[data-p=ein]').prepend(box);const liste=box.lastChild;
 let sig='',gemeldet=null,warn=new Set();
 function aendern(i,u,text){const s=stand();if(!s.g)return;const abq=clone(s.g.abq||{});abq[i]={...abq[i],...u};s.g.abq=abq;write('games/'+gid,'update',{abq});
  if(text&&(s.g.running||s.t>0))write(`games/${gid}/log/${id()}`,'set',{k:'la',t:text,w:'a',at:s.t,ts:jetzt()});takt()}
 function buchen(s,l){const t=s.t,u={};
  const w=wxOf(s.g.wetter),H=s.g.abw||[],x=H[H.length-1];
  if(!x||x.wind!==w.wind||x.aus!==w.aus){const alt=H.filter(e=>e.a<t);u.abw=[...alt,{a:alt.length?t:0,wind:w.wind,aus:w.aus}]}
  const abq=clone(s.g.abq||{});let neu=false;const hier=s.cars.filter(c=>c.st==='on'||c.st==='go'&&+c.eta<=t);
  for(const q of l)if(q.art==='feuer'&&q.start!=null&&q.start<=t&&q.stop==null){const r=abBrand(q,u.abw||H,t);if(!r.max)continue;const lo=q.lo||[],n=abInReichweite(q,hier,r.max);
   if(n!==(lo.length?lo[lo.length-1][1]:0)){abq[q.id]={...abq[q.id],lo:[...lo.filter(e=>e[0]<t),[t,n]]};neu=true}}
  if(neu)u.abq=abq;if(Object.keys(u).length){Object.assign(s.g,u);write('games/'+gid,'update',u)}}
 function takt(){const s=stand();if(!s.g)return;let l=quellen();if(l.length&&s.bereit&&!s.g.weg){buchen(s,l);l=quellen()}
  const t=s.t,w=abVerlauf(s.g),hier=[...s.cars.filter(c=>c.st==='on'||c.st==='go'&&+c.eta<=t).map(c=>[c.id,c.label,c]),...s.pats.filter(p=>p.st==='on').map(p=>[p.id,'Patient '+(+p.no||0),patOrt(p,t)])];
  const da=new Set(),R=l.map(q=>{const r=abRechnen(q,w,abJetztZeit(q,w,t)),drin=hier.filter(h=>abDrin(r.flaechen,h[2]));for(const h of drin)da.add(q.id+h[0]);return{q,r,drin:drin.map(h=>h[1])}});
  const neu=[...new Set(R.flatMap(x=>x.drin.filter((n,i)=>!warn.has(n))))];if(s.g.running&&neu.length){toast(`In der Ausbreitung: ${neu.join(', ')}.`);hot('ein')}warn=new Set(R.flatMap(x=>x.drin));
  box.hidden=!l.length;const sg=JSON.stringify(R.map(({q,r,drin})=>[q,r.text,drin]));if(sg!==sig&&!(liste.contains(document.activeElement)&&/INPUT|SELECT/.test(document.activeElement.tagName))){sig=sg;
   liste.innerHTML=R.map(({q,r,drin})=>{const i=esc(q.id),laeuft=q.start!=null&&q.start<=t&&q.stop==null,z=`data-i="${i}"`;return`<div class="ab-q"><b>${AB_ART[q.art]||''}</b><small>${esc(r.text)}</small>${drin.length?`<p class="warn">In der Fläche: ${esc(drin.join(', '))}.</p>`:''}<div class="ab-felder">${abFelder({...q,v:abBei(q.vl||[],t,abTempo(q))},z)}</div><div class="row">${laeuft?`<button class="grow" data-ab="stop" ${z}>${q.art==='feuer'?'Feuer aus':q.art==='rauch'?'Rauch stoppen':'Austritt stoppen'}</button>`:`<button class="main grow" data-ab="start" ${z}>${q.stop!=null?'Neu starten':'Starten'}</button>`}<button data-ab="zeig" ${z}>Zeigen</button></div><div class="row"><button class="grow" data-ab="sicht" ${z} aria-pressed="${!!q.sicht}">Teilnehmer sehen die Fläche</button><button data-ab="weg" ${z}>Entfernen</button></div></div>`}).join('')}
  abJetzt()}
 box.onclick=e=>{e.stopPropagation();const b=e.target.closest('button[data-ab]');if(!b)return;const q=quellen().find(q=>q.id===b.dataset.i),s=stand();if(!q)return;const a=b.dataset.ab,n=AB_ART[q.art];b.blur();
  if(a==='zeig')return World.focus([{x:q.x-600,y:q.y-600},{x:q.x+600,y:q.y+600}]);
  if(a==='weg')return twice(b,()=>aendern(q.id,{weg:true},`${n} entfernt.`));
  if(a==='sicht')return aendern(q.id,{sicht:!q.sicht},`${n}: Fläche für den Teilnehmer ${q.sicht?'ausgeblendet':'freigegeben'}.`);
  if(a==='start')return aendern(q.id,{start:s.t,stop:null,lo:[],vl:[],...(q.art==='wasser'?{v:abBei(q.vl||[],s.t,abTempo(q))}:{})},`${n} gestartet.`);
  if(a==='stop')return aendern(q.id,{stop:s.t},`${n} gestoppt.`)};
 box.oninput=e=>e.stopPropagation();
 box.onchange=e=>{e.stopPropagation();const f=e.target,q=quellen().find(q=>q.id===f.dataset.i),s=stand(),k=f.dataset.ab;f.blur();if(!q||f.value==='')return;const v=+f.value.replace(',','.');
  // Eine neue Fließgeschwindigkeit wirkt erst ab jetzt
  if(k==='v'&&q.start!=null&&q.start<s.t)return aendern(q.id,{vl:[...(q.vl||[]).filter(e=>e[0]<s.t),[s.t,abTempo({v})]]});aendern(q.id,{[k]:v})};
 return{zug,takt}}
