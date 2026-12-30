/* Taktische Zeichen nach FwDV 100 (März 1999), Anlage 6. Reine Zeichenfunktionen, kein three.js.
   Formen nach den Abbildungen der Anlage (Fassung des NLBK, Stand 10. März 1999 mit Änderungen 2005).
   Farben je Organisation sind übliche Praxis, Anlage 6 nennt keine.
   Beschreibung: {grund, fach, gr, zusatz, text, farbe, mark}. Jede Form steht einzeln in einer Tabelle (Feld 100 x 100), so lässt sie sich leicht korrigieren. */

// Füllung und Zeichnungsfarbe
const TZ_FARBEN={fw:['#cc141c','#ffffff'],thw:['#17479e','#ffffff'],pol:['#13703c','#ffffff'],ho:['#ffffff','#111111'],fue:['#ffd814','#111111'],ziv:['#d5d9dd','#111111'],gef:['#ffffff','#111111','#cc141c'],
 sk0:['#8d9499','#111111'],sk1:['#c8141d','#ffffff'],sk2:['#f2c200','#111111'],sk3:['#1f7a31','#ffffff'],sk4:['#1f62c9','#ffffff'],sk5:['#1c1e20','#ffffff'],sk6:['#ffffff','#111111']};

// Zeichenhilfen
const tzL=(c,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()},tzP=(c,p)=>{c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath()},
 tzK=(c,x,y,r,voll)=>{c.beginPath();c.arc(x,y,r,0,7);voll?c.fill():c.stroke()};

const tzAcht=c=>{c.moveTo(50,26);c.bezierCurveTo(34,8,4,6,4,26);c.bezierCurveTo(4,46,34,44,50,26);c.bezierCurveTo(66,8,96,6,96,26);c.bezierCurveTo(96,46,66,44,50,26);c.closePath()};
/* 1 Grundzeichen: pfad = gefüllter Umriss, extra = Linien und Räder dazu, feld = [x,y,b,h] für Fachaufgabe und Kurztext */
const TZ_GRUND={
 einheit:{pfad:c=>c.rect(5,21,90,64),feld:[5,21,90,64]},                                                        // 1.1
 fuehrung:{pfad:c=>c.rect(5,21,90,64),extra:c=>c.fillRect(5,21,90,11),feld:[5,32,90,53]},                       // 1.2
 befehl:{pfad:c=>c.rect(10,10,85,62),extra:(c,w)=>{c.lineWidth=w*1.4;tzL(c,10,70,10,98)},halo:c=>tzL(c,10,70,10,98),feld:[10,10,85,62]}, // 1.3
 stelle:{pfad:c=>c.arc(50,55,42,0,Math.PI*2),feld:[15,27,70,56]},                                               // 1.4
 gebaeude:{pfad:c=>tzP(c,[7,95,7,36,50,8,93,36,93,95]),extra:c=>tzL(c,7,36,93,36),feld:[10,40,80,52]},                     // 1.5
 person:{pfad:c=>tzP(c,[50,4,96,50,50,96,4,50]),feld:[4,4,92,92]},                                              // 1.6
 fperson:{pfad:c=>tzP(c,[50,30,84,64,50,98,16,64]),extra:c=>{c.fillStyle='#111111';c.beginPath();tzP(c,[50,30,66,46,34,46]);c.fill()},feld:[12,0,76,29],aussen:1}, // 5.3 Führungskraft: Spitze gefüllt, Funktion darüber
 gefahr:{pfad:c=>tzP(c,[3,12,97,12,50,96]),feld:[20,15,60,45]},                                                 // 1.7
 kfz:{pfad:c=>{c.moveTo(4,20);c.quadraticCurveTo(50,48,96,20);c.lineTo(96,86);c.lineTo(4,86);c.closePath()},feld:[6,35,88,50]}, // 1.8
 anh:{pfad:c=>{c.moveTo(20,20);c.quadraticCurveTo(58,46,96,20);c.lineTo(96,86);c.lineTo(20,86);c.closePath()},  // 1.9
  halo:c=>tzL(c,3,70,20,70),extra:c=>tzL(c,3,70,20,70),feld:[21,35,74,50]},
 wasser:{pfad:c=>{c.moveTo(3,24);c.lineTo(97,24);c.bezierCurveTo(94,98,6,98,3,24);c.closePath()},feld:[13,25,74,50]}, // 1.10
 // 1.11 liegende Acht (Rotor): Hubschrauber mit Fuß, Flugzeug mit Strich hindurch; Kurztext darunter
 luft:{pfad:c=>tzAcht(c),halo:c=>{tzL(c,50,26,50,50);tzL(c,38,50,62,50)},extra:c=>{tzL(c,50,26,50,50);tzL(c,38,50,62,50)},feld:[8,58,84,38],platte:1},
 flugzeug:{pfad:c=>tzAcht(c),halo:c=>tzL(c,50,4,50,50),extra:c=>tzL(c,50,4,50,50),feld:[8,58,84,38],platte:1},
 ohne:{feld:[8,12,84,76]}};

/* 2 Fachaufgaben, gezeichnet in das Feld (x,y,b,h) */
const TZ_FACH={
 fw:(c,x,y,b,h)=>{const m=y+h/2;tzL(c,x+b*.04,m,x+b*.96,m);tzL(c,x+b*.96,y+h*.06,x+b*.66,m,x+b*.96,y+h*.94)},                    // 2.1
 san:(c,x,y,b,h)=>{tzL(c,x+b/2,y+h*.02,x+b/2,y+h*.98);tzL(c,x+b*.04,y+h/2,x+b*.96,y+h/2)},                                       // 2.2
 th:(c,x,y,b,h)=>tzText(c,'TZ',x+b/2,y+h/2,b*.8,h*.8),                                                                          // 2.3 Technischer Zug
 komm:(c,x,y,b,h)=>tzL(c,x+b*.05,y+h*.05,x+b*.52,y+h*.72,x+b*.52,y+h*.28,x+b*.95,y+h*.95),                                      // 2.4
 abc:(c,x,y,b,h)=>{const m=x+b/2,d=Math.min(b*.24,h*.42),r=d*.5;for(const q of[1,-1]){tzL(c,m-q*d,y+h*.3,m+q*d,y+h*.92);tzK(c,m-q*d,y+h*.3,r,1)}}, // 2.5
 betr:(c,x,y,b,h)=>tzL(c,x+b*.08,y+h*.95,x+b/2,y+h*.06,x+b*.92,y+h*.95),                                                        // 2.6
 vers:(c,x,y,b,h)=>tzL(c,x+b*.04,y+h*.96,x+b*.96,y+h*.96),                                                                      // 2.7 Strich am unteren Rand
 erk:(c,x,y,b,h)=>tzL(c,x+b*.05,y+h*.95,x+b*.95,y+h*.05)};                                                                      // 2.8

/* 3 Größenordnung: Punkte über dem Grundzeichen */
const TZ_GR={trupp:c=>tzK(c,50,11,7,1),staffel:c=>{tzK(c,50,6,5.5,1);tzK(c,50,16,5.5,1)},gruppe:c=>{tzK(c,39,11,7,1);tzK(c,61,11,7,1)},
 zug:c=>{for(const x of[30,50,70])tzK(c,x,11,7,1)},verband:(c,w)=>{c.lineWidth=w*1.6;tzL(c,50,1,50,21)}};

/* 4 und 5 Zusatzzeichen, gezeichnet über Grundzeichen und Feld. rot: Schaden und Brand in Signalfarbe */
const tzX=(c,m,y,h,d)=>{tzL(c,m-d,y+h*.08,m+d,y+h*.92);tzL(c,m+d,y+h*.08,m-d,y+h*.92)},
 tzXe=n=>({rot:1,zeichne:(c,x,y,b,h)=>{const d=Math.min(b*.3,h*.42),v=d*.72;for(let i=0;i<n;i++)tzX(c,x+b/2+(i-(n-1)/2)*v,y,h,d)}}),
 tzBrand=n=>({rot:1,zeichne:(c,x,y,b,h)=>{const z=Math.min(b/n*.92,h*.5),l=x+b/2-z*n/2,u=y+h*.94,o=y+h*.06;for(let i=0;i<n;i++){c.beginPath();tzP(c,[l+i*z,u,l+(i+1)*z,o,l+(i+1)*z,u]);c.stroke()}}}),
 tzStr=n=>({rot:1,zeichne:(c,x,y,b,h)=>{const v=Math.min(b*.2,20);for(let i=0;i<n;i++){const u=x+b/2+(i-(n-1)/2)*v;tzL(c,u,y+h*.04,u,y+h*.96)}}}),
 tzZ=f=>({zeichne:f});
// Personen: b und h umschließen die Raute
const tzTot=(c,x,y,b,h)=>{tzL(c,x+b/2,y,x+b/2,y+h);tzL(c,x+b*.2,y+h*.3,x+b*.8,y+h*.3)},
 tzRaute=(c,x,y,b,h,f)=>{const r=Math.min(b,h)/2,m=x+b/2,n=y+h/2;c.beginPath();tzP(c,[m,n-r,m+r,n,m,n+r,m-r,n]);c.stroke();f?.(c,m-r,n-r,2*r,2*r)};
const TZ_ZUSATZ={
 verletzt:tzZ((c,x,y,b,h)=>tzL(c,x+b/2,y+h*.04,x+b/2,y+h*.96)),                                                                              // 4.1
 tot:tzZ(tzTot),                                                                                                                   // 4.2
 verschuettet:tzZ((c,x,y,b)=>tzL(c,x+b*.05,y-2,x+b*.95,y-2)),                                                                      // 4.3
 vermisst:tzZ((c,x,y,b,h)=>{tzL(c,x-2,y+h*.36,x+b*.36,y-2);tzL(c,x+b*.64,y+h+2,x+b+2,y+h*.64)}),                                  // 4.4
 brand1:tzBrand(1),brand2:tzBrand(2),brand3:tzBrand(3),                                                                            // 4.5 bis 4.7
 angeschlagen:tzXe(1),teil:tzXe(2),total:tzXe(3),                                                                                  // 4.8 bis 4.10
 teilblock:tzStr(2),block:tzStr(4),                                                                                                // 4.11, 4.12
 gebiet:tzZ((c,x,y,b,h)=>{const p=[.02,.28,.3,.14,.5,.04,.97,.06,.94,.5,.72,.58,.6,.94,.44,.88,.42,.6,.14,.56,.12,.4,.02,.38];c.beginPath();tzP(c,p.map((v,i)=>i%2?y+h*v:x+b*v));c.stroke()}), // 4.13
 ea_grenze:tzZ((c,x,y,b,h)=>{const m=y+h/2;tzL(c,x,m,x+b*.26,m);tzL(c,x+b*.74,m,x+b,m);tzText(c,'EA',x+b/2,m,b*.42,h*.8)}),        // 4.14
 zug_grenze:tzZ((c,x,y,b,h)=>{const m=y+h/2;tzL(c,x,m,x+b*.2,m);tzL(c,x+b*.8,m,x+b,m);for(const u of[.33,.5,.67])tzK(c,x+b*u,m,b*.065,1)}), // 4.15
 arzt:tzZ((c,x,y,b,h)=>{const m=x+b/2;tzL(c,m,y+h*.02,m,y+h*.98);tzL(c,x+b*.04,y+h*.45,x+b*.96,y+h*.45);tzL(c,x+b*.32,y+h*.74,x+b*.68,y+h*.74)}), // 4.16
 ablage:tzZ((c,x,y,b,h)=>{const m=x+b/2,n=y+h*.18,d=b*.24,k=h*.13;tzL(c,m,y,m,y+h);tzL(c,x+b*.04,y+h*.56,x+b*.96,y+h*.56);tzL(c,m-d,n,m+d,n);for(const q of[1,-1])tzL(c,m+q*(d-k),n-k,m+q*d,n,m+q*(d-k),n+k)}), // 4.17
 seelsorge:tzZ((c,x,y,b,h)=>{const m=x+b/2,d=b*.1;for(const q of[1,-1])tzL(c,m+q*d,y+h*.02,m+q*d,y+h*.98);for(const v of[.22,.4])tzL(c,m-b*.36,y+h*v,m+b*.36,y+h*v)}), // 4.18
 verpflegung:tzZ((c,x,y,b,h)=>{const m=x+b/2,n=y+h/2,q=Math.min(b,h)*.44;c.beginPath();c.moveTo(m,n);c.arc(m,n,q,.45,Math.PI*2-.65);c.closePath();c.stroke()}), // 4.19
 betriebsstoff:tzZ((c,x,y,b,h)=>{const m=x+b/2,d=Math.min(b*.4,h*.46);c.beginPath();tzP(c,[m-d,y+h*.04,m+d,y+h*.04,m,y+h*.8]);c.stroke();for(const q of[-1,1])tzL(c,m+q*d*.12,y+h*.76,m+q*d*.12,y+h*.99)}), // 4.20
 ablage_tot:tzZ((c,x,y,b,h)=>tzRaute(c,x,y,b,h,tzTot)),                                                                            // 4.2 im Kreis
 vermutet:tzZ((c,x,y,b,h)=>tzText(c,'?',x+b/2,y+h/2,b,h)),akut:tzZ((c,x,y,b,h)=>tzText(c,'!',x+b/2,y+h/2,b,h))};                   // 5.1, 5.2

const TZ_SCHRIFT='"Barlow Semi Condensed","Barlow","Arial Narrow",Arial,sans-serif';
// Text mittig, so groß wie das Feld es erlaubt (Farbe = aktuelle Zeichnungsfarbe)
function tzText(c,t,x,y,b,h){const s=Math.min(h*1.05,44);c.font=`700 ${s}px ${TZ_SCHRIFT}`;const n=c.measureText(t).width,f=Math.min(1,b/n);c.font=`700 ${s*f}px ${TZ_SCHRIFT}`;c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle=c.strokeStyle;c.fillText(t,x,y+s*f*.36)}

/* Malt das Zeichen mittig um (x,y) in ein Quadrat der Kantenlänge g */
function tzZeichnen(ctx,d,x,y,g){if(!d)return;const G=TZ_GRUND[d.grund]||TZ_GRUND.einheit,[fuell,tinte,rand]=TZ_FARBEN[d.farbe]||TZ_FARBEN.ho,w=Math.max(5,135/g),Z=TZ_ZUSATZ[d.zusatz];
 ctx.save();ctx.translate(x-g/2,y-g/2);ctx.scale(g/100,g/100);ctx.lineJoin=ctx.lineCap='round';
 // Weißer Hof, damit das Zeichen auf jedem Grund steht
 ctx.strokeStyle=ctx.fillStyle='#ffffff';ctx.lineWidth=w*2.3;if(G.pfad){ctx.beginPath();G.pfad(ctx);ctx.stroke();G.halo?.(ctx)}
 if(G.pfad){ctx.fillStyle=fuell;ctx.beginPath();G.pfad(ctx);ctx.fill();ctx.strokeStyle=rand||'#111111';ctx.lineWidth=rand?w*1.5:w;ctx.stroke();
  ctx.strokeStyle='#111111';ctx.lineWidth=w;
  if(G.extra){ctx.save();ctx.fillStyle=tinte;G.extra(ctx,w);ctx.restore()}}
 const[fx,fy,fb,fh]=G.feld,F=TZ_FACH[d.fach],t=d.text||'',rot=Z?.rot;ctx.strokeStyle=ctx.fillStyle=tinte;ctx.lineWidth=w;
 // Ohne Grundzeichen: helle Unterlage, sonst verschwindet Schwarz auf dunklem Grund
 if(!G.pfad){ctx.fillStyle='rgba(255,255,255,.88)';ctx.beginPath();ctx.roundRect?ctx.roundRect(4,8,92,84,20):ctx.rect(4,8,92,84);ctx.fill();ctx.fillStyle=tinte}
 // Kurztext außerhalb des Zeichens braucht eine eigene Unterlage
 if((G.platte||G.aussen)&&t){ctx.fillStyle=G.platte?fuell:'rgba(255,255,255,.92)';ctx.beginPath();ctx.roundRect?ctx.roundRect(...G.feld,7):ctx.rect(...G.feld);if(G.platte){ctx.strokeStyle='#ffffff';ctx.lineWidth=w*2.3;ctx.stroke();ctx.strokeStyle='#111111';ctx.lineWidth=w*.7}ctx.fill();if(G.platte)ctx.stroke();ctx.strokeStyle=ctx.fillStyle=tinte;ctx.lineWidth=w}
 // Farbstreifen (Sichtungskategorie eines Zelts)
 if(d.mark){ctx.fillStyle=d.mark;ctx.fillRect(fx+fb*.14,fy+fh*.01,fb*.72,fh*.14);ctx.fillStyle=tinte}
 const oben=d.mark?fh*.17:0,fy2=fy+oben,fh2=fh-oben,raute=d.grund==='person',unten=d.fach==='vers',teilen=t&&!raute&&(F&&!unten||Z);
 // Zeichen oben, Kurztext darunter. Schaden und Fachaufgabe teilen sich die obere Hälfte
 let zb=teilen?[fx,fy2+2,fb,fh2*.48-2]:raute?[fx,fy2,fb,fh2]:[fx,fy2+3,fb,fh2-6],sb=zb;
 if(raute&&F)zb=[24,30,52,t?20:40];if(unten)zb=[fx,fy,fb,fh-(d.grund==='stelle'?4:3)];
 if(F&&rot){sb=[zb[0]+zb[2]*.5,zb[1],zb[2]*.46,zb[3]];zb=[zb[0]+zb[2]*.04,zb[1],zb[2]*.46,zb[3]]}
 if(F){ctx.save();F(ctx,...zb,w);ctx.restore()}
 if(Z&&!rot){ctx.save();Z.zeichne(ctx,...zb,w);ctx.restore()}
 if(t){ctx.strokeStyle=tinte;raute?F||!Z?tzText(ctx,t,50,F?64:50,58,F?26:36):tzText(ctx,t,68,52,24,30):tzText(ctx,t,fx+fb/2,teilen?fy2+fh2*.74:fy2+fh2/2,fb-(d.grund==='person'||d.grund==='stelle'?2:7),teilen?fh2*.5:G.platte||G.aussen?fh2*.86:unten?fh2*.66:fh2*.62)}
 // Schaden und Brand in Signalfarbe mit weißem Rand
 if(rot){ctx.save();{const q=[sb[0]+4,sb[1],sb[2]-8,sb[3]];ctx.strokeStyle='#ffffff';ctx.lineWidth=w*2;Z.zeichne(ctx,...q);ctx.lineWidth=w*.95;ctx.strokeStyle=G.pfad&&['fw','sk1'].includes(d.farbe)?'#111111':'#d0101a';Z.zeichne(ctx,...q)}ctx.restore()}
 if(d.gr&&TZ_GR[d.gr]){for(const[farbe,dick]of[['#ffffff',w*1.6],['#111111',0]]){ctx.strokeStyle=ctx.fillStyle=farbe;ctx.lineWidth=dick||.1;if(d.gr==='verband'){TZ_GR.verband(ctx,dick||w)}else{TZ_GR[d.gr](ctx);if(dick)TZ_GR_RAND(ctx,d.gr,dick)}}}
 ctx.restore()}
// Weißer Rand um die Größenpunkte
const TZ_GR_RAND=(c,gr,d)=>{c.save();const f=c.fill;c.lineWidth=d;c.fill=function(){this.stroke()};TZ_GR[gr](c);c.fill=f;c.restore()};

const tzSchluessel=d=>d?[d.grund,d.fach,d.gr,d.zusatz,d.text,d.farbe,d.mark].map(v=>v||'').join('|'):'';
const TZ_CACHE=new Map();
function tzBild(d,px){const k=tzSchluessel(d)+'@'+px;let c=TZ_CACHE.get(k);if(!c){c=document.createElement('canvas');c.width=c.height=px;tzZeichnen(c.getContext('2d'),d,px/2,px/2,px);if(TZ_CACHE.size>600)TZ_CACHE.clear();TZ_CACHE.set(k,c)}return c}
// Nachgeladene Schrift: neu zeichnen
if(typeof document!=='undefined')document.fonts?.addEventListener?.('loadingdone',()=>TZ_CACHE.clear());

/* Zuordnung. tzD(grund, farbe, Kurztext, Weiteres) */
const tzD=(grund,farbe,text='',m={})=>({grund,farbe,text,...m});

// Plätze (daten.js ZONES) und Einsatzabschnitt. Anlage 6 kennt dafür meist nur Grundzeichen; eigene Kürzel als Text
const TZ_PLATZ={br:tzD('stelle','ho','BR'),pa:tzD('stelle','ho','PA',{zusatz:'ablage'}),bhp:tzD('stelle','ho','BHP',{zusatz:'arzt'}),rmhp:tzD('stelle','ho','RMHP',{fach:'san'}),
 lz:tzD('stelle','ho','LZ',{fach:'san'}),hlp:tzD('stelle','ho','HLP'),el:tzD('befehl','fue','EL'),ueg:tzD('stelle','ho','ÜP',{fach:'san'}),bst:tzD('stelle','ho','BtSt',{fach:'betr'}),anl:tzD('stelle','ho','ANL',{fach:'betr'}),
 tot:tzD('stelle','ho','',{zusatz:'ablage_tot'}),gb:tzD('gefahr','gef','',{zusatz:'akut'}),ab:tzD('ohne','ho','Absp.',{zusatz:'gebiet'}),deko:tzD('stelle','ho','Dekon',{fach:'abc'}),pr:tzD('stelle','ho','Presse'),abs:tzD('ohne','ho','',{zusatz:'ea_grenze'})};

// Fahrzeuge und Kräfte: Farbe nach Organisation, Grundzeichen nach Bauform
const TZ_ORG={Feuerwehr:['fw','fw'],Rettungsdienst:['ho','san'],KatS:['ho','san'],'Wasser/Berg':['ho',''],THW:['thw',''],Polizei:['pol',''],Weitere:['ho','']};
const TZ_FORM={heli:'luft',boot:'wasser',anh:'anh'};
const TZ_FUE={fach:'',farbe:'fue'},TZ_LOG={fach:'vers'},TZ_ABC={fach:'abc'},TZ_BETR={fach:'betr',farbe:'ho'};
// Abweichungen je Kennung; alles Übrige ergibt sich aus Organisation und Bauform, Text ist der Kurzname
const TZ_FZ={kdow:TZ_FUE,elw1:TZ_FUE,elw2:TZ_FUE,orgl:{...TZ_FUE,text:'OrgL'},lna:{...TZ_FUE,text:'LNA'},elwrd:TZ_FUE,elwsan:{...TZ_FUE,text:'ELW'},elwwr:{...TZ_FUE,text:'ELW'},fuekw:TZ_FUE,befkw:TZ_FUE,
 gwl1:TZ_LOG,gwl2:TZ_LOG,swkats:TZ_LOG,wlf:TZ_LOG,mlw4:TZ_LOG,gwg:TZ_ABC,gwa:TZ_LOG,gwmess:TZ_ABC,cbrn:{...TZ_ABC,text:'ErkW'},dekonp:TZ_ABC,
 stlf:{text:'StLF'},tlf1625:{text:'TLF 16'},abmanv:{fach:'san',text:'AB MANV'},abatem:{...TZ_LOG,text:'AB-A'},abschl:{...TZ_LOG,text:'AB-S'},abtank:{...TZ_LOG,text:'AB-Tank'},abgg:{...TZ_ABC,text:'AB-G'},
 gwoel:TZ_ABC,gwhyg:{text:'GW-Hyg'},fwuas:{fach:'erk',text:'Drohne'},fwquad:{text:'Quad'},fwrtb:{text:'RTB'},fwmzb:{text:'MZB'},fwaoel:{text:'Ölsperre'},fwaschl:{...TZ_LOG,text:'Schlauch'},fwalicht:{text:'Licht'},
 gwrett:{fach:'san',text:'GW-Rett'},bnaw:{text:'B-NAW'},elw2k:{...TZ_FUE,text:'ELW 2'},kradm:{fach:'komm',text:'Krad'},tlader:{text:'Telelad.'},anhpu:{text:'Pumpen'},anhlima:{text:'Licht'},poluas:{fach:'erk',text:'Drohne'},polboot:{text:'WSP'},
 raeum:{text:'Winter'},oelspur:{text:'Ölspur'},dlk23:{text:'DLK 23'},dlk18:{text:'DLK 18'},lfkats:{text:'LF KatS'},ktwb:{text:'KTW-B'},mtwsan:{text:'MTW'},mtwbeh:{text:'MTW Beh'},mtwthw:{text:'MTW'},
 btkombi:{...TZ_BETR,text:'Bt-Kombi'},btlkw:{...TZ_BETR,text:'Bt-Lkw'},gwbt:TZ_BETR,gwvpfl:{fach:'',zusatz:'verpflegung',text:'Verpfl'},fkh:{fach:'',zusatz:'verpflegung',text:'FKH'},
 kom:{fach:'',text:'KOM'},uas:{fach:'erk'},fmkw:{fach:'komm'},gwtech:{fach:''},rtb:{text:'RTB'},mzb:{text:'MZB'},gwberg:{text:'Berg'},mab:{text:'MzAB'},
 rth:{fach:''},ith:{fach:''},krad:{text:'Krad'},dhuf:{text:'DHuFüKw'},zivil:{text:'Zivil',farbe:'pol'},wawe:{text:'WaWe'},phub:{text:'PolHub'},bpol:{text:'BPOL'},
 nfm:{text:'NFM Bahn'},enst:{text:'Entst.'},strm:{text:'Bauhof'},lkwlbw:{text:'LKW-Lbw'},absch:{text:'Abschl.'},bus:{text:'Bus'},best:{text:'Best.'},bwlkw:{fach:'vers',text:'Bw'},bwkrkw:{fach:'san',text:'Bw'},psnv:{...TZ_BETR,text:'PSNV'},rhs:{fach:'erk',text:'RHS'}};

// Personen: [Text, Farbe]; ohne Eintrag zählt die Organisation
const TZ_PERS={fwpa:['AGT'],csa:['CSA'],fwgf:['GF','fue'],fwzf:['ZF','fue'],fwel:['EL','fue'],retsan:['RS'],notsan:['NFS'],notarzt:['NA'],porgl:['OrgL','fue'],plna:['LNA','fue'],ppolel:['EL','fue'],ppolgf:['GF','fue'],psek:['SEK','pol'],pmek:['MEK','pol'],
 pthwgf:['GF','fue'],pthwzf:['ZF','fue'],ppsnv:['PSNV'],phund:['RH'],psold:['Bw'],pabsch:['Abschl'],pbusf:['Fahrer','ziv'],pbest:['Best'],pbahn:['DB','ho'],pbnfm:['NFM','fue'],
 zmann:['','ziv'],zfrau:['','ziv'],zkind:['Kind','ziv'],zjug:['Jug','ziv'],zsen:['Sen','ziv'],zroll:['Rolli','ziv'],zfam:['Fam','ziv'],zschau:['Schau','ziv'],zbetr:['Betr','ziv'],zpresse:['Presse','ziv']};

// Zelte und Material: Einrichtung (1.4). null bedeutet: kein sinnvolles Zeichen
const tzSt=(farbe,text,m)=>tzD('stelle',farbe,text,m),tzSk=(t,mark)=>tzSt('ho',t,{fach:'san',mark});
const TZ_OBJ={zman:tzSt('ho','Zelt'),zmankl:tzSt('ho','Zelt'),zrot:tzSk('I','#c8141d'),zgelb:tzSk('II','#f2c200'),zgruen:tzSk('III','#1f7a31'),zblau:tzSk('IV','#1f62c9'),
 zkue:tzSt('ho','Küche',{zusatz:'verpflegung'}),zverp:tzSt('ho','Verpfl',{zusatz:'verpflegung'}),zvorr:tzSt('ho','Vorrat',{fach:'vers'}),zfue:tzD('befehl','fue','EL'),zbet:tzSt('ho','Betr',{fach:'betr'}),
 zsez:tzSt('ho','SEZ'),zdekon:tzSt('ho','Dekon',{fach:'abc'}),zpav:tzSt('ho','Zelt'),zthwm:tzSt('thw','Zelt'),zthwf:tzD('befehl','fue','THW'),zthwk:tzSt('thw','Küche',{zusatz:'verpflegung'}),zthwl:tzSt('thw','Mat',{fach:'vers'}),
 zpolm:tzSt('pol','Zelt'),zpolf:tzD('befehl','fue','Pol'),zpols:tzSt('pol','Spur'),zfwm:tzSt('fw','Zelt'),zfwa:tzSt('fw','AGT'),
 mdixi:tzSt('ziv','WC'),msammel:tzSt('ho','Sammel'),mwasser:tzSt('fw','Wasser',{fach:'vers'}),mplth:tzSt('fw','TH',{fach:'vers'}),mplbr:tzSt('fw','Brand',{fach:'vers'}),mplrd:tzSt('ho','RD',{fach:'vers'}),
 // Fahrzeuge ohne Kraftantrieb oder Gefahrgut zu Fuß
 wohnw:tzD('anh','ziv','Wohnw'),fahrrad:tzD('kfz','ziv','Rad'),gfass:tzD('gefahr','gef','',{fach:'abc'}),
 // Verunfallt, Brand, Schaden
 ebaum:tzD('ohne','ho','',{zusatz:'block'}),ebaumn:tzD('ohne','ho','',{zusatz:'block'}),ebaumv:tzD('ohne','ho','Windwurf',{zusatz:'block'}),elaub:tzD('ohne','ho','Laub',{zusatz:'teilblock'}),
 eunrat:tzD('ohne','ho','Unrat',{zusatz:'teilblock'}),eschutt:tzD('ohne','ho','Schutt',{zusatz:'teilblock'}),eloch:tzD('gefahr','gef','Loch'),
 egeb:tzD('gebaeude','ho','',{zusatz:'total'}),egebt:tzD('gebaeude','ho','',{zusatz:'teil'}),ecarporte:tzD('gebaeude','ho','Carp.',{zusatz:'total'}),
 emuell:tzD('ohne','ho','',{zusatz:'brand1'}),ehalt:tzD('gebaeude','ho','',{zusatz:'brand2'}),egarage:tzD('gebaeude','ho','',{zusatz:'brand3'}),ecarport:tzD('gebaeude','ho','',{zusatz:'brand3'}),
 eoel:tzD('gefahr','gef','Öl'),ebetr:tzD('gefahr','gef','Kraftst.'),erohr:tzD('gefahr','gef','H₂O'),ewasser:tzD('ohne','ho','Wasser',{zusatz:'gebiet'}),utruem:tzD('ohne','ho','Trümmer',{zusatz:'gebiet'}),zgleis:null};

// Zivile Fahrzeuge: Kurztext
const TZ_ZIV={pkwklein:'PKW',pkwkomp:'PKW',pkwlim:'PKW',pkwkombi:'PKW',pkwsuv:'PKW',pkwcab:'PKW',pkwvan:'PKW',taxi:'Taxi',transp:'Transp',paket:'Paket',wohnmob:'Wohnm',motorrad:'Krad',lkwkoffer:'LKW',lkwplane:'LKW',sattel:'Sattel',beton:'Beton',muell:'Müll',sbus:'Bus',rbus:'Bus',schulbus:'Bus',traktor:'Trakt'};

function tzAusKatalog(o){const t=o.type,c=CAR[t];
 if(!c)return t?tzD('kfz','ho',String(o.label||t).slice(0,7)):null;
 const m=c.m||{},[of,ofach]=TZ_ORG[c.org]||['ho',''];
 if(m.g==='mensch'){if(t==='zhund')return null;if(m.f==='tragetrupp')return tzD('einheit',of,'Trage',{fach:'san',gr:'trupp'});
  const[text,farbe]=TZ_PERS[t]||['',m.ziv?'ziv':of];
  // Führungskräfte (5.3): Gruppen- und Zugführer tragen die Größenordnung, sonst steht die Funktion darüber
  if(farbe==='fue')return tzD('fperson',m.ziv?'ziv':of==='ho'?'ho':of,text==='GF'||text==='ZF'?'':text,text==='GF'?{gr:'gruppe'}:text==='ZF'?{gr:'zug'}:{});return tzD('person',farbe||of,text,text?{}:{fach:farbe==='ziv'||m.ziv?'':ofach})}
 if(t in TZ_OBJ){const d=TZ_OBJ[t];if(!d)return null;
  // Gelöschte Brände
  if(m.feuer&&num(o.fa)===1)return t==='emuell'?null:{...d,zusatz:'angeschlagen'};return{...d}}
 if(m.g==='zivil'){const text=m.wt?.[1]||TZ_ZIV[t]||(m.wt?'ADR':String(c.k).slice(0,7));return tzD('kfz','ziv',text,m.wt?{fach:'abc'}:{})}
 // Zelte; sonstiges Material ohne Eintrag hat kein sinnvolles Zeichen
 if(m.g==='zelt'){if(!['zelt','bogen','pavillon'].includes(m.f))return null;return tzSt(/^t/.test(t)||/THW/.test(c.n)?'thw':/Polizei/.test(c.n)?'pol':/Feuerwehr/.test(c.n)?'fw':'ho',String(c.k).slice(0,6))}
 if(m.g==='bahn'){if(m.f==='gleis')return null;const u=!!m.u;if(/^zrtz/.test(t))return tzD('kfz','fw','RTZ');
  return tzD('kfz','ziv',/kes|^zkw/.test(t)?'1203':/ice/.test(t)?'ICE':/gut/.test(t)?'Güter':'Zug',{...(/kes|^zkw/.test(t)?{fach:'abc'}:{}),...(u?{zusatz:t==='ubue'?'teil':'total'}:{})})}
 if(m.g==='unfall'){const v=m.v?.[0]||[],wt=v[8]?.wt,text=wt?wt[1]:/^emot/.test(t)?'Krad':/bus/.test(t)?'Bus':/^e(lkw|satt|tank)/.test(t)?'LKW':'PKW';return tzD('kfz','ziv',text,{zusatz:'teil',...(wt?{fach:'abc'}:{})})}
 if(m.g==='luft'){if(m.f==='truemmer')return{...TZ_OBJ.utruem};return tzD(/heli|rth/.test(t)?'luft':'flugzeug','ziv',/heli|rth/.test(t)?t==='urth'?'RTH':'Hub':/segel/.test(t)?'Segel':'Flugz',m.wrack||/^u/.test(t)?{zusatz:'total'}:{})}
 // Sonstiges freies Material ohne eigenes Zeichen
 if(m.x)return null;
 // Fahrzeuge
 const grund=TZ_FORM[m.f]||'kfz',x=TZ_FZ[t]||{};
 // Neue Kennungen ohne eigenen Eintrag: aus Kennung und Aufbau raten, langen Kurznamen kürzen
 const k=String(c.k),auto=/^elw/.test(t)?TZ_FUE:m.a==='wechsel'?TZ_LOG:{};
 return{grund,farbe:of,fach:ofach,text:k.length>8?k.split(/[ -]/)[0].slice(0,8):k,...auto,...x}}

const TZ_KARTE={fire:tzD('ohne','ho','',{zusatz:'brand2'}),crash:tzD('kfz','ziv','VU',{zusatz:'teil'}),spawn:tzD('stelle','ho','Anf.')};

/* o: Fahrzeug oder freies Objekt, Platz, Patient, Kartenobjekt. Übrige Kartenteile (Straße, Gebäude, Bäume, Text) haben kein Zeichen.
   Patienten: Aus Übungsdaten (mit no, s oder type 'pat') zählt nur die angezeigte Sichtung. Ein Datensatz mit no oder s nimmt s, nie den wahren Zustand kat;
   bei type 'pat' (Darstellung) setzt der Aufrufer kat schon passend zur Rolle. */
function tzVon(o){if(!o)return null;
 if(o.z!==undefined&&(!o.type))return TZ_PLATZ[o.z]?{...TZ_PLATZ[o.z]}:null;
 if(o.type==='pat'||o.k==='person'||!o.type&&!o.k&&(o.kat!==undefined||o.s!==undefined)){
  const n=num(o.type==='pat'||o.k?o.kat:o.no!==undefined||o.s!==undefined?o.s:o.kat),k=n>=1&&n<=6?Math.round(n):0;
  return tzD('person','sk'+k,['','I','II','III','IV','',''][k],{zusatz:k===5?'tot':k===6?'':'verletzt'})}
 if(o.k==='wagen'||o.type)return o.type?tzAusKatalog(o):null;
 return TZ_KARTE[o.k]?{...TZ_KARTE[o.k]}:null}

/* Legende */
const TZ_LISTE=[
 [tzD('einheit','ho',''),'Einheit, Verband, Dienststelle'],[tzD('befehl','fue','EL'),'Einsatzleitung, Befehlsstelle'],[tzD('stelle','ho',''),'Stelle, Einrichtung'],[tzD('gebaeude','ho',''),'Gebäude'],[tzD('person','ho',''),'Person'],[tzD('gefahr','gef',''),'Gefahr'],
 [tzD('kfz','fw','HLF 20',{fach:'fw'}),'Fahrzeug Feuerwehr'],[tzD('kfz','ho','RTW',{fach:'san'}),'Fahrzeug Rettungsdienst, Sanitätsdienst'],[tzD('kfz','thw','GKW',{}),'Fahrzeug THW'],[tzD('kfz','pol','FuStW'),'Fahrzeug Polizei'],[tzD('kfz','fue','ELW 1'),'Fahrzeug der Führung'],
 [tzD('anh','thw','NEA'),'Anhänger'],[tzD('wasser','ho','MZB'),'Wasserfahrzeug'],[tzD('luft','ho','RTH'),'Hubschrauber'],[tzD('flugzeug','ziv','Flugz'),'Flugzeug'],[tzD('fperson','fue','EL'),'Führungskraft (Einsatzleitung)'],[tzD('fperson','fue','',{gr:'gruppe'}),'Führungskraft (Gruppe)'],
 [tzD('einheit','ho','',{fach:'san',gr:'trupp'}),'Trupp'],[tzD('einheit','fw','',{fach:'fw',gr:'staffel'}),'Staffel'],[tzD('einheit','fw','',{fach:'fw',gr:'gruppe'}),'Gruppe'],[tzD('einheit','fw','',{fach:'fw',gr:'zug'}),'Zug'],[tzD('einheit','thw','',{gr:'verband'}),'Verband'],
 [tzD('person','sk1','I',{zusatz:'verletzt'}),'Verletzte Person (SK I)'],[tzD('person','sk2','II',{zusatz:'verletzt'}),'Verletzte Person (SK II)'],[tzD('person','sk3','III',{zusatz:'verletzt'}),'Verletzte Person (SK III)'],[tzD('person','sk4','IV',{zusatz:'verletzt'}),'Verletzte Person (SK IV)'],[tzD('person','sk5','',{zusatz:'tot'}),'Tote Person'],
 [tzD('ohne','ho','',{zusatz:'brand1'}),'Entstehungsbrand'],[tzD('ohne','ho','',{zusatz:'brand2'}),'Fortentwickelter Brand'],[tzD('ohne','ho','',{zusatz:'brand3'}),'Vollbrand'],[tzD('gebaeude','ho','',{zusatz:'angeschlagen'}),'Angeschlagenes Objekt'],[tzD('gebaeude','ho','',{zusatz:'teil'}),'Teilzerstörtes Objekt'],[tzD('gebaeude','ho','',{zusatz:'total'}),'Total zerstörtes Objekt'],[tzD('ohne','ho','',{zusatz:'teilblock'}),'Teilblockiert'],[tzD('ohne','ho','',{zusatz:'block'}),'Blockiert'],
 ...[['br','Bereitstellungsraum'],['pa','Patientenablage (Verletztenablage)'],['bhp','Behandlungsplatz'],['rmhp','Rettungsmittelhalteplatz'],['lz','Ladezone'],['hlp','Hubschrauberlandeplatz'],['ueg','Übergabepunkt'],['bst','Betreuungsstelle'],['anl','Anlaufstelle Betroffene'],['tot','Ablage Verstorbene'],['gb','Gefahrenbereich'],['ab','Absperrbereich'],['deko','Dekontaminationsplatz'],['pr','Pressesammelstelle'],['abs','Einsatzabschnitt']].map(([k,n])=>[TZ_PLATZ[k],n])];
