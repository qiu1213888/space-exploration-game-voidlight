// VOIDLIGHT - Survey of the Aurelia Reach
// Central tuning and static data. Every number the game uses lives here
// so balance can be adjusted without touching game logic.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const CENTER_X = CANVAS_W / 2;
export const CENTER_Y = CANVAS_H / 2;
export const DEFAULT_SEED = 1;

// Win: survey all 6 planets, then dock at Beacon Station.
// Lose: hull reaches 0, or fuel reaches 0 while adrift with no way to move.
export const WIN_PLANET_COUNT = 6;

export const SHIP = {
  radius: 14,
  thrust: 260,          // px per second squared
  maxSpeed: 320,        // px per second
  brake: 300,           // deceleration when braking
  autopilotThrust: 220,
  autopilotArrive: 26,  // px from target where autopilot stops
  fuelBurnThrust: 2.6,  // fuel units per second while thrusting
  fuelBurnIdle: 0.15,   // slow life-support drain
  scanRange: 150,       // px from a body centre where scanning is allowed
  landRange: 110,       // px from a landable planet where landing is allowed
  dockRange: 90,        // px from the station where docking is allowed
  skimRange: 70,        // extra px beyond a gas giant where skimming works
  collisionCooldown: 1.0,
};

export const ROVER = {
  radius: 12,
  speed: 170,           // px per second on the surface
  batteryMax: 100,
  batteryDrain: 0.55,   // per second while driving
  collectRange: 46,     // px from a sample node where E collects it
  sampleValue: 25,      // credits earned per surface sample
};

export const RESOURCES = {
  fuelMax: 100,
  fuelStart: 78,
  hullMax: 100,
  hullStart: 100,
  creditsStart: 40,
  refuelCost: 20,       // credits for a full tank at the station
  refuelAmount: 100,    // fuel restored by a full refuel
  scanReward: 30,       // credits earned per completed planet scan
  anomalyReward: 45,    // credits earned per anomaly / wreck scan
  asteroidDamage: 9,    // hull lost per asteroid hit
  skimFuelRate: 9,      // free fuel per second while skimming a gas giant
  skimHullRate: 1.6,    // hull lost per second while skimming (risk)
};

export const CLOCK = {
  secondsPerSol: 45,    // one in-game day passes every 45 real seconds
};

export const SCAN = {
  duration: 2.2,        // seconds to complete one scan
};

// Static definitions for the six survey worlds. Orbit radius is in px
// from the star; angle is the starting orbital angle in radians.
// Each planet has a distinct palette, a discovery story and a reward.
export const PLANETS = [
  {
    id: 'kethra',
    name: 'Kethra',
    kind: 'desert',
    color: '#e0a458',
    colorDark: '#8a5a24',
    groundColor: '#7a4a1e',
    accent: '#ffd98a',
    orbitRadius: 150,
    angle: 0.6,
    size: 26,
    landable: true,
    samplesNeeded: 2,
    discovery: 'Wind-carved dunes hide fossil reefs: Kethra was once an ocean world.',
    reward: 30,
  },
  {
    id: 'thessa',
    name: 'Thessa',
    kind: 'ice',
    color: '#a8d8f0',
    colorDark: '#4a7ba6',
    groundColor: '#2f5678',
    accent: '#e8f6ff',
    orbitRadius: 215,
    angle: 2.4,
    size: 22,
    landable: true,
    samplesNeeded: 2,
    discovery: 'Beneath Thessa’s ice shell, a dark ocean glows with microbial light.',
    reward: 30,
  },
  {
    id: 'pyrrhos',
    name: 'Pyrrhos',
    kind: 'lava',
    color: '#e8542a',
    colorDark: '#6e1408',
    groundColor: '#4a0d05',
    accent: '#ffb347',
    orbitRadius: 285,
    angle: 4.2,
    size: 24,
    landable: true,
    samplesNeeded: 2,
    discovery: 'Pyrrhos erupts on a clockwork cycle; its basalt glass traps ancient air.',
    reward: 30,
  },
  {
    id: 'mirell',
    name: 'Mirell',
    kind: 'ocean',
    color: '#2a9db8',
    colorDark: '#0d4d63',
    groundColor: '#0a3d52',
    accent: '#7fe3f0',
    orbitRadius: 350,
    angle: 1.3,
    size: 28,
    landable: false,
    samplesNeeded: 0,
    discovery: 'Mirell is one unbroken ocean; storm cells the size of continents roam it.',
    reward: 30,
  },
  {
    id: 'veyl',
    name: 'Veyl',
    kind: 'ruins',
    color: '#b08ce8',
    colorDark: '#4c2a86',
    groundColor: '#37215f',
    accent: '#d9c2ff',
    orbitRadius: 415,
    angle: 3.5,
    size: 23,
    landable: true,
    samplesNeeded: 3,
    discovery: 'Veyl’s silent arches predate every known culture; no one built them twice.',
    reward: 30,
  },
  {
    id: 'jorunn',
    name: 'Jorunn',
    kind: 'gas giant',
    color: '#e8c96a',
    colorDark: '#8a6a1e',
    groundColor: '#6e5218',
    accent: '#fff3b0',
    orbitRadius: 490,
    angle: 5.5,
    size: 44,
    landable: false,
    samplesNeeded: 0,
    discovery: 'Jorunn’s bands hide a calm eye wider than Kethra; skim its edge for fuel.',
    reward: 30,
  },
];

// Beacon Station: the hub. Dock here to refuel and, once all six worlds
// are charted, to complete the survey.
export const STATION = {
  id: 'beacon',
  name: 'Beacon Station',
  color: '#7fe3a8',
  colorDark: '#1e6b45',
  orbitRadius: 105,
  angle: 3.9,
  size: 16,
  discovery: 'Beacon Station: last fuel, last coffee, last safe harbour in the Reach.',
  reward: 0,
};

// Two optional points of interest: a wreck and a signal anomaly.
export const ANOMALIES = [
  {
    id: 'meridian',
    name: 'Wreck of the Meridian',
    kind: 'wreck',
    color: '#c9c9c9',
    colorDark: '#5a5a5a',
    orbitRadius: 255,
    angle: 5.0,
    size: 12,
    discovery: 'The Meridian’s black box survived: her crew mapped Veyl first, then vanished.',
    reward: 45,
  },
  {
    id: 'whisper',
    name: 'Whisper Anomaly',
    kind: 'anomaly',
    color: '#ff7fd4',
    colorDark: '#7a1e5c',
    orbitRadius: 460,
    angle: 0.2,
    size: 12,
    discovery: 'The Whisper repeats a prime-number beacon from beyond the Reach. No sender found.',
    reward: 45,
  },
];

export const STAR = {
  name: 'Aurelia',
  color: '#ffd98a',
  core: '#fff6d8',
  radius: 52,
};

export const ASTEROID_BELT = {
  radius: 315,
  width: 36,
  count: 46,
  minSize: 4,
  maxSize: 11,
};

export const CONFIG = {
  CANVAS_W,
  CANVAS_H,
  CENTER_X,
  CENTER_Y,
  DEFAULT_SEED,
  WIN_PLANET_COUNT,
  SHIP,
  ROVER,
  RESOURCES,
  CLOCK,
  SCAN,
  PLANETS,
  STATION,
  ANOMALIES,
  STAR,
  ASTEROID_BELT,
};
