// DEEP CURRENT — night extras: the systems layered over the core loop.
// FEVER combo mode, per-zone trophy records, the rival-angler leaderboard
// that races you through the night, and the collectible lure cabinet.
// Pure data + small pure helpers; main.js owns state and drawing.

import { SPECIES, ZONES } from './species.js';

// ---------- FEVER combo mode ----------
// Land fish back-to-back to build the combo; at FEVER_COMBO the night
// catches fire: every fish pays double until one escapes.
export const FEVER_COMBO = 5;
export const FEVER_MULT = 2;
export const feverActive = (combo) => combo >= FEVER_COMBO;

// ---------- collectible lure cabinet ----------
// Eight hand-tied lures. Each unlocks from a real milestone (species in
// the log, total landed, a legendary) and, once equipped, bends the bite
// odds toward its favoured zone/rarity. Rarity colours match species.js.
export const LURE_CABINET = [
  { id: 'tin-spoon', name: 'Tin Spoon', rarity: 0, zone: -1, unlock: () => true,
    unlockText: 'yours from the first night', note: 'honest flash, any depth' },
  { id: 'kelp-moth', name: 'Kelp Moth', rarity: 0, zone: 0, unlock: (s) => !!s.log['kelp-perch'],
    unlockText: 'log a Kelp Perch', note: '+shallows bites' },
  { id: 'coral-crab', name: 'Coral Crab', rarity: 1, zone: 0, unlock: (s) => !!s.log['coral-bream'],
    unlockText: 'log a Coral Bream', note: 'rare shallows pull' },
  { id: 'lantern-moth', name: 'Lantern Moth', rarity: 1, zone: 1, unlock: (s) => !!s.log['dusk-lantern'],
    unlockText: 'log a Dusk Lanternfish', note: '+twilight bites' },
  { id: 'ember-shrimp', name: 'Ember Shrimp', rarity: 2, zone: 1, unlock: (s) => !!s.log['ember-snapper'],
    unlockText: 'log an Ember Snapper', note: 'epic twilight pull' },
  { id: 'starfall-fly', name: 'Starfall Fly', rarity: 2, zone: 2, unlock: (s) => !!s.log['starfall-angler'],
    unlockText: 'log a Starfall Angler', note: '+abyss bites' },
  { id: 'ghost-minnow', name: 'Ghost Minnow', rarity: 3, zone: 2, unlock: (s) => !!s.log['ghost-ray'],
    unlockText: 'log a Ghost Ray', note: 'rare abyss pull' },
  { id: 'aurora-serpent', name: 'Aurora Serpent', rarity: 4, zone: 2, unlock: (s) => !!s.log['aurora-leviathan'],
    unlockText: 'land the Aurora Leviathan', note: 'legendary pull' },
];

export function lureUnlocked(lure, save) {
  try { return !!lure.unlock(save); } catch { return false; }
}
export function equippedLure(save) {
  return LURE_CABINET.find((l) => l.id === save.lureId) ?? LURE_CABINET[0];
}
// Bite-interest multiplier the equipped lure grants in a given zone.
export function lureZoneBonus(save, zoneIdx) {
  const lure = equippedLure(save);
  if (lure.zone !== zoneIdx) return 1;
  return 1 + 0.18 + lure.rarity * 0.14;
}

// ---------- per-zone trophy records ----------
// The heaviest fish ever landed from each zone, kept across nights.
export function recordTrophy(save, species, weight) {
  if (!save.trophies) save.trophies = {};
  const cur = save.trophies[species.zone];
  if (!cur || weight > cur.weight) {
    save.trophies[species.zone] = { speciesId: species.id, weight };
    return true; // new zone trophy
  }
  return false;
}
export function trophyRows(save) {
  return ZONES.map((zone, i) => {
    const t = save.trophies?.[i];
    const sp = t ? SPECIES.find((s) => s.id === t.speciesId) : null;
    return { zone: zone.name, species: sp, weight: t?.weight ?? 0 };
  });
}

// ---------- rival anglers (night leaderboard) ----------
// Four NPC night-fishers work the same water. Their hauls grow as the
// night (and your catches) progress, so the board is a live race: beat
// Old Bram's total before dawn for bragging rights and a coin purse.
export const RIVALS = [
  { id: 'bram', name: 'Old Bram', boat: 'Gullwing', pace: 118, flair: 'abyss specialist' },
  { id: 'yuna', name: 'Yuna Park', boat: 'Moonjar', pace: 96, flair: 'combo queen' },
  { id: 'petr', name: 'Petr Volkov', boat: 'Iron Kelp', pace: 82, flair: 'marlin hunter' },
  { id: 'sable', name: 'Sable Quinn', boat: 'Nightjar', pace: 64, flair: 'shallows sniper' },
];

// Deterministic-ish rival totals for a given night progress (0..1) —
// seeded wobble per rival so the board shuffles as the night deepens.
export function rivalBoard(night, progress, playerEarned, playerCaught) {
  const rows = RIVALS.map((r, i) => {
    const wobble = 0.82 + 0.36 * frac(Math.sin(night * 12.9898 + i * 78.233) * 43758.5453);
    const coins = Math.round(r.pace * 9 * progress * wobble);
    const fish = Math.max(0, Math.round(progress * (7 + i * 1.6) * wobble));
    return { ...r, coins, fish, player: false };
  });
  rows.push({
    id: 'you', name: 'YOU', boat: 'Deep Current', flair: 'lantern captain',
    coins: playerEarned, fish: playerCaught, player: true,
  });
  rows.sort((a, b) => b.coins - a.coins);
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}
function frac(x) { return x - Math.floor(x); }

// ---------- tonight's catch tally ----------
// Aggregates the night's landed fish into species rows for the cover
// panel: name, count, coins — the day's (night's) worth at a glance.
export function tallyTonight(landed) {
  const byId = new Map();
  for (const c of landed) {
    const row = byId.get(c.species.id) ?? { species: c.species, count: 0, coins: 0 };
    row.count += 1;
    row.coins += c.coins;
    byId.set(c.species.id, row);
  }
  return [...byId.values()].sort((a, b) => b.coins - a.coins);
}
