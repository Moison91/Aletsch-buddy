const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path');
const C = require('../docs/core.js');
// denkbeeldig hellingvlak: noord = hoog, 100 m per 0.001°... 1112 m per 0.01° * 20 %
const ele = p => 2000 + (p[0] - 46.4) * 111195 * .2;
const way = (id, tags, g) => ({ type: 'way', id, tags, geometry: g.map(([lat, lon]) => ({ lat, lon })) });
const W = [
  way(1, { aerialway: 'chair_lift', name: 'Stoel' }, [[46.40, 8.05], [46.41, 8.05]]),
  way(2, { 'piste:type': 'downhill', ref: '1', 'piste:difficulty': 'easy' }, [[46.41, 8.0502], [46.405, 8.052], [46.40, 8.0502]]),
  way(3, { 'piste:type': 'downhill', ref: '2', 'piste:difficulty': 'advanced' }, [[46.41, 8.0502], [46.40, 8.06]]),
  way(4, { 'piste:type': 'downhill', area: 'yes' }, [[46.41, 8.05], [46.41, 8.06], [46.40, 8.06], [46.41, 8.05]]),
  way(5, { 'piste:type': 'downhill', ref: '9', 'piste:difficulty': 'easy' }, [[46.39, 8.07], [46.40, 8.07]]),
  { type: 'node', id: 6, lat: 46.4001, lon: 8.0601, tags: { amenity: 'restaurant', name: 'Hut' } },
];
const F = C.parse(W, ele), by = r => F.find(f => f.refs[0] === r), lift = F.find(f => f.kind === 'lift'), hut = F.find(f => f.kind === 'eten');
test('vlakken vallen weg en verkeerd getekende pistes worden omgedraaid', () => { A.equal(F.length, 5); A.ok(by('9').c[0][0] > by('9').c[1][0]); });
test('pistes gaan alleen omlaag: terug naar boven kan alleen met de lift', () => {
  const r = C.route(C.build(F, { ele }), [46.4001, 8.0502], { feature: hut });
  A.deepEqual(r.steps.map(s => C.title(s.f || { kind: 'x', name: 'loop' })).filter(x => x !== 'loop'), ['Stoel', 'Piste 2']);
});
test('zwart uitgezet geeft geen zwarte route', () => { const r = C.route(C.build(F, { ele, skip: new Set(['advanced']) }), [46.4001, 8.0502], { feature: hut }); A.ok(r.why || !r.steps.some(s => s.f && s.f.grade === 'advanced')); });
test('gesloten lift wordt niet gebruikt', () => { const r = C.route(C.build(F, { ele, closed: f => f === lift }), [46.4001, 8.0502], { feature: hut }); A.ok(r.why || !r.steps.some(s => s.mode === 'lift')); });
test('te ver weg', () => A.equal(C.route(C.build(F, { ele }), [46.0, 8], { feature: lift }).why, 'ver'));
test('voortgang loopt op en eindigt bij nul', () => {
  const r = C.route(C.build(F, { ele }), [46.41, 8.0502], { feature: lift }); let at = null, prev = -1;
  for (const p of r.line) { const g = C.progress(r, p, at); A.ok(g.at >= prev); prev = at = g.at; }
  A.ok(C.progress(r, r.line.at(-1), at).left < 5); A.ok(r.steps.at(-1).e === r.m);
});
test('uiterste vertrektijd', () => {
  const n = C.build(F, { ele }), r = C.route(n, [46.4001, 8.0502], { feature: hut }), T = 1e12, i = r.steps.find(s => s.mode === 'lift');
  A.equal(C.deadline(r, T), T - (i.at + 600) * 1000); A.equal(C.deadline(C.route(n, [46.41, 8.0502], { feature: lift }), T), null);
});
test('status: oud is onbekend', () => { const l = { at: 1000, lifts: [{ name: 'stoel', status: 'closed' }], slopes: [] }; A.equal(C.statusOf(lift, l, 2000), 'closed'); A.equal(C.statusOf(lift, l, 2e9), ''); });
test('dagteller: twee afdalingen, één lift, sprong en ruis tellen niet', () => {
  let d = C.newDay(), t = 0; const go = (a, b, n, v) => { for (let i = 0; i <= n; i++) { const p = [a + (b - a) * i / n, 8.05]; C.feed(d, { lat: p[0], lon: p[1], acc: 8, speed: v, t: t += 3000 }, ele(p)); } };
  go(46.41, 46.40, 60, 12); for (let i = 0; i < 50; i++) C.feed(d, { lat: 46.4 + (i % 2) * 2e-5, lon: 8.05, acc: 8, speed: 0, t: t += 3000 }, 2000); go(46.40, 46.41, 100, 3); go(46.41, 46.40, 60, 15);
  C.feed(d, { lat: 46.5, lon: 8.05, acc: 5, speed: 99, t: t += 3000 }, 2000);
  A.equal(C.runsOf(d), 2); A.equal(d.lifts, 1); A.ok(Math.abs(d.down - 445) < 15, d.down); A.ok(Math.abs(d.km - 2.22) < .15, d.km); A.equal(Math.round(d.top), 54);
});
test('hoogteraster van het echte gebied', () => {
  const b = fs.readFileSync(path.join(__dirname, '../docs/data/hoogte.bin')), z = C.terrain(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  A.ok(z([46.4319, 8.0937]) > 2750); A.equal(z([47, 8]), null);
});
test('echte pistes: elke benoemde lift boven 1800 m is vanaf elke andere bereikbaar', () => {
  const rd = n => fs.readFileSync(path.join(__dirname, '../docs/data', n)), b = rd('hoogte.bin'), z = C.terrain(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const f = C.parse(JSON.parse(rd('gebied.json')).elements, z), n = C.build(f, { ele: z }), l = f.filter(x => x.kind === 'lift' && x.name && z(x.c[0]) > 1800 && !/Schräg|Prinz/.test(x.name));
  A.ok(l.length > 20); for (const a of l) for (const c of l) if (a !== c) { const r = C.route(n, a.c.at(-1), { feature: c }); A.ok(!r.why, a.name + ' > ' + c.name); }
});

const rd = n => { const b = fs.readFileSync(path.join(__dirname, '../docs/data', n)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const near = C.terrain(rd('hoogte.bin')), far = C.terrain(rd('horizon.bin'), { s: 46.05, w: 7.5, dLat: .002, dLon: .003, rows: 326, cols: 384 });
const REAL = C.parse(JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/data/gebied.json'))).elements, near), P0 = [46.4133, 8.1035];
test('zonnestand: hoogste stand en richting kloppen in winter en zomer', () => {
  const top = d => { let b = { alt: -9 }; for (let t = Date.parse(d + 'T09:00Z'); t < Date.parse(d + 'T15:00Z'); t += 6e4) { const s = C.sun(t, P0); if (s.alt > b.alt) b = { ...s, t }; } return b; };
  const w = top('2026-12-21'), z = top('2026-06-21'); A.ok(Math.abs(w.alt - (90 - 46.413 - 23.436)) < .1, w.alt); A.ok(Math.abs(z.alt - (90 - 46.413 + 23.436)) < .1); A.ok(Math.abs(w.az - 180) < .5);
  A.ok(Math.abs(w.t - Date.parse('2026-12-21T11:25:30Z')) < 3 * 6e4, new Date(w.t).toISOString()); // 12:00 - lengte/15 - tijdsvereffening
});
test('schaduw: middag zon op de zuidhelling, nacht donker, noordkant van een wand in de schaduw', () => {
  const s = C.sun(Date.parse('2026-12-31T11:30Z'), P0); A.equal(C.sunny(P0, s, near, far), true); A.equal(C.sunny(P0, C.sun(Date.parse('2026-12-31T20:00Z'), P0), near, far), false);
  const wall = q => q[0] < 46.41 && q[0] > 46.409 ? 3000 : 2000; A.equal(C.sunny([46.411, 8.1], { alt: 20, az: 180 }, wall, wall), false); A.equal(C.sunny([46.42, 8.1], { alt: 60, az: 180 }, wall, wall), true);
});
test('rondje blijft binnen de tijd, komt terug en sluit aan', () => {
  const n = C.build(REAL, { ele: near }); for (const h of [1, 2, 4]) { const r = C.tour(n, P0, h * 3600, { point: P0 }); A.ok(!r.why, r.why); A.ok(r.sec <= h * 3600 + 1); A.ok(C.dist(r.line.at(-1), P0) < 5); A.ok(Math.abs(C.length(r.line) - r.m) < r.m * .01);
    for (let i = 1; i < r.steps.length; i++) A.ok(Math.abs(r.steps[i].s - r.steps[i - 1].e) < 1); let at = 0; for (let m = 0; m < r.m; m += 40) { at = C.progress(r, C.at(r.line, m), at).at; A.ok(Math.abs(at - m) < 120, h + 'u ' + m + ' ' + at); } }
});
test('rondje mijdt uitgezette kleuren en dichte liften', () => { const n = C.build(REAL, { ele: near, skip: new Set(['advanced']), closed: f => f.name === 'Flesch' }), r = C.tour(n, P0, 7200, { point: P0 }); A.ok(!r.grades.has('advanced')); A.ok(!r.steps.some(s => s.f && s.f.name === 'Flesch')); });
test('steilheid', () => { const x = C.steep([[46.41, 8.05], [46.4, 8.05]], ele); A.equal(x.avg, 20); A.equal(x.max, 20); });
test('versienummer in app.js en sw.js is gelijk', () => {
  const t = n => fs.readFileSync(path.join(__dirname, '../docs', n), 'utf8');
  A.equal(/const VERSIE = (\d+)/.exec(t('app.js'))[1], /const VERSIE = 'ak(\d+)-/.exec(t('sw.js'))[1]);
});
test('gele dalroutes krijgen hun status', () => {
  const f = C.parse([{ type: 'way', id: 1, tags: { 'piste:type': 'downhill', 'piste:name': 'Abfahrtsroute Lax ab Galvera Tal', 'piste:ref': '79' }, geometry: [{ lat: 46.41, lon: 8.1 }, { lat: 46.4, lon: 8.11 }] }])[0];
  A.equal(f.geel, true); A.equal(C.statusOf(f, { at: 1000, lifts: [], slopes: [{ name: 'Abfahrt Lax ab Galvera Tal', status: 'closed' }] }, 2000), 'closed');
});
test('zon of grijs volgens satelliet en meetstation', () => {
  const t = [...Array(8).keys()].map(i => i * 600), top = Array(8).fill(500), now = 4200e3, k = (...g) => C.sky(t, g, top, now);
  A.equal(k(50, 50, 60, 80, 90, 200, 300, 350).k, 'zon'); A.equal(k(50, 50, 60, 80, 90, 200, 300, 350).trend, 1); A.equal(k(350, 350, 350, 350, 350, 90, 90, 80).k, 'grijs');
  A.equal(C.sky(t, Array(8).fill(400), top, now + 6e6).k, ''); A.equal(C.sky(t, Array(8).fill(40), Array(8).fill(60), now).k, 'laag'); A.equal(k(1, 1, 1, 1, 1, 1, null, null).at, 3000e3);
  const c = 'station_abbr;reference_timestamp;tre200s0;ure200s0;fu3010z1;sre000z0\r\nEGH;31.12.2026 15:00;-12.4;74.8;33.1;3\r\n', n = Date.UTC(2026, 11, 31, 15, 10);
  A.deepEqual(C.station(c, n), { at: Date.UTC(2026, 11, 31, 15), sun: 3, t: -12.4, rh: 74.8, gust: 33.1 }); A.equal(C.station(c, n + 9e6), null);
});
test('rustigste weg kiest blauw boven kort en zwart, en daalt met de lift bij mist', () => {
  const X = C.parse([...W, way(7, { 'piste:type': 'downhill', ref: '3', 'piste:difficulty': 'easy' }, [[46.41, 8.0502], [46.409, 8.07], [46.40, 8.06]])], ele), top = [46.41, 8.0502], to = { feature: hut };
  A.deepEqual(Object.keys(C.route(C.build(X, { ele }), top, to).mix), ['advanced']); const r = C.route(C.build(X, { ele, calm: 'rust' }), top, to); A.deepEqual(Object.keys(r.mix), ['easy']); A.ok(r.cost > 0);
  const G = C.parse([way(1, { aerialway: 'gondola', name: 'Gondel' }, [[46.40, 8.05], [46.41, 8.05]]), W[1]], ele), end = { point: [46.40, 8.0501] };
  A.ok(!C.route(C.build(G, { ele }), top, end).steps.some(s => s.mode === 'lift')); A.ok(C.route(C.build(G, { ele, calm: 'mist' }), top, end).steps.some(s => s.mode === 'lift'));
});
test('laatste lift uit de openingstijden', () => {
  const s = [{ kind: 'day', days: null, starts: null, ends: null, to: '16:30' }, { kind: 'evening', days: ['tue'], to: '21:00' }], d = new Date(2026, 11, 29, 12);
  A.deepEqual(C.lastLift({ sessions: s, special_days: [] }, d), { close: '16:30', last: '16:00' }); A.equal(C.lastLift({ sessions: s, special_days: [{ date: '2026-12-29' }] }, d), null);
  A.equal(C.lastLift({ sessions: [{ ...s[0], days: ['mon'] }] }, d), null); A.equal(C.lastLift({ sessions: [{ ...s[0], ends: '2026-12-01' }] }, d), null); A.equal(C.lastLift(null), null);
});
