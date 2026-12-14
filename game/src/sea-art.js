// DEEP CURRENT — all canvas art: starry night sky, moon glitter, the three
// depth zones in cross-section, god rays, plankton, the lantern boat with its
// shaded angler, and fifteen procedurally drawn fish. Pure drawing code —
// game state lives in main.js, species parameters in species.js.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const SURFACE_Y = 208;
export const ZONE_Y = [SURFACE_Y, 392, 588, VIEW_H]; // shallows / twilight / abyss bands

export function depthToY(depthM) {
  // 0–60 m shallows, 60–160 twilight, 160–300 abyss, mapped onto the bands.
  if (depthM <= 60) return ZONE_Y[0] + (depthM / 60) * (ZONE_Y[1] - ZONE_Y[0]);
  if (depthM <= 160) return ZONE_Y[1] + ((depthM - 60) / 100) * (ZONE_Y[2] - ZONE_Y[1]);
  return ZONE_Y[2] + Math.min(1, (depthM - 160) / 140) * (ZONE_Y[3] - ZONE_Y[2] - 14);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { rr };

export function drawSky(ctx, t, stars, weather) {
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, '#060d24');
  sky.addColorStop(0.55, '#0d1d42');
  sky.addColorStop(1, '#1b3a63');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, SURFACE_Y + 2);

  // Stars with individual twinkle.
  for (const s of stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * s.tw + s.ph);
    ctx.globalAlpha = s.a * tw * (weather === 'storm' ? 0.25 : 1);
    ctx.fillStyle = '#e8f2ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Distant headland silhouettes.
  ctx.fillStyle = '#0a1830';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  ctx.lineTo(0, 168);
  ctx.quadraticCurveTo(140, 128, 300, 162);
  ctx.quadraticCurveTo(430, 188, 560, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#081426';
  ctx.beginPath();
  ctx.moveTo(VIEW_W, SURFACE_Y);
  ctx.lineTo(VIEW_W, 150);
  ctx.quadraticCurveTo(1130, 112, 990, 156);
  ctx.quadraticCurveTo(900, 182, 830, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  // A striped lighthouse on the right headland, beam sweeping the water.
  const lx = 1152, ly = 118;
  ctx.fillStyle = '#16283e';
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly + 52); ctx.lineTo(lx - 8, ly); ctx.lineTo(lx + 8, ly); ctx.lineTo(lx + 13, ly + 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(lx - 10.5, ly + 14, 21, 9);
  ctx.fillRect(lx - 12, ly + 32, 24, 9);
  ctx.fillStyle = '#c84a3a';
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly); ctx.lineTo(lx, ly - 16); ctx.lineTo(lx + 11, ly);
  ctx.closePath(); ctx.fill();
  const lampGlow = ctx.createRadialGradient(lx, ly - 4, 1, lx, ly - 4, 34);
  lampGlow.addColorStop(0, 'rgba(255,236,170,0.95)');
  lampGlow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(lx - 34, ly - 38, 68, 68);
  ctx.fillStyle = '#ffeeb0';
  ctx.beginPath(); ctx.arc(lx, ly - 4, 6, 0, Math.PI * 2); ctx.fill();
  const beamA = Math.sin(t * 0.35) * 0.42 - 2.8;
  for (const spread of [0.16, 0.07]) {
    const beam = ctx.createLinearGradient(lx, ly, lx + Math.cos(beamA) * 460, ly + Math.sin(beamA) * 460);
    beam.addColorStop(0, spread > 0.1 ? 'rgba(255,226,150,0.13)' : 'rgba(255,232,170,0.34)');
    beam.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 4);
    ctx.lineTo(lx + Math.cos(beamA - spread) * 460, ly + Math.sin(beamA - spread) * 460);
    ctx.lineTo(lx + Math.cos(beamA + spread) * 460, ly + Math.sin(beamA + spread) * 460);
    ctx.closePath();
    ctx.fill();
  }

  // The moon, high right, with halo and crater shading.
  const mx = 1058, my = 74, mr = 40;
  const halo = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.4);
  halo.addColorStop(0, 'rgba(214,232,255,0.34)');
  halo.addColorStop(1, 'rgba(214,232,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - mr * 3.4, my - mr * 3.4, mr * 6.8, mr * 6.8);
  const moon = ctx.createRadialGradient(mx - 12, my - 12, 6, mx, my, mr);
  moon.addColorStop(0, '#fdfdf4');
  moon.addColorStop(0.75, '#e6ecda');
  moon.addColorStop(1, '#c4cfc0');
  ctx.fillStyle = moon;
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,172,158,0.5)';
  for (const [cx, cy, cr] of [[-14, 6, 8], [12, -14, 6], [16, 14, 5], [-4, -20, 4.5], [2, 22, 4]]) {
    ctx.beginPath(); ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2); ctx.fill();
  }
  if (weather !== 'calm') {
    ctx.fillStyle = weather === 'storm' ? 'rgba(20,30,52,0.85)' : 'rgba(28,42,68,0.6)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 317 + t * (weather === 'storm' ? 26 : 12)) % (VIEW_W + 360)) - 180;
      const cy = 34 + (i % 3) * 30;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 130, 24, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 70, cy + 8, 95, 19, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 76, cy + 9, 88, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawSea(ctx, t, plankton, weather) {
  // Zone gradients: bright moonlit shallows to near-black abyss.
  const sea = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW_H);
  sea.addColorStop(0, '#1e6a8c');
  sea.addColorStop(0.24, '#17557c');
  sea.addColorStop(0.42, '#103e66');
  sea.addColorStop(0.64, '#0a2a4e');
  sea.addColorStop(0.85, '#051a36');
  sea.addColorStop(1, '#030f22');
  ctx.fillStyle = sea;
  ctx.fillRect(0, SURFACE_Y, VIEW_W, VIEW_H - SURFACE_Y);

  // Volumetric moon rays slanting through the shallows.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, SURFACE_Y, VIEW_W, ZONE_Y[2] - SURFACE_Y);
  ctx.clip();
  for (let i = 0; i < 7; i++) {
    const rx = 620 + i * 105 + Math.sin(t * 0.22 + i * 1.7) * 16;
    const grad = ctx.createLinearGradient(rx, SURFACE_Y, rx - 130, ZONE_Y[2]);
    grad.addColorStop(0, `rgba(190,228,255,${0.2 - i * 0.018})`);
    grad.addColorStop(1, 'rgba(190,228,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y);
    ctx.lineTo(rx + 44, SURFACE_Y);
    ctx.lineTo(rx - 86, ZONE_Y[2]);
    ctx.lineTo(rx - 150, ZONE_Y[2]);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Zone divider hairlines with labels on the left.
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  const labels = ['🌙 MOONLIT SHALLOWS · 0–60 m', '🌌 TWILIGHT DRIFT · 60–160 m', '🕳️ MIDNIGHT ABYSS · 160–300 m'];
  for (let z = 0; z < 3; z++) {
    if (z > 0) {
      ctx.strokeStyle = 'rgba(160,210,240,0.22)';
      ctx.setLineDash([7, 9]);
      ctx.beginPath();
      ctx.moveTo(0, ZONE_Y[z]);
      ctx.lineTo(VIEW_W, ZONE_Y[z]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = 'rgba(4,18,36,0.45)';
    const w = ctx.measureText(labels[z]).width + 22;
    const labelX = 338; // clear of the Tonight's Catch panel on the left
    const labelY = z === 0 ? ZONE_Y[1] - 42 : ZONE_Y[z] + 10; // shallows label sits low, clear of boat + cards
    rr(ctx, labelX, labelY, w, 27, 13);
    ctx.fill();
    ctx.fillStyle = 'rgba(205,232,250,0.92)';
    ctx.fillText(labels[z], labelX + 11, labelY + 19);
  }

  // Drifting plankton / marine snow, brighter in the shallows.
  for (const p of plankton) {
    const y = p.y + Math.sin(t * p.sp + p.ph) * 6;
    const x = p.x + Math.sin(t * 0.14 + p.ph * 2) * 10;
    ctx.globalAlpha = p.a * (y < ZONE_Y[1] ? 1 : y < ZONE_Y[2] ? 0.6 : 0.38);
    ctx.fillStyle = p.glow ? '#9ff2d8' : '#cfe6f4';
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Kelp strands rising from the shallows floor line, swaying.
  ctx.strokeStyle = 'rgba(46,120,84,0.75)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const kx = 60 + i * 148 + (i % 3) * 26;
    const kh = 74 + (i % 4) * 22;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(kx, ZONE_Y[1] + 26);
    ctx.quadraticCurveTo(kx + Math.sin(t * 0.7 + i) * 16, ZONE_Y[1] + 26 - kh * 0.6,
      kx + Math.sin(t * 0.7 + i + 0.8) * 24, ZONE_Y[1] + 26 - kh);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(kx + 12, ZONE_Y[1] + 26);
    ctx.quadraticCurveTo(kx + 12 + Math.sin(t * 0.8 + i * 2) * 12, ZONE_Y[1] + 26 - kh * 0.45,
      kx + 12 + Math.sin(t * 0.8 + i * 2 + 0.7) * 18, ZONE_Y[1] + 26 - kh * 0.72);
    ctx.stroke();
  }

  // Abyssal floor: dark rock shelf with glowing vents.
  ctx.fillStyle = '#04101f';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, 764);
  for (let x = 0; x <= VIEW_W; x += 80) ctx.lineTo(x, 764 + Math.sin(x * 0.011) * 13 + Math.sin(x * 0.037) * 6);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
  for (const vx of [210, 640, 1020]) {
    const vg = ctx.createRadialGradient(vx, 768, 2, vx, 768, 52);
    vg.addColorStop(0, 'rgba(255,150,80,0.5)');
    vg.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = vg;
    ctx.fillRect(vx - 52, 716, 104, 84);
  }

  // Surface waves + moon glitter path.
  const amp = weather === 'storm' ? 7 : weather === 'wind' ? 4.5 : 2.6;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 8) {
    const y = SURFACE_Y + Math.sin(x * 0.02 + t * 1.7) * amp + Math.sin(x * 0.007 - t * 0.9) * amp * 0.7;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(200,235,255,0.85)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (let i = 0; i < 64; i++) {
    const gy = SURFACE_Y + 8 + i * 4.4;
    const spread = 30 + i * 4.2;
    const gx = 1058 + Math.sin(i * 12.9898) * spread + Math.sin(t * 2.2 + i * 1.3) * 10;
    ctx.globalAlpha = Math.max(0, 0.72 - i * 0.01) * (0.6 + 0.4 * Math.sin(t * 3 + i * 2.7));
    ctx.fillStyle = '#f2faff';
    ctx.fillRect(gx - 12 - i * 0.3, gy, 24 + i * 0.6, 2.6);
  }
  ctx.globalAlpha = 1;

  // Rising bubble columns from the abyss vents + kelp beds.
  ctx.strokeStyle = 'rgba(200,238,255,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 42; i++) {
    const bx = 120 + ((i * 173) % 1040) + Math.sin(t * 1.6 + i * 2.1) * 7;
    const rise = ((t * (16 + (i % 5) * 5) + i * 97) % 430);
    const by = VIEW_H - 40 - rise;
    if (by < SURFACE_Y + 14) continue;
    ctx.globalAlpha = 0.16 + 0.3 * (rise / 430);
    ctx.beginPath();
    ctx.arc(bx, by, 1.8 + (i % 4) * 1.1, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// The little lantern boat with its angler. rodBend 0..1 flexes the rod toward
// the line; returns the rod tip position so main.js can draw the line.
export function drawBoat(ctx, t, bx, rodBend, weather) {
  const bob = Math.sin(t * 1.25) * (weather === 'storm' ? 6 : 3.2);
  const tilt = Math.sin(t * 0.9) * (weather === 'storm' ? 0.045 : 0.02);
  const by = SURFACE_Y - 6 + bob;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(tilt);
  ctx.scale(1.14, 1.14); // hero boat, readable at thumbnail size

  // Hull with wood planks and a painted stripe.
  const hull = ctx.createLinearGradient(0, -26, 0, 34);
  hull.addColorStop(0, '#8a5a34');
  hull.addColorStop(0.5, '#6e4426');
  hull.addColorStop(1, '#4a2c16');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-118, -24);
  ctx.lineTo(126, -24);
  ctx.quadraticCurveTo(104, 22, 58, 32);
  ctx.lineTo(-64, 32);
  ctx.quadraticCurveTo(-104, 20, -118, -24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,22,10,0.55)';
  ctx.lineWidth = 2;
  for (const py of [-10, 2, 14]) {
    ctx.beginPath();
    ctx.moveTo(-112 + Math.abs(py), py);
    ctx.quadraticCurveTo(0, py + 7, 116 - Math.abs(py) * 1.6, py);
    ctx.stroke();
  }
  ctx.fillStyle = '#c84a3a';
  ctx.fillRect(-118, -27, 244, 7);
  ctx.fillStyle = '#e8dcc4';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('DEEP CURRENT', -52, 12);
  // Bench, crate of fish, coiled rope, bucket.
  ctx.fillStyle = '#7a4e2a';
  ctx.fillRect(-88, -34, 150, 9);
  ctx.fillStyle = '#9a6a3c';
  ctx.fillRect(-104, -58, 40, 26);
  ctx.strokeStyle = '#6e4a24';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-104, -58, 40, 26);
  ctx.beginPath(); ctx.moveTo(-104, -45); ctx.lineTo(-64, -45); ctx.stroke();
  ctx.strokeStyle = '#c8b088';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(84, -30, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(84, -30, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#5e7a8c';
  ctx.beginPath();
  ctx.moveTo(38, -52); ctx.lineTo(62, -52); ctx.lineTo(58, -28); ctx.lineTo(42, -28);
  ctx.closePath(); ctx.fill();

  // Mast lantern (stern) with warm volumetric glow.
  ctx.strokeStyle = '#4a2c16';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-108, -26); ctx.lineTo(-108, -104); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-108, -104); ctx.lineTo(-82, -104); ctx.stroke();
  const flicker = 0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 5.3);
  const lg = ctx.createRadialGradient(-82, -88, 2, -82, -88, 92 * flicker);
  lg.addColorStop(0, 'rgba(255,196,96,0.55)');
  lg.addColorStop(0.4, 'rgba(255,170,70,0.20)');
  lg.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(-82 - 96, -88 - 96, 192, 192);
  ctx.fillStyle = '#2c1c0e';
  rr(ctx, -93, -104, 22, 30, 4); ctx.fill();
  const flame = ctx.createRadialGradient(-82, -88, 1, -82, -88, 11);
  flame.addColorStop(0, '#fff6d8');
  flame.addColorStop(0.55, '#ffc45e');
  flame.addColorStop(1, 'rgba(255,140,40,0.15)');
  ctx.fillStyle = flame;
  ctx.beginPath(); ctx.ellipse(-82, -88, 7.5, 11 * flicker, 0, 0, Math.PI * 2); ctx.fill();

  // Angler: shaded figure in oilskin coat and sou'wester hat, holding rod.
  const ax = 6, ay = -34; // seat point
  ctx.strokeStyle = '#33465e'; // legs
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 6); ctx.lineTo(ax + 22, ay + 2); ctx.lineTo(ax + 24, ay + 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax - 14, ay - 4); ctx.lineTo(ax + 8, ay + 6); ctx.lineTo(ax + 6, ay + 24); ctx.stroke();
  const coat = ctx.createLinearGradient(ax - 26, ay - 78, ax + 26, ay);
  coat.addColorStop(0, '#e0a63c');
  coat.addColorStop(0.6, '#c98a26');
  coat.addColorStop(1, '#9a6414');
  ctx.fillStyle = coat; // torso leaning slightly into the rod
  ctx.beginPath();
  ctx.moveTo(ax - 24, ay + 2);
  ctx.quadraticCurveTo(ax - 30, ay - 52, ax - 12, ay - 74);
  ctx.quadraticCurveTo(ax + 8, ay - 84, ax + 22, ay - 70);
  ctx.quadraticCurveTo(ax + 30, ay - 38, ax + 24, ay + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(120,74,10,0.55)'; // coat shading + belt
  ctx.fillRect(ax - 25, ay - 14, 50, 8);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(ax - 3, ay - 14, 9, 8);
  // Head with warm lantern-side shading, beard, hat.
  const head = ctx.createRadialGradient(ax - 6, ay - 98, 3, ax + 2, ay - 92, 19);
  head.addColorStop(0, '#ffd9ae');
  head.addColorStop(1, '#d89a62');
  ctx.fillStyle = head;
  ctx.beginPath(); ctx.arc(ax + 2, ay - 92, 16.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4'; // beard
  ctx.beginPath();
  ctx.moveTo(ax - 12, ay - 86);
  ctx.quadraticCurveTo(ax + 2, ay - 62, ax + 17, ay - 85);
  ctx.quadraticCurveTo(ax + 8, ay - 78, ax + 2, ay - 79);
  ctx.quadraticCurveTo(ax - 6, ay - 78, ax - 12, ay - 86);
  ctx.fill();
  ctx.fillStyle = '#22303e'; // eye + smile
  ctx.beginPath(); ctx.arc(ax + 9, ay - 95, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ax + 8, ay - 88, 5, 0.3, 1.5); ctx.stroke();
  ctx.fillStyle = '#b87e1e'; // sou'wester hat
  ctx.beginPath();
  ctx.ellipse(ax, ay - 104, 27, 7.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ax - 15, ay - 104);
  ctx.quadraticCurveTo(ax - 13, ay - 126, ax + 1, ay - 127);
  ctx.quadraticCurveTo(ax + 15, ay - 126, ax + 16, ay - 104);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5c10';
  ctx.fillRect(ax - 15, ay - 109, 31, 5);

  // Arms to the rod grip; rod bends with rodBend.
  const gripX = ax + 34, gripY = ay - 44;
  ctx.strokeStyle = '#c98a26';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 16, ay - 64); ctx.quadraticCurveTo(ax + 34, ay - 56, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 12, ay - 52); ctx.quadraticCurveTo(ax + 30, ay - 40, gripX - 12, gripY + 12); ctx.stroke();
  ctx.fillStyle = '#e8b07a';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 12, gripY + 12, 6, 0, Math.PI * 2); ctx.fill();
  // Reel drum.
  ctx.fillStyle = '#3a4a5a';
  ctx.beginPath(); ctx.arc(gripX - 8, gripY + 16, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d4de';
  ctx.beginPath(); ctx.arc(gripX - 8, gripY + 16, 4, 0, Math.PI * 2); ctx.fill();

  const rodLen = 215;
  const baseA = -0.62; // resting angle up-right
  const tipX = gripX + Math.cos(baseA) * rodLen - rodBend * 58;
  const tipY = gripY + Math.sin(baseA) * rodLen + rodBend * 74;
  const ctrlX = gripX + Math.cos(baseA) * rodLen * 0.55;
  const ctrlY = gripY + Math.sin(baseA) * rodLen * 0.55 + rodBend * 16;
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 18);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,240,250,0.8)'; // line guides
  ctx.lineWidth = 1.8;
  for (const f of [0.45, 0.68, 0.88]) {
    const gx = (1 - f) * (1 - f) * (gripX - 16) + 2 * (1 - f) * f * ctrlX + f * f * tipX;
    const gy = (1 - f) * (1 - f) * (gripY + 18) + 2 * (1 - f) * f * ctrlY + f * f * tipY;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  // Convert tip back to world space (rotation is tiny; good enough for line).
  return { x: bx + tipX * 1.14, y: by + tipY * 1.14, lanternX: bx - 82 * 1.14, lanternY: by - 88 * 1.14 };
}

// One fish, drawn facing +x when dir=1. size = body length in px.
export function drawFish(ctx, sp, x, y, size, dir, t, opts = {}) {
  const wig = Math.sin(t * (opts.swimSpeed ?? 6) + (opts.phase ?? 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.angle) ctx.rotate(opts.angle * dir);
  const L = size * sp.len;
  const H = size * sp.depth;

  if (sp.glow && !opts.silhouette) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.95);
    g.addColorStop(0, sp.glow + '3d');
    g.addColorStop(1, sp.glow + '00');
    ctx.fillStyle = g;
    ctx.fillRect(-L, -L * 0.8, L * 2, L * 1.6);
  }

  const body = opts.silhouette ? 'rgba(140,200,235,0.55)' : sp.body;
  const belly = opts.silhouette ? 'rgba(140,200,235,0.35)' : sp.belly;
  const fin = opts.silhouette ? 'rgba(140,200,235,0.45)' : sp.fin;

  if (sp.pattern === 'ray') {
    // Wide flat wing, undulating.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(L * 0.55, 0);
    ctx.quadraticCurveTo(L * 0.1, -H * 1.5 + wig * 7, -L * 0.62, -H * 0.5 + wig * 12);
    ctx.quadraticCurveTo(-L * 0.2, H * 0.35, L * 0.55, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 2);
    ctx.quadraticCurveTo(0, H * 0.55, -L * 0.5, -H * 0.1 + wig * 10);
    ctx.quadraticCurveTo(0, H * 0.3, L * 0.5, 2);
    ctx.fill();
    ctx.strokeStyle = fin; // whip tail
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-L * 0.55, -H * 0.2);
    ctx.quadraticCurveTo(-L * 1.05, wig * 14, -L * 1.45, 10 + wig * 18);
    ctx.stroke();
  } else if (sp.pattern === 'ribbon' || sp.pattern === 'serpent') {
    // Long wavy eel body built from tapering segments.
    const segs = 16;
    for (let i = segs - 1; i >= 0; i--) {
      const f = i / segs;
      const sx = L * 0.5 - f * L * 1.25;
      const sy = Math.sin(t * 5 - f * 6.5 + (opts.phase ?? 0)) * H * 0.55 * (0.3 + f);
      const r = H * 0.34 * (1 - f * 0.72);
      ctx.fillStyle = i % 3 === 0 ? fin : body;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    if (sp.glow && !opts.silhouette) {
      ctx.fillStyle = sp.glow;
      for (let i = 1; i < segs; i += 2) {
        const f = i / segs;
        const sx = L * 0.5 - f * L * 1.25;
        const sy = Math.sin(t * 5 - f * 6.5 + (opts.phase ?? 0)) * H * 0.55 * (0.3 + f);
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 4 + i);
        ctx.beginPath(); ctx.arc(sx, sy - H * 0.3 * (1 - f * 0.7), 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  } else {
    // Standard fish: tail, fins, body, belly, pattern, eye.
    const tailWag = wig * H * 0.34;
    ctx.fillStyle = fin;
    ctx.beginPath(); // tail
    ctx.moveTo(-L * 0.42, 0);
    ctx.lineTo(-L * 0.72, -H * 0.62 + tailWag);
    ctx.quadraticCurveTo(-L * 0.6, tailWag * 0.5, -L * 0.72, H * 0.62 + tailWag);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); // dorsal fin
    ctx.moveTo(-L * 0.22, -H * 0.42);
    ctx.quadraticCurveTo(L * 0.02, -H * 0.95, L * 0.24, -H * 0.4);
    ctx.quadraticCurveTo(0, -H * 0.3, -L * 0.22, -H * 0.42);
    ctx.fill();

    const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
    grad.addColorStop(0, body);
    grad.addColorStop(0.62, body);
    grad.addColorStop(1, belly);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.3, -H * 0.52, -L * 0.08, -H * 0.48);
    ctx.quadraticCurveTo(-L * 0.44, -H * 0.34, -L * 0.46, 0);
    ctx.quadraticCurveTo(-L * 0.44, H * 0.34, -L * 0.08, H * 0.48);
    ctx.quadraticCurveTo(L * 0.3, H * 0.52, L * 0.52, 0);
    ctx.fill();
    // Belly sheen
    ctx.fillStyle = belly;
    ctx.globalAlpha = opts.silhouette ? 0.5 : 0.75;
    ctx.beginPath();
    ctx.moveTo(L * 0.46, H * 0.1);
    ctx.quadraticCurveTo(L * 0.1, H * 0.5, -L * 0.3, H * 0.34);
    ctx.quadraticCurveTo(L * 0.05, H * 0.22, L * 0.46, H * 0.1);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (!opts.silhouette) drawPattern(ctx, sp, L, H, t);

    // Pectoral fin, flapping.
    ctx.fillStyle = fin;
    ctx.save();
    ctx.translate(L * 0.08, H * 0.18);
    ctx.rotate(0.5 + wig * 0.35);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-L * 0.2, H * 0.3, -L * 0.3, H * 0.12);
    ctx.quadraticCurveTo(-L * 0.14, -H * 0.04, 0, 0);
    ctx.fill();
    ctx.restore();

    if (sp.pattern === 'spear') { // marlin bill
      ctx.strokeStyle = fin;
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(L * 0.5, -H * 0.04);
      ctx.lineTo(L * 0.94, -H * 0.1);
      ctx.stroke();
    }
    if (sp.pattern === 'lure') { // angler's glowing lure stalk
      ctx.strokeStyle = fin;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(L * 0.18, -H * 0.44);
      ctx.quadraticCurveTo(L * 0.42, -H * 0.95, L * 0.66, -H * 0.72);
      ctx.stroke();
      const lg = ctx.createRadialGradient(L * 0.66, -H * 0.72, 1, L * 0.66, -H * 0.72, 26);
      lg.addColorStop(0, 'rgba(255,240,170,0.95)');
      lg.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(L * 0.66 - 26, -H * 0.72 - 26, 52, 52);
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(L * 0.66, -H * 0.72, 5, 0, Math.PI * 2); ctx.fill();
    }
    if (sp.pattern === 'jaw') { // gulper's huge hinged jaw + teeth
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.moveTo(L * 0.52, H * 0.06);
      ctx.quadraticCurveTo(L * 0.34, H * 0.72, -L * 0.05, H * 0.5);
      ctx.quadraticCurveTo(L * 0.2, H * 0.3, L * 0.52, H * 0.06);
      ctx.fill();
      ctx.fillStyle = '#eef6fa';
      for (let i = 0; i < 5; i++) {
        const tx = L * (0.46 - i * 0.09);
        ctx.beginPath();
        ctx.moveTo(tx, H * 0.1);
        ctx.lineTo(tx - 3, H * 0.3);
        ctx.lineTo(tx - 7, H * 0.1);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Eye (all body plans).
  if (!opts.silhouette) {
    const ex = sp.pattern === 'ray' ? L * 0.34 : L * 0.34;
    const ey = sp.pattern === 'ray' ? -H * 0.16 : -H * 0.14;
    ctx.fillStyle = '#f4f9fc';
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(3.4, H * 0.13), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101c28';
    ctx.beginPath(); ctx.arc(ex + H * 0.04, ey, Math.max(2, H * 0.075), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex + H * 0.07, ey - H * 0.04, Math.max(1, H * 0.03), 0, Math.PI * 2); ctx.fill();
    // Mouth line.
    ctx.strokeStyle = 'rgba(16,28,40,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(L * 0.44, H * 0.08, H * 0.14, -0.5, 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPattern(ctx, sp, L, H, t) {
  ctx.save();
  // Clip patterns to the body silhouette.
  ctx.beginPath();
  ctx.moveTo(L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.3, -H * 0.52, -L * 0.08, -H * 0.48);
  ctx.quadraticCurveTo(-L * 0.44, -H * 0.34, -L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.44, H * 0.34, -L * 0.08, H * 0.48);
  ctx.quadraticCurveTo(L * 0.3, H * 0.52, L * 0.52, 0);
  ctx.clip();
  switch (sp.pattern) {
    case 'stripe':
      ctx.fillStyle = sp.fin;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(-L * 0.46, -H * 0.08);
      ctx.quadraticCurveTo(0, -H * 0.3, L * 0.52, -H * 0.05);
      ctx.lineTo(L * 0.52, H * 0.08);
      ctx.quadraticCurveTo(0, -H * 0.12, -L * 0.46, H * 0.06);
      ctx.fill();
      break;
    case 'bands':
      ctx.fillStyle = sp.fin;
      ctx.globalAlpha = 0.6;
      for (const bx of [-0.3, -0.08, 0.14]) {
        ctx.beginPath();
        ctx.moveTo(L * bx, -H * 0.55);
        ctx.quadraticCurveTo(L * (bx + 0.09), 0, L * bx, H * 0.55);
        ctx.lineTo(L * (bx - 0.11), H * 0.55);
        ctx.quadraticCurveTo(L * (bx - 0.02), 0, L * (bx - 0.11), -H * 0.55);
        ctx.fill();
      }
      break;
    case 'spots':
      ctx.fillStyle = sp.fin;
      ctx.globalAlpha = 0.65;
      for (let i = 0; i < 14; i++) {
        const sx = -L * 0.38 + (i % 5) * L * 0.19 + Math.sin(i * 7.3) * 5;
        const sy = -H * 0.3 + Math.floor(i / 5) * H * 0.3 + Math.cos(i * 5.1) * 4;
        ctx.beginPath(); ctx.arc(sx, sy, 3.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'crescent':
      ctx.fillStyle = '#eaf6ff';
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(-L * 0.05, -H * 0.05, H * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.arc(L * 0.03, -H * 0.13, H * 0.26, 0, Math.PI * 2); ctx.fill();
      break;
    case 'dots': // lanternfish lamp rows
      ctx.fillStyle = sp.glow ?? '#ffd97a';
      for (let i = 0; i < 7; i++) {
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 3.4 + i * 1.1);
        ctx.beginPath();
        ctx.arc(-L * 0.36 + i * L * 0.13, H * 0.26, 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'glass':
      ctx.strokeStyle = 'rgba(240,252,255,0.8)';
      ctx.lineWidth = 2;
      for (const bx of [-0.24, 0, 0.24]) {
        ctx.beginPath();
        ctx.moveTo(L * bx, -H * 0.5);
        ctx.quadraticCurveTo(L * (bx + 0.06), 0, L * bx, H * 0.5);
        ctx.stroke();
      }
      if (sp.glow) {
        ctx.fillStyle = sp.glow;
        ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.arc(L * 0.05, H * 0.3, 4, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'aurora': {
      // Rippling northern-light bands across the flank.
      const bands = ['rgba(90,255,190,0.55)', 'rgba(90,200,255,0.5)', 'rgba(190,120,255,0.45)'];
      bands.forEach((c, bi) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = H * 0.17;
        ctx.beginPath();
        for (let x = -L * 0.46; x <= L * 0.52; x += 8) {
          const y = -H * 0.22 + bi * H * 0.22 + Math.sin(x * 0.045 + t * 2.4 + bi * 1.6) * H * 0.09;
          if (x === -L * 0.46) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      break;
    }
    default:
      break;
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// The glowing jig lure with trailing skirt strands.
export function drawLure(ctx, x, y, t, tier) {
  const glowR = 30 + tier * 16;
  const g = ctx.createRadialGradient(x, y, 1, x, y, glowR);
  g.addColorStop(0, tier >= 2 ? 'rgba(190,255,220,0.85)' : 'rgba(255,230,160,0.8)');
  g.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2.6) * 0.3);
  const body = ctx.createLinearGradient(0, -13, 0, 13);
  body.addColorStop(0, tier >= 3 ? '#7affc8' : tier >= 1 ? '#ffe97a' : '#c8d4de');
  body.addColorStop(1, tier >= 3 ? '#1e8e6e' : tier >= 1 ? '#e09a2a' : '#7e8ea4');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.quadraticCurveTo(7, -4, 5, 8);
  ctx.quadraticCurveTo(0, 14, -5, 8);
  ctx.quadraticCurveTo(-7, -4, 0, -14);
  ctx.fill();
  ctx.strokeStyle = tier >= 1 ? 'rgba(255,220,130,0.9)' : 'rgba(190,205,220,0.9)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 2.4, 10);
    ctx.quadraticCurveTo(i * 4 + Math.sin(t * 5 + i) * 3, 20, i * 5 + Math.sin(t * 5 + i + 1) * 4, 28);
    ctx.stroke();
  }
  ctx.fillStyle = '#f4f9fc';
  ctx.beginPath(); ctx.arc(2.4, -7, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#101c28';
  ctx.beginPath(); ctx.arc(3, -7, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
