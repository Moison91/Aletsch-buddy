# Aletsch Kompas

Pistebuddy voor de Aletsch Arena: 3D-kaart, routes, liftstatus, weer, zon en schaduw, rondjes en dagstatistieken. Werkt als app op je telefoon, ook zonder bereik.

**Openen:** https://moison91.github.io/Aletsch-buddy/ (daarna in je browser: Toevoegen aan startscherm)

> Hulpmiddel, geen gecontroleerde navigatie. Borden en pistewacht gaan altijd voor.

## Onderhoud

- `docs/` is de website. GitHub Pages publiceert die map vanaf `main`. Er is geen bouwstap.
- Verhoog bij elke wijziging `VERSIE` in `docs/app.js` én `docs/sw.js`, anders houden telefoons de oude versie.
- Testen: `node --test test/core.test.js`
- Kaartdata verversen: `node tools/gebied.js`. Reliëf: `python3 tools/hoogte.py docs/data/hoogte.bin`, `python3 tools/relief.py docs/data`. Ondergrond: zie `tools/landschap.py`.

## Bronnen

Pistes, liften en plekken © OpenStreetMap-bijdragers (ODbL). Kaartlagen © swisstopo. Liftstatus, sneeuw en lawinegraad via LiftRadar (SLF). Weer: Open-Meteo. Zon en mist nu: Open-Meteo (EUMETSAT) en MeteoSchweiz, meetstation Eggishorn. Hoogtes: AWS Terrain Tiles (Mapzen). Leaflet (BSD-2), MapLibre (BSD-3) en Barlow (OFL), zie `docs/vendor`.
