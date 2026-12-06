// Deterministic screenshot mode for VOIDLIGHT.
// Reads ?shot= and ?seed= from the URL and stages a fixed scene so a
// headless browser captures the same frame on every run with one seed.
// No real time is used: positions, particles and log entries are all
// derived from the seed. Returns the shot name, or null when no shot
// was requested (normal play).

import { mulberry32 } from './random.js';

export function parseShotQuery(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  const seedRaw = parseInt(params.get('seed') || '1', 10);
  const seed = Number.isFinite(seedRaw) ? seedRaw : 1;
  return { shot, seed };
}

// Stage a fixed exhaust trail behind the ship from a seeded RNG.
function stageExhaustTrail(game, count) {
  const rng = mulberry32(game.seed * 31 + 7);
  const s = game.ship;
  game.particles = [];
  for (let i = 0; i < count; i++) {
    const back = 16 + i * 9;
    game.particles.push({
      x: s.x - Math.cos(s.angle) * back + (rng() - 0.5) * 10,
      y: s.y - Math.sin(s.angle) * back + (rng() - 0.5) * 10,
      vx: 0,
      vy: 0,
      life: 0.5 - i * 0.02,
      maxLife: 0.5,
      size: 2 + rng() * 2.5,
      color: i % 3 === 0 ? '#ffd98a' : '#ff9a3c',
    });
  }
}

function stageLogEntries(game, addLog) {
  game.log = [];
  addLog('Scanned Kethra', 'Wind-carved dunes hide fossil reefs: Kethra was once an ocean world.', 30);
  addLog('Scanned Thessa', 'Beneath Thessa’s ice shell, a dark ocean glows with microbial light.', 30);
  addLog('Landed on Thessa', 'Rover deployed. Collect 2 samples, then return to the lander.', 0);
  addLog('Sample collected', 'Sample from Thessa secured for the archive.', 25);
  addLog('Scanned Pyrrhos', 'Pyrrhos erupts on a clockwork cycle; its basalt glass traps ancient air.', 30);
  addLog('Wreck of the Meridian', 'The Meridian’s black box survived: her crew mapped Veyl first, then vanished.', 45);
}

// game: the live game object from main.js.
// world: the live world object (already built for the default seed).
// helpers: { createSurface, addLog, recomputeSurvey } from main.js.
export function applyShot(game, world, helpers) {
  if (typeof window === 'undefined' || !window.location) return null;
  const { shot, seed } = parseShotQuery(window.location.search);
  if (!shot) return null;

  const { createSurface, addLog } = helpers || {};
  if (seed !== game.seed) {
    world.reset(seed);
    game.seed = seed;
  }
  game.time = 4.2; // fixed render clock so twinkle and pulses are stable
  game.frozen = true; // no simulation: the staged frame stays put
  game.showLog = false;
  game.docked = false;
  game.scanning = null;
  game.navTarget = null;
  game.selected = null;

  const pyrrhos = world.planets.find((p) => p.id === 'pyrrhos');
  const thessa = world.planets.find((p) => p.id === 'thessa');

  if (shot === 'start') {
    game.state = 'title';
    game.ship.x = world.station.x + 70;
    game.ship.y = world.station.y + 40;
    game.ship.angle = -0.6;
    game.ship.thrusting = false;
    game.fuel = 78;
    game.hull = 100;
    game.credits = 40;
    game.samples = 0;
    game.surveyPct = 0;
    return 'start';
  }

  if (shot === 'map') {
    game.state = 'starmap';
    // Ship parked beside the lava world Pyrrhos, engine lit, mid-scan.
    game.ship.x = pyrrhos.x - pyrrhos.size - 95;
    game.ship.y = pyrrhos.y + 55;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.angle = Math.atan2(pyrrhos.y - game.ship.y, pyrrhos.x - game.ship.x);
    game.ship.thrusting = true;
    game.selected = pyrrhos;
    game.scanning = { target: pyrrhos, progress: 0.45 };
    game.fuel = 62;
    game.hull = 88;
    game.credits = 105;
    game.samples = 2;
    game.surveyPct = 34;
    game.surveyLocked = true;
    game.solNumber = 3;
    game.prompt = 'Scanning Pyrrhos — hold position…';
    stageExhaustTrail(game, 14);
    game.log = [];
    addLog('Scanned Kethra', 'Wind-carved dunes hide fossil reefs: Kethra was once an ocean world.', 30);
    addLog('Scanned Thessa', 'Beneath Thessa’s ice shell, a dark ocean glows with microbial light.', 30);
    addLog('Sample collected', 'Sample from Thessa secured for the archive.', 25);
    return 'map';
  }

  if (shot === 'surface') {
    game.state = 'surface';
    game.surface = { planet: thessa, terrain: createSurface(thessa, seed) };
    game.rover.x = 700;
    game.rover.y = 600;
    game.roverBattery = 76;
    game.surfaceSamples = 1;
    game.surfaceTarget = thessa.samplesNeeded;
    game.fuel = 58;
    game.hull = 88;
    game.credits = 105;
    game.samples = 1;
    game.surveyPct = 34;
    game.surveyLocked = true;
    game.solNumber = 3;
    game.prompt = 'Press E to collect sample';
    game.log = [];
    addLog('Scanned Thessa', 'Beneath Thessa’s ice shell, a dark ocean glows with microbial light.', 30);
    addLog('Landed on Thessa', 'Rover deployed. Collect 2 samples, then return to the lander.', 0);
    return 'surface';
  }

  if (shot === 'log') {
    game.state = 'starmap';
    game.showLog = true;
    game.ship.x = world.station.x + 70;
    game.ship.y = world.station.y + 40;
    game.ship.angle = -0.6;
    game.ship.thrusting = false;
    game.fuel = 62;
    game.hull = 88;
    game.credits = 175;
    game.samples = 3;
    game.surveyPct = 52;
    game.surveyLocked = true;
    game.solNumber = 4;
    stageLogEntries(game, addLog);
    return 'log';
  }

  // Unknown shot name: fall back to the title scene.
  game.state = 'title';
  return shot;
}
