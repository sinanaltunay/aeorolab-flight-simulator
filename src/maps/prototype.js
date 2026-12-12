// AeroLab single-strip preview. No remote imagery or invented navigation aids.
import { createUtm } from './utm.js';

async function schematic(local) {
  const canvas = document.createElement('canvas');
  const width = canvas.width = 512, height = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#203934';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#304944';
  for (let i = 0; i < width; i += 32) {
    ctx.fillRect(i, 0, 1, height);
    ctx.fillRect(0, i, width, 1);
  }
  const img = new Image();
  img.src = canvas.toDataURL();
  await img.decode();
  return { img, meta: { ...local, width, height } };
}

export function createPrototype(map, region, { airports }) {
  const [airport] = airports;
  if (region.id !== map.id || region.status !== 'prototype' || airports.length !== 1 ||
      airport.icao !== map.airports[0] || airport.runways.length !== 1 || !region.spawns?.length) {
    throw new Error('Invalid prototype data: ' + map.id);
  }
  let image;
  return {
    utm: createUtm(region.crs),
    MAP: {
      defaultSpawns: { a320neo: region.spawns[0].id },
      mapImage: () => image ||= schematic(region.local),
      sceneSVG: () => '', lineSVG: () => '', drawPlaces() {},
      regionName: () => map.title, shareTitle: map.title,
      creditsLine: region.source.split(' @ ')[0] + ' · Temsili arazi',
      credits: [['Pist verisi', region.source], ['Arazi ve işaretler', 'Temsili · Seyrüsefer için kullanmayın']],
    },
    buildSpawns: () => region.spawns,
    register({ AIRPORTS, AIRPORT_ORDER }) {
      if (!AIRPORTS) return;
      AIRPORTS[airport.icao] = { code: airport.code, name: airport.name, short: region.name };
      if (!AIRPORT_ORDER.includes(airport.icao)) AIRPORT_ORDER.push(airport.icao);
    },
    activate({ BRIDGES, TIPS, TOUCH_TIPS, TOWERS, setNavData }) {
      BRIDGES.length = 0;
      for (const key of Object.keys(TOWERS)) delete TOWERS[key];
      for (const list of [TIPS, TOUCH_TIPS]) {
        list.splice(0, list.length, ...list.filter(t => !/Golden Gate|SFO|Alcatraz|Sutro|San Francisco/.test(t)), map.title);
      }
      const steerpoints = airport.runways[0].ends.map((end, i) =>
        ({ n: i + 1, name: airport.icao + ' ' + end.ident, x: end.x, z: end.z, elev: end.elevation }));
      setNavData({ origin: airport.icao, landmarks: [], traffic: [], ils: {}, steerpoints });
    },
  };
}
