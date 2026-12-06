// VOIDLIGHT - Survey of the Aurelia Reach
// Game loop and state machine:
//   title -> starmap -> surface -> win / gameover
// Ship flight uses inertial physics; the rover drives on planet surfaces.

import { CONFIG, CANVAS_W, CANVAS_H, CENTER_X, CENTER_Y, DEFAULT_SEED } from './config.js';
import { createWorld, createSurface } from './world.js';
import { Input, pickBodyAt } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { mulberry32 } from './random.js';

// ---- Sound: tiny WebAudio beeps, created only after user interaction. ----
class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch (err) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  beep(freq, duration, type, volume) {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq || 440;
      gain.gain.setValueAtTime(volume || 0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + (duration || 0.15));
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + (duration || 0.15));
    } catch (err) {
      // Sound is cosmetic; never let it break the game.
    }
  }

  scanDone() { this.beep(880, 0.2, 'sine', 0.14); this.beep(1320, 0.25, 'sine', 0.1); }
  collect() { this.beep(660, 0.12, 'triangle', 0.14); }
  alarm() { this.beep(180, 0.3, 'square', 0.08); }
  dock() { this.beep(520, 0.15, 'sine', 0.12); }
}

// ---- Game state ----------------------------------------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sound = new Sound();

let world = createWorld(DEFAULT_SEED);

export const game = {
  state: 'title', // title | starmap | surface | win | gameover
  seed: DEFAULT_SEED,
  time: 0,
  elapsed: 0,
  solNumber: 1,
  ship: { x: 0, y: 0, vx: 0, vy: 0, angle: 0, thrusting: false },
  navTarget: null,
  selected: null,
  scanning: null, // { target, progress }
  fuel: CONFIG.RESOURCES.fuelStart,
  hull: CONFIG.RESOURCES.hullStart,
  credits: CONFIG.RESOURCES.creditsStart,
  samples: 0,
  surveyPct: 0,
  log: [],
  showLog: false,
  prompt: '',
  docked: false,
  skimming: false,
  skimLogged: false,
  collisionTimer: 0,
  gameoverReason: '',
  particles: [],
  rng: mulberry32(DEFAULT_SEED),
  frozen: false, // screenshot mode: render a fixed scene, no simulation
  surveyLocked: false, // screenshot mode: keep the staged survey value
  surface: null, // { planet, terrain }
  rover: { x: 0, y: 0 },
  roverBattery: 100,
  surfaceSamples: 0,
  surfaceTarget: 0,
};

function resetShipNearStation() {
  const s = world.station;
  game.ship.x = s.x + 70;
  game.ship.y = s.y + 40;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.angle = -0.6;
  game.ship.thrusting = false;
}

function addLog(title, text, reward) {
  game.log.push({ sol: game.solNumber, title, text, reward: reward || 0 });
  if (game.log.length > 40) game.log.shift();
}

// Survey progress: each planet contributes one sixth of the total.
// A scan earns 60% of a planet share; collecting its surface samples
// (on the four landable worlds) earns the remaining 40%.
function recomputeSurvey() {
  if (game.surveyLocked) return;
  let total = 0;
  for (const p of world.planets) {
    let share = 0;
    if (p.surveyed) share += 0.6;
    if (p.landable && p.samplesNeeded > 0) {
      share += 0.4 * Math.min(1, p.samplesCollected / p.samplesNeeded);
    } else if (p.surveyed) {
      share += 0.4;
    }
    total += share;
  }
  game.surveyPct = Math.round((total / CONFIG.WIN_PLANET_COUNT) * 100);
}

function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function nearestBody(x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const b of world.allBodies()) {
    const d = distance(x, y, b.x, b.y);
    if (d < bestD) {
      best = b;
      bestD = d;
    }
  }
  return best;
}

function spawnExhaust() {
  const s = game.ship;
  const backX = s.x - Math.cos(s.angle) * 14;
  const backY = s.y - Math.sin(s.angle) * 14;
  game.particles.push({
    x: backX,
    y: backY,
    vx: -Math.cos(s.angle) * 60 + (game.rng() - 0.5) * 30,
    vy: -Math.sin(s.angle) * 60 + (game.rng() - 0.5) * 30,
    life: 0.5,
    maxLife: 0.5,
    size: 2 + game.rng() * 2,
    color: '#ff9a3c',
  });
  if (game.particles.length > 120) game.particles.splice(0, game.particles.length - 120);
}

function updateParticles(dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

// ---- Scanning, landing, docking ------------------------------------------

function startScan(target) {
  if (game.scanning || target.surveyed) return;
  game.scanning = { target, progress: 0 };
  sound.beep(440, 0.1, 'sine', 0.1);
}

function completeScan() {
  const target = game.scanning.target;
  game.scanning = null;
  target.surveyed = true;
  const reward = target.reward || 0;
  game.credits += reward;
  if (target.id === 'jorunn' || target.kind === 'gas giant') {
    addLog('Scanned ' + target.name, target.discovery, reward);
  } else if (target.id === 'beacon') {
    addLog('Scanned Beacon Station', target.discovery, 0);
  } else {
    addLog('Scanned ' + target.name, target.discovery, reward);
  }
  recomputeSurvey();
  sound.scanDone();
}

function enterSurface(planet) {
  game.surface = { planet, terrain: createSurface(planet, game.seed) };
  game.rover.x = game.surface.terrain.landerX - 70;
  game.rover.y = 600;
  game.roverBattery = CONFIG.ROVER.batteryMax;
  game.surfaceSamples = planet.samplesCollected;
  game.surfaceTarget = planet.samplesNeeded;
  game.state = 'surface';
  game.navTarget = null;
  game.scanning = null;
  addLog('Landed on ' + planet.name, 'Rover deployed. Collect ' + planet.samplesNeeded + ' samples, then return to the lander.', 0);
  sound.dock();
}

function exitSurface() {
  const planet = game.surface.planet;
  planet.samplesCollected = game.surfaceSamples;
  planet.landed = true;
  // Put the ship back in orbit just outside the planet.
  game.ship.x = planet.x + planet.size + 50;
  game.ship.y = planet.y - 40;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.fuel = Math.max(0, game.fuel - 2);
  game.surface = null;
  game.state = 'starmap';
  recomputeSurvey();
  addLog('Returned to orbit', 'Left ' + planet.name + ' with ' + planet.samplesCollected + ' / ' + planet.samplesNeeded + ' samples.', 0);
  sound.dock();
}

function tryDock() {
  game.docked = true;
  sound.dock();
  addLog('Docked at Beacon Station', 'Beacon Station: fuel, repairs and a warm bunk. Press F to refuel, Q to undock.', 0);
  if (game.surveyPct >= 100) {
    game.state = 'win';
    sound.scanDone();
  }
}

function refuel() {
  const cost = CONFIG.RESOURCES.refuelCost;
  if (game.credits < cost) {
    game.prompt = 'Not enough credits to refuel (' + cost + ' needed).';
    sound.alarm();
    return;
  }
  if (game.fuel >= CONFIG.RESOURCES.fuelMax) {
    game.prompt = 'Fuel tank already full.';
    return;
  }
  game.credits -= cost;
  game.fuel = CONFIG.RESOURCES.fuelMax;
  addLog('Refuelled at Beacon Station', 'Tank filled for ' + cost + ' credits.', 0);
  sound.dock();
}

function gameOver(reason) {
  game.state = 'gameover';
  game.gameoverReason = reason;
  sound.alarm();
}

// ---- Restart ---------------------------------------------------------------

function restart(seed) {
  world.reset(seed || DEFAULT_SEED);
  game.seed = seed || DEFAULT_SEED;
  game.rng = mulberry32(game.seed);
  game.state = 'starmap';
  game.elapsed = 0;
  game.solNumber = 1;
  game.fuel = CONFIG.RESOURCES.fuelStart;
  game.hull = CONFIG.RESOURCES.hullStart;
  game.credits = CONFIG.RESOURCES.creditsStart;
  game.samples = 0;
  game.surveyPct = 0;
  game.surveyLocked = false;
  game.log = [];
  game.showLog = false;
  game.prompt = '';
  game.docked = false;
  game.skimming = false;
  game.skimLogged = false;
  game.collisionTimer = 0;
  game.navTarget = null;
  game.selected = null;
  game.scanning = null;
  game.particles = [];
  game.surface = null;
  game.frozen = false;
  resetShipNearStation();
  addLog('Survey begins', 'Left Beacon Station to chart the Aurelia Reach. Six worlds await.', 0);
}

// ---- Update -----------------------------------------------------------------

function updateStarmap(dt) {
  const ship = game.ship;
  const S = CONFIG.SHIP;
  const R = CONFIG.RESOURCES;

  game.elapsed += dt;
  game.solNumber = 1 + Math.floor(game.elapsed / CONFIG.CLOCK.secondsPerSol);
  game.collisionTimer = Math.max(0, game.collisionTimer - dt);

  // Mouse click: select a body, or set a navigation target.
  const click = input.consumeClick();
  if (click && !game.docked) {
    sound.ensure();
    const body = pickBodyAt(world.allBodies(), click.x, click.y, 30);
    if (body) {
      game.selected = body;
      game.navTarget = { x: body.x, y: body.y };
    } else {
      game.selected = null;
      game.navTarget = { x: click.x, y: click.y };
    }
  }

  // Keyboard thrust (WASD / arrows).
  let ax = 0;
  let ay = 0;
  if (!game.docked) {
    if (input.isDown('KeyW') || input.isDown('ArrowUp')) ay -= 1;
    if (input.isDown('KeyS') || input.isDown('ArrowDown')) ay += 1;
    if (input.isDown('KeyA') || input.isDown('ArrowLeft')) ax -= 1;
    if (input.isDown('KeyD') || input.isDown('ArrowRight')) ax += 1;
  }
  const braking = input.isDown('Space');

  // Autopilot: thrust toward the navigation target, stop on arrival.
  if (game.navTarget && ax === 0 && ay === 0 && !game.docked) {
    const d = distance(ship.x, ship.y, game.navTarget.x, game.navTarget.y);
    if (d < S.autopilotArrive) {
      game.navTarget = null;
    } else {
      const nx = (game.navTarget.x - ship.x) / d;
      const ny = (game.navTarget.y - ship.y) / d;
      ax = nx;
      ay = ny;
      ship.angle = Math.atan2(ny, nx);
    }
  }

  const thrusting = (ax !== 0 || ay !== 0) && game.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    const len = Math.sqrt(ax * ax + ay * ay);
    const power = game.navTarget && ax !== 0 && ay !== 0 && input.keys.size === 0
      ? S.autopilotThrust
      : S.thrust;
    ship.vx += (ax / len) * power * dt;
    ship.vy += (ay / len) * power * dt;
    if (ax !== 0 || ay !== 0) ship.angle = Math.atan2(ay, ax);
    game.fuel = Math.max(0, game.fuel - S.fuelBurnThrust * dt);
    spawnExhaust();
  }
  if (braking && !game.docked) {
    const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    if (speed > 0) {
      const dec = Math.min(speed, S.brake * dt);
      ship.vx -= (ship.vx / speed) * dec;
      ship.vy -= (ship.vy / speed) * dec;
    }
  }
  // Cap speed and apply drag-free drift.
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > S.maxSpeed) {
    ship.vx = (ship.vx / speed) * S.maxSpeed;
    ship.vy = (ship.vy / speed) * S.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Keep the ship inside the map; bounce softly off the edges.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > CANVAS_W - 20) { ship.x = CANVAS_W - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 110) { ship.y = 110; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CANVAS_H - 20) { ship.y = CANVAS_H - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Idle fuel drain (life support).
  game.fuel = Math.max(0, game.fuel - S.fuelBurnIdle * dt);

  // Star gravity hazard: flying into the star burns the hull.
  if (distance(ship.x, ship.y, CENTER_X, CENTER_Y) < CONFIG.STAR.radius + 14) {
    game.hull = Math.max(0, game.hull - 12 * dt);
    game.prompt = 'WARNING: too close to Aurelia — hull burning!';
  }

  // Asteroid collisions.
  if (game.collisionTimer <= 0) {
    for (const a of world.asteroids) {
      if (distance(ship.x, ship.y, a.x, a.y) < a.size + CONFIG.SHIP.radius) {
        game.hull = Math.max(0, game.hull - R.asteroidDamage);
        game.collisionTimer = S.collisionCooldown;
        ship.vx = -ship.vx * 0.6;
        ship.vy = -ship.vy * 0.6;
        sound.alarm();
        addLog('Asteroid strike', 'Hull took ' + R.asteroidDamage + ' damage in the belt.', 0);
        break;
      }
    }
  }

  // Gas-giant skimming: free fuel at Jorunn, with hull strain.
  const jorunn = world.planets.find((p) => p.id === 'jorunn');
  const skimDist = distance(ship.x, ship.y, jorunn.x, jorunn.y);
  game.skimming = skimDist < jorunn.size + S.skimRange && skimDist > jorunn.size + 6;
  if (game.skimming) {
    game.fuel = Math.min(R.fuelMax, game.fuel + R.skimFuelRate * dt);
    game.hull = Math.max(0, game.hull - R.skimHullRate * dt);
    if (!game.skimLogged) {
      game.skimLogged = true;
      addLog('Skimming Jorunn', 'Scooping hydrogen from the giant’s edge. Free fuel, but the winds bite.', 0);
    }
  } else {
    game.skimLogged = false;
  }

  // Scanning progress.
  if (game.scanning) {
    const t = game.scanning.target;
    if (distance(ship.x, ship.y, t.x, t.y) > S.scanRange + 80) {
      game.scanning = null;
      game.prompt = 'Scan interrupted — drifted out of range.';
    } else {
      game.scanning.progress += dt / CONFIG.SCAN.duration;
      if (game.scanning.progress >= 1) completeScan();
    }
  }

  // Context prompt + E interaction.
  const near = nearestBody(ship.x, ship.y, S.scanRange + 40);
  game.prompt = '';
  if (game.docked) {
    game.prompt = 'Docked — F refuel (' + R.refuelCost + ' cr)  •  Q undock' + (game.surveyPct >= 100 ? '  •  Survey complete!' : '');
    if (input.wasPressed('KeyF')) refuel();
    if (input.wasPressed('KeyQ')) {
      game.docked = false;
      ship.x = world.station.x + 60;
      ship.y = world.station.y + 30;
      sound.dock();
    }
  } else if (game.skimming) {
    game.prompt = 'Skimming Jorunn — free fuel, hull strain. Pull away to stop.';
  } else if (near) {
    if (near.id === 'beacon') {
      game.prompt = 'Press E to dock at Beacon Station';
      if (input.wasPressed('KeyE')) tryDock();
    } else if (near.landable && distance(ship.x, ship.y, near.x, near.y) < S.landRange) {
      game.prompt = near.surveyed
        ? 'Press E to land on ' + near.name + ' (surface samples)'
        : 'Press E to scan ' + near.name;
      if (input.wasPressed('KeyE')) {
        if (!near.surveyed) startScan(near);
        else enterSurface(near);
      }
    } else if (!near.surveyed) {
      game.prompt = 'Press E to scan ' + near.name;
      if (input.wasPressed('KeyE')) startScan(near);
    } else if (near.landable) {
      game.prompt = near.name + ' surveyed — fly closer to land (samples ' + near.samplesCollected + '/' + near.samplesNeeded + ')';
      if (input.wasPressed('KeyE') && distance(ship.x, ship.y, near.x, near.y) < S.landRange) enterSurface(near);
    } else {
      game.prompt = near.name + ' surveyed ✓';
    }
  }

  // Win check is on docking; fail checks run every frame.
  if (game.hull <= 0) {
    gameOver('Hull breached. The Reach keeps its silence.');
  } else if (game.fuel <= 0 && speed < 12 && !game.docked && !game.skimming) {
    gameOver('Out of fuel, adrift in the dark between worlds.');
  }
  updateParticles(dt);
}

function updateSurface(dt) {
  const R = CONFIG.ROVER;
  const rover = game.rover;
  let mx = 0;
  let my = 0;
  if (input.isDown('KeyA') || input.isDown('ArrowLeft')) mx -= 1;
  if (input.isDown('KeyD') || input.isDown('ArrowRight')) mx += 1;
  if (input.isDown('KeyW') || input.isDown('ArrowUp')) my -= 1;
  if (input.isDown('KeyS') || input.isDown('ArrowDown')) my += 1;
  const moving = (mx !== 0 || my !== 0) && game.roverBattery > 0;
  if (moving) {
    const len = Math.sqrt(mx * mx + my * my);
    rover.x += (mx / len) * R.speed * dt;
    rover.y += (my / len) * R.speed * 0.7 * dt;
    game.roverBattery = Math.max(0, game.roverBattery - R.batteryDrain * dt);
  }
  rover.x = Math.max(40, Math.min(CANVAS_W - 40, rover.x));
  rover.y = Math.max(480, Math.min(680, rover.y));

  const landerDist = distance(rover.x, rover.y, game.surface.terrain.landerX, game.surface.terrain.landerY);
  game.prompt = '';
  // Nearest uncollected sample node.
  let nearNode = null;
  let nearD = R.collectRange;
  for (const n of game.surface.terrain.nodes) {
    if (n.collected) continue;
    const d = distance(rover.x, rover.y, n.x, n.y);
    if (d < nearD) {
      nearNode = n;
      nearD = d;
    }
  }
  if (nearNode) {
    game.prompt = 'Press E to collect sample';
    if (input.wasPressed('KeyE')) {
      nearNode.collected = true;
      game.surfaceSamples += 1;
      game.samples += 1;
      game.credits += R.sampleValue;
      addLog('Sample collected', 'Sample from ' + game.surface.planet.name + ' secured for the archive.', R.sampleValue);
      sound.collect();
      recomputeSurvey();
    }
  } else if (landerDist < 90) {
    game.prompt = 'Press Q to return to orbit';
  } else if (game.surfaceSamples >= game.surfaceTarget) {
    game.prompt = 'All samples collected — return to the lander (Q)';
  }
  if (input.wasPressed('KeyQ') && landerDist < 120) exitSurface();
  if (game.roverBattery <= 0) game.prompt = 'Rover battery empty — return to the lander (Q)';
}

function update(dt) {
  game.time += dt;
  if (game.frozen) return; // screenshot mode: fixed scene, no simulation

  if (input.wasPressed('KeyL')) {
    if (game.state !== 'title') {
      game.showLog = !game.showLog;
      sound.ensure();
    }
  }
  if (input.wasPressed('KeyM')) {
    sound.muted = !sound.muted;
    sound.ensure();
  }
  if (input.wasPressed('Escape')) game.showLog = false;

  if (game.state === 'title') {
    if (input.wasPressed('Enter') || input.hasClick()) {
      input.consumeClick();
      sound.ensure();
      sound.beep(520, 0.12, 'sine', 0.12);
      restart(DEFAULT_SEED);
    }
    return;
  }
  if (game.state === 'win' || game.state === 'gameover') {
    if (input.wasPressed('KeyR')) restart(DEFAULT_SEED);
    return;
  }
  if (game.state === 'surface') {
    updateSurface(dt);
    return;
  }
  updateStarmap(dt);
}

// ---- Boot -------------------------------------------------------------------

resetShipNearStation();
addLog('Survey begins', 'Left Beacon Station to chart the Aurelia Reach. Six worlds await.', 0);

// Screenshot mode (deterministic staged scenes) takes over the live state.
applyShot(game, world, { createSurface, addLog, recomputeSurvey });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  update(dt);
  render(ctx, game, world, game.time);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
