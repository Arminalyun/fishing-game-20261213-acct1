// DEEP CURRENT — night deep-sea fishing from a lantern boat, in cross-section.
// Lower your glowing lure through three depth zones, read the sonar, time the
// hook, and fight each fish up through the dark without snapping the line.
// Keyboard + mouse, seeded RNG, offline, no assets: art in sea-art.js,
// species/economy data in species.js, sound synthesized in audio.js.

import { SPECIES, ZONES, RARITY_NAMES, RARITY_COLORS, UPGRADES, QUESTS } from './species.js';
import { VIEW_W, VIEW_H, SURFACE_Y, ZONE_Y, depthToY, drawSky, drawSea, drawBoat, drawFish, drawLure, rr } from './sea-art.js';
import { ensureAudio, sfx } from './audio.js';
import {
  FEVER_COMBO, FEVER_MULT, feverActive, LURE_CABINET, lureUnlocked,
  equippedLure, lureZoneBonus, recordTrophy, trophyRows, rivalBoard, tallyTonight,
} from './night-extras.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

// ---------- seeded RNG ----------
const params = new URLSearchParams(location.search);
let seed = (parseInt(params.get('seed') ?? '20261214', 10) || 20261214) >>> 0;
function rand() {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return ((seed >>> 0) % 100000) / 100000;
}
const randRange = (a, b) => a + rand() * (b - a);
const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];

// ---------- persistent progress ----------
const SAVE_KEY = 'deep-current-save-v1';
const save = loadSave();
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { coins: 120, tiers: { rod: 0, line: 0, sonar: 0, lure: 0 }, log: {}, nights: 1, trophies: {}, lureId: 'tin-spoon', ...JSON.parse(raw) };
  } catch { /* fresh save below */ }
  return { coins: 120, tiers: { rod: 0, line: 0, sonar: 0, lure: 0 }, log: {}, nights: 1, trophies: {}, lureId: 'tin-spoon' };
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
}

// ---------- run state ----------
const BOAT_X = 330;
const game = {
  mode: 'title', // title | fishing | bite | reeling | caught | panel
  panelTab: 'shop',
  t: 0,
  weather: 'calm',
  weatherTimer: 40,
  night: save.nights,
  caughtTonight: 0,
  earnedTonight: 0,
  abyssTonight: 0,
  landedTonight: [], // {species, coins} per fish — feeds Tonight's Catch panel
  nightClock: 0, // seconds fished tonight; drives the rival leaderboard
  combo: 0,
  bestCombo: 0,
  lureDepth: 34, // metres
  lureX: 690,
  lureVX: 0,
  fish: [],
  particles: [],
  rings: [],
  sonarTimer: 1.2,
  interest: 0,
  nibbleTimer: 0,
  biteTimer: 0,
  biteFish: null,
  fight: null,
  lastCatch: null,
  banner: null,
  questsDone: new Set(),
  keys: new Set(),
  holding: false,
  shot: params.get('shot'),
};

const stars = Array.from({ length: 170 }, () => ({
  x: rand() * VIEW_W, y: rand() * (SURFACE_Y - 26), r: randRange(0.6, 1.9),
  a: randRange(0.35, 1), tw: randRange(0.6, 2.4), ph: rand() * 6.28,
}));
const plankton = Array.from({ length: 150 }, () => ({
  x: rand() * VIEW_W, y: SURFACE_Y + 12 + rand() * (VIEW_H - SURFACE_Y - 40),
  r: randRange(0.8, 2.4), a: randRange(0.18, 0.7), sp: randRange(0.3, 1.1),
  ph: rand() * 6.28, glow: rand() < 0.22,
}));

// ---------- fish population ----------
function spawnFish(zoneIdx) {
  const pool = SPECIES.filter((s) => s.zone === zoneIdx);
  const lureTier = save.tiers.lure;
  const weighted = [];
  for (const sp of pool) {
    let w = [10, 6, 3, 1.4, 0.45][sp.rarity];
    if (sp.rarity >= 2) w *= 1 + lureTier * 0.55;
    if (sp.rarity === 4) w *= 1 + lureTier * 1.1;
    weighted.push([sp, w]);
  }
  let total = weighted.reduce((s, [, w]) => s + w, 0);
  let roll = rand() * total;
  let species = pool[0];
  for (const [sp, w] of weighted) { roll -= w; if (roll <= 0) { species = sp; break; } }
  const dir = rand() < 0.5 ? 1 : -1;
  return {
    species,
    x: randRange(90, VIEW_W - 90),
    y: randRange(ZONE_Y[zoneIdx] + 52, ZONE_Y[zoneIdx + 1] - 42),
    dir,
    speed: randRange(14, 34) * (species.rarity >= 3 ? 0.75 : 1),
    size: randRange(74, 108) * (species.rarity >= 3 ? 1.45 : 1),
    phase: rand() * 6.28,
    revealed: 0,
    wobble: randRange(0.4, 1),
  };
}
function stockSea() {
  game.fish = [];
  for (let z = 0; z < 3; z++) for (let i = 0; i < 7; i++) game.fish.push(spawnFish(z));
}
stockSea();

function zoneOfDepth(d) { return d <= 60 ? 0 : d <= 160 ? 1 : 2; }
function lurePos() { return { x: game.lureX, y: depthToY(game.lureDepth) }; }

function banner(text, sub = '', color = '#ffd24a', dur = 2.6) {
  game.banner = { text, sub, color, until: game.t + dur };
}
function burst(x, y, n, color, speed = 130, gravity = 300, life = 0.9, r = 3.4) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const v = randRange(0.3, 1) * speed;
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.55,
      life: randRange(0.5, 1) * life, maxLife: life, color, gravity, r: randRange(0.5, 1.15) * r,
    });
  }
}

// ---------- economy helpers ----------
const reelPower = () => [1, 1.25, 1.55, 1.9][save.tiers.rod];
const snapLimit = () => [100, 125, 155, 190][save.tiers.line];
const sonarPeriod = () => [6, 4, 2.6, 1.6][save.tiers.sonar];
const biteRate = () => [1, 1.4, 1.9, 2.6][save.tiers.lure];

function checkQuests() {
  const metrics = { caught: game.caughtTonight, abyss: game.abyssTonight, earned: game.earnedTonight };
  for (const q of QUESTS) {
    if (!game.questsDone.has(q.id) && metrics[q.metric] >= q.goal) {
      game.questsDone.add(q.id);
      save.coins += q.reward;
      banner('QUEST COMPLETE!', `${q.text} · +${q.reward} coins`, '#7ae08a', 3.4);
      sfx.quest();
      persist();
    }
  }
}

// ---------- bite & fight ----------
function startBite(fish) {
  game.mode = 'bite';
  game.biteFish = fish;
  game.biteTimer = 0.95;
  fish.x = game.lureX + fish.dir * -46;
  fish.y = lurePos().y;
  sfx.bite();
  burst(game.lureX, lurePos().y, 16, '#cfeaff', 90, 60, 0.7, 2.6);
}

function hookFish(perfect) {
  const fish = game.biteFish;
  const sp = fish.species;
  game.mode = 'reeling';
  game.fight = {
    fish, perfect,
    distance: 100,
    tension: 34,
    stamina: 55 + sp.fight * 16,
    surgeTimer: randRange(1.6, 3),
    surging: 0,
    leap: 0,
    startX: fish.x, startY: fish.y,
  };
  banner(perfect ? 'PERFECT HOOK! +25% value' : 'HOOKED!', `${sp.name} · ${RARITY_NAMES[sp.rarity]}`, perfect ? '#ffd24a' : '#9fe8ff', 1.9);
  sfx.hook();
}

function landFish() {
  const { fish, perfect } = game.fight;
  const sp = fish.species;
  const sizeFrac = Math.pow(rand(), 0.72);
  const weight = sp.weight[0] + (sp.weight[1] - sp.weight[0]) * sizeFrac;
  const length = Math.round(18 + weight * 4.6 + sp.len * 16);
  game.combo += 1;
  game.bestCombo = Math.max(game.bestCombo, game.combo);
  const comboMult = 1 + Math.min(game.combo - 1, 8) * 0.06;
  const fever = feverActive(game.combo);
  const coins = Math.round(sp.coins * (0.65 + sizeFrac * 0.9) * (perfect ? 1.25 : 1) * comboMult * (fever ? FEVER_MULT : 1));
  const isNew = !save.log[sp.id];
  const prevBest = save.log[sp.id]?.best ?? 0;
  save.log[sp.id] = {
    count: (save.log[sp.id]?.count ?? 0) + 1,
    best: Math.max(prevBest, weight),
  };
  save.coins += coins;
  game.caughtTonight += 1;
  game.earnedTonight += coins;
  game.landedTonight.push({ species: sp, coins });
  const newTrophy = recordTrophy(save, sp, weight);
  if (game.combo === FEVER_COMBO) {
    banner('🔥 FEVER! ×2 COINS', 'Keep the streak alive — one escape ends it', '#ff9a3a', 3);
  }
  if (sp.zone === 2) game.abyssTonight += 1;
  game.lastCatch = { species: sp, weight, length, coins, perfect, isNew, record: weight > prevBest && !isNew, fever, newTrophy };
  game.mode = 'caught';
  game.fight = null;
  game.fish = game.fish.filter((f) => f !== fish);
  game.fish.push(spawnFish(sp.zone));
  burst(BOAT_X + 150, SURFACE_Y - 30, 42, '#dff2ff', 210, 380, 1.1, 3.8);
  burst(BOAT_X + 150, SURFACE_Y - 90, 26, RARITY_COLORS[sp.rarity], 150, 160, 1.3, 3);
  sfx.splash(true);
  sfx.coin();
  if (sp.rarity === 4) sfx.legendary();
  persist();
  checkQuests();
}

function loseFish(reason) {
  const sp = game.fight?.fish.species;
  banner(reason === 'snap' ? 'LINE SNAPPED!' : 'IT SLIPPED AWAY…', sp ? `The ${sp.name} escapes into the dark` : '', '#ff8a7a', 2.6);
  game.combo = 0;
  game.mode = 'fishing';
  game.fight = null;
  game.biteFish = null;
  game.interest = 0;
  sfx.snap();
}

// ---------- update ----------
function update(dt) {
  game.t += dt;
  const t = game.t;
  if (game.mode !== 'title') game.nightClock += dt;

  // Weather drifts between calm / wind / storm.
  game.weatherTimer -= dt;
  if (game.weatherTimer <= 0) {
    game.weatherTimer = randRange(38, 60);
    game.weather = pick(['calm', 'calm', 'wind', 'wind', 'storm']);
    if (game.mode === 'fishing') {
      banner(game.weather === 'storm' ? '⛈️ STORM SWELL' : game.weather === 'wind' ? '🌬️ WIND PICKS UP' : '🌙 CALM SEAS',
        game.weather === 'calm' ? 'The water settles; fish bite freely' : 'Currents push your lure sideways', '#9fe8ff', 2.2);
    }
  }

  // Ambient fish swim and wrap.
  for (const f of game.fish) {
    if (game.fight && game.fight.fish === f) continue;
    if (game.biteFish === f && game.mode === 'bite') continue;
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(t * f.wobble + f.phase) * 7 * dt;
    if (f.x < -130) { f.x = VIEW_W + 120; }
    if (f.x > VIEW_W + 130) { f.x = -120; }
    if (f.revealed > 0) f.revealed -= dt;
  }

  // Sonar pings from the boat reveal fish as silhouettes with tags.
  game.sonarTimer -= dt;
  if (game.sonarTimer <= 0 && game.mode !== 'title') {
    game.sonarTimer = sonarPeriod();
    game.rings.push({ x: BOAT_X, y: SURFACE_Y + 16, r: 12, max: 380 + save.tiers.sonar * 150 });
    sfx.sonar();
  }
  for (const ring of game.rings) {
    ring.r += dt * 330;
    for (const f of game.fish) {
      const d = Math.hypot(f.x - ring.x, f.y - ring.y);
      if (Math.abs(d - ring.r) < 26) f.revealed = 3.2;
    }
  }
  game.rings = game.rings.filter((r) => r.r < r.max);

  // Particles.
  for (const p of game.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);

  if (game.mode === 'fishing') updateFishing(dt);
  else if (game.mode === 'bite') {
    game.biteTimer -= dt;
    if (game.biteTimer <= 0) {
      banner('TOO SLOW…', 'It spat the lure and vanished', '#ff8a7a', 1.8);
      game.combo = 0;
      game.mode = 'fishing';
      game.biteFish = null;
      game.interest = 0;
    }
  } else if (game.mode === 'reeling') updateFight(dt);
}

function updateFishing(dt) {
  if (game.shot) return; // staged screenshot: hold the pose, no surprise bite
  const up = game.keys.has('ArrowUp') || game.keys.has('KeyW');
  const down = game.keys.has('ArrowDown') || game.keys.has('KeyS');
  const left = game.keys.has('ArrowLeft') || game.keys.has('KeyA');
  const right = game.keys.has('ArrowRight') || game.keys.has('KeyD');
  const depthSpeed = 52; // metres per second
  if (up) game.lureDepth -= depthSpeed * dt;
  if (down) game.lureDepth += depthSpeed * dt;
  game.lureDepth = Math.max(4, Math.min(296, game.lureDepth));
  // Currents: stronger deeper and in bad weather; player trims with ←/→.
  const current = Math.sin(game.t * 0.35) * (10 + game.lureDepth * 0.06) *
    (game.weather === 'storm' ? 2.1 : game.weather === 'wind' ? 1.5 : 1);
  game.lureVX = current + (right ? 150 : 0) - (left ? 150 : 0);
  game.lureX = Math.max(120, Math.min(VIEW_W - 90, game.lureX + game.lureVX * dt));

  // Interest: fish in the lure's zone drift closer; a bite builds up.
  const lp = lurePos();
  const zone = zoneOfDepth(game.lureDepth);
  let nearest = null, nearestD = 1e9;
  for (const f of game.fish) {
    if (f.species.zone !== zone) continue;
    const d = Math.hypot(f.x - lp.x, f.y - lp.y);
    if (d < nearestD) { nearestD = d; nearest = f; }
    if (d < 300) { // curious fish turn toward the glow
      const want = lp.x > f.x ? 1 : -1;
      if (want !== f.dir && rand() < dt * 0.8) f.dir = want;
      f.y += Math.sign(lp.y - f.y) * Math.min(Math.abs(lp.y - f.y), 16 * dt);
    }
  }
  const weatherBite = game.weather === 'storm' ? 0.65 : game.weather === 'wind' ? 0.85 : 1.1;
  if (nearest && nearestD < 240) {
    game.interest += dt * biteRate() * lureZoneBonus(save, zone) * weatherBite * (1.25 - nearestD / 240) * (nearest.species.rarity >= 3 ? 0.55 : 1);
    game.nibbleTimer -= dt;
    if (game.interest > 0.45 && game.nibbleTimer <= 0) {
      game.nibbleTimer = randRange(0.5, 1.1);
      sfx.nibble();
      burst(lp.x, lp.y, 5, '#cfeaff', 46, 30, 0.5, 2);
    }
    if (game.interest >= 1) { game.interest = 0; startBite(nearest); }
  } else {
    game.interest = Math.max(0, game.interest - dt * 0.35);
  }
}

function updateFight(dt) {
  const fight = game.fight;
  const sp = fight.fish.species;
  if (game.shot) return; // staged screenshot: hold the pose
  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    fight.surging = randRange(0.7, 1.3);
    fight.surgeTimer = randRange(1.8, 3.4) - sp.fight * 0.14;
    sfx.surge();
    banner('⚠️ IT SURGES!', 'Ease off or the line will snap', '#ffb35a', 1.1);
  }
  if (fight.surging > 0) fight.surging -= dt;
  const surgePush = fight.surging > 0 ? sp.fight * 7.5 : 0;
  if (game.holding) {
    fight.tension += (30 + sp.fight * 3.4 + surgePush) * dt;
    const inGreen = fight.tension > snapLimit() * 0.42 && fight.tension < snapLimit() * 0.82;
    fight.distance -= reelPower() * (inGreen ? 13.5 : 8) * dt;
    fight.stamina -= (inGreen ? 15 : 8) * dt;
    if (rand() < dt * 9) sfx.reelClick();
  } else {
    fight.tension -= 46 * dt;
    fight.distance += (2.2 + sp.fight * 0.55 + (fight.surging > 0 ? 4.5 : 0)) * dt;
    fight.stamina = Math.min(55 + sp.fight * 16, fight.stamina + 2.4 * dt);
  }
  fight.tension = Math.max(0, fight.tension);
  fight.distance = Math.min(112, fight.distance);
  if (fight.tension >= snapLimit()) { loseFish('snap'); return; }
  if (fight.distance > 110) { loseFish('slip'); return; }
  if (fight.stamina <= 0) fight.distance -= 26 * dt; // exhausted: haul it in
  if (fight.distance <= 0) landFish();
}

// Fish position while fighting: from bite point up to beside the boat,
// leaping clear of the surface in the final stretch.
function fightFishPos() {
  const fight = game.fight;
  if (fight.stagePos) return fight.stagePos; // screenshot staging pose
  const f = Math.max(0, Math.min(1, 1 - fight.distance / 100));
  const endX = BOAT_X + 235, endY = SURFACE_Y - 58;
  const x = fight.startX + (endX - fight.startX) * f + Math.sin(game.t * 3.1) * 26 * (1 - f);
  let y = fight.startY + (endY - fight.startY) * Math.pow(f, 1.25);
  let angle = -0.5 * f;
  if (f > 0.82) { // the leap
    const lf = (f - 0.82) / 0.18;
    y -= Math.sin(lf * Math.PI) * 96;
    angle = -0.9 + lf * 1.5;
    if (rand() < 0.5) burst(x, SURFACE_Y + 4, 3, '#dff2ff', 120, 340, 0.7, 3);
  }
  return { x, y, angle };
}

// ---------- drawing: HUD & panels ----------
function pill(x, y, text, fill = 'rgba(6,22,42,0.78)', color = '#eaf6ff', size = 21) {
  ctx.font = `800 ${size}px "Segoe UI", system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 34;
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,245,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, x + 17, y + 29);
  return w;
}

const buttons = [];
function button(id, x, y, w, h, label, opts = {}) {
  buttons.push({ id, x, y, w, h });
  ctx.fillStyle = opts.fill ?? 'rgba(10,38,66,0.92)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = opts.stroke ?? 'rgba(150,210,245,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = opts.color ?? '#eaf6ff';
  ctx.font = `800 ${opts.size ?? 20}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  ctx.textAlign = 'left';
}

function drawHUD() {
  let x = 16;
  x += pill(x, 14, `🪙 ${save.coins.toLocaleString()}`) + 10;
  x += pill(x, 14, `🎣 Caught ${game.caughtTonight}`) + 10;
  x += pill(x, 14, `🌙 Night ${game.night}`) + 10;
  const wIcon = game.weather === 'storm' ? '⛈️ Storm' : game.weather === 'wind' ? '🌬️ Windy' : '✨ Calm';
  x += pill(x, 14, wIcon) + 10;
  if (game.combo >= 2) {
    const fever = feverActive(game.combo);
    pill(x, 14, fever ? `🔥 FEVER ×${game.combo} · 2× COINS` : `🔥 Combo ×${game.combo}`,
      fever ? 'rgba(140,52,4,0.92)' : 'rgba(94,44,8,0.85)', fever ? '#ffe2b0' : '#ffd9a0');
  }
  button('board', VIEW_W - 392, 14, 130, 44, '🏆 Board');
  button('shop', VIEW_W - 252, 14, 112, 44, '🛒 Shop');
  button('log', VIEW_W - 128, 14, 112, 44, '📖 Log');

  // Depth meter down the right edge.
  const mx = VIEW_W - 58, my = SURFACE_Y + 26, mh = VIEW_H - SURFACE_Y - 92;
  ctx.fillStyle = 'rgba(6,22,42,0.72)';
  rr(ctx, mx - 8, my - 30, 52, mh + 66, 14);
  ctx.fill();
  ctx.fillStyle = '#cfeaff';
  ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DEPTH', mx + 18, my - 12);
  const grad = ctx.createLinearGradient(0, my, 0, my + mh);
  grad.addColorStop(0, '#2e8ab8'); grad.addColorStop(0.45, '#17557c'); grad.addColorStop(1, '#071a33');
  ctx.fillStyle = grad;
  rr(ctx, mx + 6, my, 24, mh, 8);
  ctx.fill();
  for (const d of [0, 60, 160, 300]) {
    const yy = my + (depthToY(d) - SURFACE_Y) / (VIEW_H - SURFACE_Y) * mh;
    ctx.fillStyle = 'rgba(230,246,255,0.85)';
    ctx.fillRect(mx + 2, yy, 32, 2);
    ctx.font = '700 12.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${d}m`, mx + 18, yy - 5);
  }
  const lureY = my + (depthToY(game.lureDepth) - SURFACE_Y) / (VIEW_H - SURFACE_Y) * mh;
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath();
  ctx.moveTo(mx - 4, lureY);
  ctx.lineTo(mx + 8, lureY - 8);
  ctx.lineTo(mx + 8, lureY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd24a';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${Math.round(game.lureDepth)}m`, mx + 18, my + mh + 26);
  ctx.textAlign = 'left';

  // Controls hint, bottom-left.
  if (game.mode === 'fishing' || game.mode === 'bite' || game.mode === 'reeling') {
    const hint = game.mode === 'reeling'
      ? 'HOLD Space / mouse to reel · keep tension in the GREEN · release on surges'
      : game.mode === 'bite'
        ? '‼️ BITE! Press Space / CLICK to hook — fast for PERFECT!'
        : '↑ ↓ lure depth · ← → trim against the current · deeper = richer fish';
    ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(hint).width + 36;
    ctx.fillStyle = game.mode === 'bite' ? 'rgba(120,26,16,0.92)' : 'rgba(6,22,42,0.8)';
    rr(ctx, 16, VIEW_H - 58, w, 42, 21);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(hint, 34, VIEW_H - 30);
  }

  // Quest tracker, bottom-right above depth meter bottom.
  ctx.font = '700 15.5px "Segoe UI", system-ui, sans-serif';
  const metrics = { caught: game.caughtTonight, abyss: game.abyssTonight, earned: game.earnedTonight };
  let qy = VIEW_H - 58 - QUESTS.length * 24;
  ctx.fillStyle = 'rgba(6,22,42,0.72)';
  rr(ctx, VIEW_W - 356, qy - 30, 282, QUESTS.length * 24 + 40, 14);
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('⭐ TONIGHT\'S QUESTS', VIEW_W - 340, qy - 9);
  ctx.font = '700 15.5px "Segoe UI", system-ui, sans-serif';
  for (const q of QUESTS) {
    const done = game.questsDone.has(q.id);
    ctx.fillStyle = done ? '#7ae08a' : '#d8ecfa';
    ctx.fillText(`${done ? '✅' : '▢'} ${q.text}  ${Math.min(metrics[q.metric], q.goal)}/${q.goal}`, VIEW_W - 340, qy + 14);
    qy += 24;
  }

  drawTonightPanel();
}

// Tonight's Catch: species rows + counts + coins — the night's worth,
// always on screen so the haul is counted at a glance.
function drawTonightPanel() {
  const rows = tallyTonight(game.landedTonight).slice(0, 5);
  const x = 16, w = 308;
  const h = 64 + Math.max(rows.length, 1) * 34 + 40;
  const y = VIEW_H - 70 - h;
  ctx.fillStyle = 'rgba(5,20,40,0.86)';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = feverActive(game.combo) ? '#ff9a3a' : 'rgba(255,210,122,0.65)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.font = '900 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`🧺 TONIGHT'S CATCH · ${game.caughtTonight} fish`, x + 16, y + 30);
  let ry = y + 62;
  if (!rows.length) {
    ctx.fillStyle = '#9fc4de';
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('The crate is empty — drop the lure!', x + 16, ry);
    ry += 34;
  }
  for (const row of rows) {
    drawFish(ctx, row.species, x + 42, ry - 6, 56, 1, game.t, { swimSpeed: 2.4 });
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${row.species.name} ×${row.count}`, x + 82, ry);
    ctx.fillStyle = '#ffd24a';
    ctx.textAlign = 'right';
    ctx.fillText(`🪙 ${row.coins.toLocaleString()}`, x + w - 16, ry);
    ctx.textAlign = 'left';
    ry += 34;
  }
  ctx.strokeStyle = 'rgba(255,210,122,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 16, ry - 12); ctx.lineTo(x + w - 16, ry - 12); ctx.stroke();
  ctx.fillStyle = '#ffd24a';
  ctx.font = '900 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Night's worth  🪙 ${game.earnedTonight.toLocaleString()}`, x + 16, ry + 16);
}

function drawBanner() {
  if (!game.banner || game.t > game.banner.until) return;
  const b = game.banner;
  ctx.font = '900 40px "Segoe UI", system-ui, sans-serif';
  const w = Math.max(ctx.measureText(b.text).width, 340) + 64;
  const x = (VIEW_W - w) / 2, y = 76;
  ctx.fillStyle = 'rgba(5,18,36,0.88)';
  rr(ctx, x, y, w, b.sub ? 92 : 66, 20);
  ctx.fill();
  ctx.strokeStyle = b.color;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = b.color;
  ctx.textAlign = 'center';
  ctx.fillText(b.text, VIEW_W / 2, y + 46);
  if (b.sub) {
    ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#eaf6ff';
    ctx.fillText(b.sub, VIEW_W / 2, y + 76);
  }
  ctx.textAlign = 'left';
}

function drawTensionMeter() {
  const fight = game.fight;
  const sp = fight.fish.species;
  const x = VIEW_W - 168, y = 196, w = 46, h = 330;
  ctx.fillStyle = 'rgba(6,22,42,0.82)';
  rr(ctx, x - 14, y - 46, w + 28, h + 96, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TENSION', x + w / 2, y - 18);
  // Zones: slack (blue), green (sweet), danger (red).
  const limit = snapLimit();
  const zone = (from, to, color) => {
    ctx.fillStyle = color;
    const yTop = y + h - (to / limit) * h;
    const yBot = y + h - (from / limit) * h;
    ctx.fillRect(x, yTop, w, yBot - yTop);
  };
  zone(0, limit * 0.42, '#2e6ea8');
  zone(limit * 0.42, limit * 0.82, '#35b85e');
  zone(limit * 0.82, limit, '#d8452e');
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const ty = y + h - Math.min(1, fight.tension / limit) * h;
  ctx.fillStyle = '#ffffff';
  rr(ctx, x - 7, ty - 7, w + 14, 14, 7);
  ctx.fill();
  ctx.strokeStyle = '#12314e';
  ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(fight.surging > 0 ? '⚠️ SURGE!' : `${Math.round(fight.tension)}/${limit}`, x + w / 2, y + h + 26);
  // Fish name under the meter, centred so long names never clip the edge.
  ctx.fillStyle = '#cfeaff';
  ctx.font = '800 13.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(sp.name.toUpperCase(), x + w / 2, y + h + 52);
  ctx.textAlign = 'left';
}

function drawFightCard() {
  const fight = game.fight;
  const sp = fight.fish.species;
  const w = 430, x = (VIEW_W - w) / 2, y = 182;
  ctx.fillStyle = 'rgba(6,22,42,0.88)';
  rr(ctx, x, y, w, 86, 18);
  ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[sp.rarity];
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(sp.name, VIEW_W / 2, y + 38);
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  ctx.fillText(`${RARITY_NAMES[sp.rarity]} · fight ${'●'.repeat(sp.fight)}${'○'.repeat(Math.max(0, 7 - sp.fight))} · ${ZONES[sp.zone].name}`, VIEW_W / 2, y + 62);
  // Stamina bar.
  const maxStam = 55 + sp.fight * 16;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, x + 26, y + 70, w - 52, 9, 4);
  ctx.fill();
  ctx.fillStyle = '#35b85e';
  rr(ctx, x + 26, y + 70, (w - 52) * Math.max(0, fight.stamina / maxStam), 9, 4);
  ctx.fill();
  ctx.textAlign = 'left';
}

function drawCaughtCard() {
  const c = game.lastCatch;
  const sp = c.species;
  ctx.fillStyle = 'rgba(3,10,24,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 620, h = 470, x = (VIEW_W - w) / 2, y = 150;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#0d2c4e');
  grad.addColorStop(1, '#061a33');
  ctx.fillStyle = grad;
  rr(ctx, x, y, w, h, 26);
  ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[sp.rarity];
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(c.isNew ? '✨ NEW SPECIES! ✨' : c.newTrophy ? '🏆 NEW ZONE TROPHY!' : c.record ? '🏆 NEW RECORD!' : '🎣 LANDED!', VIEW_W / 2, y + 48);
  // The fish itself, large, with glow.
  drawFish(ctx, sp, VIEW_W / 2 + 26, y + 168, 236, 1, game.t, { swimSpeed: 3.4 });
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(sp.name, VIEW_W / 2, y + 272);
  ctx.font = '800 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  ctx.fillText(`${RARITY_NAMES[sp.rarity]} · ${ZONES[sp.zone].name}`, VIEW_W / 2, y + 304);
  ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#cfeaff';
  ctx.fillText(`⚖️ ${c.weight.toFixed(2)} kg    📏 ${c.length} cm    ${c.perfect ? '🎯 Perfect hook' : ''}`, VIEW_W / 2, y + 340);
  ctx.font = 'italic 600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9fc4de';
  ctx.fillText(sp.blurb, VIEW_W / 2, y + 372);
  ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffd24a';
  ctx.fillText(`+${c.coins.toLocaleString()} 🪙${c.fever ? '  🔥 FEVER ×2' : ''}`, VIEW_W / 2, y + 420);
  ctx.textAlign = 'left';
  button('continue', VIEW_W / 2 - 150, y + h + 22, 300, 54, '🎣 Keep Fishing', { fill: '#14532e', stroke: '#35b85e', size: 23 });
}

function drawPanel() {
  ctx.fillStyle = 'rgba(3,10,24,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 90, y = 84, w = VIEW_W - 180, h = VIEW_H - 168;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#0e2f52');
  grad.addColorStop(1, '#071c36');
  ctx.fillStyle = grad;
  rr(ctx, x, y, w, h, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,245,0.6)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.panelTab === 'shop' ? '🛒 Dockside Shop' : game.panelTab === 'log' ? '📖 Collection Log' : '🏆 Night Board — Rivals, Trophies & Lures', x + 34, y + 52);
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffd24a';
  ctx.fillText(`🪙 ${save.coins.toLocaleString()}`, x + w - 210, y + 52);
  button('tab-shop', x + 34, y + 70, 150, 42, '🛒 Shop', { fill: game.panelTab === 'shop' ? '#14532e' : undefined });
  button('tab-log', x + 196, y + 70, 150, 42, '📖 Log', { fill: game.panelTab === 'log' ? '#14532e' : undefined });
  button('tab-rivals', x + 358, y + 70, 196, 42, '🏆 Night Board', { fill: game.panelTab === 'rivals' ? '#14532e' : undefined });
  button('close-panel', x + w - 150, y + 70, 116, 42, '✖ Close');
  if (game.panelTab === 'shop') drawShop(x, y, w, h);
  else if (game.panelTab === 'log') drawLog(x, y, w, h);
  else drawNightBoard(x, y, w, h);
}

function drawShop(x, y, w, h) {
  const colW = (w - 68 - 24) / 2;
  UPGRADES.forEach((up, i) => {
    const cx = x + 34 + (i % 2) * (colW + 24);
    const cy = y + 132 + Math.floor(i / 2) * 218;
    const tier = save.tiers[up.id];
    const cur = up.tiers[tier];
    const next = up.tiers[tier + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rr(ctx, cx, cy, colW, 196, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,210,245,0.35)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 25px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${up.icon} ${up.name}`, cx + 22, cy + 40);
    // Tier pips.
    for (let p = 0; p < 4; p++) {
      ctx.fillStyle = p <= tier ? '#ffd24a' : 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.arc(cx + colW - 118 + p * 30, cy + 32, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '800 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fe8ff';
    ctx.fillText(cur.name, cx + 22, cy + 76);
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#cfeaff';
    ctx.fillText(cur.note, cx + 22, cy + 104);
    if (next) {
      ctx.fillStyle = '#ffd9a0';
      ctx.fillText(`▲ ${next.name} — ${next.note}`, cx + 22, cy + 134);
      const afford = save.coins >= next.cost;
      button(`buy-${up.id}`, cx + 22, cy + 146, 210, 40, `Upgrade · 🪙 ${next.cost.toLocaleString()}`,
        { fill: afford ? '#14532e' : 'rgba(70,40,40,0.9)', stroke: afford ? '#35b85e' : '#a85a4a', size: 18 });
    } else {
      ctx.fillStyle = '#ffd24a';
      ctx.font = '900 20px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('★ MAX TIER ★', cx + 22, cy + 160);
    }
  });
  ctx.fillStyle = '#9fc4de';
  ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Tonight so far: ${game.caughtTonight} fish · ${game.earnedTonight.toLocaleString()} coins earned · best combo ×${game.bestCombo}`, x + 34, y + h - 48);
  const board = rivalBoard(game.night, Math.min(1, 0.18 + game.nightClock / 900 + game.caughtTonight * 0.045), game.earnedTonight, game.caughtTonight);
  const myRank = board.find((r) => r.player)?.rank ?? 5;
  ctx.fillStyle = '#ffd97a';
  ctx.fillText(`🏆 Night Board: you're #${myRank} of ${board.length} · lure equipped: ${equippedLure(save).name} · press R for rivals, trophies & lure cabinet`, x + 34, y + h - 22);
}

function drawLog(x, y, w, h) {
  const found = SPECIES.filter((s) => save.log[s.id]).length;
  ctx.fillStyle = '#cfeaff';
  ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Species discovered: ${found} / ${SPECIES.length}    ·    Tonight: ${game.caughtTonight} fish, ${game.earnedTonight.toLocaleString()} coins — the day's worth`, x + 34, y + 140);
  const colW = (w - 68 - 32) / 3;
  SPECIES.forEach((sp, i) => {
    const cx = x + 34 + (i % 3) * (colW + 16);
    const cy = y + 158 + Math.floor(i / 3) * 82;
    const rec = save.log[sp.id];
    ctx.fillStyle = rec ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    rr(ctx, cx, cy, colW, 72, 14);
    ctx.fill();
    ctx.strokeStyle = rec ? RARITY_COLORS[sp.rarity] : 'rgba(150,180,205,0.25)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    drawFish(ctx, sp, cx + 62, cy + 36, 92, 1, game.t, { silhouette: !rec, swimSpeed: 2.6, phase: i });
    ctx.fillStyle = rec ? '#ffffff' : '#7e97ac';
    ctx.font = '800 17.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(rec ? sp.name : '??? undiscovered', cx + 122, cy + 30);
    ctx.font = '700 14.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = rec ? RARITY_COLORS[sp.rarity] : '#5e768c';
    ctx.fillText(rec
      ? `${RARITY_NAMES[sp.rarity]} · ×${rec.count} · best ${rec.best.toFixed(2)} kg`
      : `${ZONES[sp.zone].name} · ${RARITY_NAMES[sp.rarity]}`, cx + 122, cy + 54);
  });
}

// Night Board: live rival leaderboard (left), zone trophies (right top),
// collectible lure cabinet with equip buttons (right bottom).
function drawNightBoard(x, y, w, h) {
  const progress = Math.min(1, 0.18 + game.nightClock / 900 + game.caughtTonight * 0.045);
  const board = rivalBoard(game.night, progress, game.earnedTonight, game.caughtTonight);
  const lx = x + 34, lw = 500;
  ctx.fillStyle = '#ffd97a';
  ctx.font = '900 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`🌙 TONIGHT'S RACE · Night ${game.night}`, lx, y + 146);
  board.forEach((row, i) => {
    const ry = y + 158 + i * 54;
    ctx.fillStyle = row.player ? 'rgba(255,210,74,0.18)' : 'rgba(255,255,255,0.06)';
    rr(ctx, lx, ry, lw, 46, 14);
    ctx.fill();
    ctx.strokeStyle = row.player ? '#ffd24a' : 'rgba(150,210,245,0.3)';
    ctx.lineWidth = row.player ? 2.6 : 1.6;
    ctx.stroke();
    ctx.fillStyle = row.rank === 1 ? '#ffd24a' : '#cfeaff';
    ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(row.rank === 1 ? '👑' : `#${row.rank}`, lx + 16, ry + 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(row.player ? 'YOU · Deep Current' : `${row.name} · ${row.boat}`, lx + 74, ry + 22);
    ctx.font = '700 14.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fc4de';
    ctx.fillText(row.player ? 'lantern captain' : row.flair, lx + 74, ry + 40);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd24a';
    ctx.font = '900 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`🪙 ${row.coins.toLocaleString()}`, lx + lw - 16, ry + 22);
    ctx.font = '700 14.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#cfeaff';
    ctx.fillText(`${row.fish} fish`, lx + lw - 16, ry + 40);
    ctx.textAlign = 'left';
  });
  // Zone trophies.
  const rx = lx + lw + 34, rw = w - (rx - x) - 34;
  ctx.fillStyle = '#ffd97a';
  ctx.font = '900 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('🏆 ZONE TROPHIES', rx, y + 146);
  trophyRows(save).forEach((row, i) => {
    const ry = y + 158 + i * 54;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rr(ctx, rx, ry, rw, 46, 14);
    ctx.fill();
    ctx.strokeStyle = row.species ? RARITY_COLORS[row.species.rarity] : 'rgba(150,180,205,0.3)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    if (row.species) drawFish(ctx, row.species, rx + 52, ry + 23, 70, 1, game.t, { swimSpeed: 2.4 });
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(row.species ? `${row.species.name} · ${row.weight.toFixed(2)} kg` : 'No trophy yet', rx + 104, ry + 21);
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fc4de';
    ctx.fillText(`heaviest of the ${row.zone}`, rx + 104, ry + 39);
  });

  ctx.fillStyle = '#9fc4de';
  ctx.font = '700 15.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Beat Old Bram before dawn — FEVER streaks pay double!', rx, y + 158 + 3 * 54 + 24);

  // Lure cabinet: 8 collectible lures, click an unlocked one to equip.
  const cy = y + 456;
  ctx.fillStyle = '#ffd97a';
  ctx.font = '900 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`✨ LURE CABINET · equipped: ${equippedLure(save).name}`, lx, cy);
  const colW = (w - 68 - 3 * 14) / 4;
  LURE_CABINET.forEach((lure, i) => {
    const cx = lx + (i % 4) * (colW + 14);
    const cyy = cy + 12 + Math.floor(i / 4) * 76;
    const unlocked = lureUnlocked(lure, save);
    const equipped = save.lureId === lure.id;
    ctx.fillStyle = equipped ? 'rgba(255,210,74,0.16)' : 'rgba(255,255,255,0.05)';
    rr(ctx, cx, cyy, colW, 68, 14);
    ctx.fill();
    ctx.strokeStyle = equipped ? '#ffd24a' : unlocked ? RARITY_COLORS[lure.rarity] : 'rgba(150,180,205,0.28)';
    ctx.lineWidth = equipped ? 2.8 : 1.8;
    ctx.stroke();
    ctx.font = '22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(unlocked ? '🪝' : '🔒', cx + 12, cyy + 32);
    ctx.fillStyle = unlocked ? '#ffffff' : '#7e97ac';
    ctx.font = '800 16.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(lure.name, cx + 44, cyy + 30);
    ctx.font = '700 13.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = unlocked ? RARITY_COLORS[lure.rarity] : '#5e768c';
    ctx.fillText(unlocked ? `${RARITY_NAMES[lure.rarity]} · ${lure.note}` : lure.unlockText, cx + 14, cyy + 56);
    if (unlocked && !equipped) button(`lure-${lure.id}`, cx + colW - 86, cyy + 8, 74, 30, 'Equip', { size: 14 });
    if (equipped) {
      ctx.fillStyle = '#ffd24a';
      ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('★ ON', cx + colW - 12, cyy + 28);
      ctx.textAlign = 'left';
    }
  });
}

function drawTitle() {
  ctx.fillStyle = 'rgba(3,10,24,0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '900 92px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(90,200,255,0.8)';
  ctx.shadowBlur = 34;
  ctx.fillText('DEEP CURRENT', VIEW_W / 2, 300);
  ctx.shadowBlur = 0;
  ctx.font = '700 27px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#bfe2f6';
  ctx.fillText('Night fishing over a three-zone abyss — how deep dare you drop the lure?', VIEW_W / 2, 352);
  ctx.font = '700 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9fc4de';
  ctx.fillText('↑ ↓ lure depth · ← → fight the current · Space hook & reel · sonar reveals the dark', VIEW_W / 2, 396);
  ctx.textAlign = 'left';
  button('start', VIEW_W / 2 - 170, 440, 340, 66, '🎣 Start Fishing', { fill: '#14532e', stroke: '#35b85e', size: 27 });
  ctx.textAlign = 'center';
  ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8fb8d4';
  ctx.fillText(`Night ${game.night} · ${Object.keys(save.log).length}/${SPECIES.length} species in your log · 🪙 ${save.coins.toLocaleString()}`, VIEW_W / 2, 552);
  ctx.textAlign = 'left';
}

// ---------- main draw ----------
function draw() {
  buttons.length = 0;
  const t = game.t;
  drawSky(ctx, t, stars, game.weather);
  drawSea(ctx, t, plankton, game.weather);

  // Sonar rings.
  for (const ring of game.rings) {
    ctx.strokeStyle = `rgba(120,230,255,${0.5 * (1 - ring.r / ring.max)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ambient fish: faint in the dark, solid when sonar reveals them or near lure.
  const lp = lurePos();
  for (const f of game.fish) {
    if (game.fight && game.fight.fish === f) continue;
    const nearLure = Math.hypot(f.x - lp.x, f.y - lp.y) < 260;
    const revealed = f.revealed > 0 || nearLure || game.mode === 'title';
    ctx.globalAlpha = revealed ? 1 : 0.34;
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, t, { phase: f.phase });
    ctx.globalAlpha = 1;
    if (f.revealed > 0 && save.tiers.sonar >= 2 && game.mode !== 'title') {
      ctx.font = '800 14.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = save.tiers.sonar >= 3 ? RARITY_COLORS[f.species.rarity] : '#bfe2f6';
      ctx.fillText(f.species.name, f.x, f.y - f.size * f.species.depth * 0.62 - 12);
      ctx.textAlign = 'left';
    }
  }

  // Boat + rod, then the line to lure or fighting fish.
  const rodBend = game.mode === 'reeling' ? Math.min(1, game.fight.tension / snapLimit() + 0.25)
    : game.mode === 'bite' ? 0.55 : 0.14;
  const tip = drawBoat(ctx, t, BOAT_X, rodBend, game.weather);

  if (game.mode === 'fishing' || game.mode === 'bite') {
    ctx.strokeStyle = 'rgba(235,246,255,0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + lp.x) / 2 + Math.sin(t * 1.4) * 14, (tip.y + lp.y) / 2, lp.x, lp.y - 12);
    ctx.stroke();
    drawLure(ctx, lp.x, lp.y, t, save.tiers.lure);
    // Interest meter over the lure.
    if (game.interest > 0.04 && game.mode === 'fishing') {
      ctx.fillStyle = 'rgba(6,22,42,0.8)';
      rr(ctx, lp.x - 42, lp.y - 58, 84, 13, 6);
      ctx.fill();
      ctx.fillStyle = '#ffd24a';
      rr(ctx, lp.x - 40, lp.y - 56, 80 * Math.min(1, game.interest), 9, 4);
      ctx.fill();
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText('something\'s curious…', lp.x, lp.y - 66);
      ctx.textAlign = 'left';
    }
    if (game.mode === 'bite') {
      const f = game.biteFish;
      drawFish(ctx, f.species, f.x, f.y, f.size * 1.12, f.dir, t, { phase: f.phase, swimSpeed: 11 });
      ctx.font = '900 64px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff5a3a';
      ctx.shadowColor = 'rgba(255,90,58,0.9)';
      ctx.shadowBlur = 18;
      ctx.fillText('!', lp.x, lp.y - 66 + Math.sin(t * 14) * 4);
      ctx.shadowBlur = 0;
      ctx.textAlign = 'left';
    }
  }

  if (game.mode === 'reeling') {
    const pos = fightFishPos();
    const f = game.fight.fish;
    ctx.strokeStyle = 'rgba(235,246,255,0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + pos.x) / 2, Math.min(tip.y, pos.y) - 26, pos.x - f.dir * f.size * 0.4, pos.y);
    ctx.stroke();
    drawFish(ctx, f.species, pos.x, pos.y, f.size * 1.35, -1, t,
      { phase: f.phase, swimSpeed: 9, angle: pos.angle });
    drawFightCard();
    drawTensionMeter();
  }

  // Particles on top of the scene.
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (game.mode !== 'title') drawHUD();
  // FEVER: warm golden vignette + rising embers while the streak burns.
  if (feverActive(game.combo) && game.mode !== 'title') {
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
    vg.addColorStop(0, 'rgba(255,140,40,0)');
    vg.addColorStop(1, `rgba(255,110,26,${0.2 + 0.05 * Math.sin(t * 5)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (rand() < 0.6) {
      game.particles.push({
        x: rand() * VIEW_W, y: VIEW_H + 6, vx: randRange(-14, 14), vy: randRange(-95, -55),
        life: randRange(0.9, 1.6), maxLife: 1.6, color: pick(['#ffb35a', '#ffd24a', '#ff8a3a']),
        gravity: -26, r: randRange(1.8, 3.6),
      });
    }
  }
  drawBanner();
  if (game.mode === 'title') drawTitle();
  if (game.mode === 'caught') drawCaughtCard();
  if (game.mode === 'panel') drawPanel();
}

// ---------- input ----------
function pressAction() {
  ensureAudio();
  if (game.mode === 'title') { game.mode = 'fishing'; sfx.cast(); return; }
  if (game.mode === 'bite') {
    const perfect = game.biteTimer > 0.6;
    hookFish(perfect);
    game.holding = true;
    return;
  }
  if (game.mode === 'reeling') game.holding = true;
}
function releaseAction() { game.holding = false; }

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  game.keys.add(e.code);
  if (e.code === 'Space' && !e.repeat) pressAction();
  if (e.code === 'KeyB') openPanel('shop');
  if (e.code === 'KeyL') openPanel('log');
  if (e.code === 'KeyR') openPanel('rivals');
  if (e.code === 'Escape' && game.mode === 'panel') closePanel();
  if (e.code === 'Enter' && game.mode === 'caught') game.mode = 'fishing';
});
window.addEventListener('keyup', (e) => {
  game.keys.delete(e.code);
  if (e.code === 'Space') releaseAction();
});

function openPanel(tab) {
  if (game.mode === 'reeling' || game.mode === 'bite') return;
  game.panelTab = tab;
  game.mode = 'panel';
  ensureAudio();
}
function closePanel() { game.mode = 'fishing'; }

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * VIEW_W;
  const y = (e.clientY - rect.top) / rect.height * VIEW_H;
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  pressAction();
});
window.addEventListener('pointerup', releaseAction);

function handleButton(id) {
  if (id === 'start') { game.mode = 'fishing'; sfx.cast(); }
  else if (id === 'shop' || id === 'tab-shop') openPanel('shop');
  else if (id === 'log' || id === 'tab-log') openPanel('log');
  else if (id === 'board' || id === 'tab-rivals') openPanel('rivals');
  else if (id.startsWith('lure-')) {
    const lure = LURE_CABINET.find((l) => l.id === id.slice(5));
    if (lure && lureUnlocked(lure, save)) {
      save.lureId = lure.id;
      banner('LURE EQUIPPED', `${lure.name} — ${lure.note}`, RARITY_COLORS[lure.rarity], 2);
      sfx.buy();
      persist();
    }
  }
  else if (id === 'close-panel') closePanel();
  else if (id === 'continue') { game.mode = 'fishing'; sfx.cast(); }
  else if (id.startsWith('buy-')) {
    const up = UPGRADES.find((u) => u.id === id.slice(4));
    const tier = save.tiers[up.id];
    const next = up.tiers[tier + 1];
    if (next && save.coins >= next.cost) {
      save.coins -= next.cost;
      save.tiers[up.id] += 1;
      banner('UPGRADED!', `${up.name}: ${next.name}`, '#7ae08a', 2.2);
      sfx.buy();
      persist();
    } else {
      sfx.denied();
      banner('NOT ENOUGH COINS', next ? `Need 🪙 ${next.cost.toLocaleString()}` : '', '#ff8a7a', 1.8);
    }
  }
}

// ---------- screenshot staging (?shot=reel|deep|shop|legend) ----------
function stageShot(name) {
  game.t = 12.4;
  save.coins = 1284;
  game.caughtTonight = 9;
  game.earnedTonight = 964;
  game.abyssTonight = 2;
  game.combo = 6; // FEVER burning on the cover
  game.bestCombo = 6;
  game.nightClock = 420;
  game.weather = 'calm';
  const byId = (id) => SPECIES.find((s) => s.id === id);
  game.landedTonight = [
    { species: byId('ember-snapper'), coins: 268 },
    { species: byId('moon-mackerel'), coins: 171 },
    { species: byId('abyss-gulper'), coins: 214 },
    { species: byId('abyss-gulper'), coins: 186 },
    { species: byId('coral-bream'), coins: 63 },
    { species: byId('coral-bream'), coins: 58 },
    { species: byId('dusk-lantern'), coins: 4 },
  ];
  save.trophies = {
    0: { speciesId: 'moon-mackerel', weight: 4.82 },
    1: { speciesId: 'storm-marlin', weight: 14.6 },
    2: { speciesId: 'ghost-ray', weight: 9.35 },
  };
  save.lureId = 'ember-shrimp';
  for (const id of ['silver-dart', 'kelp-perch', 'coral-bream', 'tide-runner', 'moon-mackerel', 'dusk-lantern', 'violet-ribbon', 'glass-hatchet', 'ember-snapper', 'abyss-gulper', 'starfall-angler', 'ghost-ray']) {
    save.log[id] = { count: 3, best: 2.4 };
  }
  if (name === 'reel') {
    game.mode = 'reeling';
    const marlin = byId('storm-marlin');
    const fish = { species: marlin, x: 905, y: 228, dir: -1, size: 148, phase: 1.2, speed: 0, revealed: 0, wobble: 1 };
    // Pose a full glowing cross-section around the leap.
    const pose = [
      ['silver-dart', 120, 268, 1], ['kelp-perch', 250, 322, 1], ['coral-bream', 440, 296, -1],
      ['tide-runner', 1000, 348, -1], ['moon-mackerel', 580, 338, 1],
      ['dusk-lantern', 420, 452, 1], ['violet-ribbon', 760, 500, -1], ['glass-hatchet', 980, 448, -1],
      ['ember-snapper', 560, 540, 1],
      ['abyss-gulper', 430, 668, 1], ['starfall-angler', 700, 700, -1], ['ghost-ray', 940, 656, -1],
      ['void-serpent', 620, 748, 1],
    ];
    game.fish = pose.map(([id, x, y, dir]) => ({
      species: byId(id), x, y, dir, size: 96 + byId(id).rarity * 14,
      phase: x * 0.01, speed: 0, revealed: 9, wobble: 1,
    })).concat([fish]);
    game.fight = {
      fish, perfect: true, distance: 9, tension: 66,
      stamina: 38, surgeTimer: 9, surging: 0, leap: 0,
      startX: 900, startY: 430,
      stagePos: { x: 905, y: 228, angle: -0.42 },
    };
    game.lureDepth = 118;
    banner('PERFECT HOOK! +25% value', 'Storm Marlin · Epic · FEVER ×2 coins', '#ffd24a', 999);
    burst(905, SURFACE_Y + 4, 90, '#eaf6ff', 320, 460, 1.4, 4.2);
    burst(830, SURFACE_Y - 20, 44, '#bfe2f6', 220, 380, 1.25, 3.4);
    burst(990, SURFACE_Y - 8, 40, '#ffd9a0', 200, 360, 1.2, 3.2);
  } else if (name === 'deep') {
    game.mode = 'fishing';
    game.lureDepth = 238;
    game.lureX = 760;
    save.tiers.sonar = 3;
    save.tiers.lure = 2;
    game.interest = 0.62;
    game.rings.push({ x: BOAT_X, y: SURFACE_Y + 16, r: 430, max: 830 });
    game.rings.push({ x: BOAT_X, y: SURFACE_Y + 16, r: 640, max: 830 });
    // Deterministic sonar tableau: every zone tagged, abyss giants
    // circling the glowing lure, nothing hidden behind the panels.
    const pose = [
      ['silver-dart', 150, 272, 1], ['kelp-perch', 330, 330, 1], ['coral-bream', 560, 286, -1],
      ['tide-runner', 820, 322, -1], ['moon-mackerel', 1040, 282, -1],
      ['dusk-lantern', 520, 492, 1], ['violet-ribbon', 740, 512, -1], ['glass-hatchet', 1000, 458, -1],
      ['ember-snapper', 600, 548, 1], ['storm-marlin', 930, 552, -1],
      ['abyss-gulper', 470, 692, 1], ['starfall-angler', 620, 724, 1], ['ghost-ray', 930, 668, -1],
      ['void-serpent', 860, 758, -1],
    ];
    game.fish = pose.map(([id, x, y, dir]) => ({
      species: byId(id), x, y, dir, size: 104 + byId(id).rarity * 16,
      phase: x * 0.01, speed: 0, revealed: 9, wobble: 1,
    }));
    banner('🕳️ MIDNIGHT ABYSS', 'Sonar lit — something huge is circling the lure', '#7affc8', 999);
  } else if (name === 'shop') {
    game.mode = 'panel';
    game.panelTab = 'shop';
    save.coins = 2484;
    save.tiers = { rod: 2, line: 2, sonar: 3, lure: 2 };
  } else if (name === 'legend') {
    game.mode = 'caught';
    const lev = byId('aurora-leviathan');
    game.lastCatch = { species: lev, weight: 31.46, length: 212, coins: 5700, perfect: true, isNew: true, record: false, fever: true, newTrophy: true };
    game.combo = 7;
    burst(VIEW_W / 2, 300, 110, '#7affc8', 320, 120, 1.9, 3.8);
    burst(VIEW_W / 2, 300, 80, '#ffd24a', 260, 140, 1.8, 3.4);
    burst(VIEW_W / 2, 300, 64, '#c88aff', 220, 130, 1.7, 3.1);
    burst(VIEW_W / 2 - 320, 420, 44, '#9fe8ff', 190, 160, 1.6, 3);
    burst(VIEW_W / 2 + 320, 420, 44, '#ffb35a', 190, 160, 1.6, 3);
  }
}
if (game.shot) stageShot(game.shot);

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  if (game.shot && !window.__shotReady) {
    // Let staged particles/banners settle for a few frames, then signal.
    game.shotFrames = (game.shotFrames ?? 0) + 1;
    if (game.shotFrames > 14) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
