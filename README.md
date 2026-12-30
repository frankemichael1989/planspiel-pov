# Planspiel Einsatzleitung, Ich-Perspektive

Digitale Einsatzübung für Rettungsdienst und Feuerwehr. Der Ausbilder baut und leitet die Lage von oben, der Teilnehmer läuft selbst hindurch, wie in einem PC-Spiel: frei bewegen, rundum schauen, Patienten ansprechen und sichten, Fahrzeuge anfordern. Dazu gibt es Geräusche, die aus der richtigen Richtung kommen.

## Starten

Die App ist eine reine Webseite ohne Anmeldung und ohne Server. Sie läuft über GitHub Pages (Zweig `main`, Ordner `/`) oder lokal:

```
python3 -m http.server 8000
```

und dann `http://localhost:8000` in Edge oder Chrome öffnen.

Szenario anlegen oder ein fertiges wählen, Übung starten, oben auf „Teilnehmer-Fenster“ klicken und das zweite Fenster auf den zweiten Bildschirm ziehen. **Beide Fenster müssen im selben Browser auf demselben Rechner laufen.** Alle Daten bleiben in diesem Browser. Wichtige Szenarien über die Startseite als Datei sichern.

## Steuerung

| Taste | Wirkung |
|---|---|
| Klick ins Bild, Maus | umsehen (Esc gibt die Maus frei) |
| W A S D oder Pfeile | laufen |
| Umschalt | rennen |
| C | knien |
| F | Lampe |
| E | Patient oder Fahrzeug ansprechen |
| 1 bis 6 | angesprochenen Patienten sichten |
| T | Patienten transportieren |
| G | angesprochenes Fahrzeug oder Patienten hierher bringen |
| Tab | Menü mit Leitstelle, Lage und Patienten |
| V | Karte und zurück |
| M | Ton: an, ohne Schreie, aus |
| H | Hilfe |

Auf Tablet und Handy erscheinen ein Daumenfeld und Knöpfe. Das Luftbild gibt es nur für den Ausbilder.

## Karten

`orte/` enthält einzelne Gebiete, `gross/` die zusammenhängende Karte von Südniedersachsen bis Thüringen und Hessen. Zusammen sind das rund 254 MB. Es fehlen nur die scharfen Luftbildkacheln; dem Ausbilder bleibt das Luftbild in grober Auflösung.

Kartendaten: © GeoBasis-DE / BKG (2026), LGLN (2026), GDI-Th, jeweils [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sowie HVBG (Hessen); alle bearbeitet.

## Fremde Bestandteile

- [three.js](https://threejs.org/) r158, MIT
- [jsPDF](https://github.com/parallax/jsPDF) 2.5.2, MIT
- Schrift Barlow, SIL Open Font License 1.1
- Geräusche: siehe [klang/QUELLEN.md](klang/QUELLEN.md)

Zeiten, Stichworte, Fahrzeugfolgen, Klinikkapazitäten und Ausbreitungsflächen sind Übungswerte und keine Vorgabe für echte Einsätze.
