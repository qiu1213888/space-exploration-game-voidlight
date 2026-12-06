// All drawing for VOIDLIGHT. No game logic lives here: render reads the
// game state and draws it. HUD text is large and high-contrast so the
// scene stays readable when a screenshot is scaled down.

import { CANVAS_W, CANVAS_H, CENTER_X, CENTER_Y } from './config.js';

const FONT = 'Arial, Helvetica, sans-serif';

function font(size, bold) {
  return (bold ? 'bold ' : '') + size + 'px ' + FONT;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

// ---- Space background -------------------------------------------------

export function drawSpaceBackground(ctx, world, time, shipX, shipY) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Nebula blobs.
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.radius);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(4,6,15,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.radius, n.y - n.radius, n.radius * 2, n.radius * 2);
  }
  ctx.globalAlpha = 1;

  // Parallax stars: drift slightly against the ship position.
  const px = shipX ? (shipX - CENTER_X) * 0.02 : 0;
  const py = shipY ? (shipY - CENTER_Y) * 0.02 : 0;
  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(time * 1.5 + s.twinkle);
    let x = (s.x - px * s.layer) % CANVAS_W;
    let y = (s.y - py * s.layer) % CANVAS_H;
    if (x < 0) x += CANVAS_W;
    if (y < 0) y += CANVAS_H;
    ctx.globalAlpha = tw * (0.5 + s.layer * 0.2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // Orbit guide rings.
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (const p of world.planets) {
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, p.orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, world.station.orbitRadius, 0, Math.PI * 2);
  ctx.stroke();
}

// ---- Bodies -----------------------------------------------------------

export function drawStar(ctx, world, time) {
  const s = world.star;
  const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.radius * 3);
  glow.addColorStop(0, 'rgba(255,220,130,0.85)');
  glow.addColorStop(0.4, 'rgba(255,180,80,0.25)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(s.x - s.radius * 3, s.y - s.radius * 3, s.radius * 6, s.radius * 6);
  ctx.fillStyle = s.core;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = s.color;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.radius * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = font(15, true);
  ctx.textAlign = 'center';
  ctx.fillText('AURELIA', s.x, s.y + s.radius + 20);
}

export function drawPlanet(ctx, p, time, selected) {
  // Ring for gas giant / ruins world.
  if (p.ring) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.4);
    ctx.strokeStyle = p.id === 'jorunn' ? 'rgba(232,201,106,0.75)' : 'rgba(176,140,232,0.6)';
    ctx.lineWidth = p.id === 'jorunn' ? 7 : 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 1.8, p.size * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Body with a light-side gradient.
  const g = ctx.createRadialGradient(p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.1, p.x, p.y, p.size);
  g.addColorStop(0, p.accent);
  g.addColorStop(0.45, p.color);
  g.addColorStop(1, p.colorDark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
  ctx.fill();
  // Surface texture: bands on the gas giant, patches elsewhere.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  if (p.bands) {
    for (let i = 0; i < p.bands; i++) {
      const y = p.y - p.size + (i + 0.5) * ((p.size * 2) / p.bands);
      ctx.fillRect(p.x - p.size, y, p.size * 2, p.size * 0.28);
    }
  } else {
    ctx.beginPath();
    ctx.arc(p.x - p.size * 0.3, p.y + p.size * 0.2, p.size * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x + p.size * 0.45, p.y - p.size * 0.35, p.size * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Surveyed check mark.
  if (p.surveyed) {
    ctx.fillStyle = '#7fe3a8';
    ctx.font = font(18, true);
    ctx.textAlign = 'center';
    ctx.fillText('✓', p.x + p.size + 8, p.y - p.size - 2);
  }
  // Name label.
  ctx.fillStyle = selected ? '#ffd98a' : '#ffffff';
  ctx.font = font(selected ? 17 : 15, true);
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), p.x, p.y + p.size + 18);
  if (selected) {
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size + 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawStation(ctx, station, time) {
  const pulse = 0.6 + 0.4 * Math.sin(time * 2);
  ctx.save();
  ctx.translate(station.x, station.y);
  ctx.fillStyle = station.colorDark;
  ctx.fillRect(-16, -5, 32, 10);
  ctx.fillStyle = station.color;
  ctx.fillRect(-5, -12, 10, 24);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(14, 0, 3 * pulse + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#7fe3a8';
  ctx.font = font(14, true);
  ctx.textAlign = 'center';
  ctx.fillText('BEACON STATION', station.x, station.y + station.size + 22);
}

export function drawAnomaly(ctx, a, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 3 + a.x);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(time * 0.4);
  ctx.strokeStyle = a.color;
  ctx.globalAlpha = 0.5 + pulse * 0.5;
  ctx.lineWidth = 2;
  ctx.strokeRect(-a.size, -a.size, a.size * 2, a.size * 2);
  ctx.beginPath();
  ctx.arc(0, 0, a.size * 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.fillStyle = a.color;
  ctx.font = font(13, true);
  ctx.textAlign = 'center';
  ctx.fillText(a.name.toUpperCase(), a.x, a.y + a.size + 18);
  if (a.surveyed) {
    ctx.fillStyle = '#7fe3a8';
    ctx.fillText('✓', a.x + a.size + 10, a.y - a.size);
  }
}

export function drawAsteroids(ctx, world) {
  ctx.fillStyle = '#9a8f80';
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    ctx.beginPath();
    ctx.moveTo(-a.size, -a.size * 0.6);
    ctx.lineTo(0, -a.size);
    ctx.lineTo(a.size, -a.size * 0.4);
    ctx.lineTo(a.size * 0.7, a.size * 0.7);
    ctx.lineTo(-a.size * 0.6, a.size * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// ---- Ship and particles ----------------------------------------------

export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Engine flame when thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 30) * 5;
    const g = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    g.addColorStop(0, '#fff3b0');
    g.addColorStop(0.5, '#ff9a3c');
    g.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a simple dart shape, white with a cyan canopy.
  ctx.fillStyle = '#e8eef5';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#37c8e8';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawNavTarget(ctx, target, time) {
  if (!target) return;
  const pulse = 10 + Math.sin(time * 4) * 3;
  ctx.strokeStyle = '#7fe3f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(target.x, target.y, pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(target.x - pulse - 6, target.y);
  ctx.lineTo(target.x - pulse + 4, target.y);
  ctx.moveTo(target.x + pulse - 4, target.y);
  ctx.lineTo(target.x + pulse + 6, target.y);
  ctx.moveTo(target.x, target.y - pulse - 6);
  ctx.lineTo(target.x, target.y - pulse + 4);
  ctx.moveTo(target.x, target.y + pulse - 4);
  ctx.lineTo(target.x, target.y + pulse + 6);
  ctx.stroke();
}

// Scan progress ring around the body being scanned.
export function drawScanRing(ctx, target, progress) {
  const r = target.size + 22;
  ctx.strokeStyle = 'rgba(127,227,240,0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7fe3f0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(target.x, target.y, r, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7fe3f0';
  ctx.font = font(16, true);
  ctx.textAlign = 'center';
  ctx.fillText('SCANNING ' + Math.round(progress * 100) + '%', target.x, target.y - r - 10);
}

// ---- Surface mode ------------------------------------------------------

export function drawSurface(ctx, game, time) {
  const s = game.surface;
  const p = s.planet;
  // Sky gradient in the planet palette.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, '#0a0a18');
  sky.addColorStop(0.45, p.colorDark);
  sky.addColorStop(1, p.colorDark);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Distant sun and horizon glow.
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  ctx.beginPath();
  ctx.arc(1080, 110, 26, 0, Math.PI * 2);
  ctx.fill();
  // Surface header, below the HUD top bar (drawn later) so the two
  // never print on top of each other.
  ctx.fillStyle = p.accent;
  ctx.font = font(22, true);
  ctx.textAlign = 'left';
  ctx.fillText(p.name.toUpperCase() + '  —  SURFACE SURVEY', 24, 120);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = font(16, false);
  ctx.fillText('Collect samples (E near a glowing node)  •  Return to the lander (Q)', 24, 146);

  // Ground.
  const ground = ctx.createLinearGradient(0, 430, 0, CANVAS_H);
  ground.addColorStop(0, p.color);
  ground.addColorStop(1, s.terrain.groundColor || p.colorDark);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 430, CANVAS_W, CANVAS_H - 430);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 430, CANVAS_W, 6);

  // Craters.
  for (const c of s.terrain.craters) {
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.radius, c.radius * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y - 3, c.radius, c.radius * 0.32, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  // Rock obstacles.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (const r of s.terrain.rocks) {
    ctx.beginPath();
    ctx.moveTo(r.x - r.size, r.y);
    ctx.lineTo(r.x - r.size * 0.4, r.y - r.size);
    ctx.lineTo(r.x + r.size * 0.5, r.y - r.size * 0.8);
    ctx.lineTo(r.x + r.size, r.y);
    ctx.closePath();
    ctx.fill();
  }
  // Lander.
  ctx.save();
  ctx.translate(s.terrain.landerX, s.terrain.landerY);
  ctx.fillStyle = '#c8d2dc';
  ctx.fillRect(-16, -34, 32, 26);
  ctx.fillStyle = '#37c8e8';
  ctx.fillRect(-16, -34, 32, 6);
  ctx.strokeStyle = '#c8d2dc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, -8); ctx.lineTo(-24, 0);
  ctx.moveTo(12, -8); ctx.lineTo(24, 0);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = font(13, true);
  ctx.textAlign = 'center';
  ctx.fillText('LANDER — press Q here to return to orbit', s.terrain.landerX, s.terrain.landerY + 22);

  // Sample nodes: glowing pulsing diamonds.
  for (const n of s.terrain.nodes) {
    if (n.collected) continue;
    const pulse = 0.6 + 0.4 * Math.sin(time * 4 + n.pulse);
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(11, 0); ctx.lineTo(0, 16); ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 20 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Rover.
  const r = game.rover;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.fillStyle = '#e8eef5';
  ctx.fillRect(-16, -12, 32, 14);
  ctx.fillStyle = '#37c8e8';
  ctx.fillRect(-6, -20, 16, 10);
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(-10, 4, 6, 0, Math.PI * 2);
  ctx.arc(10, 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Rover headlight cone.
  ctx.fillStyle = 'rgba(255,240,180,0.12)';
  ctx.beginPath();
  ctx.moveTo(r.x, r.y - 8);
  ctx.lineTo(r.x + 90, r.y - 40);
  ctx.lineTo(r.x + 90, r.y + 20);
  ctx.closePath();
  ctx.fill();
}

// ---- HUD, log, prompts -------------------------------------------------

function bar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = '#222a33';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(17, true);
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 8);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 8);
  ctx.textAlign = 'left';
}

export function drawHUD(ctx, game) {
  // Top bar. (textAlign is sticky across draws: reset it first, or the
  // left-aligned title and objective render centred and clip off-screen.)
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(2,4,10,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, 92);
  ctx.fillStyle = '#ffd98a';
  ctx.font = font(24, true);
  ctx.fillText('VOIDLIGHT', 20, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(17, false);
  ctx.fillText('Sol ' + game.solNumber + '   •   Objective: Chart all 6 worlds, then dock at Beacon Station', 20, 58);
  ctx.fillStyle = '#7fe3f0';
  ctx.font = font(17, true);
  ctx.textAlign = 'right';
  ctx.fillText('SURVEY ' + game.surveyPct + '%   •   SAMPLES ' + game.samples + '   •   CREDITS ' + game.credits, CANVAS_W - 20, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(15, false);
  ctx.fillText(game.state === 'surface' ? 'ROVER MODE — E collect • Q return to orbit' : 'WASD thrust • S/Space brake • Click to navigate • E interact • L log • M mute', CANVAS_W - 20, 58);
  ctx.textAlign = 'left';

  // Resource bars, bottom-left.
  const bx = 20;
  const by = CANVAS_H - 96;
  bar(ctx, bx, by, 260, 16, game.fuel / 100, game.fuel < 25 ? '#ff5a4a' : '#37c8e8', 'FUEL', Math.round(game.fuel) + '');
  bar(ctx, bx, by + 42, 260, 16, game.hull / 100, game.hull < 30 ? '#ff5a4a' : '#7fe3a8', 'HULL', Math.round(game.hull) + '');
  if (game.state === 'surface') {
    bar(ctx, bx + 300, by, 220, 16, game.roverBattery / 100, '#ffd94d', 'ROVER BATTERY', Math.round(game.roverBattery) + '');
    bar(ctx, bx + 300, by + 42, 220, 16, game.surfaceSamples / 3, '#b08ce8', 'SURFACE SAMPLES', game.surfaceSamples + ' / ' + game.surfaceTarget);
  }

  // Context prompt line, bottom-centre.
  if (game.prompt) {
    ctx.font = font(20, true);
    const w = ctx.measureText(game.prompt).width;
    ctx.fillStyle = 'rgba(2,4,10,0.75)';
    ctx.fillRect((CANVAS_W - w) / 2 - 14, CANVAS_H - 44, w + 28, 32);
    ctx.fillStyle = '#ffd98a';
    ctx.textAlign = 'center';
    ctx.fillText(game.prompt, CANVAS_W / 2, CANVAS_H - 21);
    ctx.textAlign = 'left';
  }
}

export function drawLogPanel(ctx, game) {
  ctx.textAlign = 'left';
  const x = CANVAS_W - 330;
  const y = 104;
  const w = 310;
  const h = 250;
  ctx.fillStyle = 'rgba(2,4,10,0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(127,227,240,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#7fe3f0';
  ctx.font = font(18, true);
  ctx.fillText('DISCOVERY LOG  (L for full log)', x + 12, y + 26);
  ctx.font = font(15, false);
  const entries = game.log.slice(-2);
  if (entries.length === 0) {
    ctx.fillStyle = '#aab4c0';
    ctx.fillText('No discoveries yet.', x + 12, y + 56);
    ctx.fillText('Fly close to a world', x + 12, y + 80);
    ctx.fillText('and press E to scan it.', x + 12, y + 104);
  } else {
    let ly = y + 54;
    for (const e of entries) {
      ctx.fillStyle = '#ffd98a';
      ctx.fillText('Sol ' + e.sol + ' — ' + e.title, x + 12, ly);
      ly += 22;
      ctx.fillStyle = '#dfe6ee';
      // wrapText returns the last line's baseline: step one full line
      // down before the reward, or it prints on top of the text.
      ly = wrapText(ctx, e.text, x + 12, ly, w - 24, 19) + 19;
      if (e.reward) {
        ctx.fillStyle = '#7fe3a8';
        ctx.fillText('+' + e.reward + ' credits', x + 12, ly);
        ly += 22;
      }
      ly += 6;
      if (ly > y + h - 10) break;
    }
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, ly);
      line = word;
      ly += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, ly);
  return ly;
}

export function drawFullLog(ctx, game) {
  ctx.fillStyle = 'rgba(2,4,10,0.92)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ffd98a';
  ctx.font = font(34, true);
  ctx.textAlign = 'center';
  ctx.fillText('DISCOVERY LOG', CANVAS_W / 2, 70);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(18, false);
  ctx.fillText('Press L or Esc to close', CANVAS_W / 2, 102);
  ctx.textAlign = 'left';
  const entries = game.log;
  let y = 150;
  if (entries.length === 0) {
    ctx.fillStyle = '#aab4c0';
    ctx.font = font(20, false);
    ctx.fillText('No discoveries yet. Scan a world with E to begin the survey.', 120, y);
  }
  for (const e of entries) {
    const titleText = 'Sol ' + e.sol + ' — ' + e.title;
    ctx.fillStyle = '#ffd98a';
    ctx.font = font(20, true);
    ctx.fillText(titleText, 120, y);
    if (e.reward) {
      // Reward rides on the title line, right after the title, so it
      // stays attached to its entry instead of floating far right.
      ctx.fillStyle = '#7fe3a8';
      ctx.fillText('+' + e.reward + ' credits', 120 + ctx.measureText(titleText).width + 18, y);
    }
    y += 28;
    ctx.fillStyle = '#dfe6ee';
    ctx.font = font(18, false);
    // wrapText returns the last line's baseline: step one full line
    // down before the next entry, or entries print on top of each other.
    y = wrapText(ctx, e.text, 120, y, CANVAS_W - 240, 26) + 26;
    y += 12;
    if (y > CANVAS_H - 60) break;
  }
}

// ---- Title / win / game over -------------------------------------------

export function drawTitle(ctx, game, world, time) {
  // Dim the star map behind the title text, or the bright star and
  // planet labels show through and the instructions turn unreadable.
  ctx.fillStyle = 'rgba(2,4,10,0.66)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ffd98a';
  ctx.font = font(72, true);
  ctx.textAlign = 'center';
  ctx.fillText('VOIDLIGHT', CANVAS_W / 2, 190);
  ctx.fillStyle = '#7fe3f0';
  ctx.font = font(26, false);
  ctx.fillText('Survey of the Aurelia Reach', CANVAS_W / 2, 232);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(22, true);
  ctx.fillText('Chart all 6 worlds, then dock at Beacon Station.', CANVAS_W / 2, 292);
  ctx.font = font(19, false);
  const lines = [
    'WASD / Arrow keys — thrust      S / Space — brake',
    'Mouse click — set navigation target / select a world',
    'E — scan • land • dock • collect      Q — return to orbit',
    'L — discovery log      M — mute sound',
  ];
  let y = 340;
  for (const line of lines) {
    ctx.fillStyle = '#dfe6ee';
    ctx.fillText(line, CANVAS_W / 2, y);
    y += 30;
  }
  const blink = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd98a';
  ctx.font = font(24, true);
  ctx.fillText('Press ENTER or CLICK to begin', CANVAS_W / 2, 500);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#aab4c0';
  ctx.font = font(16, false);
  ctx.fillText('Fuel is precious. Scan from orbit, land where the ground calls, skim Jorunn if you dare.', CANVAS_W / 2, 548);
  ctx.textAlign = 'left';
}

export function drawWin(ctx, game) {
  ctx.fillStyle = 'rgba(2,10,6,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#7fe3a8';
  ctx.font = font(56, true);
  ctx.textAlign = 'center';
  ctx.fillText('SURVEY COMPLETE', CANVAS_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(24, false);
  ctx.fillText('All 6 worlds of the Aurelia Reach are charted.', CANVAS_W / 2, 310);
  ctx.fillText('You brought the survey home to Beacon Station.', CANVAS_W / 2, 348);
  ctx.fillStyle = '#ffd98a';
  ctx.font = font(22, true);
  ctx.fillText('Sol ' + game.solNumber + '   •   Samples ' + game.samples + '   •   Credits ' + game.credits, CANVAS_W / 2, 410);
  ctx.fillStyle = '#dfe6ee';
  ctx.font = font(20, false);
  ctx.fillText('Press R to fly again', CANVAS_W / 2, 470);
  ctx.textAlign = 'left';
}

export function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(10,2,2,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ff5a4a';
  ctx.font = font(56, true);
  ctx.textAlign = 'center';
  ctx.fillText('SIGNAL LOST', CANVAS_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(24, false);
  ctx.fillText(game.gameoverReason || 'The survey ends here.', CANVAS_W / 2, 310);
  ctx.fillStyle = '#ffd98a';
  ctx.font = font(22, true);
  ctx.fillText('Survey ' + game.surveyPct + '%   •   Sol ' + game.solNumber, CANVAS_W / 2, 370);
  ctx.fillStyle = '#dfe6ee';
  ctx.font = font(20, false);
  ctx.fillText('Press R to try again', CANVAS_W / 2, 430);
  ctx.textAlign = 'left';
}

// Master dispatch: draws the whole frame for the current state.
export function render(ctx, game, world, time) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (game.state === 'surface') {
    drawSurface(ctx, game, time);
    drawHUD(ctx, game);
  } else {
    drawSpaceBackground(ctx, world, time, game.ship.x, game.ship.y);
    drawStar(ctx, world, time);
    drawAsteroids(ctx, world);
    for (const p of world.planets) {
      drawPlanet(ctx, p, time, game.selected === p);
    }
    drawStation(ctx, world.station, time);
    for (const a of world.anomalies) drawAnomaly(ctx, a, time);
    drawParticles(ctx, game.particles);
    drawNavTarget(ctx, game.navTarget, time);
    drawShip(ctx, game.ship, time);
    if (game.scanning) drawScanRing(ctx, game.scanning.target, game.scanning.progress);
    if (game.state === 'title') {
      drawTitle(ctx, game, world, time);
    } else {
      drawHUD(ctx, game);
      drawLogPanel(ctx, game);
    }
  }
  if (game.showLog && game.state !== 'title') drawFullLog(ctx, game);
  if (game.state === 'win') drawWin(ctx, game);
  if (game.state === 'gameover') drawGameOver(ctx, game);
}
