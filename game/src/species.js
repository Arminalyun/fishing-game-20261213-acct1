// DEEP CURRENT — the night-sea species table. Fifteen original fish, five per
// depth zone. Deeper zones pay better and fight harder; the abyss holds the
// glowing legendaries. Every fish is drawn from these shape/colour parameters
// by sea-art.js, so a species is pure data: body proportions, palette,
// pattern, glow organs and the numbers the economy runs on.

export const ZONES = [
  { id: 'shallows', name: 'Moonlit Shallows', depthTop: 0, depthBottom: 60, tint: '#1d5f7a' },
  { id: 'twilight', name: 'Twilight Drift', depthTop: 60, depthBottom: 160, tint: '#123a5e' },
  { id: 'abyss', name: 'Midnight Abyss', depthTop: 160, depthBottom: 300, tint: '#071a33' },
];

// rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary
export const SPECIES = [
  // ---- Moonlit Shallows (0–60 m) ----
  { id: 'silver-dart', name: 'Silver Dart', zone: 0, rarity: 0, body: '#c8d6e2', belly: '#eef4f8', fin: '#7fa6bd', pattern: 'stripe', len: 0.62, depth: 0.34, weight: [0.2, 0.9], coins: 14, fight: 1, glow: null, blurb: 'Darts through moonbeams in quicksilver schools.' },
  { id: 'kelp-perch', name: 'Kelp Perch', zone: 0, rarity: 0, body: '#5e9e6e', belly: '#cfe6b8', fin: '#38684a', pattern: 'bands', len: 0.7, depth: 0.42, weight: [0.4, 1.6], coins: 22, fight: 1, glow: null, blurb: 'Hides in the kelp fringe, nibbling at drifting seeds.' },
  { id: 'coral-bream', name: 'Coral Bream', zone: 0, rarity: 1, body: '#e8836b', belly: '#f7c9a8', fin: '#b34a3a', pattern: 'spots', len: 0.78, depth: 0.5, weight: [0.8, 2.8], coins: 48, fight: 2, glow: null, blurb: 'A sunset-coloured grazer of the shallow reef shelf.' },
  { id: 'tide-runner', name: 'Tide Runner', zone: 0, rarity: 1, body: '#3e7fb8', belly: '#bcd9ee', fin: '#24507e', pattern: 'stripe', len: 0.95, depth: 0.4, weight: [1.2, 4.2], coins: 74, fight: 3, glow: null, blurb: 'Rides the surface current and leaps at falling stars.' },
  { id: 'moon-mackerel', name: 'Moon Mackerel', zone: 0, rarity: 2, body: '#8fb8d8', belly: '#e8f2fa', fin: '#4a7ba6', pattern: 'crescent', len: 1.0, depth: 0.46, weight: [1.8, 5.5], coins: 130, fight: 3, glow: '#cfe8ff', blurb: 'Its flank carries a pale crescent that waxes with the moon.' },

  // ---- Twilight Drift (60–160 m) ----
  { id: 'dusk-lantern', name: 'Dusk Lanternfish', zone: 1, rarity: 0, body: '#4a5f8a', belly: '#93a8c8', fin: '#2c3c5e', pattern: 'dots', len: 0.6, depth: 0.38, weight: [0.3, 1.2], coins: 46, fight: 2, glow: '#ffd97a', blurb: 'Rows of tiny lamps switch on as the light fails.' },
  { id: 'violet-ribbon', name: 'Violet Ribbon Eel', zone: 1, rarity: 1, body: '#7a4a9e', belly: '#c8a8e0', fin: '#4e2c6e', pattern: 'ribbon', len: 1.35, depth: 0.3, weight: [0.9, 3.4], coins: 110, fight: 3, glow: '#d8a8ff', blurb: 'A living ribbon that knots itself around cold currents.' },
  { id: 'glass-hatchet', name: 'Glass Hatchetfish', zone: 1, rarity: 1, body: '#a8c8d8', belly: '#e4f0f4', fin: '#6e94a8', pattern: 'glass', len: 0.66, depth: 0.72, weight: [0.5, 2.0], coins: 96, fight: 2, glow: '#aef2ff', blurb: 'Nearly transparent, it vanishes when it turns edge-on.' },
  { id: 'ember-snapper', name: 'Ember Snapper', zone: 1, rarity: 2, body: '#c44a3a', belly: '#f0b090', fin: '#7e2a20', pattern: 'bands', len: 0.92, depth: 0.55, weight: [2.2, 7.0], coins: 210, fight: 4, glow: '#ff9a5a', blurb: 'Eyes like banked coals; strikes lures without warning.' },
  { id: 'storm-marlin', name: 'Storm Marlin', zone: 1, rarity: 3, body: '#2e5e8e', belly: '#a8cce4', fin: '#183c5e', pattern: 'spear', len: 1.5, depth: 0.44, weight: [6, 18], coins: 460, fight: 5, glow: null, blurb: 'A spear-nosed giant that hunts the edge of the dark.' },

  // ---- Midnight Abyss (160–300 m) ----
  { id: 'abyss-gulper', name: 'Abyss Gulper', zone: 2, rarity: 1, body: '#3a3a5e', belly: '#6e6e94', fin: '#22223e', pattern: 'jaw', len: 0.9, depth: 0.6, weight: [1.5, 5.0], coins: 240, fight: 3, glow: '#8affd8', blurb: 'All mouth and patience, drifting where no light reaches.' },
  { id: 'starfall-angler', name: 'Starfall Angler', zone: 2, rarity: 2, body: '#4e3a6e', belly: '#7a639e', fin: '#2e2044', pattern: 'lure', len: 0.85, depth: 0.62, weight: [2.0, 6.5], coins: 380, fight: 4, glow: '#ffe97a', blurb: 'Dangles a fallen star to tempt the curious.' },
  { id: 'ghost-ray', name: 'Ghost Ray', zone: 2, rarity: 2, body: '#b8c4d4', belly: '#eef2f8', fin: '#7e8ea4', pattern: 'ray', len: 1.3, depth: 0.26, weight: [4, 12], coins: 520, fight: 4, glow: '#cfe4ff', blurb: 'A pale wing gliding over the abyssal plain.' },
  { id: 'void-serpent', name: 'Void Serpent', zone: 2, rarity: 3, body: '#1e2a3e', belly: '#3e5e7a', fin: '#0e1622', pattern: 'serpent', len: 1.7, depth: 0.34, weight: [8, 24], coins: 900, fight: 6, glow: '#5af2c8', blurb: 'Sailors swear its lights spell warnings in the deep.' },
  { id: 'aurora-leviathan', name: 'Aurora Leviathan', zone: 2, rarity: 4, body: '#2a6e6e', belly: '#a8e6d8', fin: '#16444e', pattern: 'aurora', len: 1.9, depth: 0.52, weight: [15, 42], coins: 2400, fight: 7, glow: '#7affc8', blurb: 'Legendary. Its scales ripple with captive northern lights.' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'LEGENDARY'];
export const RARITY_COLORS = ['#b8c8d4', '#7ae08a', '#5ab8ff', '#c88aff', '#ffd24a'];

// Shop catalogue. Each tier has a real mechanical effect (see main.js).
export const UPGRADES = [
  { id: 'rod', name: 'Rod', icon: '🎣', tiers: [
    { name: 'Driftwood Rod', cost: 0, note: 'Reel power 1.0×' },
    { name: 'Bamboo Rod', cost: 180, note: 'Reel power 1.25×' },
    { name: 'Carbon Rod', cost: 520, note: 'Reel power 1.55×' },
    { name: 'Titanium Rod', cost: 1400, note: 'Reel power 1.9×' },
  ] },
  { id: 'line', name: 'Line', icon: '🧵', tiers: [
    { name: 'Hemp Line', cost: 0, note: 'Snap limit 100' },
    { name: 'Braided Line', cost: 160, note: 'Snap limit 125' },
    { name: 'Steel Leader', cost: 480, note: 'Snap limit 155' },
    { name: 'Abyss Cable', cost: 1300, note: 'Snap limit 190' },
  ] },
  { id: 'sonar', name: 'Sonar', icon: '📡', tiers: [
    { name: 'Old Sounder', cost: 0, note: 'Ping every 6s' },
    { name: 'Echo Sounder', cost: 220, note: 'Ping every 4s, wider' },
    { name: 'Deep Sonar', cost: 640, note: 'Ping every 2.6s, species tags' },
    { name: 'Abyss Array', cost: 1600, note: 'Ping every 1.6s, rarity tags' },
  ] },
  { id: 'lure', name: 'Lure', icon: '✨', tiers: [
    { name: 'Tin Spoon', cost: 0, note: 'Bite rate 1.0×' },
    { name: 'Glow Jig', cost: 200, note: 'Bite rate 1.4×, deep glow' },
    { name: 'Starlight Lure', cost: 600, note: 'Bite rate 1.9×, rare pull' },
    { name: 'Aurora Lure', cost: 1800, note: 'Bite rate 2.6×, legendary pull' },
  ] },
];

export const QUESTS = [
  { id: 'q-catch8', text: 'Land 8 fish tonight', goal: 8, metric: 'caught', reward: 150 },
  { id: 'q-deep3', text: 'Land 3 fish from the Abyss', goal: 3, metric: 'abyss', reward: 400 },
  { id: 'q-earn', text: 'Earn 1,200 coins tonight', goal: 1200, metric: 'earned', reward: 350 },
];
