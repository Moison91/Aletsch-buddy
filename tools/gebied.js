// Haalt pistes, liften en plekken op uit OpenStreetMap → docs/data/gebied.json.  Gebruik: node tools/gebied.js
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const b = '(46.353,7.995,46.447,8.145)';
const q = `[out:json][timeout:60];(way["piste:type"~"downhill|connection"]${b};way["aerialway"]${b};way["railway"="funicular"]${b};);out geom;(node["aerialway"="station"]${b};nwr["amenity"~"^(restaurant|cafe|bar|pub|fast_food)$"]["name"]${b};nwr["tourism"="alpine_hut"]["name"]${b};node["place"~"^(village|hamlet|town)$"]${b};);out center;`;
const TAGS = /^(aerialway|railway|piste:|name$|ref$|oneway|area$|access$|amenity|tourism|place$)/;
for (const s of ['https://overpass.osm.ch', 'https://overpass-api.de']) try {
  const d = JSON.parse(execFileSync('curl', ['-sf', '-m', '90', '-G', s + '/api/interpreter', '--data-urlencode', 'data=' + q], { maxBuffer: 1e8 }));
  if (!(d.elements.length > 50)) throw Error('te weinig');
  const r = p => +p.toFixed(5);
  const elements = d.elements.map(e => ({ type: e.type, id: e.id, tags: Object.fromEntries(Object.entries(e.tags || {}).filter(([k]) => TAGS.test(k))),
    ...(e.lat ? { lat: r(e.lat), lon: r(e.lon) } : {}), ...(e.center ? { center: { lat: r(e.center.lat), lon: r(e.center.lon) } } : {}), ...(e.geometry ? { geometry: e.geometry.map(p => [r(p.lat), r(p.lon)]) } : {}) }));
  const st = elements.find(e => e.tags.aerialway === 'station' && e.tags.name === 'Fiescheralp');
  if (st) elements.push({ type: 'node', id: 'fiescheralp', lat: st.lat, lon: st.lon, tags: { place: 'locality', name: 'Fiescheralp' } }); // ontbreekt als dorp in OSM
  fs.writeFileSync(path.join(__dirname, '../docs/data/gebied.json'), JSON.stringify({ at: Date.now(), bron: '© OpenStreetMap-bijdragers, ODbL', elements }));
  console.log(s, elements.length, 'elementen'); process.exit(0);
} catch (e) { console.error(s, String(e.message).slice(0, 200)); }
process.exit(1);
