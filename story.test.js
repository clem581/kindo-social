const test = require('node:test');
const assert = require('node:assert');
const { storyFolie, pruefen } = require('./story.js');

const tipp = (kategorie, nr) => ({ kategorie, titel: `Tipp ${nr}`, satz: 'Puppentheater.', wann: 'Do, 16:00 Uhr', wo: 'Puppenpalast, 10. Bezirk', alter: '2–8 Jahre', link: `https://www.kindo.at/veranstaltungen/28299${nr}` });
const s = { datum: '2026-11-26', tipps: ['Theater', 'Musik', 'Sport', 'Basteln', 'Feste'].map(tipp) };

test('Story nennt Wochentag und Datum, nie heute oder morgen (gilt am Vorabend und am Tag selbst)', () => {
  const html = storyFolie(s, 0);
  assert.match(html, /5 Tipps für Donnerstag/);
  assert.match(html, />26\. Nov</);
  assert.doesNotMatch(html, /heute|morgen/i);
});

test('Balken zeigt, welcher der 5 Tipps gerade dran ist; jedes Bild verweist auf die Bio', () => {
  assert.match(storyFolie(s, 2), /aria-label="Tipp 3 von 5"/);
  assert.match(storyFolie(s, 2), /Weiter zu Tipp 4/);
  for (let i = 0; i < 4; i++) assert.match(storyFolie(s, i), /Link zur Veranstaltung in der Bio/);
  assert.match(storyFolie(s, 4), /Link in der Bio/);
});

test('Genau 5 Tipps, jeder Link eine Veranstaltung auf kindo.at (Ziel von kindo.at/story)', () => {
  assert.doesNotThrow(() => pruefen(s));
  assert.throws(() => pruefen({ ...s, tipps: s.tipps.slice(0, 4) }), /genau 5/);
  const mit = link => ({ ...s, tipps: [...s.tipps.slice(0, 4), { ...s.tipps[4], link }] });
  assert.throws(() => pruefen(mit('https://www.kindo.at/')), /veranstaltungen/);
  assert.throws(() => pruefen(mit('https://boese.example/veranstaltungen/1')), /veranstaltungen/);
});
