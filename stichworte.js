/* Alarmstichworte als allgemeine Beispielliste. Zeile: Stichwort # Meldebilder # Kräfte
   Frei zusammengestellt und keiner Leitstelle oder AAO entnommen. Eigene Stichworte stehen in der Region:
   auf der Startseite bearbeiten oder mit "Sicherung einlesen" aus der bisherigen App übernehmen. */
const KRL=Object.entries({
Brand:`Brand Erkundung#Rauchgeruch|unklare Rauchentwicklung#lf10 kdow
Brand klein#Mülleimer|Container|PKW|Hecke#hlf20
Brand mittel#Zimmer|Keller|Garage|Schornstein#hlf20 lf10 dlk23 elw1 rtw fustw
Brand mittel, Menschen in Gefahr#Wohnung mit Personen|Keller mit Personen#hlf20:2 lf10 dlk23 elw1 kdow rtw:2 nef fustw
Brand groß#Dachstuhl|Gewerbebetrieb|landwirtschaftliches Gebäude#hlf20:2 lf10:2 tlf3000 dlk23 elw1 kdow gwa rtw fustw:2
Brand groß, Menschen in Gefahr#Heim|Hotel|Schule|Krankenhaus#hlf20:2 lf10:2 tlf3000 dlk23:2 elw1 kdow gwa rtw:3 nef orgl lna fustw:2
Brand LKW oder Bus#LKW|Bus|Baumaschine#hlf20 tlf3000 elw1 fustw
Brand Wald oder Fläche#Waldboden|Getreidefeld|Böschung#lf10:2 lfkats tlf3000:2 swkats elw1 fustw
Brandmeldeanlage#ausgelöste Brandmeldeanlage#hlf20 lf10 dlk23 elw1`,
Hilfeleistung:`Hilfe klein#Baum auf Straße|Wasser im Keller|Ölspur#hlf10
Hilfe mittel#Fahrzeug umgestürzt|Baum auf Gebäude|Dach abgedeckt#hlf20 rw elw1 fustw
Hilfe, Person in Notlage#Tür verschlossen|Person im Aufzug#hlf20 rtw
Hilfe, Person eingeklemmt#Maschine|Baustelle#hlf20:2 rw elw1 rtw nef fustw
Verkehrsunfall#Auffahrunfall|PKW gegen Baum#hlf20 elw1 rtw:2 nef fustw:2
Verkehrsunfall, Person eingeklemmt#eine Person eingeklemmt#hlf20:2 rw elw1 rtw:2 nef fustw:2
Verkehrsunfall, viele Verletzte#Reisebus|Massenkarambolage#hlf20:3 rw elw1 kdow rtw:4 nef:2 rth orgl lna fustw:3
Einsturz mit Verschütteten#Wohnhaus|Halle|Gerüst#hlf20:3 rw:2 dlk23 elw1 elw2 kdow gkw:2 mtwthw rhs rtw:3 nef:2 orgl lna fustw:2
Gasaustritt#Gasgeruch|beschädigte Leitung|Kohlenmonoxid#hlf20:2 lf10 dlk23 gwmess elw1 enst rtw fustw:2
Gefahrstoff#Tankwagen undicht|unbekannter Stoff|Unfall im Betrieb#hlf20:2 lf10 gwg:2 gwmess cbrn dekonp gwa elw1 elw2 kdow rtw:2 nef fustw:2
Öl auf Gewässer#Heizöl|Diesel#hlf20 gwl2 mzb elw1 fustw
Person im Wasser#Badeunfall|Boot gekentert|Eiseinbruch#hlf20 elw1 gwwr gwtauch mzb rtw nef rth
Zugunglück#Zug entgleist|Zusammenstoß am Bahnübergang#hlf20:3 lf10:2 rw:2 elw1 elw2 kdow gkw rtw:10 nef:4 rth:2 orgl lna gwsan:2 nfm bpol:2 fustw:2
Unwetter#Baum auf Straße|Keller unter Wasser#lf10
Unwetter, Gebäude beschädigt#Baum auf Gebäude|lose Dachteile#hlf20 dlk23`,
Rettungsdienst:`Notfall ohne Notarzt#Sturz|Schnittverletzung#rtw
Notfall mit Notarzt#Brustschmerz|Atemnot|Bewusstlosigkeit#rtw nef
Wiederbelebung#Erwachsene|Kinder#rtw nef
Notfall mit Hubschrauber#Patient weit entfernt|kein Notarzt frei#rtw rth
Krankentransport#liegend|sitzend#ktw
MANV 10#Massenanfall von 5 bis 10 Verletzten#orgl lna rtw:4 ktw nef:2
MANV 20#Massenanfall von 11 bis 20 Verletzten#orgl lna elw1 rtw:7 ktw:3 nef:3 gwsan rth
MANV 50#Massenanfall von 21 bis 50 Verletzten#orgl lna elw1 rtw:12 ktw:8 nef:5 gwsan:2 mtf:2 rth:2`}).flatMap(([g,t])=>t.split('\n').map(z=>{const[n,m,k]=z.split('#');return{n,g,m:m.split('|'),cars:Object.fromEntries(k.split(' ').filter(Boolean).map(c=>c.split(':')).map(([a,b])=>[a,+b||1]))}}));
for(const w of KRL)for(const c in w.cars)if(!CAR[c])console.error('Unbekanntes Fahrzeug',c,w.n);
