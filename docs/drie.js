/* 3D-weergave op MapLibre. Wordt pas geladen als je hem opent. Reliëf komt uit data/relief.png, dus werkt offline. */
(function () {
'use strict';
const C = window.Core, Z = 12, X0 = 2137, Y0 = 1448; // linkerbovenhoek van het mozaïek, zie tools/relief.py
const COL = { novice: '#1f8a4c', easy: '#1769c9', intermediate: '#d62b22', advanced: '#14181d', '': '#6b7480' };
let ready = null;
const css = u => new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = u; l.onload = l.onerror = r; document.head.append(l); });
const js = u => new Promise((r, j) => { const l = document.createElement('script'); l.src = u; l.onload = r; l.onerror = () => { l.remove(); j(Error('script')); }; document.head.append(l); });

let outer = () => null;
async function prepare() {
  if (!window.maplibregl) await Promise.all([css('vendor/maplibre-gl.css'), js('vendor/maplibre-gl.js')]);
  const res = await fetch('data/relief.png'); if (!res.ok) throw Error('relief');
  const im = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas'), W = c.width = im.width, H = c.height = im.height, g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, W, H).data, h = new Float32Array(W * H); for (let i = 0; i < h.length; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
  const lonOf = v => v / 2 ** Z * 360 - 180, latOf = v => Math.atan(Math.sinh(Math.PI * (1 - 2 * v / 2 ** Z))) * 180 / Math.PI;
  // iedere gevraagde tegel uit het ene mozaïek rekenen; voorbij de rand neemt het grove raster het geleidelijk over
  maplibregl.addProtocol('relief', async q => {
    const [z, x, y] = q.url.slice(9).split('/').map(Number), k = 2 ** (Z - z), t = document.createElement('canvas'); t.width = t.height = 256;
    const o = t.getContext('2d'), out = o.createImageData(256, 256), a = out.data;
    for (let j = 0; j < 256; j++) { const V = ((y + (j + .5) / 256) * k - Y0) * 256 - .5, v = Math.max(0, Math.min(H - 1.001, V)), lat = latOf(V / 256 + Y0), r = v | 0, fy = v - r;
      for (let i = 0; i < 256; i++) { const U = ((x + (i + .5) / 256) * k - X0) * 256 - .5, u = Math.max(0, Math.min(W - 1.001, U)), s = u | 0, fx = u - s, n = r * W + s;
        let e = (h[n] * (1 - fx) + h[n + 1] * fx) * (1 - fy) + (h[n + W] * (1 - fx) + h[n + W + 1] * fx) * fy + 32768; const b = (j * 256 + i) * 4, edge = Math.min(U, V, W - 1 - U, H - 1 - V);
        if (edge < 60) { const o2 = outer([Math.max(46.051, Math.min(46.699, lat)), Math.max(7.501, Math.min(8.648, lonOf(U / 256 + X0)))]); if (o2 != null) { const f = Math.max(0, edge / 60); e = e * f + (o2 + 32768) * (1 - f); } }
        a[b] = e >> 8; a[b + 1] = e & 255; a[b + 2] = (e % 1) * 256; a[b + 3] = 255; } }
    o.putImageData(out, 0, 0); return { data: await (await new Promise(f => t.toBlob(f, 'image/png'))).arrayBuffer() };
  });
}

/* Labels als plaatje tekenen: zo is er geen lettertypeserver nodig. */
function label(id) {
  const [k, a, b] = id.split('|'), c = document.createElement('canvas'), g = c.getContext('2d'), R = 3, font = s => g.font = '700 ' + s * R + 'px "Barlow Condensed",Barlow,sans-serif';
  if (k === 'l') { // lift op je route
    font(15); const w = g.measureText(a).width / R + 16; c.width = w * R; c.height = 26 * R; font(15); g.beginPath(); g.roundRect(R, R, (w - 2) * R, 24 * R, 7 * R); g.fillStyle = '#14181d'; g.fill(); g.lineWidth = 2 * R; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a, w * R / 2, 13.5 * R);
  } else if (k === 'p') {
    font(14); const w = Math.max(24, g.measureText(b).width / R + 12); c.width = w * R; c.height = 24 * R; font(14); g.beginPath(); g.roundRect(1.5 * R, 1.5 * R, (w - 3) * R, 21 * R, 10.5 * R); g.fillStyle = COL[a] || COL['']; g.fill(); g.lineWidth = 2 * R; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b, w * R / 2, 12.8 * R);
  } else if (k === 's') { c.width = c.height = 16 * R; g.beginPath(); g.arc(8 * R, 8 * R, 5.5 * R, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3.5 * R; g.strokeStyle = { open: '#1f8a4c', closed: '#c4231c' }[a] || '#14181d'; g.stroke(); }
  else {
    const big = k === 'd' ? 17 : 15; font(big); const t = b ? a + '  ' + b + ' m' : a, w = g.measureText(t).width / R + 10; c.width = w * R; c.height = (k === 't' ? 34 : 24) * R; font(big); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4 * R; g.strokeStyle = '#fff'; g.fillStyle = k === 'g' ? '#1a5f8f' : '#14181d';
    g.strokeText(t, w * R / 2, 12 * R); g.fillText(t, w * R / 2, 12 * R); if (k === 't') { g.beginPath(); g.moveTo(w * R / 2 - 5 * R, 24 * R); g.lineTo(w * R / 2 + 5 * R, 24 * R); g.lineTo(w * R / 2, 32 * R); g.fill(); }
  }
  return { data: g.getImageData(0, 0, c.width, c.height), ratio: R };
}
const pt = p => ({ type: 'Point', coordinates: [p[1], p[0]] }), ln = l => ({ type: 'LineString', coordinates: l.map(p => [p[1], p[0]]) });
const fc = a => ({ type: 'FeatureCollection', features: a }), ft = (geometry, properties = {}) => ({ type: 'Feature', geometry, properties });
const none = fc([]), CLEAR = (() => { const c = document.createElement('canvas'); c.width = c.height = 2; return c.toDataURL(); })();

async function open(el, o) {
  outer = o.far;
  await (ready || (ready = prepare().catch(e => { ready = null; throw e; })));
  await document.fonts.load('700 14px "Barlow Condensed"').catch(() => {});
  const b = o.box, coords = [[b[1], b[2]], [b[3], b[2]], [b[3], b[0]], [b[1], b[0]]]; // west-noord, met de klok mee
  const raster = (id, vis) => ({ id, type: 'raster', source: id, layout: { visibility: vis ? 'visible' : 'none' }, paint: { 'raster-fade-duration': 150 } });
  const line = (id, src, paint, filter) => ({ id, type: 'line', source: src, ...(filter ? { filter } : {}), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint });
  const icon = (id, src, extra) => ({ id, type: 'symbol', source: src, layout: { 'icon-image': ['get', 'i'], 'icon-padding': 6, ...extra } });
  const map = new maplibregl.Map({
    container: el, center: [8.073, 46.402], zoom: 12.3, pitch: 62, bearing: -28, minZoom: 10.8, maxZoom: 16.5, maxPitch: 78, attributionControl: false, pixelRatio: Math.min(2, devicePixelRatio || 1), maxBounds: [[7.88, 46.28], [8.29, 46.54]],
    style: {
      version: 8,
      sources: {
        dem: { type: 'raster-dem', tiles: ['relief://{z}/{x}/{y}'], tileSize: 256, encoding: 'terrarium', minzoom: 8, maxzoom: 13 },
        dem2: { type: 'raster-dem', tiles: ['relief://{z}/{x}/{y}'], tileSize: 256, encoding: 'terrarium', minzoom: 8, maxzoom: 13 },
        kaart: { type: 'raster', tiles: [o.winter], tileSize: 256, minzoom: 10, maxzoom: 16 }, foto: { type: 'raster', tiles: [o.foto], tileSize: 256, minzoom: 10, maxzoom: 17 },
        shade: { type: 'image', url: CLEAR, coordinates: coords }, pist: { type: 'geojson', data: none }, lift: { type: 'geojson', data: none }, route: { type: 'geojson', data: none }, track: { type: 'geojson', data: none }, pins: { type: 'geojson', data: none }, names: { type: 'geojson', data: none },
      },
      terrain: { source: 'dem', exaggeration: 1.15 },
      sky: { 'sky-color': '#4f97d8', 'horizon-color': '#dcebf7', 'fog-color': '#dfeaf4', 'sky-horizon-blend': .7, 'horizon-fog-blend': .6, 'fog-ground-blend': .75 },
      layers: [
        { id: 'grond', type: 'background', paint: { 'background-color': '#f7fafd' } },
        { id: 'hoogte', type: 'color-relief', source: 'dem2', paint: { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], 700, '#8fa58c', 1200, '#a9bdae', 1700, '#dbe5e4', 2050, '#f7fafd', 4200, '#ffffff'] } },
        raster('kaart', false), raster('foto', false),
        { id: 'reliëf', type: 'hillshade', source: 'dem2', paint: { 'hillshade-exaggeration': .62, 'hillshade-shadow-color': '#3f6590', 'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#7d9fc4', 'hillshade-illumination-direction': 200, 'hillshade-illumination-anchor': 'map' } },
        { id: 'shade', type: 'raster', source: 'shade', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 0, 'raster-resampling': 'linear' } },
        line('pist0', 'pist', { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 4, 15, 12], 'line-opacity': .9 }),
        line('pist', 'pist', { 'line-color': ['get', 'c'], 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2.4, 15, 8] }, ['!', ['get', 'dicht']]),
        line('pistx', 'pist', { 'line-color': '#8b939d', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.4, 15, 5], 'line-dasharray': [1, 2] }, ['get', 'dicht']),
        line('lift', 'lift', { 'line-color': '#14181d', 'line-width': 2 }),
        line('track', 'track', { 'line-color': '#6a3fb5', 'line-width': 5 }),
        line('route0', 'route', { 'line-color': '#fff', 'line-width': 11 }), line('route', 'route', { 'line-color': '#c2005f', 'line-width': 6 }),
        line('raak', 'pist', { 'line-color': '#000', 'line-width': 26, 'line-opacity': 0 }), line('raakl', 'lift', { 'line-color': '#000', 'line-width': 22, 'line-opacity': 0 }),
        { ...icon('pins', 'pins', { 'symbol-sort-key': ['get', 'n'] }), minzoom: 12.6 }, icon('names', 'names', { 'icon-anchor': 'bottom', 'symbol-sort-key': ['get', 'n'] }),
      ],
    },
  });
  map.on('styleimagemissing', e => { if (map.hasImage(e.id)) return; const l = label(e.id); map.addImage(e.id, l.data, { pixelRatio: l.ratio }); });
  await new Promise((r, j) => { map.once('load', r); setTimeout(() => j(Error('traag')), 25000); }).catch(e => { map.remove(); throw e; });
  const set = (s, d) => map.getSource(s).setData(d), marks = {};
  const mark = (k, p, cls, html) => { if (!p) { if (marks[k]) marks[k].remove(); delete marks[k]; return; } if (!marks[k]) { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; marks[k] = new maplibregl.Marker({ element: e, anchor: k === 'goal' ? 'bottom-left' : 'center', opacityWhenCovered: k === 'goal' ? '0.5' : '1' }).setLngLat([p[1], p[0]]).addTo(map); } marks[k].setLngLat([p[1], p[0]]); };
  let pick = false;
  map.on('click', e => { const q = { layers: ['raak', 'raakl'] }, f = map.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], q)[0]; if (f && !pick) o.onPick(f.properties.id); });
  let raf = 0, fitId = 0, bear = null; const stop = () => { if (!raf) return; cancelAnimationFrame(raf); raf = 0; pick = false; o.onFly(null); };
  for (const ev of ['mousedown', 'touchstart', 'wheel']) map.on(ev, stop);
  map.on('movestart', e => { if (e.originalEvent) fitId++; });
  map.on('dragstart', e => e.originalEvent && o.onDrag());
  const turn = (a, b, k) => a + ((b - a + 540) % 360 - 180) * k;
  return {
    data({ pistes, lifts, names, rustig, extra }) {
      set('pist', fc(pistes.map(f => ft(ln(f.c), { id: f.id, c: COL[f.grade] || COL[''], dicht: f.dicht })))); set('lift', fc(lifts.map(f => ft(ln(f.c), { id: f.id }))));
      for (const x of ['pistx', 'pist0']) map.setLayoutProperty(x, 'visibility', rustig ? 'none' : 'visible'); map.setPaintProperty('lift', 'line-opacity', rustig ? .3 : 1); map.setPaintProperty('pist', 'line-opacity', rustig ? .3 : 1);
      const seen = []; set('pins', extra ? fc(extra.map(x => ft(pt(x.p), { i: x.i, n: 0 }))) : fc([...lifts.map(f => ft(pt(f.c[0]), { i: 's|' + f.st, n: 5, s: 1 })), ...pistes.flatMap(f => { const p = f.c[f.c.length >> 1], t = f.refs.join('/'); if (!t || seen.some(q => q.t === t && C.dist(q.p, p) < 1500)) return []; seen.push({ t, p }); return [ft(pt(p), { i: 'p|' + f.grade + '|' + t, n: 1 })]; })]));
      set('names', fc(names.map(x => ft(pt(x.p), { i: x.k + '|' + x.t + (x.z ? '|' + x.z : ''), n: x.k === 'd' ? 0 : 1 }))));
    },
    route(l) { set('route', l ? ft(ln(l)) : none); }, track(g) { set('track', g ? fc(g.filter(x => x.length > 1).map(x => ft(ln(x)))) : none); },
    me(p, demo) { mark('me', p, 'me' + (demo ? ' demo' : ''), '<i></i>'); if (marks.me) marks.me.getElement().classList.toggle('demo', !!demo); }, goal(p) { mark('goal', p, '', '<div class="flag">' + o.flag + '</div>'); },
    base(k) { for (const x of ['kaart', 'foto']) map.setLayoutProperty(x, 'visibility', k === x ? 'visible' : 'none'); map.setPaintProperty('reliëf', 'hillshade-exaggeration', k === 'sneeuw' ? .62 : .25); },
    shade(u) { map.setLayoutProperty('shade', 'visibility', u ? 'visible' : 'none'); if (u) map.getSource('shade').updateImage({ url: u, coordinates: coords }); },
    pad(p) { map.setPadding(p); },
    fit(c, pad) { // zoekt een stand waarin alles echt in beeld is, naast het paneel
      stop(); bear = null; const was = { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() }, w = el.clientWidth, H = el.clientHeight, n = Math.max(1, c.length / 40 | 0), pts = c.filter((_, i) => i % n === 0 || i === c.length - 1).map(p => [p[1], p[0]]);
      const mid = k => (Math.min(...pts.map(p => p[k])) + Math.max(...pts.map(p => p[k]))) / 2, aw = Math.max(80, w - pad.left - pad.right), ah = Math.max(80, H - pad.top - pad.bottom), id = ++fitId;
      map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); map.jumpTo({ center: [mid(0), mid(1)], zoom: 12.5, bearing: -28, pitch: 52 });
      const better = () => { // één stap dichterbij: afwijking in pixels omrekenen naar meters op de grond
        const q = pts.map(p => map.project(p)), xs = q.map(p => p.x), ys = q.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), z0 = map.getZoom(), c = map.getCenter();
        const z = Math.max(11, Math.min(15, z0 + Math.max(-.7, Math.min(.7, Math.log2(Math.min(aw / Math.max(20, x1 - x0), ah / Math.max(20, y1 - y0))))))), dx = (x0 + x1) / 2 - (pad.left + aw / 2), dy = (y0 + y1) / 2 - (pad.top + ah / 2);
        const mpp = 78271.5 * Math.cos(c.lat * Math.PI / 180) / 2 ** z0, a = map.getBearing() * Math.PI / 180, X = dx * mpp, Y = -dy * mpp / Math.cos(52 * Math.PI / 180) * .8, E = X * Math.cos(a) + Y * Math.sin(a), N = Y * Math.cos(a) - X * Math.sin(a);
        return { off: Math.hypot(dx, dy) + Math.abs(z - z0) * 100, to: { center: [c.lng + E / 111195 / Math.cos(c.lat * Math.PI / 180), c.lat + N / 111195], zoom: z, bearing: -28, pitch: 52 } };
      };
      for (let i = 0; i < 12; i++) map.jumpTo(better().to);
      const to = { center: map.getCenter(), zoom: map.getZoom(), bearing: -28, pitch: 52 }; map.jumpTo(was); let left = 4;
      const check = () => { if (id !== fitId || raf || left-- <= 0) return; const b2 = better(); if (b2.off > 14) { map.once('moveend', check); map.easeTo({ ...b2.to, duration: 250 }); } };
      map.once('moveend', check); map.easeTo({ ...to, duration: 800 });
    },
    look(p, zoom) { fitId++; if (!raf) map.easeTo({ center: [p[1], p[0]], ...(zoom ? { zoom } : {}), duration: 700 }); },
    follow(p, dir, ms) { fitId++; if (raf) return; bear = bear == null || dir == null ? dir ?? map.getBearing() : turn(bear, dir, .25); map.easeTo({ center: [p[1], p[0]], bearing: bear, pitch: 54, zoom: Math.max(14.3, Math.min(16, map.getZoom())), duration: ms, easing: t => t }); },
    fly(l, from = 0) { // camera zweeft achter een punt aan dat de lijn volgt
      stop(); const M = C.length(l), v = M / Math.max(18, Math.min(75, M / 130)); let m = from >= M - 20 ? 0 : from, last = 0, dir = C.bearing(C.at(l, m), C.at(l, Math.min(M, m + 400))), zoom = map.getZoom(); pick = true;
      const run = t => { const dt = Math.min(.1, (t - (last || t)) / 1000); last = t; m = Math.min(M, m + v * dt); const p = C.at(l, m), q = C.at(l, Math.min(M, m + 350)); if (C.dist(p, q) > 40) dir = turn(dir, C.bearing(p, q), Math.min(1, dt * 1.1)); zoom += (14.5 - zoom) * Math.min(1, dt * 1.5);
        map.jumpTo({ center: [p[1], p[0]], bearing: dir, pitch: 58, zoom }); mark('fly', p, 'me demo', '<i></i>');
        if (m >= M) { raf = 0; pick = false; mark('fly'); o.onFly(null, true); return; } raf = requestAnimationFrame(run); o.onFly(m); };
      raf = requestAnimationFrame(run);
    },
    stop() { stop(); mark('fly'); }, get flying() { return !!raf; }, resize() { map.resize(); }, remove() { stop(); map.remove(); }, map,
  };
}
window.Drie = { open };
})();
