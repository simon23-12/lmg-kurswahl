# LMG Kurswahl-Planer – Oberstufe ab 2027

Interaktiver Planer für die gymnasiale Oberstufe am LMG nach der neuen **APO-GOSt (2027)**
(gilt für alle, die ab dem Schuljahr 2027/28 in die EF eintreten; erstes Abitur 2030).

Ablauf: Sprachenfolge Sek I → EF-Fächer → schriftliche EF-Fächer & GKL → Leistungskurse →
Projektkurs → Abiturfächer 3–5 → Belegung Q1/Q2 (40 Kurse) → Überblick.
Jede Auswahl wird live gegen die Belegregeln geprüft; unzulässige Optionen sind gesperrt und
nennen beim Antippen den Grund mit Paragraph.

## Dateien
- `js/data.js` – Kursangebot (EF-Kurse, LK-Angebot M/D/E/SW/PH/GE/BI, **Platzhalter-Projektkurse**)
- `js/rules.js` – Regelwerk (ohne DOM, auch in Node testbar)
- `js/app.js`, `css/style.css`, `index.html` – Oberfläche

## Anpassen
- **Projektkurse**: `PROJEKTKURSE` in `js/data.js` (Name, Referenzfächer, Rahmenthema).
- **LK-Angebot**: Feld `lk` je Fach in `js/data.js`.
- **Sport als Abiturfach**: Schalter im Abschnitt „Überblick“.

## Rechtsgrundlage
- [APO-GOSt (2027), BASS 13-32 Nr. 3.1](https://bass.schule.nrw/20319.htm)
- [Schulministerium NRW – Weiterentwicklung der gymnasialen Oberstufe](https://www.schulministerium.nrw/weiterentwicklung-der-gymnasialen-oberstufe)

Planungshilfe, keine verbindliche Laufbahnberatung.

## Nach Änderungen
Die `?v=`-Nummer an CSS/JS in `index.html` hochzählen, damit Browser keine alte Version aus dem Cache laden.
