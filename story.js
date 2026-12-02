// Story-Reihe „5 Tipps für <Wochentag>“ (5 Bilder à 1080 × 1920) – geht am Vortag automatisch online und
// ist 24 Stunden zu sehen, also am Vorabend UND am Tag selbst. Darum steht im Bild nie „heute“ oder
// „morgen“, sondern der Wochentag. Den Link gibt es über die Bio (kindo.at/story liest story/link.txt).
// Ein Balken mit 5 Feldern (eins je Tipp, in der Farbe seiner Kategorie) zeigt, dass die Bilder zusammengehören.
// Aufruf: node story.js story/2026-10-28.json            → Bilder story/2026-10-28/01.png … 05.png (+ .jpg) und story/README.md
//         node story.js story/2026-10-28.json --posten   → zusätzlich nacheinander als Storys auf Instagram veröffentlichen
//      ältere Tage in story/ werden gelöscht, story/verlauf.txt bekommt je Tipp eine Zeile.
//
// JSON-Aufbau:
// { "datum": "2026-10-28",
//   "tipps": [ { "kategorie", "titel", "satz", "wann", "wo", "alter", "preis" (darf fehlen),
//                "link": "https://www.kindo.at/veranstaltungen/264783" }, … genau 5 ] }
const fs = require('fs');
const path = require('path');
const { B, INK, esc, farbe, logo, pfeil, rendern, tippKarte, TITELFARBEN, titelschrift } = require('./bild');

const SH = 1920;
const ANZAHL = 5;
const WOCHENTAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONAT = ['Jän', 'Feb', 'März', 'April', 'Mai', 'Juni', 'Juli', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

// Jeden Tag die nächste KinDo-Farbe, für alle 5 Bilder gleich – aber nie die Farbe einer Karte, sonst verschwimmt sie
function grundfarbe(s) {
  const tag = Date.parse(s.datum) / 864e5;
  const belegt = s.tipps.map(t => farbe(t.kategorie));
  for (let i = 0; i < TITELFARBEN.length; i++) {
    const f = TITELFARBEN[(tag + i) % TITELFARBEN.length];
    if (!belegt.includes(f)) return f;
  }
  return TITELFARBEN[tag % TITELFARBEN.length];
}

// Der Balken: 5 Felder, das aktuelle groß und gekippt, die anderen kleiner und blass
function balken(tipps, nr) {
  const felder = tipps.map((t, i) => {
    const jetzt = i === nr;
    return `<div style="flex: 1; height: ${jetzt ? 104 : 76}px; box-sizing: border-box; border-radius: 26px; background: ${farbe(t.kategorie)}; border: 6px solid ${INK}; opacity: ${jetzt ? 1 : .55}; ${jetzt ? `transform: rotate(-4deg); box-shadow: 8px 10px 0 rgba(0,0,0,.18);` : ''} display: flex; align-items: center; justify-content: center; font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: ${jetzt ? 62 : 44}px; line-height: 1; padding-top: 8px">${i + 1}</div>`;
  }).join('');
  return `<div aria-label="Tipp ${nr + 1} von ${tipps.length}" style="display: flex; align-items: center; gap: 16px; height: 110px; flex-shrink: 0">${felder}</div>`;
}

function storyFolie(s, nr) {
  const grund = grundfarbe(s);
  const schrift = titelschrift(grund);
  const d = new Date(s.datum);
  const wt = WOCHENTAG[d.getUTCDay()];
  const letzte = nr === s.tipps.length - 1;
  const fuss = letzte ? 'Zu den Tipps: Link in der Bio' : `Weiter zu Tipp ${nr + 2}`;
  // Oben und unten je rund 250 px frei: dort liegen in Instagram Profilbild, Balken und Antwortfeld
  return `<div id="folie" style="width: ${B}px; height: ${SH}px; box-sizing: border-box; padding: 250px 84px 290px; background: ${grund}; display: flex; flex-direction: column; gap: 30px; font-family: 'Nunito', sans-serif; color: ${INK}; overflow: hidden">
<div style="display: flex; justify-content: space-between; align-items: center">${logo(true)}
<div style="transform: rotate(4deg); background: ${grund === '#ffc93c' ? '#ffffff' : '#ffc93c'}; border: 6px solid ${INK}; border-radius: 28px; padding: 18px 32px 12px; box-shadow: 10px 12px 0 rgba(0,0,0,.16); font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: 46px; line-height: 1">${d.getUTCDate()}. ${MONAT[d.getUTCMonth()]}</div></div>
<h1 style="margin: 0; font-family: 'Baloo 2', sans-serif; font-weight: 800; font-size: 104px; line-height: .95; letter-spacing: -3px; color: ${schrift}">${ANZAHL} Tipps für ${wt}</h1>
${balken(s.tipps, nr)}
${tippKarte(s.tipps[nr], nr + 1)}
<div style="display: flex; justify-content: center; align-items: center; gap: 14px; font-weight: 900; font-size: 40px; color: ${schrift}"><span>${esc(fuss)}</span>${pfeil(44, 2.8).replace(`stroke="${INK}"`, `stroke="${schrift}"`)}</div>
${letzte ? '' : `<div style="align-self: center; margin-top: -6px; background: #ffffff; border: 4px solid ${INK}; border-radius: 999px; padding: 10px 28px 6px; box-shadow: 6px 8px 0 rgba(0,0,0,.16); font-weight: 900; font-size: 32px; line-height: 1">Link zur Veranstaltung in der Bio</div>`}</div>`;
}

function pruefen(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.datum || '')) throw new Error('datum fehlt (JJJJ-MM-TT)');
  if (!Array.isArray(s.tipps) || s.tipps.length !== ANZAHL) throw new Error(`tipps muss genau ${ANZAHL} Einträge haben`);
  s.tipps.forEach((t, i) => {
    for (const f of ['kategorie', 'titel', 'satz', 'wann', 'wo', 'alter']) if (!t[f]) throw new Error(`tipps[${i}].${f} fehlt`);
    if (!/^https:\/\/www\.kindo\.at\/veranstaltungen\/\d+$/.test(t.link || '')) throw new Error(`tipps[${i}].link muss https://www.kindo.at/veranstaltungen/<Nummer> sein`);
  });
}

// Veröffentlicht story/<T>/01.jpg … 05.jpg nacheinander als Instagram-Storys. teil.json merkt sich, welche schon
// online sind (bricht es mittendrin ab, werden beim nächsten Lauf nur die fehlenden gepostet); gepostet.json heißt:
// alle fertig. link.txt (Ziel von kindo.at/story) wechselt erst, wenn alle 5 online sind.
async function posten(ordner, s) {
  const { IG, ROH, schluessel, graph, fertig, erreichbar, committen } = require('./posten');
  const tagOrdner = path.join(ordner, s.datum);
  const merker = path.join(tagOrdner, 'gepostet.json');
  const teil = path.join(tagOrdner, 'teil.json');
  if (fs.existsSync(merker)) throw new Error(`Storys für ${s.datum} sind schon gepostet – nichts getan.`);
  const rel = path.relative(__dirname, ordner).split(path.sep).join('/');
  const token = schluessel();
  const ids = fs.existsSync(teil) ? JSON.parse(fs.readFileSync(teil, 'utf8')) : [];
  if (!ids.length) committen(rel, `Storys ${s.datum}`);
  const urls = s.tipps.map((_, i) => `${ROH}${rel}/${s.datum}/${String(i + 1).padStart(2, '0')}.jpg`);
  await erreichbar(urls);
  for (let i = ids.length; i < urls.length; i++) {
    const container = (await graph(`/${IG}/media`, { media_type: 'STORIES', image_url: urls[i], access_token: token }, true)).id;
    await fertig(container, token);
    ids.push((await graph(`/${IG}/media_publish`, { creation_id: container, access_token: token }, true)).id);
    fs.writeFileSync(teil, JSON.stringify(ids) + '\n');
    console.log(`Story ${i + 1}/${urls.length} gepostet (${ids[i]})`);
  }
  // shortcut: kindo.at/story kann nur auf EINE Veranstaltung zeigen – solange führt der Bio-Link zu Tipp 1
  const link = s.tipps[0].link;
  fs.writeFileSync(merker, JSON.stringify({ media_ids: ids, gepostet: new Date().toISOString(), link }, null, 2) + '\n');
  fs.rmSync(teil, { force: true });
  fs.writeFileSync(path.join(ordner, 'link.txt'), link + '\n');
  committen(rel, `Storys ${s.datum} gepostet`);
  console.log(`Alle ${ids.length} Storys gepostet, kindo.at/story zeigt jetzt ${link}`);
}

async function main() {
  const [quelle, schalter] = process.argv.slice(2);
  if (!quelle) throw new Error('Aufruf: node story.js story/<datum>.json [--posten]');
  const s = JSON.parse(fs.readFileSync(quelle, 'utf8').replace(/^﻿/, ''));
  pruefen(s);
  const ordner = path.dirname(path.resolve(quelle));
  const tagOrdner = path.join(ordner, s.datum);
  // Schon (teilweise) gepostet: Bilder nicht neu erzeugen (rendern leert den Ordner und löschte die Merker)
  if (fs.existsSync(path.join(tagOrdner, 'gepostet.json'))) throw new Error(`Storys für ${s.datum} sind schon gepostet – nichts getan.`);
  if (!fs.existsSync(path.join(tagOrdner, 'teil.json'))) {
    await rendern(s.tipps.map((_, i) => storyFolie(s, i)), tagOrdner, SH, true);
    // Fester Name, damit Clemens am Handy immer denselben Link öffnen kann
    fs.copyFileSync(path.join(tagOrdner, '01.png'), path.join(ordner, 'heute.png'));

    // Nur der aktuelle Tag bleibt liegen, damit das öffentliche Repo nicht mit alten Bildern wächst
    for (const f of fs.readdirSync(ordner)) {
      if (/^\d{4}-\d{2}-\d{2}(\.json)?$/.test(f) && !f.startsWith(s.datum)) fs.rmSync(path.join(ordner, f), { recursive: true, force: true });
    }
    const d = new Date(s.datum);
    const wt = WOCHENTAG[d.getUTCDay()];
    fs.writeFileSync(path.join(ordner, 'README.md'), `# ${ANZAHL} Tipps für ${wt} – ${d.getUTCDate()}.${d.getUTCMonth() + 1}.

${s.tipps.map((t, i) => `![Tipp ${i + 1}: ${t.titel}](${s.datum}/${String(i + 1).padStart(2, '0')}.png)\n\n**${i + 1}. ${t.titel}:** ${t.link}`).join('\n\n')}

Die Storys werden am Vortag automatisch gepostet. Der Bio-Link kindo.at/story führt danach auf Tipp 1.
`);
    const verlauf = path.join(ordner, 'verlauf.txt');
    // Eine Zeile je Tipp; wird ein Tag neu erzeugt, ersetzen die neuen Zeilen die alten
    const alt = fs.existsSync(verlauf) ? fs.readFileSync(verlauf, 'utf8').split('\n').filter(z => z && !z.startsWith(`${s.datum} |`)) : [];
    // Verifizierte Veranstaltung: ihr voller Titel, damit termine.js sie wiedererkennt (README)
    fs.writeFileSync(verlauf, [...alt, ...s.tipps.map(t => `${s.datum} | ${t.link} | ${t.verifiziert || t.titel}`)].join('\n') + '\n');
  }
  if (schalter === '--posten') await posten(ordner, s);
}

module.exports = { storyFolie, pruefen };

if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
