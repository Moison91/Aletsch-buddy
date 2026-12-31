/* Scherm van Aletsch Kompas. Alle rekenlogica staat in core.js. */
(function () {
'use strict';
const C = window.Core, $ = i => document.getElementById(i);
const VERSIE = 18;
const BOX = [46.353, 7.995, 46.447, 8.145], MID = [46.405, 8.075], TEST = [46.42137, 8.09037];
const COL = { novice: '#1f8a4c', easy: '#1769c9', intermediate: '#d62b22', advanced: '#14181d', '': '#6b7480' };
const col = f => f.geel ? '#e09a00' : COL[f.grade], lvl = f => LVL[f.grade] + (f.geel ? ', gele route' : '');
const LVL = { novice: 'oefenpiste', easy: 'blauw', intermediate: 'rood', advanced: 'zwart', '': 'niveau onbekend' };

/* ---------- hulpjes ---------- */
const load = (k, d = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
function h(tag, attr, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e[k] = v; else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
}
const ICON = {
  hart: '<path d="M12 20.500C6 16.500 3 13 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 4-3 7.500-9 11.500z"/>',
  gondel: '<path d="M2 6l20-3M12 4.500v5M6 9.500h12v7a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3zM6 14.500h12"/>', stoel: '<path d="M3 4h18M10 4v12M10 9H7v7h9v4M7 20h12"/>', sleep: '<path d="M3 4h18M13 4L11 17M6 17h10M8 21l9-2"/>',
  route: '<path d="M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 18h6a4 4 0 0 0 0-8H9a4 4 0 0 1 0-7h6"/>',
  lift: '<path d="M2 7l20-4M12 5v5M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM5 15h14M12 10v5"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
  day: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', sos: '<path d="M12 3l10 18H2zM12 10v5M12 18v.1"/>',
  gps: '<path d="M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 1v4M12 19v4M1 12h4M19 12h4"/>', layers: '<path d="M12 3l10 5-10 5L2 8zM2 13l10 5 10-5"/>',
  find: '<path d="M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L21 21"/>', x: '<path d="M5 5l14 14M19 5L5 19"/>', home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',
  eat: '<path d="M6 2v7a2.500 2.500 0 0 0 5 0V2M8.500 2v20M18 2c-3 2-3 8-3 11h3zM18 13v9"/>', walk: '<path d="M13 2.500v.1M9 22l3-7-2-3 1-5 3 1 1 3 3 1M10 7L7 9v3M12 15l3 2 1 5"/>',
  pal: '<path d="M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-9 16-9 16 0"/>', flag: '<path d="M5 22V3M5 4h13l-3 4 3 4H5"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM17 8a6 6 0 0 1 0 8"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>',
  share: '<path d="M12 15V3M8 7l4-4 4 4M5 12v9h14v-9"/>', phone: '<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  sun: '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.500 1.500M18.500 18.500L20 20M20 4l-1.500 1.500M5.500 18.500L4 20"/>', cloud: '<path d="M7 19a5 5 0 0 1 0-10 6 6 0 0 1 11-1 5.500 5.500 0 0 1 0 11z"/>',
  fog: '<path d="M3 7h18M5 12h14M3 17h18"/>', rain: '<path d="M7 15a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.500 4.500 0 0 1 0 9zM8 18l-1 3M13 18l-1 3M18 18l-1 3"/>', snowing: '<path d="M7 14a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.500 4.500 0 0 1 0 9zM7 18v.1M12 18v.1M17 18v.1M9.500 22v.1M14.500 22v.1"/>',
  loop: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>', cube: '<path d="M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>', fly: '<path d="M22 2L2 10l7 4 4 8zM22 2L9 14"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', stop: '<path d="M6 6h12v12H6z"/>', screen: '<path d="M7 2h10v20H7zM11 18h2"/>',
};
const liftIcon = f => /chair/.test(f.type) ? 'stoel' : /gondola|cable|mixed|funic/.test(f.type) ? 'gondel' : 'sleep';
const LC = { open: '#168a3a', closed: '#b3202a', '': '#4a5460' };
const svg = n => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>';
const ico = n => { const s = document.createElement('span'); s.innerHTML = svg(n); return s.firstChild; };
const km = m => m < 950 ? (m < 100 ? Math.round(m / 5) * 5 : Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
const mins = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' u ' + String(m % 60).padStart(2, '0'); };
const clock = t => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const btn = (cls, icon, text, onclick, attr) => h('button', { class: cls, onclick, type: 'button', ...attr }, icon && ico(icon), text);

/* ---------- toestand ---------- */
let F = [], ele = () => null, far = () => null, tops = [], V = null, net = null, live = load('ak10live'), wx = load('ak10wx');
let me = null, demo = false, watch = null, follow = false, heading = null, trend = [];
let R = null, tab = 'route', view = null, alertSeen = {}, offSince = 0, wake = false, lock = null, layerObjs = {};
const set = Object.assign({ skip: (load('ak9no') || []).map(x => x), pace: 'normaal', voice: false, home: null, last: '', kaart: 'helder', plat: false, base3: 'sneeuw', steep: false, name: '' }, load('ak10set', {}));
const keep = () => save('ak10set', set);
let pals = (load('ak10pals') || []).filter(p => Date.now() - p.t < 432e5);
let day = load('ak10day'); if (!day || day.date !== dayKey()) { archive(day); day = { date: dayKey(), ...C.newDay() }; }
function archive(d) { if (!d || C.runsOf(d) < 1) return; const l = load('ak10log', []).filter(x => x.date !== d.date); l.push({ date: d.date, km: d.km, down: d.down, runs: C.runsOf(d), top: d.top }); save('ak10log', l.slice(-60)); }

const stat = f => C.statusOf(f, live);
const word = f => { const s = stat(f); return s === 'open' ? h('span', { class: 'ok' }, 'open') : s === 'closed' ? h('span', { class: 'bad' }, 'gesloten') : 'status onbekend'; };
const fresh = () => live && live.lifts.length && Date.now() - live.at < 144e5;
const network = () => net || (net = C.build(F, { closed: f => stat(f) === 'closed', unsure: f => fresh() && !stat(f), skip: new Set(set.skip), pace: set.pace, ele }));
const name = s => s.mode === 'walk' ? 'Stukje lopen' : C.title(s.f);
function disc(f, mode) {
  const lift = f && f.kind === 'lift', walk = mode === 'walk';
  const t = walk || lift || !f || f.kind !== 'piste' ? '' : f.refs.join('/');
  const d = h('span', { class: 'disc ' + (walk ? 'walk' : lift ? 'lift' : f.kind === 'piste' ? f.geel ? 'geel' : f.grade : f.kind) + (t.length > 3 ? ' long' : '') }, t);
  if (lift && !walk) d.style.cssText = 'color:#fff;border-color:#fff;background:' + LC[stat(f)];
  if (!t) d.append(ico(walk ? 'walk' : lift ? liftIcon(f) : f.kind === 'eten' ? 'eat' : f.kind === 'dorp' ? 'home' : 'route'));
  return d;
}
const row = (d, t, sub, onclick) => h(onclick ? 'button' : 'div', { class: 'row', onclick, type: onclick && 'button' }, d, h('div', null, h('b', null, t), h('small', null, sub)));
const head = (t, sub, close) => h('div', { class: 'head keep' }, h('div', null, h('h1', null, t), sub && h('small', null, sub)), close && btn('x', 'x', '', close, { 'aria-label': 'Sluiten' }));

/* ---------- kaart ---------- */
const map = L.map('map', { zoomControl: false, zoomSnap: .5, renderer: L.canvas({ tolerance: 14, padding: .3 }), maxZoom: 18, minZoom: 11 }).setView(MID, 13);
map.attributionControl.setPosition('topright').setPrefix(false);
const W = l => 'https://wmts.geo.admin.ch/1.0.0/' + l + '/default/current/3857/{z}/{x}/{y}.';
const LAND = [['data/land.jpg', [[46.55886, 7.822266], [46.255847, 8.349609]]], ['data/land2.jpg', [[46.468133, 7.954102], [46.346928, 8.195801]]]];
const BASE = {
  helder: ['Pistekaart', null, '© OpenStreetMap, Mapzen'],
  winter: ['Topografisch', W('ch.swisstopo.pixelkarte-farbe-winter') + 'jpeg', '© swisstopo, OpenStreetMap'],
  foto: ['Luchtfoto', W('ch.swisstopo.swissimage') + 'jpeg', '© swisstopo, OpenStreetMap'],
  osm: ['OpenStreetMap', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', '© OpenStreetMap'],
};
const steepL = L.tileLayer(W('ch.swisstopo.hangneigung-ueber_30') + 'png', { opacity: .45, crossOrigin: true, maxNativeZoom: 17, maxZoom: 18 });
map.createPane('snow').style.zIndex = 150;
function setBase() {
  if (layerObjs.base) layerObjs.base.remove();
  const [, url, attribution] = BASE[set.kaart] || BASE.helder;
  layerObjs.base = !url ? L.layerGroup(LAND.map(([u, b]) => L.imageOverlay(u, b, { attribution, interactive: false, pane: 'snow' }))).addTo(map) : L.tileLayer(url, { attribution, maxZoom: 18, crossOrigin: true }).addTo(map).bringToBack();
  $('map').style.background = url ? '' : '#eef4f9'; pins();
  set.steep ? steepL.addTo(map) : steepL.remove();
}
const gLines = L.layerGroup().addTo(map), gPins = L.layerGroup().addTo(map), gRoute = L.layerGroup().addTo(map), gMarks = L.layerGroup().addTo(map);
map.createPane('route').style.zIndex = 450; const rr = L.svg({ pane: 'route' });
const icon = (html, size, anchor) => L.divIcon({ className: 'pin', html, iconSize: [size, size], iconAnchor: anchor });
const thin = () => map.getZoom() < 13.5;
function draw() {
  const W = thin() ? .5 : 1; gLines.clearLayers(); const busy = !!(R && R.r), tap = (l, f) => l.addTo(gLines).on('click', e => { L.DomEvent.stop(e); info(f); }), P = F.filter(f => f.kind === 'piste'), shut = f => stat(f) === 'closed';
  if (!busy) for (const f of P) if (!shut(f)) L.polyline(C.smooth(f.c), { color: '#fff', weight: 7.5 * W, interactive: false }).addTo(gLines);
  for (const f of P) if (!shut(f)) tap(L.polyline(C.smooth(f.c), { color: col(f), weight: busy ? 2.5 : (f.refs.length || f.name ? 4.5 : 3) * W, opacity: busy ? .3 : 1 }), f); else if (!busy) tap(L.polyline(C.smooth(f.c), { color: '#8a929c', weight: 2.5 * W, opacity: .9 }), f);
  for (const f of F) if (f.kind === 'lift') { if (!busy) L.polyline(f.c, { color: '#fff', weight: 7.5 * W, interactive: false }).addTo(gLines); tap(L.polyline(f.c, { color: busy ? '#4a5460' : LC[stat(f)], weight: busy ? 1.2 : 4.5 * W, opacity: busy ? .4 : 1 }), f); }
  pins(); drawRoute(); data3();
}
/* Labels in volgorde van belang; wat zou overlappen, blijft weg. */
function routePins() { return R.r.steps.filter(x => x.mode !== 'walk').map(x => ({ x, p: C.at(x.line, C.length(x.line) / 2) })); }
function pins() {
  gPins.clearLayers(); const z = map.getZoom(), b = map.getBounds().pad(.1), taken = [];
  const free = (p, w, hh) => { if (!b.contains(p)) return false; const q = map.latLngToContainerPoint(p); if (taken.some(t => Math.abs(t[0] - q.x) < (t[2] + w) / 2 && Math.abs(t[1] - q.y) < (t[3] + hh) / 2)) return false; taken.push([q.x, q.y, w, hh]); return true; };
  const put = (p, html, w, hh, f, t) => { const m = L.marker(p, { icon: L.divIcon({ className: 'pin', html, iconSize: [w, hh] }), interactive: !!f, title: t || '', alt: t || '' }).addTo(gPins); if (f) m.on('click', () => info(f)); };
  const text = (cls, t) => { const e = h('span', { class: 'lab ' + cls }, t); return e.outerHTML; }, name = (p, t, cls, f) => { const w = t.length * 7.5 + 14; if (free(p, w, 20)) put(p, text(cls, t), w, 20, f, t); };
  if (R && R.r) { for (const { x, p } of routePins()) if (free(p, 34, 34)) put(p, disc(x.f, x.mode).outerHTML, 32, 32, null, C.title(x.f)); }
  if (!BASE[set.kaart] || set.kaart === 'helder') { for (const f of villages()) name(f.c[0], f.name, 'dorp'); if (z >= 12.5) for (const f of F) if (STATION[f.name]) name(peakOf(f), STATION[f.name], 'station', f); for (const [t, zz, la, lo] of tops) name([la, lo], '▲ ' + t, 'top'); }
  if (R && R.r) return;
  if (z >= 12.5) for (const f of F) if (f.kind === 'lift' && C.length(f.c) > (z > 14 ? 150 : 600)) { const p = C.at(f.c, C.length(f.c) / 2); if (free(p, 32, 32)) put(p, disc(f).outerHTML, 28, 28, f, C.title(f)); }
  if (z >= 13) for (const f of F) { if (f.kind !== 'piste' || !f.refs.length || C.length(f.c) < (z > 14 ? 120 : 350)) continue; const p = C.at(f.c, C.length(f.c) / 2), r = f.refs.join('/'); if (!pinned(taken, r, p, z) && free(p, 32, 32)) { taken[taken.length - 1].r = [r, p]; put(p, disc(f).outerHTML, 28, 28, f, C.title(f)); } }
  if (z >= 15) for (const f of F) if (f.kind === 'eten' && free(f.c[0], 26, 26)) put(f.c[0], '<div class="eat">' + svg('eat') + '</div>', 24, 24, f, f.name);
}
const STATION = { 'Hohfluh': 'Hohfluh', 'Gletscherbahn Moosfluh': 'Moosfluh', 'Bettmeralp - Bettmerhorn': 'Bettmerhorn', 'Fiescheralp - Eggishorn': 'Eggishorn', 'Flesch': 'Flesch', 'Talegga': 'Talegga', 'Heimatt': 'Heimatt', 'Bettmeralp-Schönbiel': 'Schönbiel', 'Wurzenbord': 'Wurzenbord', 'Blausee': 'Blausee', 'Riederfurka': 'Riederfurka' };
const peakOf = f => (ele(f.c[0]) || 0) > (ele(f.c[f.c.length - 1]) || 0) ? f.c[0] : f.c[f.c.length - 1];
const villages = () => { const n = new Set(); return F.filter(f => f.kind === 'dorp' && VILLAGE.test(f.name) && !n.has(f.name) && n.add(f.name)); };
const VILLAGE = /^(Riederalp|Bettmeralp|Fiescheralp|Fiesch|Mörel|Betten)$/;
const pinned = (t, r, p, z) => t.some(x => x.r && x.r[0] === r && C.dist(x.r[1], p) < (z > 15 ? 500 : 1500));
map.on('moveend', pins); let wasThin = null; map.on('zoomend', () => { if (thin() !== wasThin) { wasThin = thin(); draw(); } });
function drawRoute() {
  if (V) { V.route(R && R.r ? R.r.line : null); V.goal(R ? R.goal.c[0] : null); V.gone(null);
    V.flags([...(set.home ? [{ p: set.home.p, cls: 'home', svg: svg('home'), title: 'Thuis: ' + set.home.name, on: () => info(spot(set.home.p, set.home.name)) }] : []), ...pals.map(p => ({ p: p.p, cls: 'pal', svg: svg('pal'), title: p.name, on: () => info(spot(p.p, p.name)) }))]); }
  gRoute.clearLayers(); gMarks.clearLayers();
  if (R && R.r) { L.polyline(R.r.line, { renderer: rr, color: '#fff', weight: 11, interactive: false }).addTo(gRoute); L.polyline(R.r.line, { renderer: rr, color: '#c2005f', weight: 6, interactive: false }).addTo(gRoute); }
  R && (R.gone = null); gone();
  const flag = (p, cls, i, title, on) => { const m = L.marker(p, { icon: icon('<div class="flag ' + cls + '">' + svg(i) + '</div>', 38, [4, 44]), title, alt: title, zIndexOffset: 500 }).addTo(gMarks); if (on) m.on('click', on); };
  if (set.home) flag(set.home.p, 'home', 'home', 'Thuis: ' + set.home.name, () => info(spot(set.home.p, set.home.name)));
  for (const p of pals) flag(p.p, 'pal', 'pal', p.name, () => info(spot(p.p, p.name)));
  if (R) flag(R.goal.c[0], '', 'flag', 'Bestemming');
}
function gone() { if (!R || !R.r || !R.nav || !(R.at > 20)) return; const l = [R.r.line[0]]; let m = 0; for (let i = 1; i < R.r.line.length; i++) { m += C.dist(R.r.line[i - 1], R.r.line[i]); if (m >= R.at) break; l.push(R.r.line[i]); } l.push(C.at(R.r.line, R.at)); if (V) V.gone(l); if (R.gone) R.gone.setLatLngs(l); else R.gone = L.polyline(l, { renderer: rr, color: '#aab3bd', weight: 6, interactive: false }).addTo(gRoute); }
const spot = (p, n = 'Punt op de kaart') => ({ id: 'p' + p.join(), kind: 'punt', name: n, refs: [], grade: '', c: [p] });
map.on('click', e => { if (R && R.nav) return; info(spot([+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)])); });
map.on('dragstart', () => { follow = false; $('gps').classList.remove('on'); });
let meMark = null, ring = null;
function drawMe() {
  if (V) { const p = me && me.z != null ? me.p : null; V.me(p, demo); V.aim(p, demo ? null : heading, me && me.acc); }
  if (!me) { if (meMark) meMark.remove(); meMark = null; if (ring) ring.remove(); ring = null; return; }
  const dir = heading == null || demo ? '' : '<svg viewBox="0 0 50 50" style="transform:rotate(' + Math.round(heading) + 'deg)"><path d="M25 2l8 13H17z"/></svg>';
  const ic = L.divIcon({ className: '', iconSize: [26, 26], html: '<div class="me' + (demo ? ' demo' : '') + '">' + dir + '<i></i></div>' });
  if (!meMark) meMark = L.marker(me.p, { icon: ic, zIndexOffset: 1000, interactive: false, alt: 'Jij' }).addTo(map); else meMark.setLatLng(me.p).setIcon(ic);
  if (me.acc > 25) { if (!ring) ring = L.circle(me.p, { radius: me.acc, color: '#1769c9', weight: 1, fillOpacity: .1, interactive: false }).addTo(map); ring.setLatLng(me.p).setRadius(me.acc); } else if (ring) { ring.remove(); ring = null; }
}
const pad = () => innerWidth >= 760 ? { paddingTopLeft: [440, 60], paddingBottomRight: [90, 40] } : { paddingTopLeft: [40, 60 + $('top').offsetHeight], paddingBottomRight: [70, $('sheet').offsetHeight + 80] };
const fitAll = () => { map.fitBounds(ALL, { ...pad(), ...(innerWidth < 760 && { paddingTopLeft: [8, 30 + $('top').offsetHeight], paddingBottomRight: [8, $('sheet').offsetHeight + 30] }) }); if (V) V.fit(ALL, innerWidth < 760 ? { ...pad3(), left: 30, right: 12 } : pad3()); };
const fit = c => { map.fitBounds(c, { ...pad(), maxZoom: 16 }); if (V) V.fit(c.flat().length === c.length * 2 ? c : c.flat(), pad3()); };

/* ---------- plaatsbepaling ---------- */
function setMe(p, acc = 5, g = {}) { me = { p, acc, z: ele(p), t: Date.now(), speed: g.speed, demo }; drawMe(); if (follow) { map.panTo(shifted(p), { animate: !demo }); if (V && ele(p) != null) R && R.nav ? V.follow(p, demo || g.speed > 1.5 || heading == null ? ahead(p) : heading, demo ? 110 : 900) : V.look(p); } if (R && R.nav) step(); }
function shifted(p) { if (innerWidth >= 760) return p; const q = map.latLngToContainerPoint(p); q.y += ($('sheet').offsetHeight - $('top').offsetHeight) / 2; return map.containerPointToLatLng(q); }
const ahead = p => { if (!R || !R.r) return null; const a = R.at || 0, q = C.at(R.r.line, Math.min(R.r.m, a + 250)); return C.dist(p, q) > 30 ? C.bearing(p, q) : null; };
const center = (p, z) => { if (V && ele(p) != null) V.look(p, Math.min(15, z)); map.setView(p, z, { animate: false }); map.panTo(shifted(p), { animate: false }); };
function gpsOff() { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; $('gps').classList.remove('on', 'wait'); }
function gpsOn(then) {
  if (demo) { demo = false; stopPlay(); me = null; drawMe(); }
  if (!navigator.geolocation) return say('Deze browser kan je locatie niet bepalen.');
  follow = true; compass();
  if (watch != null) { if (me) { center(me.p, Math.max(15, map.getZoom())); $('gps').classList.add('on'); then && then(); } return; }
  let first = true; $('gps').classList.add('wait');
  watch = navigator.geolocation.watchPosition(g => {
    const c = g.coords, p = [c.latitude, c.longitude], z = ele(p); $('gps').classList.remove('wait'); if (follow) $('gps').classList.add('on');
    if (c.speed > 1.5 && c.heading != null && !isNaN(c.heading)) { heading = c.heading; course = Date.now(); }
    if (day.date !== dayKey()) { archive(day); day = { date: dayKey(), ...C.newDay() }; }
    C.feed(day, { lat: p[0], lon: p[1], acc: c.accuracy, speed: c.speed, t: g.timestamp || Date.now() }, z); if (Date.now() - saved > 15e3) { saved = Date.now(); save('ak10day', day); }
    setMe(p, c.accuracy, { speed: c.speed });
    if (first) { first = false; if (z == null) follow = false; else center(p, 15); if (then) then(); else if (tab === 'route' && !R && !view) home(); }
    if (tab === 'dag' && !view && !pressed) dayTab();
  }, e => { // alleen bij geweigerde toestemming stoppen; een storing gaat vanzelf over
    if (e.code === 1) { gpsOff(); say('Locatie staat uit. Sta locatie toe voor deze site in de instellingen van je telefoon.'); }
    else if (!me || Date.now() - me.t > 60e3) { $('gps').classList.add('wait'); say(me ? 'Het gps-signaal is even weg. Je ziet je laatst bekende plek.' : 'Nog geen gps-signaal. Ga naar buiten, ik blijf zoeken.'); }
  }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 });
}
let pressed = false; addEventListener('pointerdown', () => pressed = true, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => pressed = false, 50), true);
let saved = 0, course = 0, comp = false;
function compass() {
  if (comp || !window.DeviceOrientationEvent) return; comp = true; let last = 0;
  const on = e => { const a = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (a == null || Date.now() - course < 3000 || Date.now() - last < 250) return; last = Date.now(); heading = (a + (screen.orientation?.angle || 0)) % 360; if (me && !demo) drawMe(); };
  const go = () => addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', on);
  if (DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then(r => r === 'granted' && go()).catch(() => {}); else go();
}
$('gps').onclick = () => gpsOn();
function test() { gpsOff(); demo = true; follow = false; setMe(TEST); home(); fold(true); center(TEST, 14); }
addEventListener('pagehide', () => save('ak10day', day));
document.addEventListener('visibilitychange', () => { if (document.hidden) save('ak10day', day); else { if (wake) keepOn(); status(); skyNow(); check(); } });

/* ---------- paneel ---------- */
const TABS = [['route', 'route', 'Route'], ['liften', 'lift', 'Liften'], ['weer', 'snow', 'Weer'], ['dag', 'day', 'Mijn dag'], ['sos', 'sos', 'SOS']];
$('tabs').append(...TABS.map(([k, i, t]) => btn(k === 'sos' ? 'sos' : '', i, t, () => { if (tab === k && !view && !(k === 'route' && R)) return fold(); open(k); }, { 'data-k': k })));
$('layers').innerHTML = svg('layers'); $('gps').innerHTML = svg('gps');
const sheet = $('sheet'), fold = v => { // true = klein, false = open, leeg = wisselen
  if (v == null && sheet.classList.contains('dicht')) sheet.classList.remove('dicht'); else { sheet.classList.remove('dicht'); sheet.classList.toggle('min', v); } size();
};
/* Wie de kaart verschuift, wil de kaart zien: het paneel zakt weg tot één balkje. */
function duck() {
  if (innerWidth >= 760 || sheet.classList.contains('dicht') || R && R.nav || air || $('body').contains(document.activeElement) && document.activeElement.matches('input[type=text],input[type=search]')) return;
  if (view === 'zon') return sheet.classList.contains('min') || fold(true); // de tijdschuif blijft
  $('fold').dataset.t = R ? R.title || 'Naar ' + C.title(R.goal) : view || tab !== 'route' ? ($('body').querySelector('h1') || {}).textContent || 'Menu' : 'Waar wil je heen?'; sheet.classList.add('dicht'); size();
}
for (const id of ['map', 'map3']) { let a = null; const el = $(id);
  el.addEventListener('pointerdown', e => { a = a ? a : [e.clientX, e.clientY]; }, true); el.addEventListener('wheel', duck, { passive: true });
  el.addEventListener('pointermove', e => { if (a && Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 12) { a = null; duck(); } }, true);
  for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => a = null, true); }
{ // vegen over het paneel: omhoog is groter, omlaag is kleiner
  let y0 = null, x0 = 0, veeg = 0;
  const step = up => { const c = sheet.classList; if (up) c.contains('dicht') ? fold() : fold(false); else c.contains('min') ? duck() : fold(true); };
  sheet.addEventListener('touchstart', e => { const t = e.touches[0]; y0 = e.touches.length > 1 || e.target.matches('input') ? null : t.clientY; x0 = t.clientX; if (y0 != null && !e.target.closest('#fold') && !sheet.classList.contains('min') && $('body').scrollTop > 0) y0 = null; }, { passive: true });
  sheet.addEventListener('touchend', e => { if (y0 == null) return; const t = e.changedTouches[0], dy = t.clientY - y0, grip = e.target.closest('#fold'); y0 = null; if (Math.abs(dy) < (grip ? 16 : 45) || Math.abs(dy) < Math.abs(t.clientX - x0) * 1.5) return; if (dy < 0 && !grip && !sheet.classList.contains('min')) return; veeg = Date.now(); step(dy < 0); });
  $('fold').onclick = () => Date.now() - veeg > 400 && fold();
}
function size() { document.body.style.setProperty('--h', innerHeight - sheet.getBoundingClientRect().top + 'px'); document.body.style.setProperty('--t', innerWidth >= 760 ? '0px' : $('top').offsetHeight ? $('top').offsetHeight + 'px' : 'var(--sat)'); }
new ResizeObserver(size).observe(sheet); new ResizeObserver(size).observe($('top')); addEventListener('resize', size);
function show(...n) { if (view !== 'zon' && shadeUrl) sunOff(); const top = $('body').scrollTop, same = show.id === tab + view; show.id = tab + view; $('body').replaceChildren(...n.flat().filter(Boolean)); $('body').scrollTop = same ? top : 0; for (const b of $('tabs').children) b.setAttribute('aria-current', b.dataset.k === tab); }
function open(k) { tab = k; view = null; fold(false); ({ route: () => R ? plan() : home(), liften: lifts, weer: weather, dag: dayTab, sos })[k](); }
let sayT; function say(t, action) { const a = $('alert'); clearTimeout(sayT); a.replaceChildren(h('span', null, t), btn('', null, 'Sluit', () => { a.hidden = true; action && action(); })); a.hidden = false; if (!action) sayT = setTimeout(() => a.hidden = true, 7000); }

/* ---------- route ---------- */
function home() {
  tab = 'route'; view = null;
  const near = me && me.z != null ? F.filter(f => f.kind === 'lift' && stat(f) !== 'closed').map(f => [f, Math.min(...(f.both ? f.stops : f.stops.slice(0, -1)).map(i => C.dist(me.p, f.c[i])))]).sort((a, b) => a[1] - b[1])[0] : null;
  show(btn('find keep', 'find', 'Waar wil je heen?', () => search()),
    h('div', { class: 'cols keep' }, btn('alt', 'home', set.home ? 'Naar huis' : 'Mijn huis', () => set.home ? go(homeSpot()) : search('dorp', true)), btn('alt', 'eat', 'Eten', () => search('eten')), btn('alt', 'pal', 'Vrienden', friends)),
    btn('alt eng' + (me && me.z != null ? ' keep' : ''), 'hart', 'Ik vind het spannend', () => calmTab()),
    h('div', { class: 'cols' }, btn('alt', 'loop', 'Rondje', loopTab), btn('alt', 'sun', 'Zon en mist', sunTab)),
    skyLine(), liveLine(),
    near && row(disc(near[0]), C.title(near[0]), ['Dichtstbijzijnde lift, ' + km(near[1]) + ', ', word(near[0])], () => go(near[0])),
    !me && h('div', { class: 'note' }, F.length ? 'Zet je locatie aan voor routes vanaf waar je staat. Nog niet op de piste? Oefen dan met een testpositie.' : 'Pistes worden geladen…', h('div', { class: 'cols' }, btn('alt', 'gps', 'Locatie aan', () => gpsOn()), btn('alt', 'play', 'Oefenen', test))),
    me && me.z == null && h('div', { class: 'note' }, 'Je bent nog buiten het skigebied.', h('div', { class: 'cols' }, btn('alt', 'play', 'Oefenen met testpositie', test))),
    demo && h('div', { class: 'note' }, 'Je oefent vanaf een testpositie bij Fiescheralp.', h('div', { class: 'cols' }, btn('alt', 'gps', 'Stop oefenen', () => { demo = false; me = null; stopPlay(); drawMe(); home(); }))),
    leave(), h('h2', null, 'Jouw instellingen'), levels(() => {}), settings());
}
function liveLine() { // wat is er nu dicht?
  if (!live || !live.sum || !live.sum.lifts) return null; const old = !fresh(), shut = [...new Set(F.filter(f => f.kind === 'lift' && stat(f) === 'closed').map(f => STATION[f.name] || C.title(f)))];
  return h('button', { class: 'live' + (old ? ' w' : ''), type: 'button', onclick: () => open('liften') }, h('b', null, live.sum.lifts.open + ' van ' + live.sum.lifts.total + ' liften open'), h('small', null, (old ? 'Oude stand, van ' : 'Stand van ') + clock(live.at) + (shut.length ? '. Dicht: ' + shut.join(', ') : '')));
}
const homeSpot = () => ({ ...spot(set.home.p, set.home.name), kind: 'punt' });
function levels(after) {
  return h('div', { class: 'chips lv', role: 'group', 'aria-label': 'Pistes die je wilt skiën' }, C.LEVELS.map(k => btn(k, null, k === 'novice' ? 'Oefen' : LVL[k][0].toUpperCase() + LVL[k].slice(1), e => {
    set.skip = set.skip.includes(k) ? set.skip.filter(x => x !== k) : [...set.skip, k]; keep(); net = null; e.target.setAttribute('aria-pressed', !set.skip.includes(k)); after();
  }, { 'aria-pressed': String(!set.skip.includes(k)), style: '--c:' + COL[k] })));
}
function settings() {
  const time = h('input', { type: 'time', id: 'last', value: lastTime().t, onchange: e => { set.last = e.target.value; set.lastDay = dayKey(); alertSeen = {}; keep(); check(); home(); } });
  const pace = h('select', { id: 'pace', onchange: e => { set.pace = e.target.value; keep(); net = null; } }, Object.keys(C.PACE).map(k => h('option', { value: k, selected: k === set.pace }, k[0].toUpperCase() + k.slice(1))));
  return h('div', null, h('div', { class: 'cols' }, h('label', { class: 'f' }, 'Laatste lift om', time), h('label', { class: 'f' }, 'Skitempo', pace)), h('small', null, lastWhy()),
    h('div', { class: 'cols' }, btn('alt', 'screen', wake ? 'Scherm blijft aan' : 'Scherm aan houden', async e => { wake = !wake; if (wake) await keepOn(); else if (lock) { lock.release(); lock = null; } home(); }, { 'aria-pressed': String(wake) }), set.home && btn('alt', 'home', 'Ander thuis', () => search('dorp', true))), h('small', { style: 'margin-top:14px' }, 'Aletsch Kompas, versie ' + VERSIE));
}
async function keepOn() { try { lock = await navigator.wakeLock.request('screen'); } catch (e) { wake = false; say('Je telefoon staat dit nu niet toe. Zet de schermtime-out langer in de instellingen.'); } }

const autoLast = () => live && Date.now() - live.at < 12096e5 ? C.lastLift(live.hours) : null;
function lastTime() { // wat jij vandaag invult gaat voor de openingstijden
  if (set.last && set.lastDay === dayKey()) return { t: set.last, own: true };
  const a = autoLast(); return a ? { t: a.last, close: a.close } : { t: set.last || '', old: !!set.last };
}
const lastWhy = () => { const l = lastTime(); return l.own ? 'De tijd die je vandaag zelf hebt ingevuld.' : l.close ? 'Het gebied sluit volgens LiftRadar om ' + l.close + '. Ik houd een half uur marge aan. Staat er iets anders op het bord bij de lift, vul dat dan in; dat geldt voor vandaag.' : l.old ? 'Dit is een tijd van een eerdere dag. Controleer hem op het bord bij de lift.' : 'De tijd is nu niet bekend. Kijk op het bord bij de lift en vul hem in.'; };
function lastAt() { const l = lastTime().t; if (!l) return null; const [a, b] = l.split(':'), d = new Date(); d.setHours(a, b, 0, 0); return +d; }
function homeBy() { // tot wanneer kun je nog weg om thuis te komen?
  if (!set.home || !me || me.z == null || !F.length) return null;
  const r = C.route(network(), me.p, { point: set.home.p }); if (r.why) return { r };
  const t = lastAt(); return { r, by: t ? C.deadline(r, t) : null, lifts: r.steps.filter(s => s.mode === 'lift') };
}
function leave() {
  if (!set.home) return h('div', { class: 'note' }, 'Kies bij Mijn huis waar je slaapt. Dan waarschuw ik je op tijd voor de laatste lift' + (lastTime().t ? ', vandaag rond ' + lastTime().t : '') + '.');
  const x = homeBy(); if (!x) return null;
  if (x.r.why) return h('div', { class: 'note' }, 'Geen route naar huis gevonden met je huidige kleuren en de open liften.');
  if (!x.lifts.length) return h('div', { class: 'note' }, 'Naar huis: ' + mins(x.r.sec) + ', geen lift nodig.');
  if (!x.by) return h('div', { class: 'note' }, 'Naar huis: ' + mins(x.r.sec) + ', met ' + x.lifts.length + (x.lifts.length > 1 ? ' liften' : ' lift') + '. Vul hieronder in hoe laat de laatste lift gaat, dan waarschuw ik je op tijd.');
  const late = Date.now() > x.by - 18e5;
  return h('div', { class: 'note' + (late ? ' w' : '') }, h('b', null, Date.now() > x.by ? 'Je haalt de laatste lift naar huis waarschijnlijk niet meer.' : 'Vertrek uiterlijk ' + clock(x.by) + ' naar huis.'), ' De laatste lift die je nodig hebt is ' + C.title(x.lifts[x.lifts.length - 1].f) + ', gerekend tot ' + lastTime().t + (lastTime().own ? '' : ' (geschat)') + '.');
}
function check() {
  const x = homeBy(); if (!x || !x.by || demo || Date.now() - x.by > 36e5) return; const left = (x.by - Date.now()) / 6e4;
  const k = left < 0 ? 'c' : left < 10 ? 'b' : left < 30 ? 'a' : ''; if (!k || alertSeen[k]) return;
  say(k === 'c' ? 'Je haalt de laatste lift naar huis waarschijnlijk niet meer.' : 'Vertrek binnen ' + Math.max(1, Math.round(left)) + ' min naar huis, anders mis je de laatste lift.', () => alertSeen[k] = 1);
  navigator.vibrate?.([400, 200, 400]); if (!alertSeen['v' + k]) { alertSeen['v' + k] = 1; speak('Let op, tijd om naar huis te gaan.'); }
}

let kind = '';
function search(k = '', asHome = false) {
  tab = 'route'; view = 'zoek'; kind = k; fold(false);
  const list = h('div'), q = h('input', { type: 'search', id: 'q', placeholder: 'Lift, piste, restaurant of dorp', 'aria-label': 'Zoeken', oninput: () => fill() });
  const chips = h('div', { class: 'chips' }, [['', 'Alles'], ['lift', 'Liften'], ['piste', 'Pistes'], ['eten', 'Eten'], ['dorp', 'Dorpen']].map(([v, t]) => btn('', null, t, () => { kind = v; fill(); }, { 'data-v': v })));
  const uniq = () => { // één regel per naam, de bovenste piste telt als begin
    const m = new Map();
    for (const f of F) { if (f.kind === 'piste' && !f.refs.length && !f.name) continue; const id = f.kind + C.title(f), o = m.get(id); if (!o || f.kind === 'piste' && (ele(f.c[0]) || 0) > (ele(o.c[0]) || 0)) m.set(id, f); }
    return [...m.values()];
  };
  const all = uniq(), fill = () => {
    for (const b of chips.children) b.setAttribute('aria-pressed', b.dataset.v === kind);
    const n = C.norm(q.value), d = f => me && me.z != null ? C.dist(me.p, f.c[0]) : 0;
    const hit = all.filter(f => (!kind || f.kind === kind) && (!n || C.norm(C.title(f)).includes(n) || C.norm(f.name).includes(n))).sort((a, b) => score(a, n) - score(b, n) || d(a) - d(b) || C.title(a).localeCompare(C.title(b), 'nl', { numeric: true }));
    list.replaceChildren(...(hit.length ? hit.slice(0, 60).map(f => row(disc(f), C.title(f), sub(f, d(f)), () => asHome ? setHome(f.c[0], C.title(f)) : go(f))) : [h('p', { class: 'note' }, F.length ? 'Niets gevonden. Probeer een andere naam of tik een plek op de kaart aan.' : 'De pistes zijn nog niet geladen.')]));
  };
  show(head(asHome ? 'Waar slaap je?' : 'Waar wil je heen?', asHome ? 'Kies een dorp of lift. Of sluit dit en tik je huis op de kaart aan.' : null, () => { view = null; R ? plan() : home(); }), q, chips, list); fill();
}
const score = (f, n) => !n ? 0 : (C.norm(C.title(f)) === n || f.refs.some(x => C.norm(x) === n) ? 0 : C.norm(C.title(f)).startsWith(n) ? 1 : 2) + (f.kind === 'lift' ? 0 : .5);
const sub = (f, d) => { const a = []; if (f.kind === 'piste') a.push(lvl(f) + ', ' + (f.refs.length && f.name && f.name !== f.refs[0] ? f.name + ', ' : '')); if (f.kind === 'piste' || f.kind === 'lift') a.push(word(f)); else a.push(f.kind === 'eten' ? 'Eten en drinken' : 'Dorp'); if (d) a.push(', ' + km(d)); return a; };
function setHome(p, n) { set.home = { p, name: n }; alertSeen = {}; keep(); drawRoute(); view = null; home(); say('Thuis is nu ' + n + '.'); }

function info(f) {
  if (R && R.nav) return; tab = 'route'; view = 'info'; fold(false);
  const z = [ele(f.c[0]), ele(f.c[f.c.length - 1])].map(x => x == null ? null : Math.round(x)), line = f.c.length > 1;
  const facts = line ? [km(C.length(f.c)), z[0] != null && z[0] + ' → ' + z[1] + ' m'].filter(Boolean).join(', ') : z[0] != null ? z[0] + ' m hoogte' : '';
  const st = f.kind === 'piste' ? C.steep(f.c, ele) : null, m = C.length(f.c);
  show(h('div', { class: 'head keep' }, f.kind !== 'punt' && disc(f), h('div', null, h('h1', null, C.title(f)), h('small', null, f.kind === 'punt' ? facts : sub(f), f.kind === 'punt' ? '' : facts && ' · ' + facts)), btn('x', 'x', '', () => { view = null; R ? plan() : home(); }, { 'aria-label': 'Sluiten' })),
    btn('big', 'route', f.kind === 'lift' ? 'Route naar deze lift' : f.kind === 'piste' ? 'Route naar het begin' : 'Route hierheen', () => go(f)),
    st && h('div', { class: 'nums', style: 'grid-template-columns:1fr 1fr' }, h('div', null, h('b', null, st.avg + '%'), h('small', null, 'gemiddeld steil')), h('div', null, h('b', null, st.max + '%'), h('small', null, 'steilste stuk, ongeveer'))),
    st && profile({ line: f.c, m, steps: [{ mode: 'ski', f, s: 0, e: m }] }, true),
    line && btn('alt', 'fly', 'Vlieg erover in 3D', () => flyOver(f.c), { style: 'width:100%;margin-top:10px' }),
    !line && h('div', { class: 'cols' }, btn('alt', 'share', 'Deel als trefpunt', () => share(f.c[0], f.name === 'Punt op de kaart' ? 'Trefpunt' : f.name)), btn('alt', 'home', 'Dit is thuis', () => setHome(f.c[0], f.kind === 'punt' ? 'je eigen plek' : f.name))));
}
function calc(f, skip) { // skip: true = alle kleuren, 'rust' of 'mist' = de rustigste weg
  const n = skip ? C.build(F, { calm: skip === true ? '' : skip, closed: x => stat(x) === 'closed', unsure: x => fresh() && !stat(x), pace: skip === true ? set.pace : 'rustig', ele }) : network();
  const rising = trend.length > 4 && trend[trend.length - 1] - trend[0] > 15, near = rising && !demo ? F.find(x => x.kind === 'lift' && C.nearestOn(me.p, x.c).d < 30) : null;
  return C.route(n, me.p, f.kind === 'lift' || f.kind === 'piste' ? { feature: f } : { point: f.c[0] }, { onLift: near });
}
setInterval(() => { if (me && !demo && me.z != null) { trend.push(me.z); if (trend.length > 6) trend.shift(); } }, 6000);
function go(f, any) {
  tab = 'route'; view = null; stopPlay();
  if (!me) { R = null; view = 'loc'; return show(head(C.title(f), 'Vanaf waar vertrek je?', home), h('div', { class: 'cols' }, btn('alt', 'gps', 'Mijn locatie', () => gpsOn(() => go(f, any))), btn('alt', 'play', 'Testpositie', () => { test(); go(f, any); }))); }
  const r = calc(f, any);
  if (r.why) {
    R = null; draw(); view = 'geen'; const alt = !any && set.skip.length ? calc(f, true) : { why: 1 };
    if (!alt.why) { const need = [...new Set([...alt.grades].filter(g => set.skip.includes(g)).map(g => LVL[g]))].join(' en ');
      return show(head('Niet zonder ' + need, 'Naar ' + C.title(f) + ' kom je alleen via een piste die je hebt uitgezet.', home), btn('big', 'route', 'Toon de route toch', () => go(f, true))); }
    return show(head(C.title(f), null, home), h('p', { class: 'note' }, r.why === 'ver' ? 'Je bent te ver van een piste of lift voor een route.' : r.why === 'doel' ? 'Deze plek ligt te ver van een piste of lift.' : 'Geen verbinding gevonden met de liften die nu open zijn. Kijk op de borden of vraag het liftpersoneel.'));
  }
  R = { goal: f, r, any, nav: false, at: null, said: {} }; draw(); plan(); fit(r.line);
}
/* ---------- het is even spannend ---------- */
const calmMode = x => x === 'rust' || x === 'mist';
const metres = m => m < 1000 ? Math.max(10, Math.round(m / 50) * 50) + ' m' : km(m);
function calmText(r) { // eerlijk zeggen wat je tegenkomt
  const M = r.mix || {}, hard = [['intermediate', 'rood'], ['advanced', 'zwart'], ['geel', 'gele route'], ['', 'onbekend niveau']].filter(([k]) => M[k] > 20).map(([k, t]) => metres(M[k]) + ' ' + t), blue = (M.easy || 0) + (M.novice || 0) > 20;
  const st = r.steps.filter(s => s.mode === 'ski' && s.m > 60).map(s => C.steep(s.line, ele)).filter(Boolean).map(s => s.max), down = r.steps.filter(s => s.mode === 'lift' && s.down > 60).map(s => C.title(s.f));
  return { easy: !hard.length, t: (down.length ? 'Naar beneden met ' + down.join(' en ') + '. ' : '') + (hard.length ? 'Let op: ' + hard.join(' en ') + (blue ? ', verder blauw' : '') : blue ? 'Alleen blauw' : 'Je hoeft bijna niet te skiën') + (Math.max(0, ...st) > 32 ? ', met een kort steiler stuk' : '') + (r.walk > 150 ? ', ' + metres(r.walk) + ' lopen' : '') + '.', down };
}
let fog = null;
function calmTab() {
  if (R) { stopPlay(); stopFly(); if (R.nav) { R = null; save('ak10route', null); $('nav').hidden = true; } else R = null; draw(); }
  tab = 'route'; view = 'rust'; fold(false); const close = () => { fog = null; view = null; home(); }, top = head('Rustig aan', 'Even stoppen mag. Ga aan de rand van de piste staan, waar anderen je van boven zien.', close);
  if (!me || me.z == null) return show(top, h('p', { class: 'note' }, me ? 'Je bent nog buiten het skigebied. Op de piste zoekt deze knop de rustigste weg naar beneden.' : 'Zet je locatie aan, dan zoek ik de rustigste weg naar beneden.'), h('div', { class: 'cols' }, !me && btn('alt', 'gps', 'Locatie aan', () => gpsOn(() => { if (view === 'rust') calmTab(); })), btn('alt', 'play', 'Oefenen', () => { test(); calmTab(); })));
  const here = nearPlace(); if (fog == null) fog = !!here && skyOf(here).k === 'grijs'; const mode = fog ? 'mist' : 'rust';
  const net2 = C.build(F, { calm: mode, closed: x => stat(x) === 'closed', unsure: x => fresh() && !stat(x), pace: 'rustig', ele }), last = lastAt(), try1 = (f, icon2, label, note) => { const r = C.route(net2, me.p, { point: f.c[0] }); return r.why ? null : { f, r, icon2, label, note, x: calmText(r), late: last && C.deadline(r, last) != null && C.deadline(r, last) < Date.now() }; };
  const by = (a, b) => a.late - b.late || a.r.cost - b.r.cost, towns = villages().filter(f => /^(Riederalp|Bettmeralp|Fiescheralp)$/.test(f.name)).map(f => try1(f, 'home', 'Naar ' + f.name)).filter(Boolean).sort(by);
  const eat = F.filter(f => f.kind === 'eten' && (ele(f.c[0]) || 0) > 1800).sort((a, b) => C.dist(me.p, a.c[0]) - C.dist(me.p, b.c[0])).slice(0, 8).map(f => try1(f, 'eat', 'Even opwarmen: ' + f.name, 'Openingstijd niet bekend.')).filter(Boolean).sort(by)[0];
  const thuis = set.home && try1(homeSpot(), 'home', 'Naar huis: ' + set.home.name), list = [towns[0], eat, thuis, ...towns.slice(1)].filter((x, i, a) => x && a.findIndex(y => y && C.dist(y.f.c[0], x.f.c[0]) < 80) === i);
  const start2 = x => { view = null; const weinig = fog; fog = null; R = { goal: x.f, r: x.r, any: mode, nav: false, at: null, said: {} }; if (weinig && !set.voice) { set.voice = true; keep(); speak('De stem staat aan. Volg de pistepalen en ga rustig.', true); } draw(); plan(); fit(x.r.line); };
  show(top, btn('alt', 'fog', fog ? 'Ik zie weinig: ja' : 'Ik zie weinig: nee', () => { fog = !fog; calmTab(); }, { 'aria-pressed': String(fog), style: 'width:100%' }),
    fog && h('div', { class: 'note w' }, h('b', null, 'Ga niet verder als je de volgende pistepaal niet ziet. '), 'Blijf bij de rand en bij elkaar, en ski van paal naar paal. De gps kan er tientallen meters naast zitten.'),
    ...(list.length ? list.map((x, i) => h('button', { class: 'row rust' + (i ? '' : ' best'), type: 'button', onclick: () => start2(x) }, h('span', { class: 'disc ' + (x.icon2 === 'eat' ? 'eten' : 'thuis') }, ico(x.icon2)), h('div', null, !i && h('small', { class: 'tip' }, x.x.easy ? 'De rustigste keuze' : 'De rustigste keuze die er nu is'), h('b', null, x.label), h('small', null, mins(x.r.sec) + '. ' + x.x.t + (x.note ? ' ' + x.note : '')), x.late && h('small', { class: 'bad' }, 'De lift onderweg haal je waarschijnlijk niet meer.')))) : [h('p', { class: 'note w' }, 'Ik vind geen route met de liften en pistes die nu open zijn. Vraag het liftpersoneel of iemand van de pistewacht.')]),
    list.some(x => x.x.down.length) && h('small', null, 'Met de lift naar beneden? Vraag het liftpersoneel of je mee mag.'),
    h('div', { class: 'note' }, h('b', null, 'Durf je echt niet verder? '), 'Blijf waar je bent en vraag hulp aan een skileraar, de pistewacht of iemand die langskomt. Gewond, of kun je niet meer weg: bel.', btn('alt', 'sos', 'Naar SOS', () => open('sos'), { style: 'width:100%;margin-top:8px' })));
}
function profile(r, plain) {
  const w = 340, H = 60, pts = []; let run = 0; const L2 = r.line;
  for (let i = 0; i < L2.length; i++) { if (i) run += C.dist(L2[i - 1], L2[i]); const z = ele(L2[i]); if (z != null) pts.push([run, z]); }
  if (pts.length < 2) return null; const zs = pts.map(p => p[1]), lo = Math.min(...zs), hi = Math.max(...zs), X = m => m / (r.m || 1) * w, Y = z => 18 + H - (z - lo) / Math.max(60, hi - lo) * H;
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', '0 0 340 98'); e.setAttribute('class', 'prof'); e.setAttribute('preserveAspectRatio', 'none'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'Hoogteprofiel van ' + Math.round(zs[0]) + ' naar ' + Math.round(zs[zs.length - 1]) + ' meter');
  e.innerHTML = r.steps.map(s => { const p = pts.filter(q => q[0] >= s.s - .5 && q[0] <= s.e + .5); if (p.length < 2) return ''; const c = s.mode === 'ski' ? 'var(--' + (s.f.grade || 'none') + ')' : 'var(--none)', d = p.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join(' ');
    return '<polygon points="' + X(p[0][0]).toFixed(1) + ',88 ' + d + ' ' + X(p[p.length - 1][0]).toFixed(1) + ',88" fill="' + c + '" opacity=".22"/><polyline points="' + d + '" fill="none" stroke="' + c + '" stroke-width="3.500" vector-effect="non-scaling-stroke"' + (s.mode === 'lift' ? ' stroke-dasharray="5 5"' : '') + '/>'; }).join('') + (plain ? '' : '<line id="mk" x1="0" x2="0" y1="8" y2="88" stroke="var(--go)" stroke-width="4" vector-effect="non-scaling-stroke"/>');
  return h('div', null, e, h('small', { style: 'display:flex;justify-content:space-between' }, h('span', null, Math.round(zs[0]) + ' m'), h('span', null, Math.round(zs[zs.length - 1]) + ' m')));
}
function plan() {
  const { r, goal } = R; tab = 'route'; view = null;
  const down = r.steps.reduce((a, s) => a + (s.mode === 'lift' ? 0 : s.down), 0), unk = new Set(r.steps.filter(s => s.f && !stat(s.f)).map(s => s.f)).size, shut = r.steps.filter(s => s.f && stat(s.f) === 'closed');
  const over = r.steps.length && r.walk > 150, lv = calmMode(R.any) ? [] : [...r.grades].filter(g => set.skip.includes(g)).map(g => LVL[g]);
  const slider = demo && h('input', { type: 'range', id: 'sim', min: 0, max: Math.round(r.m), value: R.at || 0, 'aria-label': 'Testpositie verschuiven', oninput: e => { stopPlay(); if (!R.nav) begin(); R.at = +e.target.value; setMe(along(r.line, R.at)); } });
  show(head(R.title || 'Naar ' + C.title(goal), [h('b', null, mins(r.sec)), ', ' + km(r.m) + (down > 20 ? ', ' + Math.round(down / 10) * 10 + ' m dalen' : ''), demo ? ', testpositie' : ''], quit), profile(r),
    !R.nav && btn('big keep', 'play', demo ? 'Speel de rit af' : 'Start', () => { begin(); if (demo) { play(); plan(); } }),
    R.nav && h('div', { class: 'cols keep' }, btn('alt', set.voice ? 'sound' : 'mute', set.voice ? 'Stem aan' : 'Stem uit', () => { set.voice = !set.voice; keep(); if (set.voice) speak('Stem staat aan.', true); plan(); }, { 'aria-pressed': String(set.voice) }), demo && btn('alt', timer ? 'stop' : 'play', timer ? 'Pauze' : 'Speel af', () => { timer ? stopPlay() : play(); plan(); }), btn('alt', 'x', 'Stop', quit)),
    R.nav && !calmMode(R.any) && btn('alt eng' + (demo ? '' : ' keep'), 'hart', 'Ik vind het spannend', () => calmTab()),
    !R.nav && h('div', { class: 'cols' }, btn('alt', 'fly', 'Vlieg erover in 3D', () => flyOver(r.line)), R.stops && btn('alt', 'loop', 'Ander rondje', () => makeLoop(true))),
    slider, lv.length ? h('div', { class: 'note w' }, 'Let op: deze route gaat over ' + lv.join(' en ') + ', die je hebt uitgezet.') : null, shut.length ? h('div', { class: 'note w' }, name(shut[0]) + ' is gesloten gemeld.') : null,
    calmMode(R.any) && h('div', { class: 'note' }, h('b', null, 'Rustigste weg. '), calmText(r).t + ' Borden en pistepalen gaan altijd voor.'),
    over && h('div', { class: 'note' }, 'Hierin zit ongeveer ' + km(r.walk) + ' lopen, gemeten in een rechte lijn.'),
    h('div', { style: 'margin-top:8px' }, r.steps.map(s => row(disc(s.f, s.mode), name(s), [s.mode === 'ski' ? lvl(s.f) + ', ' : '', km(s.m) + ', ' + mins(s.sec), s.f ? ', ' : '', s.f && word(s.f)], () => fit(s.line)))),
    h('small', { style: 'margin-top:8px' }, 'Tijden zijn een schatting' + (unk ? ' en de status is van ' + unk + (unk > 1 ? ' onderdelen' : ' onderdeel') + ' onbekend' : '') + '. Borden en pistewacht gaan altijd voor.'));
  mark();
}
function mark() { const m = document.getElementById('mk'); if (m && R) { const x = Math.min(1, (R.at || 0) / (R.r.m || 1)) * 340; m.setAttribute('x1', x); m.setAttribute('x2', x); } const s = $('sim'); if (s && document.activeElement !== s) s.value = R.at || 0; }
function begin() { stopFly(); R.nav = true; R.at = 0; R.said = {}; offSince = 0; keepRoute(); follow = true; if (!demo) gpsOn(); plan(); fold(true); step(); if (me) center(me.p, 15); }
const keepRoute = () => save('ak10route', { goal: R.goal, any: R.any, title: R.title, stops: R.stops && R.stops.map(f => f.id), demo, t: Date.now() });
function quit() { stopPlay(); stopFly(); R = null; save('ak10route', null); $('nav').hidden = true; draw(); fold(false); home(); }
function step() {
  if (!R || !R.nav || !me) return; const g = C.progress(R.r, me.p, R.at), s = R.r.steps[g.i], nx = R.r.steps[g.i + 1], n = $('nav');
  const goalD = C.dist(me.p, R.goal.c[0]), off = g.d > Math.max(60, me.acc * 1.5) && s.mode !== 'lift';
  if (g.leftM < 25 && !off || goalD < 30 && g.leftM < 80) { speak('Je bent er.'); const t = R.title ? 'Je rondje zit erop.' : 'Je bent er: ' + C.title(R.goal) + '.'; quit(); return say(t); }
  n.hidden = false; n.className = off ? 'off' : '';
  if (off) {
    offSince = offSince || Date.now(); n.replaceChildren(ico('sos'), h('div', null, h('b', null, 'Je bent van de route'), h('small', null, 'Nieuwe route wordt gezocht')), h('span', { class: 'd' }, km(g.d)));
    if (Date.now() - offSince > 8000 && me.acc < 50 || demo) { offSince = Date.now(); const r = R.stops ? C.via(network(), me.p, R.stops, { point: R.goal.c[0] }) : calc(R.goal, R.any); if (!r.why) { R.r = r; R.at = 0; R.lift = null; R.said = {}; offSince = 0; draw(); plan(); speak('Nieuwe route.'); step(); } }
    return;
  }
  offSince = 0; R.at = g.at; mark(); gone();
  if (R.stops && s.mode === 'lift' && R.stops.includes(s.f) && R.lift !== g.i) { R.lift = g.i; R.stops = R.stops.slice(R.stops.indexOf(s.f) + 1); keepRoute(); }
  const act = x => x.mode === 'lift' ? 'Neem ' + C.title(x.f) : x.mode === 'walk' ? 'Stukje lopen' : C.title(x.f);
  const eta = 'Aankomst ' + clock(Date.now() + g.left * 1000) + ', nog ' + mins(g.left);
  const nowT = (s.mode === 'lift' ? 'In ' + C.title(s.f) : s.mode === 'walk' ? 'Lopen' : 'Op ' + C.title(s.f).replace(/^P/, 'p')) + '. ';
  const tgt = nx || { mode: 'x' };
  n.replaceChildren(nx ? disc(nx.f, nx.mode) : ico('flag'), h('div', null, h('b', null, nx ? act(nx) : 'Bestemming'), h('small', null, nowT + eta), nx && nx.f && stat(nx.f) === 'closed' && h('small', null, 'Let op: gesloten gemeld')), h('span', { class: 'd' }, km(g.toNext)));
  if (s.mode !== 'lift' || g.toNext < 150) for (const lim of [60, 250]) if (g.toNext < lim) {
    const k = g.i + ':' + lim; if (!R.said[k]) { R.said[k] = R.said[g.i + ':250'] = 1; const what = nx ? (nx.mode === 'ski' ? act(nx) + (nx.f.grade ? ', ' + LVL[nx.f.grade] : '') : act(nx)) : 'je bestemming'; speak(lim === 60 ? 'Nu ' + what : 'Over ' + Math.round(g.toNext / 50) * 50 + ' meter, ' + what); }
    break;
  }
}
function speak(t, force) { if (!set.voice && !force || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'nl-NL'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); }
const along = C.at;
let timer = null;
function play() { stopPlay(); let m = R.at || 0; const v = Math.max(8, R.r.m / 400); timer = setInterval(() => { if (!R) return stopPlay(); m += v; follow = true; setMe(along(R.r.line, m)); }, 100); }
function stopPlay() { clearInterval(timer); timer = null; }

/* ---------- rondje ---------- */
const lp = { h: 2, home: false };
function loopTab() {
  tab = 'route'; view = 'rondje'; fold(false);
  show(head('Maak een rondje', 'Zoveel mogelijk verschillende pistes, en op tijd terug.', () => { view = null; home(); }),
    h('small', null, 'Hoe lang wil je skiën?'), h('div', { class: 'chips' }, [1, 2, 3, 4].map(n => btn('', null, n + ' uur', () => { lp.h = n; loopTab(); }, { 'aria-pressed': String(lp.h === n) }))),
    set.home && h('div', { class: 'chips' }, [[false, 'Terug naar hier'], [true, 'Eindig thuis']].map(([v, t]) => btn('', null, t, () => { lp.home = v; loopTab(); }, { 'aria-pressed': String(lp.home === v) }))),
    h('small', null, 'Welke pistes?'), levels(() => {}),
    me && me.z != null ? btn('big', 'loop', 'Maak rondje', () => makeLoop()) : h('div', { class: 'note' }, 'Vanaf waar vertrek je?', h('div', { class: 'cols' }, btn('alt', 'gps', 'Mijn locatie', () => gpsOn(loopTab)), btn('alt', 'play', 'Testpositie', () => { test(); loopTab(); }))));
}
function makeLoop(other) {
  stopPlay(); stopFly(); const end = lp.home && set.home ? set.home.p : me.p, t = lastAt(), max = t && !demo ? (t - 6e5 - Date.now()) / 1000 : Infinity;
  const r = C.tour(network(), me.p, Math.min(lp.h * 3600, max > 0 ? max : Infinity), { point: end }, other ? Math.random : undefined);
  if (r.why) { R = null; draw(); return say(r.why === 'kort' ? 'In deze tijd past geen rondje. Kies langer of zet meer kleuren aan.' : r.why === 'ver' ? 'Je bent te ver van een piste of lift.' : 'Geen rondje gevonden met deze kleuren en de open liften.'); }
  view = null; R = { goal: spot(end, lp.home ? 'thuis' : 'je startpunt'), r, title: 'Rondje', stops: r.stops, nav: false, at: null, said: {} }; draw(); plan(); fit(r.line);
}

/* ---------- 3D ---------- */
const ALL = [[46.386, 8.022], [46.426, 8.095], [46.424, 8.122], [46.405, 8.12], [46.385, 8.03]];
const pad3 = () => innerWidth >= 760 ? { top: 60, bottom: 40, left: 440, right: 90 } : { top: $('top').offsetHeight + 40, bottom: innerHeight - $('sheet').getBoundingClientRect().top + 24, left: 22, right: 40 };
function data3() {
  if (!V) return;
  V.data({ rustig: !!(R && R.r), extra: R && R.r ? routePins().map(({ x, p }) => ({ p, i: x.mode === 'lift' ? 'l|' + C.title(x.f) : 'p|' + x.f.grade + '|' + (x.f.refs.join('/') || '•') })) : null,
    pistes: F.filter(f => f.kind === 'piste').map(f => ({ id: f.id, c: f.c, w: f.refs.length || f.name ? 1 : .65, geel: f.geel, grade: f.grade, refs: f.refs, dicht: stat(f) === 'closed' })), lifts: F.filter(f => f.kind === 'lift').map(f => ({ id: f.id, c: f.c, st: stat(f), t: liftIcon(f) })), eten: F.filter(f => f.kind === 'eten' && ele(f.c[0]) > 1750).map(f => ({ id: f.id, p: f.c[0] })),
    names: [...villages().map(f => ({ k: 'd', t: f.name, z: skyAt(f.name), p: f.c[0] })), ...F.filter(f => STATION[f.name]).map(f => ({ k: 'S', t: STATION[f.name], z: skyAt(STATION[f.name]), p: peakOf(f), id: f.id })), ...tops.map(([t, z, a, b]) => ({ k: 't', t, z, p: [a, b] })), { k: 'g', t: 'Grosser Aletschgletscher', p: [46.437, 8.068] }] });
}
let opening = null;
function open3() {
  if (V) return Promise.resolve(V); if (opening) return opening;
  $('map3').hidden = false; $('d3').classList.add('wait'); document.body.classList.add('in3');
  return opening = window.Drie.open($('map3'), {
    box: SHADE, winter: BASE.winter[1], foto: BASE.foto[1], steil: W('ch.swisstopo.hangneigung-ueber_30') + 'png', flag: svg('flag'), icons: ICON, land: LAND, ele, far: p => far(p),
    onPick: id => { const f = F.find(x => x.id === id); if (f) info(f); }, onDrag: () => { follow = false; $('gps').classList.remove('on'); }, onFly: flying,
    onTap: p => { if (!(R && R.nav)) info(spot(p)); }, onTurn: b => { b = Math.abs(((b + 540) % 360) - 180) < 2 ? 0 : b; $('noord').hidden = !b; $('noord').firstChild.style.transform = 'rotate(' + -b + 'deg)'; },
  }).then(v => { V = v; $('map3').append(h('small', { class: 'bron' }, '© OpenStreetMap, swisstopo, Mapzen')); if (set.plat) V.flat(true, true); $('d3').setAttribute('aria-pressed', !set.plat); V.base(set.base3); V.steep(set.steep); data3(); drawRoute(); drawMe(); if (trackL) V.track(legs()); if (shadeUrl) V.shade(shadeUrl); const c = map.getCenter(); R && R.r ? fit(R.r.line) : map.getZoom() >= 15 && ele([c.lat, c.lng]) != null ? V.look([c.lat, c.lng], 14.5) : fitAll(); return v; })
    .catch(e => { close3(); if (!set.plat) say(e.message === 'relief' || e.message === 'script' ? 'De 3D-kaart kon niet laden. Open hem één keer met bereik.' : 'Je telefoon kan de 3D-kaart nu niet tonen.'); throw e; })
    .finally(() => { opening = null; $('d3').classList.remove('wait'); });
}
function close3() { if (V) V.remove(); V = null; flying(null); $('map3').hidden = true; $('map3').replaceChildren(); $('noord').hidden = true; $('d3').setAttribute('aria-pressed', false); document.body.classList.remove('in3'); map.invalidateSize(); if (view === 'lagen') layersTab(); }
function plat(v) { // wisselen tussen plat en 3D op dezelfde kaart
  set.plat = v; keep(); if (!V) return; V.flat(v); $('d3').setAttribute('aria-pressed', !v); if (view === 'lagen') layersTab();
}
$('noord').innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 2l4.500 10h-9z" fill="#e5372c"/><path d="M12 22l4.500-10h-9z" fill="#9aa4af"/></svg>'; $('noord').onclick = () => V && V.north();
$('d3').onclick = () => { if (V) return plat(!set.plat); set.plat = false; keep(); open3().then(() => { if (!R && !view) fold(true); }).catch(() => {}); };
let air = null;
function flyOver(l) { stopPlay(); (set.plat && !V && (set.plat = false), open3()).then(v => { if (set.plat) plat(false); air = l; fold(true); v.fly(l); }).catch(() => {}); }
function stopFly() { if (V) V.stop(); }
let airT = 0;
function flying(m, end) { // kop tijdens de vlucht: waar vliegen we nu?
  if (R && R.nav) return; const n = $('nav'); if (m == null) { n.hidden = true; n.replaceChildren(); air = null; airT = 0; if (R && R.r) { R.at = 0; mark(); if (end) { fold(false); fit(R.r.line); } } return; }
  if (Date.now() - airT < 150 || !air) return; airT = Date.now(); const p = C.at(air, m), s = R && R.r && R.r.line === air ? R.r.steps.find(x => m < x.e) : null, f = s ? s.f : F.filter(x => x.kind === 'piste' || x.kind === 'lift').map(x => [x, C.nearestOn(p, x.c).d]).sort((a, b) => a[1] - b[1])[0][0];
  if (s) { R.at = m; mark(); } n.className = ''; n.hidden = false;
  // de stopknop blijft staan, anders gaat een tik verloren
  let stopB = n.querySelector('.x'); if (!stopB) { stopB = btn('x', 'stop', '', stopFly, { 'aria-label': 'Stop de vlucht', style: 'background:#fff3' }); n.replaceChildren(h('span'), h('span'), stopB); }
  n.children[0].replaceWith(disc(f, s && s.mode)); n.children[1].replaceWith(h('div', null, h('b', null, s ? name(s) : C.title(f)), h('small', null, Math.round(ele(p) || 0) + ' m hoogte')));
}

/* ---------- zon en schaduw ---------- */
const SHADE = [46.345, 7.975, 46.455, 8.175]; let shadeL = null, shadeUrl = null, sunT = null;
const midnight = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return +d; };
function sunMap(t) {
  const w = 150, H = 120, c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d'), im = g.createImageData(w, H), s = C.sun(t, MID);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const p = [SHADE[2] - (y + .5) / H * (SHADE[2] - SHADE[0]), SHADE[1] + (x + .5) / w * (SHADE[3] - SHADE[1])], i = (y * w + x) * 4; im.data[i] = 22; im.data[i + 1] = 34; im.data[i + 2] = 84; im.data[i + 3] = C.sunny(p, s, ele, far) ? 0 : 125; }
  g.putImageData(im, 0, 0); shadeUrl = c.toDataURL(); const b = [[SHADE[0], SHADE[1]], [SHADE[2], SHADE[3]]];
  if (shadeL) shadeL.setUrl(shadeUrl); else shadeL = L.imageOverlay(shadeUrl, b, { interactive: false, pane: 'shade' }).addTo(map); if (V) V.shade(shadeUrl);
}
map.createPane('shade').style.zIndex = 250;
function sunOff() { if (shadeL) shadeL.remove(); shadeL = null; shadeUrl = null; if (V) V.shade(null); }
const lit = (f, t) => { const s = C.sun(t, MID), n = f.c.length > 1 ? 7 : 1, m = C.length(f.c); let k = 0; for (let i = 0; i < n; i++) k += C.sunny(n > 1 ? C.at(f.c, m * (i + .5) / n) : f.c[0], s, ele, far); return k / n; };
function until(f, t) { for (let x = t; x < t + 432e5; x += 6e5) if (lit(f, x) < .5) return x; return null; }
/* ---------- zon of grijs, nu ---------- */
const CAM = 'https://www.feratel.com/en/webcams/switzerland/';
const PLACES = [['Riederalp', 46.380, 8.027, CAM + 'vallais/riederalp-moosfluh-bergstation-4182', 'Moosfluh'], ['Bettmeralp', 46.396, 8.055, CAM + 'vallais/bettmeralp-wurzenbord-4120', 'Wurzenbord'], ['Bettmerhorn', 46.408, 8.078, 'https://www.aletscharena.ch/hier-jetzt/live/webcams', 'alle camera’s'], ['Fiescheralp', 46.411, 8.103, CAM + 'vallais/fiescheralp-fiesch-4181', 'Fiescheralp'], ['Eggishorn', 46.4265, 8.0927, CAM + 'fiesch-aletsch-arena.html', 'Eggishorn']];
const SKY = { zon: ['Waarschijnlijk zonnig', 'sun', '#f5b700'], half: ['Wisselend of onduidelijk', 'cloud', '#8a96a3'], grijs: ['Waarschijnlijk bewolkt of mist', 'fog', '#5c6875'], laag: ['Zon te laag om te meten', 'cloud', '#8a96a3'], '': ['Nu niet bekend', 'cloud', '#8a96a3'] };
let air2 = load('ak10sky'), skyBusy = 0;
function skyOf(n) { // meetstation gaat voor satelliet
  const i = PLACES.findIndex(x => x[0] === n), d = air2 && air2.d && air2.d[i]; if (i < 0) return { k: '' }; const s = d ? C.sky(...d) : { k: '' };
  const e = n === 'Eggishorn' && air2 && air2.e && Date.now() - air2.e.at < 54e5 && C.sun(air2.e.at, MID).alt > 6 ? air2.e : null;
  return e && e.sun != null ? { ...s, at: e.at, e, k: e.sun >= 7 ? 'zon' : e.sun <= 2 ? 'grijs' : 'half' } : s;
}
const skyAt = n => skyOf(n).k;
async function skyNow(force) {
  if (!force && Date.now() - skyBusy < 6e5) return; skyBusy = Date.now(); const old = air2 || {};
  const [d, e] = await Promise.all([
    json('https://satellite-api.open-meteo.com/v1/archive?latitude=' + PLACES.map(x => x[1]) + '&longitude=' + PLACES.map(x => x[2]) + '&hourly=shortwave_radiation_instant,terrestrial_radiation_instant&models=satellite_radiation_seamless&temporal_resolution=native&past_days=0&forecast_days=1&timezone=Europe%2FZurich&timeformat=unixtime').then(a => a.length === PLACES.length ? a.map(({ hourly: q }) => { let i = q.time.length - 1; while (i > 0 && q.shortwave_radiation_instant[i] == null) i--; const s = Math.max(0, i - 7); return [q.time, q.shortwave_radiation_instant, q.terrestrial_radiation_instant].map(x => x.slice(s, i + 1)); }) : null).catch(() => null),
    fetch('https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/egh/ogd-smn_egh_t_now.csv', { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => t ? C.station(t) : null).catch(() => null)]);
  if (!d || !e) skyBusy = Date.now() - 51e4; if (d || e) { air2 = { d: d || old.d, e: e || old.e }; save('ak10sky', air2); }
  data3(); if (view === 'zon') { const x = $('nu'); if (x) x.replaceWith(skyList()); if ($('waarom')) $('waarom').textContent = skyWhy(); } else if (tab === 'route' && !view && !R) home();
}
const nearPlace = () => { if (!me || me.z == null) return null; const a = PLACES.map(x => [x[0], C.dist(me.p, [x[1], x[2]])]).sort((a, b) => a[1] - b[1])[0]; return a[1] < 2500 ? a[0] : null; };
function skyWhy() { // korte uitleg bij de bordjes, ook als er niets te zien is
  const k = PLACES.map(x => skyOf(x[0]).k); if (k.some(x => ['zon', 'half', 'grijs'].includes(x))) return 'Zonnetje of wolkje op de kaart: de stand van nu. De schuif toont alleen bergschaduw.';
  let t = Date.now(); if (C.sun(t, MID).alt > 11) return 'Nu geen actuele stand. Controleer je internet; de app probeert het vanzelf opnieuw.';
  while (C.sun(t, MID).alt < 9) t += 6e5; t += 15e5; const d = new Date(t).getDate() !== new Date().getDate();
  return 'De zon staat nu te laag om te meten. Zonnetjes en wolkjes komen ' + (d ? 'morgen' : 'vandaag') + ' vanaf ongeveer ' + clock(Math.ceil(t / 6e5) * 6e5) + ' op de kaart.';
}
function skyLine() { // één regel op het startscherm; opvallend als het verderop zonniger is
  const a = PLACES.map(x => [x[0], skyOf(x[0])]).filter(x => ['zon', 'half', 'grijs'].includes(x[1].k)); if (!a.length) return null;
  const by = k => a.filter(x => x[1].k === k).map(x => x[0]), here = nearPlace(), z = by('zon'), g = by('grijs'), tip = here && g.includes(here) && z.length;
  return h('button', { class: 'live' + (tip ? ' z keep' : ''), type: 'button', onclick: sunTab }, h('b', null, tip ? 'Hier grijs, maar waarschijnlijk zon bij ' + z.join(' en ') : z.length ? 'Nu zon: ' + z.join(', ') : g.length === a.length ? 'Overal bewolkt of mist' : 'Nergens duidelijk zonnig'), h('small', null, (g.length && !tip && g.length < a.length ? 'Grijs: ' + g.join(', ') + '. ' : '') + 'Stand van ' + clock(Math.min(...a.map(x => x[1].at))) + '. Tik voor de livecamera’s.'));
}
function skyList() {
  const s = C.sun(Date.now(), MID), e = skyOf('Eggishorn').e;
  return h('div', { id: 'nu' }, ...PLACES.map(([n, la, lo, url, cam]) => { const x = skyOf(n), [t, i, c] = SKY[x.k], dark = x.k === 'zon' && !C.sunny([la, lo], s, ele, far);
    return h('div', { class: 'row' }, h('span', { class: 'disc', style: 'background:' + c + ';color:' + (x.k === 'zon' ? '#14181d' : '#fff') }, ico(i)), h('div', { style: 'flex:1' }, h('b', null, n), h('small', null, x.e ? x.e.sun + ' van de laatste 10 minuten zon gemeten' + (x.e.t != null ? ', ' + Math.round(x.e.t) + '°' : '') + (x.e.gust != null ? ', windstoten ' + Math.round(x.e.gust) + ' km/u' : '') : (dark ? 'Waarschijnlijk helder, wel in de bergschaduw' : t) + (x.trend > 0 ? ', klaart op' : x.trend < 0 ? ', trekt dicht' : '')), x.at && x.k ? h('small', null, 'Stand van ' + clock(x.at)) : null), h('a', { class: 'alt cam', href: url, target: '_blank', rel: 'noopener', 'aria-label': 'Livecamera bij ' + n + ' (' + cam + ')' }, 'Camera')); }),
    h('p', { class: 'note' }, 'Dit is een schatting met de satelliet, tot een half uur oud. Mist kan heel plaatselijk zijn en snel veranderen. Kijk bij twijfel op de camera.' + (e ? ' Eggishorn is echt gemeten.' : '')), h('small', null, 'Bron: Open-Meteo (EUMETSAT) en MeteoSchweiz.'));
}
function sunTab() {
  tab = 'route'; view = 'zon'; fold(false); const d0 = midnight(), now = (Date.now() - d0) / 6e4; if (sunT == null) sunT = now > 480 && now < 1020 ? Math.round(now / 10) * 10 : 720;
  const out = h('div'), lab = h('b', { style: 'font-size:20px' }); let tm;
  const upd = () => { const t = d0 + sunT * 6e4; lab.textContent = clock(t); clearTimeout(tm); tm = setTimeout(() => { if (view !== 'zon') return; sunMap(t); list(t); }, 30); };
  const list = t => {
    const near = f => me && me.z != null ? C.dist(me.p, f.c[0]) : 0, eat = F.filter(f => f.kind === 'eten' && (ele(f.c[0]) || 0) > 1800 && lit(f, t) > .5).map(f => [f, until(f, t)]).sort((a, b) => near(a[0]) - near(b[0]) || b[1] - a[1]);
    const g = new Map(); for (const f of F) if (f.kind === 'piste' && f.refs.length && stat(f) !== 'closed') { const k = C.title(f), x = g.get(k) || g.set(k, { f, m: 0, z: 0 }).get(k), m = C.length(f.c); x.m += m; x.z += m * lit(f, t); }
    const p = [...g.values()].filter(x => x.m > 300 && x.z / x.m > .5).sort((a, b) => b.z / b.m - a.z / a.m || C.title(a.f).localeCompare(C.title(b.f), 'nl', { numeric: true }));
    out.replaceChildren(h('h2', null, 'Eten in de zon'), ...(eat.length ? eat.slice(0, 12).map(([f, e]) => row(disc(f), f.name, (e ? 'Zon tot ongeveer ' + clock(e) : 'Zon') + (near(f) ? ', ' + km(near(f)) : ''), () => { info(f); center(f.c[0], 15); })) : [h('small', null, 'Op dit tijdstip ligt alles in de schaduw.')]),
      h('h2', null, 'Pistes in de zon'), ...(p.length ? p.slice(0, 20).map(x => row(disc(x.f), C.title(x.f), Math.round(x.z / x.m * 100) + '% in de zon, ' + LVL[x.f.grade], () => { info(x.f); fit(x.f.c); })) : [h('small', null, 'Geen.')]));
  };
  show(head('Zon en mist', null, () => { view = null; R ? plan() : home(); }), h('small', { class: 'keep', id: 'waarom', style: 'margin-bottom:8px' }, skyWhy()), h('h2', { style: 'margin-top:0' }, 'Nu'), skyList(), h('h2', null, 'Bergschaduw vandaag'), h('small', null, 'Berekend met de bergen eromheen. Wolken en mist tellen hier niet mee.'), h('div', { class: 'head keep', style: 'margin:0' }, lab), h('div', { class: 'keep' }, h('input', { type: 'range', id: 'zon', min: 420, max: 1080, step: 10, value: sunT, 'aria-label': 'Tijdstip', oninput: e => { sunT = +e.target.value; upd(); } })), out); upd(); follow = false; fit(ALL); skyNow();
}

/* ---------- vrienden ---------- */
function share(p, n) {
  const url = location.origin + location.pathname + '#p=' + [p[0].toFixed(5), p[1].toFixed(5), Math.floor(Date.now() / 6e4), encodeURIComponent(n)].join(',');
  if (navigator.share) navigator.share({ title: 'Aletsch Kompas', text: n + ', ' + clock(Date.now()), url }).catch(e => { if (e.name !== 'AbortError') copy(url); }); else copy(url);
}
function copy(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => say('Gekopieerd. Plak het in een bericht.')).catch(() => { view = 'link'; show(head('Kopieer deze tekst', null, home), h('p', { class: 'note', style: 'user-select:all;-webkit-user-select:all;overflow-wrap:anywhere' }, t)); }); }
function readLink(t) {
  const m = /#p=(-?[\d.]+),(-?[\d.]+),(\d+),([^\s#&]*)/.exec(t || ''); if (!m) return null; const p = [+m[1], +m[2]]; if (!(Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180)) return null;
  let n; try { n = decodeURIComponent(m[4]).slice(0, 30); } catch (e) { n = ''; } const x = { p, t: Math.min(+m[3] * 6e4, Date.now()), name: n || 'Vriend' }; pals = pals.filter(q => q.name !== x.name).concat(x).slice(-12); save('ak10pals', pals); drawRoute(); return x;
}
function friends() {
  tab = 'route'; view = 'vrienden';
  const nm = h('input', { type: 'text', id: 'naam', maxlength: 30, value: set.name, autocomplete: 'given-name', oninput: e => { set.name = e.target.value.trim(); keep(); } }), pl = h('input', { type: 'text', id: 'plak', placeholder: 'https://…', oninput: e => { const x = readLink(e.target.value); if (x) { friends(); fit([x.p, x.p]); } } });
  show(head('Vrienden', 'Stuur je plek via WhatsApp. Je deelt alleen dit ene moment, geen live locatie.', home),
    h('label', { class: 'f' }, 'Jouw naam', nm), btn('big', 'share', 'Stuur waar ik ben', () => me && !demo ? share(me.p, set.name || 'Vriend') : gpsOn(() => { friends(); say('Je locatie is gevonden. Tik nog een keer op versturen.'); })),
    h('label', { class: 'f' }, 'Link gekregen? Plak hem hier', pl),
    pals.length ? h('h2', null, 'Ontvangen') : null, pals.slice().reverse().map(p => row(disc({ kind: 'dorp', refs: [] }), p.name, 'Stond hier om ' + clock(p.t) + (me ? ', ' + km(C.dist(me.p, p.p)) + ' hemelsbreed' : ''), () => { info(spot(p.p, p.name)); center(p.p, 15); })),
    pals.length ? btn('alt', null, 'Lijst leegmaken', () => { pals = []; save('ak10pals', null); drawRoute(); friends(); }) : null);
}

/* ---------- liften ---------- */
function lifts() {
  const n = (s, k) => { const x = live && live.sum && live.sum[k]; return x && x.total ? x.open + ' van ' + x.total : null; }, L1 = n(0, 'lifts'), P1 = n(0, 'slopes'), old = live && Date.now() - live.at > 144e5;
  const uniq = k => [...new Map(F.filter(f => f.kind === k && (k === 'lift' ? f.name || f.refs.length : f.refs.length)).map(f => [C.title(f), f])).values()].sort((a, b) => C.title(a).localeCompare(C.title(b), 'nl', { numeric: true }));
  show(head('Liften en pistes', live ? 'Stand van ' + new Date(live.at).toLocaleString('nl-NL', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) + ', via LiftRadar' : 'Nog geen status binnen'),
    old && h('div', { class: 'note w' }, 'Deze stand is ouder dan 4 uur. Routes houden er geen rekening meer mee.'),
    h('div', { class: 'nums' }, L1 && h('div', null, h('b', null, L1), h('small', null, 'liften open')), P1 && h('div', null, h('b', null, P1), h('small', null, 'pistes open'))),
    h('div', { class: 'cols' }, btn('alt', null, 'Vernieuwen', () => status(true)), h('a', { class: 'alt', href: 'https://www.siscontrol.ch/b006/sismap/aletsch/2?language=en', target: '_blank', rel: 'noopener' }, 'Officiële kaart')),
    h('h2', null, 'Liften'), uniq('lift').sort((a, b) => (stat(b) === 'closed') - (stat(a) === 'closed')).map(f => row(disc(f), C.title(f), word(f), () => { info(f); fit(f.c); })), h('h2', null, 'Pistes'), uniq('piste').map(f => row(disc(f), C.title(f), [LVL[f.grade] + ', ', word(f)], () => { info(f); fit(f.c); })));
}
async function json(u, ms = 16000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw Error(r.status); return await r.json(); } finally { clearTimeout(t); } }
let busy = 0;
async function status(force) {
  if (!force && Date.now() - busy < 3e5) return; busy = Date.now();
  try {
    const i = await json('https://liftradar.eu/json/ch/aletsch-arena.json'); let d = {};
    if (i.details) try { const u = new URL(i.details, 'https://liftradar.eu/'); if (u.origin === 'https://liftradar.eu') d = await json(u.href); } catch (e) {}
    const at = Date.parse(i.status_from || i.lifts_updated_at || i.fetched_at);
    live = { at: isNaN(at) ? 0 : at, sum: { lifts: i.lifts, slopes: i.slopes }, hours: i.hours, snow: i.snow, ava: i.avalanche, lifts: d.lifts || [], slopes: d.slopes || [] }; save('ak10live', live); net = null; draw();
    if (R && !R.nav && !R.stops && tab === 'route' && !view) go(R.goal, R.any);
  } catch (e) { busy = 0; if (force) say('De liftstatus is nu niet bereikbaar.'); }
  if (tab === 'liften' && !view) lifts(); else if (tab === 'route' && !view && !R) home();
}

/* ---------- weer ---------- */
const WX = [[0, 'sun', 'Zonnig'], [2, 'cloud', 'Half bewolkt'], [3, 'cloud', 'Bewolkt'], [45, 'fog', 'Mist'], [51, 'rain', 'Regen'], [71, 'snowing', 'Sneeuw'], [80, 'rain', 'Buien'], [85, 'snowing', 'Sneeuwbuien'], [95, 'rain', 'Onweer']];
const wxi = c => WX.reduce((a, x) => c >= x[0] ? x : a, WX[0]);
const DANGER = ['', 'gering', 'matig', 'aanzienlijk', 'groot', 'zeer groot'], PROB = { wind_slab: 'stuifsneeuw', new_snow: 'verse sneeuw', persistent_weak_layers: 'zwakke lagen', wet_snow: 'natte sneeuw', gliding_snow: 'glijdende sneeuw' };
function avalanche() {
  const a = live && live.ava; if (!a || !(a.danger_level >= 1 && a.danger_level <= 5) || !(Date.parse(a.valid_until) > Date.now())) return null;
  const c = ['', '#ccff66', '#ffff00', '#ff9900', '#ff0000', '#000'][a.danger_level], p = (a.problems || []).map(x => PROB[x]).filter(Boolean);
  return h('div', { class: 'row' }, h('span', { class: 'disc', style: 'background:' + c + ';border-color:#14181d;color:' + (a.danger_level > 3 ? '#fff' : '#14181d') }, String(a.danger_level)), h('div', null, h('b', null, 'Lawinegevaar ' + DANGER[a.danger_level]), h('small', null, 'Buiten de pistes, geldig tot ' + clock(Date.parse(a.valid_until)) + (p.length ? '. Let op ' + p.join(' en ') : '') + '. Bron: SLF.')));
}
let hi = 1;
async function weather(force) {
  tab = 'weer'; view = null; const old = !wx || Date.now() - wx.at > 27e5; drawWx(old || force);
  if (!old && force !== true) return;
  try {
    const d = await json('https://api.open-meteo.com/v1/forecast?latitude=46.390,46.413&longitude=8.055,8.081&elevation=1950,2850&hourly=temperature_2m,apparent_temperature,wind_gusts_10m,snowfall,visibility,weather_code,cloud_cover,freezing_level_height&daily=weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,wind_gusts_10m_max,uv_index_max,sunset&forecast_days=4&timezone=Europe%2FZurich&timeformat=unixtime');
    if (!Array.isArray(d) || !d[0].hourly) throw 0; wx = { at: Date.now(), d: d.map(x => ({ hourly: x.hourly, daily: x.daily })) }; save('ak10wx', wx);
  } catch (e) { if (tab === 'weer') return drawWx(false, true); }
  if (tab === 'weer' && !view) drawWx();
}
function drawWx(loading, fail) {
  const top = head('Weer', wx ? (fail ? 'Niet bereikbaar. Laatst opgehaald ' : 'Opgehaald ') + clock(wx.at) + (loading ? ', vernieuwen…' : '') : fail ? 'Niet bereikbaar. Probeer het later opnieuw.' : 'Ophalen…');
  const ava = avalanche(), slf = h('a', { class: 'alt', href: 'https://whiterisk.ch', target: '_blank', rel: 'noopener', style: 'margin-top:14px' }, 'Lawinebericht van SLF'); if (!wx) return show(top, ava, slf);
  const { hourly: H, daily: D } = wx.d[hi], now = Date.now() / 1000; let s = H.time.findIndex(t => t > now - 3600); if (s < 0) return show(top, ava, h('p', { class: 'note' }, 'Deze verwachting is te oud.'), slf);
  const nx = [...Array(14).keys()].map(i => s + i).filter(i => i < H.time.length), sk = nx.slice(0, 6), tips = [];
  const gust = Math.max(...sk.map(i => H.wind_gusts_10m[i] || 0)), feel = Math.min(...sk.map(i => H.apparent_temperature[i])), vis = Math.min(...sk.map(i => H.visibility[i] ?? 1e5)), cl = sk.filter(i => H.cloud_cover[i] > 85).length, sn = sk.reduce((a, i) => a + (H.snowfall[i] || 0), 0);
  if (gust >= 60) tips.push('Windstoten tot ' + Math.round(gust) + ' km/u. Hoge liften kunnen dichtgaan.'); if (vis < 1000) tips.push('Slecht zicht verwacht. Blijf bij de pistemarkering.'); else if (cl > 3) tips.push('Vlak licht: bulten zijn slecht te zien. Neem een lens voor bewolking.');
  if (feel <= -18) tips.push('Gevoelstemperatuur tot ' + Math.round(feel) + '°. Bedek je gezicht en warm op tijd op.'); if (sn >= 5) tips.push('Ongeveer ' + Math.round(sn) + ' cm verse sneeuw in de komende uren.'); if (D.uv_index_max[0] >= 4 && cl < 3) tips.push('Sterke zon op de sneeuw. Smeer je goed in.');
  const sw = live && Date.now() - live.at < 864e5 && live.snow;
  show(top, ava, sw && sw.mountain_cm != null && h('div', { class: 'note' }, h('b', null, sw.mountain_cm + ' cm sneeuw op de berg'), sw.fresh_cm ? ', waarvan ' + sw.fresh_cm + ' cm vers' : '', '. Via LiftRadar.'), h('div', { class: 'chips' }, ['Dorpen, 1950 m', 'Toppen, 2850 m'].map((t, i) => btn('', null, t, () => { hi = i; drawWx(); }, { 'aria-pressed': String(hi === i) }))),
    h('div', { class: 'nums' }, [[Math.round(H.temperature_2m[s]) + '°', wxi(H.weather_code[s])[2]], [Math.round(H.apparent_temperature[s]) + '°', 'voelt als'], [Math.round(H.wind_gusts_10m[s]), 'km/u windstoten']].map(([a, b]) => h('div', null, h('b', null, a), h('small', null, b)))),
    tips.map(t => h('p', { class: 'note' }, t)),
    h('div', { class: 'hours' }, nx.map(i => h('div', null, clock(H.time[i] * 1000), ico(wxi(H.weather_code[i])[1]), h('b', null, Math.round(H.temperature_2m[i]) + '°'), Math.round(H.wind_gusts_10m[i]) + ' km/u', H.snowfall[i] > 0 ? h('div', { class: 'sn' }, H.snowfall[i].toFixed(1).replace('.', ',') + ' cm') : null))),
    D.time.map((t, i) => h('div', { class: 'row' }, ico(wxi(D.weather_code[i])[1]), h('div', null, h('b', null, i ? new Date(t * 1000 + 432e5).toLocaleDateString('nl-NL', { weekday: 'long' }).replace(/^./, c => c.toUpperCase()) : 'Vandaag'), h('small', null, wxi(D.weather_code[i])[2] + ', windstoten ' + Math.round(D.wind_gusts_10m_max[i]) + ' km/u')), h('span', null, D.snowfall_sum[i] >= .5 ? h('span', { class: 'sn' }, Math.round(D.snowfall_sum[i]) + ' cm  ') : '', Math.round(D.temperature_2m_min[i]) + '° / ' + Math.round(D.temperature_2m_max[i]) + '°'))),
    h('small', null, 'Vriesgrens nu op ' + Math.round((H.freezing_level_height[s] || 0) / 50) * 50 + ' m, zon onder om ' + clock(D.sunset[0] * 1000) + '. Bron: Open-Meteo.'), slf);
}

/* ---------- mijn dag ---------- */
let trackL = null;
function dayTab() {
  tab = 'dag'; view = null; const n1 = (v, d = 0) => v.toFixed(d).replace('.', ','), log = load('ak10log', []).filter(x => x.date !== day.date), rec = watch != null, sp = me && !demo && me.speed > .5 ? me.speed * 3.6 : 0;
  const N = (v, u, t) => h('div', null, h('b', null, v, h('i', null, u)), h('small', null, t)), any = day.km > 0 || day.lifts;
  show(head('Mijn dag', rec ? 'Telt mee zolang de app open is en je scherm aan staat' : 'Zet je locatie aan om je afdalingen te tellen'),
    rec && h('div', { class: 'nums' }, N(n1(sp), 'km/u', 'nu'), N(me && me.z != null ? Math.round(me.z) : '–', 'm', 'hoogte'), N(me ? '±' + Math.round(me.acc) : '–', 'm', 'gps')),
    h('div', { class: 'nums' }, N(C.runsOf(day), '', 'afdalingen'), N(n1(day.km, 1), 'km', 'geskied'), N(n1(Math.round(day.down)), 'm', 'gedaald'), N(n1(day.top), 'km/u', 'topsnelheid'), N(day.lifts, '', 'liften'), N(day.high == null ? '–' : Math.round(day.high), 'm', 'hoogste punt')),
    h('div', { class: 'cols' }, !rec ? btn('alt', 'gps', 'Locatie aan', () => gpsOn(dayTab)) : btn('alt', 'stop', 'Stop met tellen', () => { save('ak10day', day); gpsOff(); dayTab(); }), day.track.length > 2 && btn('alt', 'route', trackL ? 'Verberg spoor' : 'Toon spoor', track)),
    day.track.length > 2 && btn('alt', 'fly', 'Vlieg over mijn dag in 3D', () => { const g = legs().sort((a, b) => C.length(b) - C.length(a)); if (C.length(g[0]) < 200) return say('Je spoor is nog te kort voor een vlucht.'); if (!trackL) track(); flyOver(g[0]); }, { style: 'width:100%;margin-top:8px' }),
    any && btn('alt', 'share', 'Deel mijn dag', () => { const t = 'Vandaag in de Aletsch Arena: ' + C.runsOf(day) + ' afdalingen, ' + n1(day.km, 1) + ' km, ' + Math.round(day.down) + ' m gedaald, top ' + n1(day.top) + ' km/u.'; navigator.share ? navigator.share({ text: t }).catch(() => {}) : copy(t); }, { style: 'width:100%;margin-top:8px' }),
    log.length ? h('h2', null, 'Eerdere dagen') : null, log.slice().reverse().map(d => h('div', { class: 'row' }, h('div', null, h('b', null, new Date(d.date + 'T12:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })), h('small', null, d.runs + ' afdalingen, ' + n1(d.km, 1) + ' km, ' + Math.round(d.down) + ' m gedaald, top ' + n1(d.top) + ' km/u')))));
}
const legs = () => { const g = [[]]; for (const p of day.track) { if (p[2]) g.push([]); g[g.length - 1].push([p[0], p[1]]); } return g.filter(x => x.length > 1).concat([[MID, MID]].slice(day.track.length > 2 ? 1 : 0)); };
function track() { if (trackL) { trackL.remove(); trackL = null; } else { const g = legs(); trackL = L.polyline(g, { renderer: rr, color: '#6a3fb5', weight: 4, interactive: false }).addTo(map); const b = trackL.getBounds(); if (b.isValid()) fit([[b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]]); } if (V) V.track(trackL ? legs() : null); dayTab(); }

/* ---------- sos ---------- */
function sos() {
  const real = me && !demo, near = real && me.z != null ? F.filter(f => f.kind === 'piste' || f.kind === 'lift').map(f => [f, C.nearestOn(me.p, f.c).d]).sort((a, b) => a[1] - b[1])[0] : null, pos = real ? me.p[0].toFixed(5) + ', ' + me.p[1].toFixed(5) : '';
  const place = near && near[1] < 1000 ? (near[1] < 40 ? 'bij ' : km(near[1]) + ' van ') + C.title(near[0]).replace(/^P/, 'p') : '', call = (n, t) => h('a', { class: 'row', href: 'tel:' + n }, ico('phone'), h('div', null, h('b', { style: 'font-size:20px' }, n), h('small', null, t)));
  const text = ['Noodgeval. Mijn positie: ' + pos, me && me.z != null ? Math.round(me.z) + ' m hoogte' : '', place, 'https://maps.google.com/?q=' + pos.replace(' ', '')].filter(Boolean).join('\n');
  show(head('Noodgeval', real ? 'Geef deze plek door, om ' + clock(me.t) + ' gemeten' : null),
    real ? h('div', { class: 'note' }, h('div', { class: 'coord' }, pos), h('small', null, [me.z != null && Math.round(me.z) + ' m hoogte', place, 'nauwkeurig tot ' + Math.round(me.acc) + ' m'].filter(Boolean).join(', '))) : btn('big', 'gps', 'Toon mijn plek', () => gpsOn(() => { if (tab === 'sos') sos(); })),
    h('a', { class: 'big', href: 'tel:144', style: 'background:#c4231c' }, ico('phone'), 'Bel 144, redding Wallis'), real && h('div', { class: 'cols' }, btn('alt', 'share', 'Stuur mijn plek', () => navigator.share ? navigator.share({ text }).catch(() => {}) : copy(text)), btn('alt', null, 'Kopieer', () => copy(text))),
    call('112', 'Algemeen noodnummer in Europa'), call('1414', 'Rega, Zwitserse luchtredding'),
    btn('alt eng', 'hart', 'Niet gewond, wel spannend', () => calmTab()),
    h('h2', null, 'Bij een ongeluk'), h('ol', null, ['Zet gekruiste ski’s boven de plek en waarschuw anderen.', 'Bel en zeg waar je bent, wat er is gebeurd en hoeveel gewonden er zijn.', 'Houd het slachtoffer warm en blijf erbij.', 'Komt er een helikopter? Beide armen omhoog in een V betekent: ja, hulp nodig.'].map(t => h('li', null, t))));
}

/* ---------- kaartlagen en offline ---------- */
function tiles() { const o = []; for (let z = 12; z <= 16; z++) { const n = 2 ** z, X = l => Math.floor((l + 180) / 360 * n), Y = a => Math.floor((1 - Math.asinh(Math.tan(a * Math.PI / 180)) / Math.PI) / 2 * n); for (let x = X(BOX[1]); x <= X(BOX[3]); x++) for (let y = Y(BOX[2]); y <= Y(BOX[0]); y++) o.push(BASE.winter[1].replace('{z}', z).replace('{x}', x).replace('{y}', y)); } return o; }
let dl = null;
async function offline() {
  if (dl) { dl.stop = true; return; } if (!('caches' in window)) return say('Offline opslaan werkt alleen via de https-versie van de app.');
  const c = await caches.open('ak10-tegels'), l = tiles(); dl = { n: 0, bad: 0, total: l.length, stop: false }; navigator.storage?.persist?.(); layersTab(); let i = 0;
  const work = async () => { while (i < l.length && !dl.stop && dl.bad < 25) { const u = l[i++]; try { if (!await c.match(u)) { const r = await fetch(u); if (!r.ok) throw 0; await c.put(u, r); await new Promise(r => setTimeout(r, 450)); } dl.n++; } catch (e) { dl.bad++; } const b = $('dl'); if (b && i % 5 === 0) b.textContent = 'Opslaan: ' + Math.round(i / l.length * 100) + '%, tik om te stoppen'; } };
  await Promise.all([work(), work(), work(), work()]); const r = dl; dl = null; if (!r.stop && !r.bad) save('ak10off', Date.now());
  say(r.stop ? 'Gestopt. Wat al binnen is, blijft bewaard.' : r.bad ? 'Niet alles is gelukt. Probeer het op wifi opnieuw, het gaat verder waar het bleef.' : 'De topografische kaart staat op je telefoon.'); if (view === 'lagen') layersTab();
}
function layersTab() {
  tab = 'route'; view = 'lagen'; fold(false); const off = load('ak10off');
  const close = () => { view = null; R ? plan() : home(); };
  const key = [h('h2', null, 'Wat betekenen de kleuren?'), h('div', { class: 'key' }, [[LC.open, 'Lift open'], [LC.closed, 'Lift dicht'], [LC[''], 'Lift, status onbekend'], [COL.easy, 'Blauwe piste'], [COL.intermediate, 'Rode piste'], [COL.advanced, 'Zwarte piste'], ['#e09a00', 'Gele route: gemarkeerd, vaak niet geprepareerd of gecontroleerd'], ['#8a929c', 'Piste dicht']].map(([c, t]) => h('span', null, h('i', { style: 'background:' + c }), t))), h('small', null, 'Bij pistes in kleur is de status soms onbekend. Tik een piste aan om het te zien.')];
  const extra = [btn('alt', 'sos', set.steep ? 'Steile hellingen: aan' : 'Steile hellingen: uit', () => { set.steep = !set.steep; keep(); setBase(); if (V) V.steep(set.steep); layersTab(); }, { style: 'width:100%;margin-top:10px', 'aria-pressed': String(set.steep) }), h('small', { style: 'margin-top:4px' }, 'Kleurt hellingen vanaf 30°. Dit is geen lawinebericht.'),
    h('h2', null, 'Zonder bereik'), h('small', null, 'Pistes, liften, routes en hoogtes werken altijd offline. De pistekaart en 3D ook. Alleen de topografische kaart moet je apart opslaan.'), btn('alt', null, dl ? 'Bezig met opslaan, tik om te stoppen' : off ? 'Opgeslagen, opnieuw controleren' : 'Topografische kaart opslaan', offline, { id: 'dl', style: 'width:100%;margin-top:8px' })];
  if (V) return show(head(set.plat ? 'Kaart' : '3D-kaart', set.plat ? 'Schuif met één vinger. Draai en zoom met twee.' : 'Schuif met één vinger. Draai, kantel en zoom met twee.', close), h('div', { class: 'chips' }, [['sneeuw', 'Pistekaart'], ['kaart', 'Topografisch'], ['foto', 'Luchtfoto']].map(([k, t]) => btn('', null, t, () => { set.base3 = k; keep(); V.base(k); layersTab(); }, { 'aria-pressed': String(set.base3 === k) }))), h('small', null, 'De pistekaart werkt zonder bereik. De luchtfoto is in de zomer gemaakt.'), btn('alt', 'layers', set.plat ? 'Naar de 3D-kaart' : 'Naar de platte kaart', () => plat(!set.plat), { style: 'width:100%;margin-top:10px' }), key, ...extra);
  show(head('Kaart', null, close), h('div', { class: 'chips' }, Object.entries(BASE).map(([k, [t]]) => btn('', null, t, () => { set.kaart = k; keep(); setBase(); layersTab(); }, { 'aria-pressed': String(set.kaart === k) }))),
    key, ...extra);
}
$('layers').onclick = layersTab;

/* ---------- start ---------- */
function use(el) { const f = C.parse(el, ele); if (f.filter(x => x.kind === 'piste').length < 5) return false; F = f; net = null; draw(); return true; }
async function area() {
  const own = await json('data/gebied.json').catch(() => null), stored = load('ak10ways');
  const base = own && own.elements && own.elements.length ? own : null, best = stored && (!base || stored.at > base.at) ? stored : base;
  if (best && use(best.w || best.elements)) { if (!R && tab === 'route' && !view) home(); }
  if (best && Date.now() - best.at < 12096e5) return;
  const b = '(' + BOX.join() + ')', q = '[out:json][timeout:40];(way["piste:type"~"downhill|connection"]' + b + ';way["aerialway"]' + b + ';way["railway"="funicular"]' + b + ';);out geom;(node["aerialway"="station"]' + b + ';nwr["amenity"~"^(restaurant|cafe|bar|pub|fast_food)$"]["name"]' + b + ';nwr["tourism"="alpine_hut"]["name"]' + b + ';node["place"~"^(village|hamlet|town)$"]' + b + ';);out center;';
  for (const s of ['https://overpass.osm.ch', 'https://overpass-api.de']) try {
    const d = await json(s + '/api/interpreter?data=' + encodeURIComponent(q), 45000); const n = best ? (best.w || best.elements).length : 1;
    if (!d.elements || d.elements.length < n * .8) continue; // onvolledig antwoord niet gebruiken
    if (R && R.nav) return; if (use(d.elements)) { save('ak10ways', { at: Date.now(), w: d.elements }); if (!R && tab === 'route' && !view) home(); return; }
  } catch (e) {}
  if (!F.length) show(head('Pistes niet geladen', 'De kaartserver reageert niet.'), btn('big', null, 'Opnieuw proberen', area));
}
function resume() {
  const r = load('ak10route'); if (!r || Date.now() - r.t > 108e5 || r.demo) return save('ak10route', null);
  say((r.title ? 'Je rondje' : 'Je route naar ' + C.title(r.goal)) + ' wordt hervat.');
  gpsOn(() => {
    if (!r.stops) { go(r.goal, r.any); if (R) begin(); return; }
    const stops = r.stops.map(i => F.find(f => f.id === i)).filter(Boolean), x = C.via(network(), me.p, stops, { point: r.goal.c[0] }); if (x.why) return save('ak10route', null);
    R = { goal: r.goal, r: x, title: r.title, stops, nav: false, said: {} }; draw(); begin();
  });
}
async function start() {
  setBase(); home(); fold(true); save('ak9ways', null); save('ak9status', null); save('ak9route', null);
  try { const r = await fetch('data/hoogte.bin'); if (r.ok) ele = C.terrain(await r.arrayBuffer()); } catch (e) {}
  fetch('data/horizon.bin').then(r => r.ok && r.arrayBuffer()).then(b => { if (b) far = C.terrain(b, { s: 46.05, w: 7.5, dLat: .002, dLon: .003, rows: 326, cols: 384 }); }).catch(() => {});
  tops = await json('data/toppen.json').catch(() => []);
  await area(); if (F.length && !me) fitAll(); const x = readLink(location.hash);
  if (x) { history.replaceState(null, '', location.pathname); info(spot(x.p, x.name)); center(x.p, 15); say(x.name + ' stond hier om ' + clock(x.t) + '.'); } else resume();
  open3().catch(() => {});
  status(); skyNow(); setInterval(() => { if (!document.hidden) { status(); skyNow(); check(); } }, 6e4);
}
addEventListener('hashchange', () => { const x = readLink(location.hash); if (x) { history.replaceState(null, '', location.pathname); info(spot(x.p, x.name)); center(x.p, 15); } });
start();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(x => document.addEventListener('visibilitychange', () => { if (!document.hidden) x.update().catch(() => {}); })).catch(() => {});
})();
