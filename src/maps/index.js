// Map registry (CONTRACTS-IST.md §6 Engine): the maps the engine flies. A map = region frame (data/<id>/region.json),
// asset base (assets/<id>/), data base (data/<id>/: runways.json, landmarks.json, …), start points, world features and
// its UI / mission data. San Francisco stays on its original code paths (spawns: src/app/spawns.js, UI data:
// src/ui/data.js); other maps use lazily loaded modules (src/maps/<id>.js: start points, place names, tips,
// minimap, avionics data), so the San Francisco entry chunk only carries this table.
//
//   pickMap(params)                  → map id for this page (?map, the mission / spawn of a deep link, a resumed flight,
//                                      else the menu's remembered choice)
//   await loadMap(id, loader)        → { map, runways, spawns } (cached; missing optional files → empty lists)
//   useMap(id)                       → the map the world is built for (geo frame, the map module's UI data)
//   activeMap()                      → its registry entry
import { setGeoRegion } from '../geo.js';
import { buildSpawns } from '../app/spawns.js';

const STORE = 'gokyuzu.map';
// AeroLab: register identifiers up front. Load geography and optional map code only on selection.
export function createRegionRegistry() {
  const maps = Object.create(null), routes = new Map();
  function register({ id, name, title = name, airports, prefixes = [], ...options }) {
    if (typeof id !== 'string' || !/^[a-z][a-z0-9]{1,15}$/.test(id) || id in Object.prototype || maps[id] ||
        typeof name !== 'string' || !name.trim() || !Array.isArray(prefixes) || !Array.isArray(airports) ||
        !airports.length || airports.some(k => typeof k !== 'string' || !/^[A-Z]{4}$/.test(k))) {
      throw new Error('Invalid or duplicate region: ' + id);
    }
    const keys = [...airports, ...prefixes];
    if (new Set(keys).size !== keys.length || keys.some(k => typeof k !== 'string' || !/^[A-Z0-9]+$/.test(k) || routes.has(k))) {
      throw new Error('Invalid or conflicting airport/prefix: ' + id);
    }
    if (options.prototypeRegion) options.load = () => import('./prototype.js');
    if (id !== 'sf' && typeof options.load !== 'function') throw new Error('Missing region loader: ' + id);
    for (const key of keys) routes.set(key, id);
    maps[id] = { ...options, id, name, title, airports, assets: 'assets/' + id + '/', data: 'data/' + id + '/' };
  }
  function route(value) {
    const key = /^([a-z0-9]+)-/i.exec(value || '')?.[1].toUpperCase();
    // Keep older Turkish links working, but explicit registrations (e.g. LTAC) take precedence.
    return routes.get(key) || (/^LT[A-Z]{2}-/.test(value || '') ? 'ist' : 'sf');
  }
  return { maps, register, route };
}

const registry = createRegionRegistry();
export const MAPS = registry.maps;
export const mapOfId = registry.route;
registry.register({ id: 'sf', name: 'San Francisco', title: 'San Francisco Körfezi', fogBank: true,
  airports: ['KSFO', 'KOAK', 'KNGZ'], prefixes: ['SF', 'AIR'] });
registry.register({ id: 'ist', name: 'İstanbul', airports: ['LTFM', 'LTFJ', 'LTBA'], prefixes: ['IST'],
  load: () => import('./ist.js') });
registry.register({ id: 'ank', name: 'Ankara', title: 'Ankara · Prototip · Temsili arazi', airports: ['LTAC'],
  prototypeRegion: true, preferredAircraft: 'a320neo' });
let active = MAPS.sf;
/** A map id of MAPS (own keys only: "constructor", "__proto__" … from a link or storage are not maps). */
export const isMapId = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(MAPS, id);
export const activeMap = () => active;
/** The engine's shared tables a map module may extend or replace (filled by src/app/main.js: BRIDGES, AIRPORTS, TIPS, …). */
export const mapHooks = {};

/** A missing optional file (404; S3 answers 403 for a key that does not exist). */
export const isMissing = (e) => !!e && (e.status === 404 || e.status === 403);

export function pickMap(params, resume = null) {
  const q = params.get('map');
  if (isMapId(q)) return q;
  if (params.get('mission')) return mapOfId(params.get('mission'));
  if (resume && resume.aircraft) return isMapId(resume.map) ? resume.map : 'sf';
  if (params.get('aircraft')) return mapOfId(params.get('spawn'));
  return storedMap();
}
export function storedMap() { try { const v = localStorage.getItem(STORE); return isMapId(v) ? v : 'sf'; } catch { return 'sf'; } }
export function rememberMap(id) { try { localStorage.setItem(STORE, id); } catch { /* private mode */ } }

const loaded = Object.create(null);
/** Runways, spawns and the map module (other maps); every file but region.json may be missing while a map is built. */
export function loadMap(id, loader) {
  if (!isMapId(id)) id = 'sf';
  if (!loaded[id]) {
    const map = MAPS[id];
    loaded[id] = (async () => {
      if (!map.load) return { map, runways: await loader.loadJSON(map.data + 'runways.json'), spawns: null };
      const [module, region, runways] = await Promise.all([map.load(), loader.loadJSON(map.data + 'region.json'),
        loader.loadJSON(map.data + 'runways.json').catch((e) => { if (!map.prototypeRegion && isMissing(e)) return { airports: [] }; throw e; })]);
      const mod = map.prototypeRegion ? module.createPrototype(map, region, runways) : module;
      if (runways.magneticDeclination == null) runways.magneticDeclination = mod.MAP.declination;
      mod.register(mapHooks);
      Object.assign(map, mod.MAP, { region, module: mod, spawns: mod.buildSpawns(runways) });
      return { map, runways, spawns: map.spawns };
    })();
    loaded[id].catch(() => { loaded[id] = null; });
  }
  return loaded[id].then((d) => ({ ...d, spawns: d.spawns || buildSpawns(d.runways) }));
}

/** The map the flight happens on (after loadMap): geo frame, the map module's UI data. Once per page. */
export function useMap(id) {
  active = isMapId(id) ? MAPS[id] : MAPS.sf;
  if (active.module) { setGeoRegion(active.region, active.module.utm); active.module.activate(mapHooks); }
  return active;
}
