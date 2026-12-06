// World generation for VOIDLIGHT.
// Layout is fully seeded: the same seed always builds the same star map,
// asteroid belt, nebulae and surface terrain. No unseeded randomness here.

import { CONFIG, CANVAS_W, CANVAS_H, CENTER_X, CENTER_Y } from './config.js';
import { mulberry32 } from './random.js';

// Build a fresh world object for a seed. Positions are computed from the
// static orbit definitions plus a small seeded jitter, so every planet
// keeps its identity while the exact layout varies per seed.
function buildWorld(seed) {
  const rng = mulberry32(seed);
  const jitter = (amount) => (rng() - 0.5) * amount;

  // Parallax background stars (three depth layers).
  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({
      x: rng() * CANVAS_W,
      y: rng() * CANVAS_H,
      size: 0.6 + rng() * 1.8,
      layer: 1 + Math.floor(rng() * 3),
      twinkle: rng() * Math.PI * 2,
    });
  }

  // Soft nebula blobs, seeded positions and hues.
  const nebulae = [];
  const nebulaColors = ['#2a1e5c', '#0d3a4d', '#4d1e3a', '#1e3a2a'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * CANVAS_W,
      y: rng() * CANVAS_H,
      radius: 130 + rng() * 190,
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  const planets = CONFIG.PLANETS.map((def) => {
    const angle = def.angle + jitter(0.35);
    const radius = def.orbitRadius + jitter(14);
    return {
      ...def,
      angle,
      orbitRadius: radius,
      x: CENTER_X + Math.cos(angle) * radius,
      y: CENTER_Y + Math.sin(angle) * radius,
      surveyed: false,
      landed: false,
      samplesCollected: 0,
      ring: def.kind === 'gas giant' || def.kind === 'ruins',
      bands: def.kind === 'gas giant' ? 5 : 0,
    };
  });

  const stationDef = CONFIG.STATION;
  const stationAngle = stationDef.angle + jitter(0.3);
  const station = {
    ...stationDef,
    angle: stationAngle,
    x: CENTER_X + Math.cos(stationAngle) * stationDef.orbitRadius,
    y: CENTER_Y + Math.sin(stationAngle) * stationDef.orbitRadius,
    surveyed: false,
  };

  const anomalies = CONFIG.ANOMALIES.map((def) => {
    const angle = def.angle + jitter(0.4);
    return {
      ...def,
      angle,
      x: CENTER_X + Math.cos(angle) * def.orbitRadius,
      y: CENTER_Y + Math.sin(angle) * def.orbitRadius,
      surveyed: false,
    };
  });

  // Asteroid belt: a ring of rocks between Mirell and Veyl.
  const belt = CONFIG.ASTEROID_BELT;
  const asteroids = [];
  for (let i = 0; i < belt.count; i++) {
    const angle = rng() * Math.PI * 2;
    const r = belt.radius + (rng() - 0.5) * belt.width;
    asteroids.push({
      x: CENTER_X + Math.cos(angle) * r,
      y: CENTER_Y + Math.sin(angle) * r,
      size: belt.minSize + rng() * (belt.maxSize - belt.minSize),
      angle,
      spin: (rng() - 0.5) * 0.6,
    });
  }

  return {
    seed,
    star: { ...CONFIG.STAR, x: CENTER_X, y: CENTER_Y },
    planets,
    station,
    anomalies,
    asteroids,
    stars,
    nebulae,
    // All bodies the player can click / scan, in one list.
    allBodies() {
      return [...this.planets, this.station, ...this.anomalies];
    },
    surveyedPlanetCount() {
      return this.planets.filter((p) => p.surveyed).length;
    },
  };
}

// Generate a deterministic surface scene for landing on a planet.
// Returns terrain for the surface mode: craters, rocks and sample nodes.
export function createSurface(planet, seed) {
  const rng = mulberry32(seed * 7919 + planet.name.length * 131 + 17);
  const craters = [];
  for (let i = 0; i < 9; i++) {
    craters.push({
      x: 60 + rng() * (CANVAS_W - 120),
      y: 470 + rng() * 190,
      radius: 14 + rng() * 42,
    });
  }
  const rocks = [];
  for (let i = 0; i < 7; i++) {
    rocks.push({
      x: 80 + rng() * (CANVAS_W - 160),
      y: 500 + rng() * 160,
      size: 12 + rng() * 20,
    });
  }
  // Sample nodes: 2-3 glowing markers, count from the planet definition.
  const nodeCount = Math.max(2, Math.min(3, planet.samplesNeeded || 2));
  const nodes = [];
  for (let i = 0; i < nodeCount; i++) {
    nodes.push({
      x: 180 + rng() * (CANVAS_W - 360),
      y: 500 + rng() * 150,
      collected: false,
      pulse: rng() * Math.PI * 2,
    });
  }
  return {
    planetId: planet.id,
    planetName: planet.name,
    groundColor: planet.groundColor || planet.colorDark,
    groundLight: planet.color,
    skyTop: planet.colorDark,
    craters,
    rocks,
    nodes,
    // Lander touchdown point (rover starts beside it).
    landerX: CANVAS_W / 2,
    landerY: 560,
  };
}

// Create a world with a reset(seed) method, as the game loop expects.
export function createWorld(seed) {
  const world = buildWorld(seed);
  world.reset = function reset(newSeed) {
    const fresh = buildWorld(newSeed);
    for (const key of Object.keys(fresh)) {
      if (key !== 'reset') world[key] = fresh[key];
    }
    world.seed = newSeed;
    return world;
  };
  return world;
}
