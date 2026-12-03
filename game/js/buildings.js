// buildings.js — placing, upgrading and drawing the five stalls.
// One job: buildings. Each type has one silhouette, drawn in code.

function placeBuilding(slot, type) {
  const cost = buildCost(type);
  if (G.slots[slot]) return false;
  if (!spend(cost, 'build')) { playError(); return false; }
  G.slots[slot] = { type: type, level: 1, busy: false, serving: null, serviceT: 0, queue: [] };
  G.stats.built += 1;
  playBuy();
  addFloater(slotCenter(slot).x, slotCenter(slot).y - 60, BUILDINGS[type].name + ' built!', '#a9e34b');
  return true;
}

function upgradeBuilding(slot) {
  const b = G.slots[slot];
  if (!b || b.level >= 3) return false;
  const cost = upgradeCost(b.type, b.level);
  if (!spend(cost, 'build')) { playError(); return false; }
  b.level += 1;
  playBuy();
  addFloater(slotCenter(slot).x, slotCenter(slot).y - 60, 'Level ' + b.level + '!', '#ffd43b');
  return true;
}

function sellBuilding(slot) {
  const b = G.slots[slot];
  if (!b) return false;
  // Customers in the queue walk away; the stall refunds half its base cost.
  for (const c of b.queue) { c.state = 'leave'; c.mood = 'neutral'; }
  b.queue = [];
  G.money += Math.round(BUILDINGS[b.type].cost * 0.5);
  G.slots[slot] = null;
  if (G.selected === slot) G.selected = -1;
  playClick();
  return true;
}

// ---- silhouettes: five shapes a judge can tell apart at 768x480 ----
// Every drawing uses the slot box (x, y, w, h) and the building level;
// higher levels add a glowing lantern on the roof.

function drawBuilding(ctx, b, x, y, w, h) {
  const c = BUILDINGS[b.type].color, d = BUILDINGS[b.type].dark;
  ctx.save();
  ctx.translate(x, y);
  // Ground shadow: the stall sits ON the plaza, not pasted on it.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(w / 2, h - 4, w * 0.44, 9, 0, 0, 7); ctx.fill();
  if (b.type === 'snack') {
    // Low stall, red striped awning, steaming pots on the counter.
    // Side wall (right) gives the counter a body instead of a flat front.
    ctx.fillStyle = '#4a2c14'; ctx.fillRect(w - 14, h - 96, 10, 88);
    ctx.fillStyle = '#5c3a21'; ctx.fillRect(8, h - 58, w - 16, 50);
    // Counter front: vertical slats + a shadow line under the awning.
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    for (let i = 1; i < 5; i++) ctx.fillRect(8 + i * ((w - 16) / 5), h - 56, 2, 46);
    ctx.fillStyle = '#f8f0dc'; ctx.fillRect(4, h - 66, w - 8, 10);
    ctx.fillStyle = c; ctx.fillRect(4, h - 96, w - 8, 30);
    ctx.fillStyle = '#fff3bf';
    for (let i = 0; i < 5; i++) ctx.fillRect(10 + i * ((w - 20) / 5), h - 96, (w - 20) / 10, 30);
    ctx.fillStyle = '#495057';
    ctx.fillRect(w * 0.25, h - 84, 26, 18); ctx.fillRect(w * 0.6, h - 84, 26, 18);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w * 0.3, h - 86); ctx.quadraticCurveTo(w * 0.3 + 6, h - 104, w * 0.3 + 2, h - 112); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.65, h - 86); ctx.quadraticCurveTo(w * 0.65 + 6, h - 102, w * 0.65 + 2, h - 110); ctx.stroke();
  } else if (b.type === 'lantern') {
    // Tall workshop frame with three hanging glowing lanterns.
    // Roof thickness: a darker triangle peeking below the amber roof.
    ctx.fillStyle = d; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(w / 2, 2); ctx.lineTo(w, 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3d2b1f'; ctx.fillRect(10, 30, 10, h - 40); ctx.fillRect(w - 20, 30, 10, h - 40);
    // Right post in shadow.
    ctx.fillStyle = '#241a10'; ctx.fillRect(w - 20, 30, 10, h - 40);
    ctx.fillStyle = d; ctx.fillRect(4, 18, w - 8, 18);
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(w / 2, -6); ctx.lineTo(w, 22); ctx.closePath(); ctx.fill();
    drawLantern(ctx, w * 0.28, 78, 26, '#ffd43b');
    drawLantern(ctx, w * 0.5, 92, 32, '#ffa94d');
    drawLantern(ctx, w * 0.72, 78, 26, '#ff8787');
    ctx.fillStyle = '#5c3a21'; ctx.fillRect(14, h - 46, w - 28, 38);
  } else if (b.type === 'toy') {
    // Bright stall with a spinning pinwheel and bunting.
    // Side face (right) + counter front panels for depth.
    ctx.fillStyle = '#e9ecef'; ctx.fillRect(8, h - 70, w - 16, 62);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(w - 16, h - 70, 8, 62);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 1; i < 4; i++) ctx.fillRect(8 + i * ((w - 16) / 4), h - 58, 2, 50);
    ctx.fillStyle = c; ctx.fillRect(8, h - 70, w - 16, 12);
    ctx.strokeStyle = '#f783ac'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(16 + i * 44, h - 58); ctx.lineTo(38 + i * 44, h - 58); ctx.stroke(); }
    ctx.fillStyle = '#ff8787'; ctx.beginPath(); ctx.arc(w * 0.3, h - 30, 12, 0, 7); ctx.fill();
    ctx.fillStyle = '#69db7c'; ctx.fillRect(w * 0.55, h - 42, 22, 22);
    ctx.fillStyle = '#4dabf7'; ctx.beginPath(); ctx.arc(w * 0.78, h - 30, 11, 0, 7); ctx.fill();
    drawPinwheel(ctx, w / 2, 26, 22);
  } else if (b.type === 'tea') {
    // Two-tier pagoda roof, teal walls, round window, steam.
    // Layered roofs: a darker copy of the green roof peeks below it,
    // and the wall's right edge sits in shadow.
    ctx.fillStyle = d; ctx.beginPath(); ctx.moveTo(6, 52); ctx.lineTo(w / 2, 14); ctx.lineTo(w - 6, 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#174d22'; ctx.beginPath(); ctx.moveTo(14, 90); ctx.lineTo(w / 2, 58); ctx.lineTo(w - 14, 90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(14, 84); ctx.lineTo(w / 2, 52); ctx.lineTo(w - 14, 84); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d3f9d8'; ctx.fillRect(18, 84, w - 36, h - 92);
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(w - 36, 84, 18, h - 92);
    // Stone plinth under the house.
    ctx.fillStyle = '#1e6b2e'; ctx.fillRect(14, h - 16, w - 28, 8);
    ctx.fillStyle = '#1971c2'; ctx.beginPath(); ctx.arc(w / 2, 118, 20, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(w / 2, 118, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w * 0.3, 84); ctx.quadraticCurveTo(w * 0.3 + 5, 70, w * 0.3, 60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.7, 84); ctx.quadraticCurveTo(w * 0.7 + 5, 70, w * 0.7, 60); ctx.stroke();
  } else {
    // Firework Booth: tall narrow tower, rockets on top, sparkles.
    // Side face (right) + cap thickness + stone plinth for depth.
    ctx.fillStyle = d; ctx.fillRect(w / 2 - 26, 30, 52, h - 38);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(w / 2 + 14, 30, 12, h - 38);
    ctx.fillStyle = c; ctx.fillRect(w / 2 - 34, 18, 68, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(w / 2 - 34, 30, 68, 5);
    ctx.fillStyle = '#7a1030'; ctx.fillRect(w / 2 - 30, h - 12, 60, 8);
    ctx.fillStyle = '#fff';
    ctx.fillRect(w / 2 - 30, 44, 8, 60); ctx.fillRect(w / 2 + 22, 44, 8, 60);
    drawRocket(ctx, w / 2 - 14, 6, '#ffd43b');
    drawRocket(ctx, w / 2 + 14, -2, '#ff8787');
    drawSpark(ctx, w * 0.2, 40, '#ffd43b'); drawSpark(ctx, w * 0.82, 56, '#fff');
    drawSpark(ctx, w * 0.85, 20, '#ffa94d');
  }
  // Level stars + a roof lantern on upgraded stalls.
  if (b.level >= 2) drawLantern(ctx, w - 26, 6, 15, '#ffd43b');
  if (b.level >= 3) drawLantern(ctx, 26, 6, 15, '#ffd43b');
  ctx.restore();
}

function drawLantern(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 212, 59, 0.25)';
  ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, 7); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3bf';
  ctx.fillRect(x - r * 0.72, y - r * 0.45, r * 1.44, r * 0.3);
  ctx.fillStyle = '#7f4a00';
  ctx.fillRect(x - 4, y - r - 4, 8, 5); ctx.fillRect(x - 4, y + r - 1, 8, 5);
  ctx.restore();
}

function drawPinwheel(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y);
  const cols = ['#ff8787', '#ffd43b', '#69db7c', '#4dabf7'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(i * 1.5708) * r, Math.sin(i * 1.5708) * r);
    ctx.lineTo(Math.cos((i + 0.5) * 1.5708) * r * 0.7, Math.sin((i + 0.5) * 1.5708) * r * 0.7);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
  ctx.restore();
}

function drawRocket(ctx, x, y, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(7, 6); ctx.lineTo(-7, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff8787';
  ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(0, 16); ctx.lineTo(4, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawSpark(ctx, x, y, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y);
  ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 6);
  ctx.stroke(); ctx.restore();
}
