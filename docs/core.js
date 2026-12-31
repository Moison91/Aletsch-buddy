/* Rekenkern van Aletsch Kompas: geen scherm, geen netwerk. Werkt in de browser én in Node (tests). */
(function (root) {
'use strict';
const RAD = Math.PI / 180;
const LEVELS = ['novice', 'easy', 'intermediate', 'advanced'];
const PACE = { rustig: .65, normaal: 1, vlot: 1.45 };
// gemiddelde snelheid in m/s, inclusief korte stops
const SKI = { novice: 3.2, easy: 4.6, intermediate: 5, advanced: 4, '': 3.6 };
const LIFT = { magic_carpet: .8, rope_tow: 1.5, cable_car: 7, gondola: 5, mixed_lift: 4.5, chair_lift: 3.2, funicular: 5 };
const WAIT = 240, WALK = 1;

function dist(a, b) {
  const x = (b[1] - a[1]) * Math.cos((a[0] + b[0]) / 2 * RAD), y = b[0] - a[0];
  return Math.sqrt(x * x + y * y) * 111195;
}
const key = p => p[0].toFixed(5) + ',' + p[1].toFixed(5);
function length(c) { let m = 0; for (let i = 1; i < c.length; i++) m += dist(c[i - 1], c[i]); return m; }

/* Hoogteraster met bilineaire interpolatie; geeft null buiten het raster. */
function terrain(buf, g = { s: 46.34, w: 7.97, dLat: .0005, dLon: .0007, rows: 241, cols: 301 }) {
  const v = new DataView(buf);
  const at = (r, c) => v.getInt16((r * g.cols + c) * 2, true);
  return p => {
    const y = (p[0] - g.s) / g.dLat, x = (p[1] - g.w) / g.dLon;
    if (!(y >= 0 && x >= 0 && y < g.rows - 1 && x < g.cols - 1)) return null;
    const r = Math.floor(y), c = Math.floor(x), t = y - r, u = x - c;
    return (at(r, c) * (1 - u) + at(r, c + 1) * u) * (1 - t) + (at(r + 1, c) * (1 - u) + at(r + 1, c + 1) * u) * t;
  };
}

/* OpenStreetMap-elementen → lijst met liften, pistes en plekken. */
function parse(elements, ele = () => null) {
  const out = [], stations = [];
  for (const e of elements) {
    const t = e.tags || {};
    if (e.type === 'node' && t.aerialway === 'station') stations.push([e.lat, e.lon]);
  }
  for (const e of elements) {
    const t = e.tags || {}, id = e.type[0] + e.id;
    const g = (e.geometry || []).filter(Boolean).map(p => Array.isArray(p) ? p : [p.lat, p.lon]);
    const lift = t.aerialway || (t.railway === 'funicular' ? 'funicular' : '');
    if (lift && e.type === 'way') {
      if (g.length < 2 || ['station', 'pylon', 'goods', 'zip_line'].includes(lift)) continue;
      if (/^(private|no)$/.test(t.access || '') || t['aerialway:usage'] === 'freight') continue;
      const both = t.oneway === 'no' || t.oneway !== 'yes' && ['gondola', 'cable_car', 'funicular', 'mixed_lift'].includes(lift);
      // gewone stoeltjes- en sleepliften zijn soms bergafwaarts getekend
      const up = ele(g[0]), top = ele(g[g.length - 1]);
      if (!both && up != null && top != null && up - top > 25) g.reverse();
      // tussenstations: daar kun je ook in- en uitstappen
      const stops = [0, g.length - 1];
      for (let i = 1; i < g.length - 1; i++)
        if (stations.some(s => dist(s, g[i]) < 25) && Math.min(dist(g[i], g[0]), dist(g[i], g[g.length - 1])) > 150 && !stops.some(j => dist(g[i], g[j]) < 150)) stops.push(i);
      stops.sort((a, b) => a - b);
      const dur = /^(\d+)(?::(\d+))?$/.exec(t['aerialway:duration'] || '');
      out.push({ id, kind: 'lift', type: lift, both, name: t.name || '', refs: split(t.ref), grade: '', c: g, stops,
        sec: dur ? (+dur[1] + (+dur[2] || 0) / 60) * 60 : 0 });
    } else if (e.type === 'way' && /downhill|connection/.test(t['piste:type'] || '')) {
      // vlakken zijn omtrekken, geen skilijnen
      if (g.length < 2 || t.area === 'yes' || key(g[0]) === key(g[g.length - 1])) continue;
      const a = ele(g[0]), b = ele(g[g.length - 1]);
      if (a != null && b != null && b - a > 15 && t.oneway !== 'yes' && t['piste:oneway'] !== 'yes') g.reverse();
      // nummers staan soms als naam: "77" of "79 Abfahrtsroute …"
      let refs = split(t['piste:ref'] || t.ref), name = (t['piste:name'] || t.name || '').trim();
      if (/^fr(ü|ue)here|\balt$|skiline|funcross|funslope|trail$/i.test(name)) continue; // vervallen of een funpark
      const num = /^(\d{1,2}[a-z]?)(?:\s+(.+))?$/.exec(name);
      if (num) { if (!refs.length) refs = [num[1]]; name = num[2] || ''; }
      if (/(strasse|weg)$/i.test(name) && !refs.length) name = '';
      let grade = t['piste:difficulty'] || '';
      if (/expert|extreme|freeride/.test(grade)) grade = 'advanced';
      if (!LEVELS.includes(grade)) grade = '';
      out.push({ id, kind: 'piste', type: t['piste:type'], both: t.oneway === 'no' || t['piste:oneway'] === 'no',
        name, refs, grade, geel: ROUTE.test(name), c: g });
    } else {
      const p = e.type === 'node' ? [e.lat, e.lon] : e.center ? [e.center.lat, e.center.lon] : g[0];
      if (!p || !t.name) continue;
      const food = /restaurant|cafe|bar|pub|fast_food/.test(t.amenity || '') || t.tourism === 'alpine_hut';
      if (food) out.push({ id, kind: 'eten', type: t.amenity || t.tourism, name: t.name, refs: [], grade: '', c: [p] });
      else if (/village|town/.test(t.place || '') || t.place && (ele(p) || 0) > 1800) out.push({ id, kind: 'dorp', type: t.place, name: t.name, refs: [], grade: '', c: [p] });
    }
  }
  // stukken zonder naam krijgen de naam van hun nummer, als die eenduidig is
  const byRef = new Map();
  for (const f of out) if (f.kind === 'piste' && f.name && f.refs.length === 1) (byRef.get(f.refs[0]) || byRef.set(f.refs[0], new Set()).get(f.refs[0])).add(f.name);
  for (const f of out) if (f.kind === 'piste' && !f.name && f.refs.length === 1) { const n = byRef.get(f.refs[0]); if (n && n.size === 1) f.name = [...n][0]; if (f.name) f.geel = ROUTE.test(f.name); }
  return out;
}
function split(s) { return String(s || '').split(/[;,/]/).map(x => x.trim()).filter(Boolean); }

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
/* LiftRadar noemt liften net anders dan OpenStreetMap: links OSM, rechts LiftRadar. */
const ALIAS = Object.fromEntries([
  ['Mörel-Greich-Riederalp', 'Mörel – Greich – Riederalp Mitte'], ['Ried Mörel - Riederalp', 'Ried-Mörel – Riederalp West'],
  ['Gletscherbahn Moosfluh', 'Riederalp – Moosfluh Riederalp'], ['Bettmeralp-Schönbiel', 'Schönbiel Bettmeralp'],
  ['Betten Talstation - Betten Dorf', 'Bettmeralp Talstation – Betten Dorf'], ['Betten - Bettmeralp', 'Bettmeralp Talstation – Bettmeralp'],
  ['Bättmer-Hitta', 'Bättmerhitta'], ['Blätz', 'Blätz (Fieschertal)'],
].map(([a, b]) => [norm(a), norm(b)]));
const PISTE = Object.fromEntries([['Abfahrtsroute Lax ab Galvera Tal', 'Abfahrt Lax ab Galvera Tal'], ['Abfahrtsroute nach Fiesch', 'Abfahrt Fiesch ab Heimatt Tal'], ['Brunnega', 'Brunnegga']].map(([a, b]) => [norm(a), norm(b)]));
const ROUTE = /^(Abfahrtsroute|Die Abfahrt|Riederhoru|Salzgäb$)/; // volgens het skigebied een gele route, geen gewone piste
const loose = s => { // zonder plaatsnaam achteraan, Romeinse cijfers als gewone
  const w = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
  if (w.length > 1 && /^(riederalp|bettmeralp|fiescheralp)$/.test(w[w.length - 1])) w.pop();
  return w.map(x => ({ i: '1', ii: '2' })[x] || x).join('');
};
/* Status uit LiftRadar koppelen. Ouder dan vier uur telt als onbekend, net als tegenstrijdige meldingen. */
function statusOf(f, live, now = Date.now()) {
  if (!live || !live.at || now - live.at > 144e5) return '';
  const src = (f.kind === 'lift' ? live.lifts : f.kind === 'piste' ? live.slopes : null) || [], refs = f.refs.map(norm), n = norm(f.name), al = (f.kind === 'lift' ? ALIAS : PISTE)[n];
  const by = t => src.filter(t);
  let got = by(x => x.ref != null && refs.includes(norm(x.ref)));
  if (!got.length && n) got = by(x => norm(x.name) === (al || n));
  if (!got.length && n && !al) got = by(x => loose(x.name) === loose(f.name));
  const st = new Set(got.map(x => x.status)); return st.size === 1 && (st.has('open') || st.has('closed')) ? [...st][0] : '';
}

function title(f) {
  if (f.kind === 'lift') return f.name || (f.refs[0] ? 'Lift ' + f.refs[0] : 'Lift');
  if (f.kind === 'piste') return f.refs.length ? 'Piste ' + f.refs.join('/') : f.name || 'Verbindingsstuk';
  return f.name;
}

/* Dichtstbijzijnde punt op een lijn. */
function project(p, a, b) {
  const k = Math.cos(p[0] * RAD), x = (b[1] - a[1]) * k, y = b[0] - a[0];
  const t = Math.max(0, Math.min(1, ((p[1] - a[1]) * k * x + (p[0] - a[0]) * y) / (x * x + y * y || 1)));
  const q = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  return { t, p: q, d: dist(p, q) };
}
function nearestOn(p, line) {
  let best = { d: Infinity, m: 0 }, run = 0;
  for (let i = 1; i < line.length; i++) {
    const h = project(p, line[i - 1], line[i]), len = dist(line[i - 1], line[i]);
    if (h.d < best.d) best = { d: h.d, m: run + h.t * len, p: h.p, i };
    run += len;
  }
  return best;
}

class Heap {
  constructor() { this.a = []; }
  push(k, v) {
    const a = this.a; let i = a.push([k, v]) - 1;
    while (i) { const j = i - 1 >> 1; if (a[j][0] <= a[i][0]) break; [a[i], a[j]] = [a[j], a[i]]; i = j; }
  }
  pop() {
    const a = this.a, r = a[0], z = a.pop();
    if (a.length) {
      a[0] = z;
      for (let i = 0; ;) {
        let j = 2 * i + 1; if (j >= a.length) break;
        if (j + 1 < a.length && a[j + 1][0] < a[j][0]) j++;
        if (a[i][0] <= a[j][0]) break;
        [a[i], a[j]] = [a[j], a[i]]; i = j;
      }
    }
    return r;
  }
}

function walkSec(m, a, b, ele) {
  const up = Math.max(0, (ele(b) ?? 0) - (ele(a) ?? 0));
  return m / WALK + up * 7; // stijgen op skischoenen kost tijd
}

/* Extra weerstand voor de rustigste weg: liever om over blauw dan kort over iets steils. calm: 'rust' of 'mist'. */
const SCARY = { novice: 0, easy: 0, intermediate: 5, advanced: 20, '': 4 };
const veil = calm => calm === 'mist' ? 2.5 : 1; // bij mist weegt alles buiten de lift zwaarder
const dread = (f, sec, m, z0, z1, calm) => {
  const s = z0 == null || z1 == null || m < 20 ? 0 : (z0 - z1) / m;
  return sec * (1 + (f.geel ? 30 : SCARY[f.grade] ?? 4) + Math.max(0, s - .25) * 40) * veil(calm) - sec;
};

/* Netwerk bouwen; opnieuw doen als status, niveau of tempo verandert. */
function build(features, { closed = () => false, unsure = () => false, skip = new Set(), pace = 'normaal', ele = () => null, calm = '' } = {}) {
  const pos = new Map(), out = new Map(), segs = [], boards = [];
  const node = p => { const k = key(p); if (!pos.has(k)) { pos.set(k, p); out.set(k, []); } return k; };
  const wait = f => /magic_carpet|rope_tow/.test(f.type) ? 60 : WAIT;
  const add = (a, b, sec, m, f, mode, line, extra = mode === 'walk' ? foot(sec, m) : 0) => out.get(a).push({ to: b, sec, cost: sec + extra, m, f, mode, line });
  const foot = (sec, m) => calm ? (sec * 3 + m * 8) * veil(calm) - sec : 0; // kruipdoor-sluipdoor lopen is niet rustig
  const ends = [], speed = PACE[pace] || 1;
  for (const f of features) {
    if (f.kind === 'lift') {
      if (closed(f)) continue;
      const total = length(f.c);
      for (const i of f.stops) { boards.push({ f, k: node(f.c[i]) }); ends.push(f.c[i]); }
      for (let x = 0; x < f.stops.length; x++) for (let y = x + 1; y < f.stops.length; y++) {
        const line = f.c.slice(f.stops[x], f.stops[y] + 1), m = length(line);
        const sec = wait(f) + (f.sec ? f.sec * m / total : m / (LIFT[f.type] || 2.8));
        const a = node(line[0]), b = node(line[line.length - 1]);
        // omlaag met de lift alleen als skiën geen redelijke keus is
        const drop = (ele(line[0]) ?? 0) - (ele(line[line.length - 1]) ?? 0), pen = d => (unsure(f) ? 180 : 0) + (d > 60 ? calm ? calm === 'mist' ? 0 : 120 : 900 : 0) + (calm && !/gondola|cable|mixed|funic|chair/.test(f.type) ? 240 : 0);
        add(a, b, sec, m, f, 'lift', line, pen(drop) - (calm === 'mist' && f.both && drop > 60 ? sec * .6 : 0));
        if (f.both) add(b, a, sec, m, f, 'lift', line.slice().reverse(), pen(-drop) - (calm === 'mist' && drop < -60 ? sec * .6 : 0));
      }
    } else if (f.kind === 'piste') {
      if (closed(f) || f.grade && skip.has(f.grade)) continue;
      const v = (SKI[f.grade] || SKI['']) * speed;
      const secs = (m, a, b) => {
        const z0 = ele(a), z1 = ele(b), s = z0 == null || z1 == null || m < 20 ? -.1 : (z1 - z0) / m;
        return s > .03 ? walkSec(m, a, b, ele) : s > -.03 ? m / Math.min(v, 2.2) : m / v;
      };
      const more = calm ? (sec, m, a, b) => dread(f, sec, m, ele(a), ele(b), calm) + (unsure(f) ? sec * .3 : 0) : () => 0;
      for (let i = 1; i < f.c.length; i++) {
        const a = f.c[i - 1], b = f.c[i], m = dist(a, b); if (!m) continue;
        const A = node(a), B = node(b);
        const go = secs(m, a, b); add(A, B, go, m, f, 'ski', [a, b], more(go, m, a, b));
        if (f.both) { const go = secs(m, b, a); add(B, A, go, m, f, 'ski', [b, a], more(go, m, b, a)); }
        segs.push({ a, b, A, B, m, f, secs, more });
      }
      ends.push(f.c[0], f.c[f.c.length - 1]);
    }
  }
  // korte overstappen tussen uiteinden en alles wat er vlakbij ligt
  const cell = new Map(), S = .0008, ck = (y, x) => y + ':' + x;
  for (const [k, p] of pos) { const c = ck(Math.floor(p[0] / S), Math.floor(p[1] / S)); (cell.get(c) || cell.set(c, []).get(c)).push(k); }
  const done = new Set();
  for (const p of ends) {
    const a = key(p); if (done.has(a)) continue; done.add(a);
    const y = Math.floor(p[0] / S), x = Math.floor(p[1] / S);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const b of cell.get(ck(y + dy, x + dx)) || []) {
      if (b === a) continue;
      const q = pos.get(b), m = dist(p, q); if (m > 55) continue;
      add(a, b, 15 + walkSec(m, p, q, ele) * 1.3, m, null, 'walk', [p, q]);
      add(b, a, 15 + walkSec(m, q, p, ele) * 1.3, m, null, 'walk', [q, p]);
    }
  }
  // stations die nog nergens aan vastzitten: een stukje lopen naar het dichtstbijzijnde punt
  const own = new Map(); for (const b of boards) own.set(b.k, b.f);
  for (const f of new Set(boards.map(b => b.f))) for (const i of f.stops) {
    const a = key(f.c[i]); if (out.get(a).some(e => e.mode !== 'lift')) continue;
    const near = [...pos].filter(([k]) => own.get(k) !== f).map(([k, q]) => [dist(f.c[i], q), k, q]).filter(x => x[0] < 350).sort((x, y) => x[0] - y[0]).slice(0, 4);
    for (const [m, k, q] of near) { add(a, k, 15 + walkSec(m, f.c[i], q, ele) * 1.3, m, null, 'walk', [f.c[i], q]); add(k, a, 15 + walkSec(m, q, f.c[i], ele) * 1.3, m, null, 'walk', [q, f.c[i]]); }
  }
  return { pos, out, segs, boards, ele, calm };
}

/* Snelste route. to: {feature} of {point}. from: [lat,lon]. */
function route(net, from, to, { reach = 1200, onLift = null } = {}) {
  const { pos, out, segs, boards, ele, calm } = net, off = d => calm ? d * 8 * veil(calm) : 0; // van de piste af lopen is nooit rustig
  const START = '@start', GOAL = '@goal', first = [], last = new Map();
  const P = k => k === START ? from : k === GOAL ? goalPos : pos.get(k);
  let goalPos = null;
  const finish = (k, e) => (last.get(k) || last.set(k, []).get(k)).push(e);

  if (onLift) {
    const h = nearestOn(from, onLift.c), end = onLift.c[onLift.c.length - 1], rest = length(onLift.c) - h.m;
    if (h.d < 60 && pos.has(key(end))) first.push({ to: key(end), sec: rest / (LIFT[onLift.type] || 2.8), m: rest, f: onLift, mode: 'lift', line: [from, ...onLift.c.slice(h.i)] });
  }
  if (!first.length) {
    const near = segs.map(s => ({ s, h: project(from, s.a, s.b) })).filter(x => x.h.d <= reach);
    const b2 = boards.map(b => ({ b, d: dist(from, pos.get(b.k)) })).filter(x => x.d <= reach);
    const min = Math.min(Infinity, ...near.map(x => x.h.d), ...b2.map(x => x.d));
    const lim = Math.max(150, min * 1.5 + 50);
    for (const { s, h } of near) if (h.d <= lim) {
      const m = dist(h.p, s.b), w = walkSec(h.d, from, h.p, ele) * (h.d < 40 ? .5 : 1.3), go = s.secs(m, h.p, s.b);
      first.push({ to: s.B, sec: w + go, cost: w + go + s.more(go, m, h.p, s.b) + off(h.d), m: h.d + m, f: s.f, mode: 'ski', line: [from, h.p, s.b], walk: h.d });
    }
    for (const { b, d } of b2) if (d <= lim) first.push({ to: b.k, sec: walkSec(d, from, pos.get(b.k), ele) * 1.3, cost: walkSec(d, from, pos.get(b.k), ele) * 1.3 + off(d), m: d, f: null, mode: 'walk', line: [from, pos.get(b.k)], walk: d });
  }
  if (!first.length) return { why: 'ver' };

  if (to.feature && to.feature.kind === 'lift') {
    const f = to.feature, opts = f.both ? f.stops : f.stops.slice(0, -1);
    for (const i of opts) finish(key(f.c[i]), { to: GOAL, sec: 0, m: 0, f: null, mode: 'walk', line: [] });
    goalPos = f.c[f.stops[0]];
  } else if (to.node) {
    if (!pos.has(key(to.node))) return { why: 'geen' };
    goalPos = to.node; finish(key(goalPos), { to: GOAL, sec: 0, m: 0, f: null, mode: 'walk', line: [] });
  } else if (to.feature && to.feature.kind === 'piste') {
    goalPos = to.feature.c[0]; finish(key(goalPos), { to: GOAL, sec: 0, m: 0, f: null, mode: 'walk', line: [] });
  } else {
    goalPos = to.point || to.feature.c[0];
    const near = segs.map(s => ({ s, h: project(goalPos, s.a, s.b) })).filter(x => x.h.d <= reach);
    const b2 = [...pos].filter(([k]) => boards.some(b => b.k === k) || out.get(k).some(e => e.mode === 'lift')).map(([k, p]) => ({ k, d: dist(p, goalPos) }));
    for (const f of new Set(boards.map(b => b.f))) { const k = key(f.c[f.c.length - 1]); if (!b2.some(x => x.k === k)) b2.push({ k, d: dist(pos.get(k), goalPos) }); }
    const min = Math.min(Infinity, ...near.map(x => x.h.d), ...b2.map(x => x.d)), lim = Math.max(450, min * 1.4 + 40);
    if (min > reach) return { why: 'doel' };
    for (const { s, h } of near) if (h.d <= lim) {
      const m = dist(s.a, h.p), w = walkSec(h.d, h.p, goalPos, ele) * 1.3, go = s.secs(m, s.a, h.p);
      finish(s.A, { to: GOAL, sec: go + w, cost: go + w + s.more(go, m, s.a, h.p), m: m + h.d, f: s.f, mode: 'ski', line: [s.a, h.p, goalPos], walk: h.d });
      const here = project(from, s.a, s.b); // start en doel op hetzelfde stukje
      if (here.d < 60 && here.t < h.t) { const mm = dist(here.p, h.p), g2 = s.secs(mm, here.p, h.p); first.push({ to: GOAL, sec: g2 + w, cost: g2 + w + s.more(g2, mm, here.p, h.p) + off(here.d), m: mm + h.d, f: s.f, mode: 'ski', line: [from, h.p, goalPos], walk: h.d }); }
    }
    for (const { k, d } of b2) if (d <= lim) finish(k, { to: GOAL, sec: walkSec(d, pos.get(k), goalPos, ele) * 1.3, m: d, f: null, mode: 'walk', line: [pos.get(k), goalPos], walk: d });
    const direct = dist(from, goalPos);
    if (direct < 150) first.push({ to: GOAL, sec: walkSec(direct, from, goalPos, ele) * 1.3, m: direct, f: null, mode: 'walk', line: [from, goalPos], walk: direct });
  }

  const D = new Map([[START, 0]]), prev = new Map(), shut = new Set(), h = new Heap(); h.push(0, START);
  while (h.a.length) {
    const [d, k] = h.pop(); if (shut.has(k)) continue; shut.add(k); if (k === GOAL) break;
    const es = k === START ? first : last.has(k) ? out.get(k).concat(last.get(k)) : out.get(k);
    for (const e of es) { const c = d + (e.cost ?? e.sec); if (c < (D.get(e.to) ?? Infinity)) { D.set(e.to, c); prev.set(e.to, [k, e]); h.push(c, e.to); } }
  }
  if (!prev.has(GOAL)) return { why: 'geen' };
  const path = []; for (let k = GOAL; k !== START;) { const [p, e] = prev.get(k); path.unshift(e); k = p; }

  const mix = {}; for (const e of path) if (e.mode === 'ski') { const k = e.f.geel ? 'geel' : e.f.grade; mix[k] = (mix[k] || 0) + e.m - (e.walk || 0); }
  const raw = [], line = [from]; let m = 0, sec = 0, walk = 0; const all = new Set();
  const same = (l, e) => l && l.mode === e.mode && (e.mode === 'walk' || title(l.f) === title(e.f));
  const join = (l, e) => { l.m += e.m; l.sec += e.sec; l.line.push(...e.line); for (const w of e.ways) l.ways.add(w); if (e.f && LEVELS.indexOf(e.f.grade) > LEVELS.indexOf(l.f.grade)) l.f = e.f; };
  for (const e of path) {
    const len = length(e.line); m += len; sec += e.sec; walk += e.walk || (e.mode === 'walk' ? len : 0);
    for (const p of e.line) if (dist(line[line.length - 1], p) > .5) line.push(p);
    if (!len) continue; if (e.f) all.add(e.f);
    const x = { mode: e.mode, f: e.f, m: len, sec: e.sec, line: e.line.slice(), ways: new Set(e.f ? [e.f] : []) }, l = raw[raw.length - 1];
    same(l, x) ? join(l, x) : raw.push(x);
  }
  // korte snippers opnemen in hun buurstuk, zodat de aanwijzingen rustig blijven
  const big = x => x.mode === 'lift' || (x.mode === 'ski' ? x.m > (x.f.refs.length || x.f.name ? 90 : 160) : x.m > 60);
  const list = []; let pend = null;
  for (const x of raw) {
    if (!big(x) && raw.length > 1) { const l = list[list.length - 1]; if (l && l.mode !== 'lift') { l.m += x.m; l.sec += x.sec; l.line.push(...x.line); } else if (pend) { pend.m += x.m; pend.sec += x.sec; pend.line.push(...x.line); } else pend = x; continue; }
    if (pend) { if (x.mode === 'lift') list.push(pend); else { x.m += pend.m; x.sec += pend.sec; x.line = pend.line.concat(x.line); } pend = null; }
    same(list[list.length - 1], x) ? join(list[list.length - 1], x) : list.push(x);
  }
  if (pend) list.push(pend);
  { let q = 0, t = 0; for (const x of list) { x.s = q; x.e = q += x.m; x.at = t; t += x.sec; } if (list.length) list[list.length - 1].e = m; }
  const grades = new Set([...all].filter(f => f.kind === 'piste').map(f => f.grade));
  for (const x of list) {
    let up = 0, down = 0, z = null;
    for (const p of [x.line[0], ...x.line.slice(1)]) { const q = ele(p); if (q == null) continue; if (z != null) q > z ? up += q - z : down += z - q; z = q; }
    x.up = up; x.down = down;
  }
  return { steps: list, line, m, sec, walk, grades, ways: all, mix, cost: D.get(GOAL) };
}

/* Losse routes achter elkaar plakken tot één. */
function concat(parts) {
  const o = { steps: [], line: [], m: 0, sec: 0, walk: 0, grades: new Set(), ways: new Set() };
  for (const p of parts) {
    for (const x of p.steps) o.steps.push({ ...x, s: x.s + o.m, e: x.e + o.m, at: x.at + o.sec });
    for (const q of p.line) if (!o.line.length || dist(o.line[o.line.length - 1], q) > .5) o.line.push(q);
    o.m += p.m; o.sec += p.sec; o.walk += p.walk; for (const g of p.grades) o.grades.add(g); for (const w of p.ways) o.ways.add(w);
  }
  return o;
}
const upward = (f, ele) => (ele(f.c[0]) ?? 0) <= (ele(f.c[f.c.length - 1]) ?? 0) ? f.c : f.c.slice().reverse();
function ride(net, f) {
  const c = upward(f, net.ele), a = key(c[0]), b = key(c[c.length - 1]), e = (net.out.get(a) || []).find(x => x.f === f && x.to === b && x.mode === 'lift');
  if (!e) return null; const up = Math.max(0, (net.ele(c[c.length - 1]) ?? 0) - (net.ele(c[0]) ?? 0));
  return { steps: [{ mode: 'lift', f, m: e.m, sec: e.sec, s: 0, e: e.m, at: 0, line: c.slice(), ways: new Set([f]), up, down: 0 }], line: c.slice(), m: e.m, sec: e.sec, walk: 0, grades: new Set(), ways: new Set([f]) };
}
/* Route langs een rij liften (telkens naar boven) en dan naar het eindpunt. Dichte liften worden overgeslagen. */
function via(net, from, stops, end) {
  const parts = []; let p = from;
  for (const f of stops) {
    const up = ride(net, f); if (!up) continue;
    const a = route(net, p, { node: up.line[0] }); if (a.why) continue;
    parts.push(a, up); p = up.line[up.line.length - 1];
  }
  const z = route(net, p, end); if (z.why) return z; parts.push(z); return concat(parts);
}
/* Rondje binnen de tijd: kiest steeds de lift die de meeste nieuwe pistemeters per minuut oplevert. */
function tour(net, from, secs, end, rnd = () => 0) {
  const ele = net.ele, cand = [...new Set(net.boards.map(b => b.f))].filter(f => { const c = upward(f, ele), a = ele(c[0]), b = ele(c[c.length - 1]); return a > 1700 && b - a >= 120; });
  const luck = new Map(cand.map(f => [f, 1 + rnd() * .8])), seen = new Set(), used = new Map(), stops = []; let p = from, t = 0;
  for (let n = 0; n < 30; n++) {
    let best = null;
    for (const f of cand) {
      if (stops[stops.length - 1] === f && (used.get(f) || 0) > 0) continue;
      const up = ride(net, f); if (!up) continue; const a = route(net, p, { node: up.line[0] }); if (a.why) continue;
      const top = up.line[up.line.length - 1], back = route(net, top, end); if (back.why || t + a.sec + up.sec + back.sec > secs) continue;
      if (back.steps.some((x, i) => i < 2 && x.mode === 'lift' && x.f === f)) continue; // alleen met dezelfde lift weer omlaag
      let fresh = 0; for (const s of a.steps) if (s.mode === 'ski') for (const w of s.ways) if (!seen.has(w)) fresh += length(w.c);
      const score = (Math.min(fresh, a.m * 1.2) + up.steps[0].up * 2 / (1 + 2 * (used.get(f) || 0)) - a.walk * 3) / (a.sec + up.sec) * luck.get(f);
      if (score > .25 && (!best || score > best.score)) best = { score, f, a, up, top };
    }
    if (!best) break;
    stops.push(best.f); used.set(best.f, (used.get(best.f) || 0) + 1); t += best.a.sec + best.up.sec; p = best.top; for (const w of best.a.ways) seen.add(w);
  }
  if (!stops.length) return { why: 'kort' };
  const r = via(net, from, stops, end); return r.why ? r : { ...r, stops };
}

/* Steilheid in procenten, gemeten over stukken van ongeveer 80 meter. */
function steep(c, ele) {
  const m = length(c); if (m < 60) return null; const z = []; for (let i = 0, n = Math.max(1, Math.round(m / 20)); i <= n; i++) z.push([m * i / n, ele(at(c, m * i / n))]);
  if (z.some(x => x[1] == null)) return null; let max = 0;
  for (let i = 0, j = 0; i < z.length; i++) { while (j < z.length && z[j][0] - z[i][0] < 80) j++; if (j >= z.length) break; max = Math.max(max, (z[i][1] - z[j][1]) / (z[j][0] - z[i][0])); }
  const avg = (z[0][1] - z[z.length - 1][1]) / m; return { avg: Math.round(avg * 100), max: Math.round(Math.max(max, avg) * 100) };
}
/* Punt op m meter langs een lijn. */
function at(l, m) { for (let i = 1; i < l.length; i++) { const d = dist(l[i - 1], l[i]); if (m <= d || i === l.length - 1) { const t = d ? Math.min(1, m / d) : 0; return [l[i - 1][0] + t * (l[i][0] - l[i - 1][0]), l[i - 1][1] + t * (l[i][1] - l[i - 1][1])]; } m -= d; } return l[0]; }
/* Hoekige lijnen vloeiend maken, alleen om te tekenen. */
function smooth(c) { for (let k = 0; k < 2 && c.length > 2; k++) { const o = [c[0]]; for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1]; if (i) o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25]); if (i < c.length - 2) o.push([a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(c[c.length - 1]); c = o; } return c; }
/* Is het nu zonnig? Straling volgens de satelliet, gedeeld door wat er zonder dampkring zou zijn.
   Grenzen geijkt op meetstation Eggishorn, december 2026: boven .6 scheen de zon er in ruim 80% van de gevallen, onder .3 in minder dan een kwart. */
function sky(time, ghi, top, now = Date.now()) {
  let i = ghi.length - 1; while (i >= 0 && ghi[i] == null) i--;
  const none = { k: '', at: i < 0 ? 0 : time[i] * 1000 }; if (i < 0 || now - none.at > 54e5) return none;
  if (top[i] < 200) return { ...none, k: 'laag' };
  const q = j => j >= 0 && ghi[j] != null && top[j] >= 200 ? ghi[j] / top[j] : null, v = q(i), old = q(i - 6);
  return { ...none, k: v >= .6 ? 'zon' : v < .3 ? 'grijs' : 'half', q: v, trend: old == null ? 0 : v - old > .2 ? 1 : v - old < -.2 ? -1 : 0 };
}
/* Laatste regel van het meetstation (MeteoSwiss, tijden in UTC). */
function station(csv, now = Date.now()) {
  const l = csv.trim().split(/\r?\n/), H = l[0].split(';'), get = n => { const x = c[H.indexOf(n)]; return x == null || x === '' || isNaN(x) ? null : +x; }; let c = l[l.length - 1].split(';');
  const m = /(\d+)\.(\d+)\.(\d+) (\d+):(\d+)/.exec(c[1] || ''); if (!m) return null; const at = Date.UTC(m[3], m[2] - 1, m[1], m[4], m[5]);
  return now - at > 54e5 ? null : { at, sun: get('sre000z0'), t: get('tre200s0'), rh: get('ure200s0'), gust: get('fu3010z1') };
}
function bearing(a, b) { return (Math.atan2((b[1] - a[1]) * Math.cos(a[0] * RAD), b[0] - a[0]) / RAD + 360) % 360; }

/* Zonnestand in graden: hoogte boven de horizon en richting vanaf het noorden. */
function sun(t, [lat, lon]) {
  const d = (t - 946728e6) / 864e5, g = (357.529 + .98560028 * d) * RAD, L = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = 23.436 * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L)), H = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * RAD - ra, f = lat * RAD;
  return { alt: Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H)) / RAD, az: (Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H)) / RAD + 360) % 360 };
}
/* Staat dit punt in de zon, gezien de bergen eromheen? near = fijn raster, far = grof raster tot ver buiten het gebied. */
function sunny(p, s, near, far) {
  if (s.alt <= 0) return false; const z0 = near(p) ?? far(p); if (z0 == null) return true;
  const tan = Math.tan(s.alt * RAD), dy = Math.cos(s.az * RAD) / 111195, dx = Math.sin(s.az * RAD) / 111195 / Math.cos(p[0] * RAD);
  for (let d = 90; d < 45e3; d += Math.max(50, d * .05)) {
    const line = z0 + 3 + d * tan; if (line > 4500) return true;
    const q = [p[0] + dy * d, p[1] + dx * d], z = (d < 4000 ? near(q) : null) ?? far(q); if (z == null) return true;
    if (z - d * d / 14.65e6 > line) return false; // kromming van de aarde en breking
  }
  return true;
}

/* Voortgang op de route. Zoekt vooruit vanaf de vorige plek, zodat kruisende stukken niet verwarren. */
function progress(r, p, prev = null) {
  let run = 0, best = null, any = null;
  for (let i = 1; i < r.line.length; i++) {
    const a = r.line[i - 1], b = r.line[i], h = project(p, a, b), len = dist(a, b), at = run + h.t * len; run += len;
    if (!any || h.d < any.d) any = { d: h.d, at };
    if (prev != null && at > prev - 60 && at < prev + 500 && (!best || h.d < best.d)) best = { d: h.d, at };
  }
  const hit = best && best.d < 45 ? best : any || { d: Infinity, at: 0 };
  let i = r.steps.findIndex(s => hit.at < s.e - 3); if (i < 0) i = r.steps.length - 1;
  const s = r.steps[i], frac = Math.max(0, Math.min(1, (hit.at - s.s) / (s.e - s.s || 1)));
  let left = s.sec * (1 - frac); for (let j = i + 1; j < r.steps.length; j++) left += r.steps[j].sec;
  return { d: hit.d, at: hit.at, i, toNext: Math.max(0, s.e - hit.at), left, leftM: Math.max(0, r.m - hit.at) };
}

/* Uiterste vertrektijd: elke lift moet je halen vóór hij sluit. null = geen lift nodig. */
function deadline(r, closing, margin = 600) {
  const l = r.steps.filter(s => s.mode === 'lift'); if (!l.length) return null;
  return closing - (l[l.length - 1].at + margin) * 1000;
}

/* Laatste lift volgens de openingstijden van het gebied, met een half uur marge. Bij twijfel null. */
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
function lastLift(h, d = new Date(), margin = 30) {
  if (!h || !Array.isArray(h.sessions)) return null;
  const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  if (Array.isArray(h.special_days) && h.special_days.length && JSON.stringify(h.special_days).includes(day)) return null;
  const t = h.sessions.filter(s => s && s.kind === 'day' && /^\d{1,2}:\d{2}$/.test(s.to || '') && (!s.days || s.days.includes(DAYS[d.getDay()])) && (!s.starts || s.starts <= day) && (!s.ends || s.ends >= day)).map(s => { const [a, b] = s.to.split(':'); return a * 60 + +b; });
  if (!t.length) return null; const m = Math.min(...t), f = x => String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0');
  return { close: f(m), last: f(m - margin) };
}

/* Dagteller. Bepaalt uit hoogte of je skiet of in de lift zit. */
function newDay() { return { km: 0, down: 0, up: 0, runs: 0, lifts: 0, top: 0, high: null, sec: 0, mode: '', st: null, track: [] }; }
function feed(day, g, z) {
  if (!(g.acc <= 40) || z == null) return day;
  let s = day.st; const p = [g.lat, g.lon];
  if (day.high == null || z > day.high) day.high = z;
  if (!s || g.t - s.t > 90e3 || g.t < s.t) { // eerste punt of gat: niets optellen
    if (s && day.mode === 'ski') closeRun(day);
    day.st = { p, z, t: g.t, ext: z, m: 0, sec: 0, v: [] }; day.mode = ''; day.track.push([...p.map(x => +x.toFixed(5)), 1]); return day;
  }
  const d = dist(s.p, p), dt = (g.t - s.t) / 1000;
  if (dt < 1 || d < Math.max(5, Math.min(20, g.acc / 2))) return day; // stilstaan of ruis
  if (d / dt > 45) return day; // onmogelijke sprong
  s.m += d; s.sec += Math.min(dt, 30); s.p = p; s.t = g.t; s.z = z;
  const lt = day.track[day.track.length - 1]; if (!lt || dist(lt, p) > 25) day.track.push([...p.map(x => +x.toFixed(5)), 0]);
  if (day.mode !== 'lift' && z - s.ext > 25) { if (day.mode === 'ski') closeRun(day); day.mode = 'lift'; day.lifts++; day.up += z - s.ext; s.ext = z; s.m = s.sec = 0; s.v = []; }
  else if (day.mode !== 'ski' && s.ext - z > 15) { day.mode = 'ski'; s.run = s.ext - z; day.down += s.run; day.km += Math.min(s.m, 400) / 1000; day.sec += Math.min(s.sec, 120); s.ext = z; s.m = s.sec = 0; s.v = []; }
  else if (day.mode === 'lift') { if (z > s.ext) { day.up += z - s.ext; s.ext = z; s.m = s.sec = 0; } }
  else if (day.mode === 'ski') {
    day.km += s.m / 1000; day.sec += s.sec; s.m = s.sec = 0;
    if (z < s.ext) { day.down += s.ext - z; s.run += s.ext - z; s.ext = z; }
    if (g.speed != null && g.acc <= 20) { s.v.push(g.speed * 3.6); if (s.v.length > 3) s.v.shift(); if (s.v.length === 3) { const v = Math.min(...s.v); if (v < 130 && v > day.top) day.top = v; } }
  }
  return day;
}
function closeRun(day) { if ((day.st.run || 0) >= 40) day.runs++; day.st.run = 0; }
const runsOf = d => d.runs + (d.mode === 'ski' && (d.st?.run || 0) >= 40 ? 1 : 0);

const api = { LEVELS, PACE, dist, key, length, terrain, parse, statusOf, title, project, nearestOn, build, route, concat, via, tour, steep, at, smooth, sky, station, bearing, sun, sunny, progress, deadline, lastLift, newDay, feed, runsOf, norm };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof self !== 'undefined' ? self : this);
