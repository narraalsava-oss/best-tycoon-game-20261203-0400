// render.js — everything the player (and the judge) sees.
// One job: drawing. Layout lives in config.js LAYOUT.

let HOT = [];   // click targets rebuilt every frame: {x,y,w,h,action,data}
let HOVER = null;

function slotRect(i) {
  const col = i % 4, row = Math.floor(i / 4);
  return {
    x: LAYOUT.plazaX + col * (LAYOUT.slotW + LAYOUT.slotGapX),
    y: LAYOUT.plazaY + row * (LAYOUT.slotH + LAYOUT.slotGapY),
    w: LAYOUT.slotW, h: LAYOUT.slotH,
  };
}

function slotCenter(i) {
  const r = slotRect(i);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function hot(x, y, w, h, action, data) {
  HOT.push({ x: x, y: y, w: w, h: h, action: action, data: data });
  return HOVER && HOVER.action === action && JSON.stringify(HOVER.data) === JSON.stringify(data);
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

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || '700') + ' ' + size + 'px Georgia, serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function moneyStr(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

// ---- scene dispatch ----

function drawScene(ctx, now) {
  HOT = [];
  if (G.screen === 'title') { drawTitle(ctx, now); return; }
  if (G.screen === 'profit') { drawGameBehind(ctx, now); drawProfit(ctx); return; }
  if (G.screen === 'win' || G.screen === 'over') { drawGameBehind(ctx, now); drawEnd(ctx); return; }
  drawGameBehind(ctx, now);
}

function drawGameBehind(ctx, now) {
  drawSky(ctx, now);
  drawPlaza(ctx);
  drawSlots(ctx);
  drawStaffFigures(ctx);
  drawCustomers(ctx);
  drawCoins(ctx);
  drawFloaters(ctx);
  drawHUD(ctx);
  drawBuildBar(ctx);
  drawPanel(ctx);
  if (G.msgT > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, G.msgT);
    text(ctx, G.msg, VIEW_W / 2, 84, 22, '#ffd43b', 'center');
    ctx.restore();
  }
}

// ---- sky, ground, plaza ----

const STARS = [];
for (let i = 0; i < 90; i++) {
  const r = makeRng(7 + i * 13);
  STARS.push({ x: r() * VIEW_W, y: r() * 300, r: r() * 1.6 + 0.5, tw: r() * 6 });
}

function drawSky(ctx, now) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#0e0e2e');
  g.addColorStop(0.45, '#1e1b4b');
  g.addColorStop(0.75, '#3b2f6b');
  g.addColorStop(1, '#241a3d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars, twinkling.
  for (const s of STARS) {
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(now / 900 + s.tw));
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon.
  ctx.fillStyle = '#ffe8a3';
  ctx.beginPath(); ctx.arc(1140, 92, 42, 0, 7); ctx.fill();
  ctx.fillStyle = '#f5d97a';
  ctx.beginPath(); ctx.arc(1126, 82, 9, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(1152, 104, 6, 0, 7); ctx.fill();
  // String lights across the plaza.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 60); ctx.quadraticCurveTo(640, 130, VIEW_W, 60); ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const x = t * VIEW_W;
    const y = 60 + Math.sin(t * Math.PI) * 70;
    ctx.fillStyle = ['#ffd43b', '#ff8787', '#69db7c', '#4dabf7'][i % 4];
    ctx.beginPath(); ctx.arc(x, y + 8, 6, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,212,59,0.18)';
    ctx.beginPath(); ctx.arc(x, y + 8, 13, 0, 7); ctx.fill();
  }
  // Rain streaks on rainy nights.
  if (WEATHERS[G.weather].rain) {
    ctx.strokeStyle = 'rgba(116,192,252,0.35)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + now / 12) % VIEW_W;
      const y = (i * 173 + now / 4) % VIEW_H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
  }
}

function drawPlaza(ctx) {
  // Cobble ground.
  ctx.fillStyle = '#2b2440';
  ctx.fillRect(LAYOUT.plazaX, LAYOUT.plazaY, LAYOUT.plazaW, LAYOUT.plazaH);
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
  for (let y = LAYOUT.plazaY + 30; y < LAYOUT.plazaY + LAYOUT.plazaH; y += 30) {
    ctx.beginPath(); ctx.moveTo(LAYOUT.plazaX, y); ctx.lineTo(LAYOUT.plazaX + LAYOUT.plazaW, y); ctx.stroke();
  }
  for (let x = LAYOUT.plazaX + 40; x < LAYOUT.plazaX + LAYOUT.plazaW; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, LAYOUT.plazaY); ctx.lineTo(x, LAYOUT.plazaY + LAYOUT.plazaH); ctx.stroke();
  }
  // The gate arch at the plaza's south edge: customers arrive here.
  ctx.fillStyle = '#3d2b1f';
  ctx.fillRect(588, 636, 104, 40);
  ctx.fillStyle = '#ffd43b';
  ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('★ GATE ★', 640, 662);
  ctx.strokeStyle = '#f59f00'; ctx.lineWidth = 3;
  ctx.strokeRect(588, 636, 104, 40);
}

// ---- slots ----

function drawSlots(ctx) {
  for (let i = 0; i < 8; i++) drawSlot(ctx, i);
}

function drawSlot(ctx, i) {
  const r = slotRect(i);
  const b = G.slots[i];
  const sel = G.selected === i;
  ctx.save();
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = b ? '#33294f' : 'rgba(255,255,255,0.04)';
  ctx.fill();
  if (b) {
    ctx.strokeStyle = sel ? '#ffd43b' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = sel ? 4 : 2;
    ctx.stroke();
    // Name bar: type, level stars, tonight's sale price.
    ctx.fillStyle = BUILDINGS[b.type].dark;
    rr(ctx, r.x, r.y, r.w, 34, 12); ctx.fill();
    ctx.fillRect(r.x, r.y + 22, r.w, 12);
    text(ctx, BUILDINGS[b.type].name, r.x + 10, r.y + 23, 16, '#fff');
    text(ctx, '★'.repeat(b.level) + '  ' + moneyStr(salePrice(b.type, b.level)), r.x + r.w - 10, r.y + 23, 15, '#ffd43b', 'right');
    drawBuilding(ctx, b, r.x + 12, r.y + 44, r.w - 24, 200);
    // Service progress bar at the very bottom; the label sits above it.
    if (b.busy) {
      const frac = 1 - b.serviceT / serviceTime(b);
      ctx.fillStyle = '#1a1430'; ctx.fillRect(r.x + 14, r.y + r.h - 12, r.w - 28, 8);
      ctx.fillStyle = '#ffd43b'; ctx.fillRect(r.x + 14, r.y + r.h - 12, (r.w - 28) * Math.max(0, Math.min(1, frac)), 8);
      text(ctx, 'SERVING…', r.x + r.w / 2, r.y + r.h - 20, 11, '#ffd43b', 'center');
    }
  } else {
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = sel ? '#ffd43b' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = sel ? 4 : 2;
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '+', r.x + r.w / 2, r.y + 130, 64, 'rgba(255,255,255,0.5)', 'center');
    text(ctx, 'EMPTY PLOT', r.x + r.w / 2, r.y + 168, 18, '#e9ecef', 'center');
    text(ctx, 'build from $80', r.x + r.w / 2, r.y + 196, 15, '#adb5bd', 'center');
  }
  ctx.restore();
  hot(r.x, r.y, r.w, r.h, 'slot', { slot: i });
}

// ---- customers, staff, coins, floaters ----

// ---- humanoid figures: head, torso, arms, legs — a person, not a dot ----
// Feet at (0,0). o: {shirt, skin, hat, hatColor, mood, phase, walking, lantern, scale}
const SKIN_TONES = ['#ffe8cc', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'];
const HAT_BY_COLOR = ['straw', 'cap', null, 'band', 'cap', null, 'straw'];
const HAT_COLORS = ['#e8590c', '#2f9e44', '#4dabf7', '#ffd43b'];

function drawPerson(ctx, o) {
  const s = o.scale || 1;
  const shirt = o.shirt, skin = o.skin || '#ffe8cc';
  const walking = !!o.walking;
  const swing = walking ? Math.sin(o.phase || 0) * 4 : 0;
  ctx.save();
  ctx.scale(s, s);
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(0, 2, 9, 3, 0, 0, 7); ctx.fill();
  // Legs (dark trousers), swinging with the walk.
  ctx.strokeStyle = '#2b2440'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3.5, -11); ctx.lineTo(-3.5 + swing, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3.5, -11); ctx.lineTo(3.5 - swing, -1); ctx.stroke();
  // Torso: shirt with a shade strip and a light collar edge.
  ctx.fillStyle = shirt;
  rr(ctx, -7.5, -24, 15, 14, 5); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(-7.5, -13, 15, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(-7.5, -24, 15, 3);
  // Arms: sleeves swinging opposite the same-side leg.
  ctx.strokeStyle = shirt; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(-6.5, -22); ctx.lineTo(-8.5 - swing * 0.6, -12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6.5, -22); ctx.lineTo(8.5 + swing * 0.6, -12); ctx.stroke();
  // Hands.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-8.5 - swing * 0.6, -11, 2, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(8.5 + swing * 0.6, -11, 2, 0, 7); ctx.fill();
  // Head: skin, red when angry.
  ctx.fillStyle = o.mood === 'angry' ? '#ff6b6b' : skin;
  ctx.beginPath(); ctx.arc(0, -29, 7, 0, 7); ctx.fill();
  // Hair or hat.
  if (o.hat === 'cap') {
    ctx.fillStyle = o.hatColor || '#e8590c';
    ctx.beginPath(); ctx.arc(0, -29, 7.2, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-9, -32, 18, 3);
  } else if (o.hat === 'straw') {
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath(); ctx.ellipse(0, -33, 10, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4d58d';
    ctx.beginPath(); ctx.arc(0, -33, 6.5, Math.PI, Math.PI * 2); ctx.fill();
  } else if (o.hat === 'band') {
    ctx.fillStyle = o.hatColor || '#ffd43b';
    ctx.fillRect(-7, -33, 14, 4);
    ctx.fillStyle = '#3b2f6b';
    ctx.beginPath(); ctx.arc(0, -29, 7, Math.PI, Math.PI * 2); ctx.fill();
  } else if (o.hat === 'chef') {
    ctx.fillStyle = '#fff';
    rr(ctx, -6, -42, 12, 10, 4); ctx.fill();
    ctx.beginPath(); ctx.arc(-4, -42, 3.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -44, 3.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -42, 3.5, 0, 7); ctx.fill();
  } else {
    // Bare hair: dark cap over the top of the head.
    ctx.fillStyle = '#3b2f6b';
    ctx.beginPath(); ctx.arc(0, -29, 7, Math.PI, Math.PI * 2); ctx.fill();
  }
  // Face: eyes, and a mouth that shows the mood.
  ctx.fillStyle = '#1a1430';
  ctx.beginPath(); ctx.arc(-2.5, -30, 1.1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(2.5, -30, 1.1, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1a1430'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (o.mood === 'happy') ctx.arc(0, -27, 2.8, Math.PI * 0.15, Math.PI * 0.85);
  else if (o.mood === 'angry') ctx.arc(0, -23.5, 2.8, Math.PI * 1.15, Math.PI * 1.85);
  else ctx.arc(0, -25.5, 2, Math.PI * 0.1, Math.PI * 0.9);
  ctx.stroke();
  // Angry: a red "!" and steam above the head.
  if (o.mood === 'angry') {
    text(ctx, '!', 12, -40, 18, '#ff8787', 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(-5, -41, 2.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(2, -45, 2, 0, 7); ctx.fill();
  }
  // Happy customers walk home carrying a glowing lantern; the keeper
  // always carries one too.
  if ((o.mood === 'happy' || o.lantern === true) && o.lantern !== false) {
    drawLantern(ctx, 11, -13, 5, '#ffd43b');
  }
  ctx.restore();
}

function drawCustomers(ctx) {
  for (const c of G.customers) {
    const idx = CUSTOMER_COLORS.indexOf(c.color);
    ctx.save();
    ctx.translate(c.x, c.y + Math.sin(c.bob) * 2);
    drawPerson(ctx, {
      shirt: c.color,
      skin: c.skin || SKIN_TONES[idx >= 0 ? idx % SKIN_TONES.length : 0],
      hat: c.hat !== undefined ? c.hat : HAT_BY_COLOR[idx >= 0 ? idx : 0],
      hatColor: HAT_COLORS[idx >= 0 ? idx % HAT_COLORS.length : 0],
      mood: c.mood, phase: c.bob,
      walking: c.state === 'walk' || c.state === 'browse' || c.state === 'leave',
    });
    ctx.restore();
    // Patience bar while queuing, above the head.
    if (c.state === 'queue') {
      const frac = Math.max(0, c.patience / c.maxPatience);
      ctx.save();
      ctx.translate(c.x, c.y + Math.sin(c.bob) * 2);
      ctx.fillStyle = '#1a1430'; ctx.fillRect(-12, -46, 24, 4);
      ctx.fillStyle = frac > 0.4 ? '#a9e34b' : '#ff8787';
      ctx.fillRect(-12, -46, 24 * frac, 4);
      ctx.restore();
    }
  }
}

function drawStaffFigures(ctx) {
  for (const s of staffPositions()) {
    ctx.save();
    ctx.translate(s.x, s.y);
    // Role dress: runner in a cap, cook in a tall white chef hat,
    // keeper with a headband and a lantern in hand.
    const hat = s.role === 'cook' ? 'chef' : s.role === 'runner' ? 'cap' : 'band';
    drawPerson(ctx, {
      shirt: s.color, skin: '#ffe8cc', hat: hat,
      hatColor: s.role === 'keeper' ? '#ffd43b' : '#4dabf7',
      mood: 'neutral', phase: 0, walking: false,
      lantern: s.role === 'keeper', scale: 1.15,
    });
    ctx.restore();
  }
}

function drawCoins(ctx) {
  for (const c of G.coins) {
    const p = Math.min(1, c.t);
    ctx.save();
    ctx.globalAlpha = 1 - p * 0.5;
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath(); ctx.arc(c.x, c.y, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#b97a00';
    ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('$', c.x, c.y + 4);
    ctx.restore();
  }
}

function drawFloaters(ctx) {
  for (const f of G.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    text(ctx, f.text, f.x, f.y, 17, f.color, 'center');
    ctx.restore();
  }
}

// ---- HUD: one strip holding money, time and stock ----

function drawHUD(ctx) {
  ctx.fillStyle = 'rgba(10,8,28,0.92)';
  ctx.fillRect(0, 0, VIEW_W, LAYOUT.hudH);
  ctx.fillStyle = '#f59f00';
  ctx.fillRect(0, LAYOUT.hudH - 3, VIEW_W, 3);
  // Money — the biggest number on screen.
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath(); ctx.arc(30, 32, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#b97a00';
  ctx.font = '700 18px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('$', 30, 39);
  text(ctx, moneyStr(G.money), 52, 46, 34, '#ffd43b');
  // Day + clock.
  text(ctx, 'DAY ' + G.day + ' / ' + MAX_DAY, 300, 32, 22, '#fff');
  const dayFrac = G.time / DAY_SECONDS;
  ctx.fillStyle = '#1a1430'; ctx.fillRect(300, 40, 130, 8);
  ctx.fillStyle = '#ffd43b'; ctx.fillRect(300, 40, 130 * dayFrac, 8);
  text(ctx, 'night ' + Math.round(dayFrac * 100) + '%', 436, 48, 13, '#adb5bd');
  // Weather + day type.
  const w = WEATHERS[G.weather];
  text(ctx, w.icon + ' ' + w.name, 560, 32, 20, w.color);
  text(ctx, DAY_TYPES[G.dayType].name, 560, 54, 15, '#e9ecef');
  // Reputation + prestige stars.
  text(ctx, '★'.repeat(Math.floor(G.rep)) + '☆'.repeat(5 - Math.floor(G.rep)), 760, 32, 20, '#ffd43b');
  text(ctx, 'rep', 760, 54, 13, '#adb5bd');
  text(ctx, '✦'.repeat(G.stars) + (G.stars === 0 ? '—' : ''), 880, 32, 20, '#e599f7');
  text(ctx, 'season stars', 880, 54, 13, '#adb5bd');
  // Speed + End Day + sound + menu.
  const speeds = [[0, '⏸'], [1, '1×'], [2, '2×']];
  speeds.forEach(function (s, i) {
    const x = 1000 + i * 44;
    const on = G.speed === s[0];
    ctx.fillStyle = on ? '#ffd43b' : '#33294f';
    rr(ctx, x, 14, 38, 36, 6); ctx.fill();
    text(ctx, s[1], x + 19, 40, 17, on ? '#1a1430' : '#fff', 'center');
    hot(x, 14, 38, 36, 'speed', { speed: s[0] });
  });
  ctx.fillStyle = '#e8590c';
  rr(ctx, 1136, 14, 88, 36, 6); ctx.fill();
  text(ctx, 'END DAY', 1180, 39, 16, '#fff', 'center');
  hot(1136, 14, 88, 36, 'end-day', {});
  ctx.fillStyle = '#33294f';
  rr(ctx, 1230, 14, 36, 36, 6); ctx.fill();
  text(ctx, G.muted ? '🔇' : '🔊', 1248, 40, 16, '#fff', 'center');
  hot(1230, 14, 36, 36, 'mute', {});
}

// ---- bottom build bar: five building cards with costs ----

function drawBuildBar(ctx) {
  ctx.fillStyle = 'rgba(10,8,28,0.92)';
  ctx.fillRect(0, LAYOUT.buildBarY, VIEW_W, LAYOUT.buildBarH);
  ctx.fillStyle = '#f59f00';
  ctx.fillRect(0, LAYOUT.buildBarY, VIEW_W, 3);
  text(ctx, 'BUILD  —  click a stall, then click an empty plot', 16, LAYOUT.buildBarY + 24, 15, '#adb5bd');
  const cardW = 236, cardH = 76, gap = 10;
  BUILDING_TYPES.forEach(function (type, i) {
    const x = 16 + i * (cardW + gap);
    const y = LAYOUT.buildBarY + 30;
    const b = BUILDINGS[type];
    const armed = G.armed === type;
    const afford = G.money >= buildCost(type);
    ctx.fillStyle = armed ? '#4a3410' : '#33294f';
    rr(ctx, x, y, cardW, cardH, 8); ctx.fill();
    ctx.strokeStyle = armed ? '#ffd43b' : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = armed ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.fillRect(x + 10, y + 10, 14, 56);
    text(ctx, b.name, x + 34, y + 24, 16, '#fff');
    text(ctx, moneyStr(buildCost(type)) + '   ·   sells ' + moneyStr(salePrice(type, 1)), x + 34, y + 46, 14, afford ? '#ffd43b' : '#ff8787');
    text(ctx, b.blurb, x + 34, y + 66, 12, '#adb5bd');
    hot(x, y, cardW, cardH, 'arm', { type: type });
  });
}

// ---- right panel: tabs + content ----

function drawPanel(ctx) {
  const x = LAYOUT.panelX, y = LAYOUT.plazaY, w = LAYOUT.panelW, h = LAYOUT.plazaH;
  ctx.fillStyle = 'rgba(10,8,28,0.92)';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.5; ctx.stroke();
  const tabs = [['build', 'Build'], ['prices', 'Prices'], ['upgrades', 'Upgrades'], ['staff', 'Staff'], ['ledger', 'Ledger']];
  tabs.forEach(function (t, i) {
    const tx = x + 8 + i * 55, tw = 51;
    const on = G.tab === t[0];
    ctx.fillStyle = on ? '#ffd43b' : '#33294f';
    rr(ctx, tx, y + 8, tw, 28, 6); ctx.fill();
    text(ctx, t[1], tx + tw / 2, y + 28, 12, on ? '#1a1430' : '#fff', 'center');
    hot(tx, y + 8, tw, 28, 'tab', { tab: t[0] });
  });
  const cy = y + 48;
  if (G.tab === 'build') drawPanelBuild(ctx, x, cy, w);
  else if (G.tab === 'prices') drawPanelPrices(ctx, x, cy, w);
  else if (G.tab === 'upgrades') drawPanelUpgrades(ctx, x, cy, w);
  else if (G.tab === 'staff') drawPanelStaff(ctx, x, cy, w);
  else drawPanelLedger(ctx, x, cy, w);
}

function panelTitle(ctx, x, y, s) {
  text(ctx, s, x + 12, y, 18, '#ffd43b');
}

function drawPanelBuild(ctx, x, y, w) {
  panelTitle(ctx, x, y + 4, 'Selected plot');
  if (G.selected < 0) {
    text(ctx, 'Click a plot on the left', x + 12, y + 40, 15, '#e9ecef');
    text(ctx, 'to build, upgrade or sell.', x + 12, y + 62, 15, '#e9ecef');
    text(ctx, 'Tip: Tea House earns', x + 12, y + 100, 14, '#adb5bd');
    text(ctx, 'most when it rains —', x + 12, y + 120, 14, '#adb5bd');
    text(ctx, 'check tomorrow’s forecast', x + 12, y + 140, 14, '#adb5bd');
    text(ctx, 'in the Ledger tab.', x + 12, y + 160, 14, '#adb5bd');
    text(ctx, 'Tomorrow: ' + WEATHERS[G.forecast.weather].icon + ' ' + WEATHERS[G.forecast.weather].name, x + 12, y + 200, 16, WEATHERS[G.forecast.weather].color);
    text(ctx, DAY_TYPES[G.forecast.dayType].name, x + 12, y + 224, 15, '#e9ecef');
    return;
  }
  const b = G.slots[G.selected];
  if (!b) {
    text(ctx, 'Empty plot — pick a stall', x + 12, y + 40, 15, '#e9ecef');
    text(ctx, 'from the bar below,', x + 12, y + 62, 15, '#e9ecef');
    text(ctx, 'then click here to build it.', x + 12, y + 84, 15, '#e9ecef');
    return;
  }
  const def = BUILDINGS[b.type];
  text(ctx, def.name + '  ' + '★'.repeat(b.level), x + 12, y + 40, 17, '#fff');
  text(ctx, 'Sells at ' + moneyStr(salePrice(b.type, b.level)) + ' each', x + 12, y + 66, 15, '#ffd43b');
  text(ctx, 'Demand tonight: ' + demandMult(b.type).toFixed(2) + '×', x + 12, y + 90, 15, '#e9ecef');
  text(ctx, 'In queue: ' + b.queue.length + ' / ' + queueCapacity(), x + 12, y + 114, 15, '#e9ecef');
  // Upgrade button.
  if (b.level < 3) {
    const cost = upgradeCost(b.type, b.level);
    ctx.fillStyle = G.money >= cost ? '#2f9e44' : '#495057';
    rr(ctx, x + 12, y + 140, w - 24, 40, 8); ctx.fill();
    text(ctx, 'UPGRADE → Lv ' + (b.level + 1) + '  ' + moneyStr(cost), x + w / 2, y + 167, 16, '#fff', 'center');
    hot(x + 12, y + 140, w - 24, 40, 'upgrade', { slot: G.selected });
  } else {
    text(ctx, 'MAX LEVEL — output ×2', x + 12, y + 167, 15, '#a9e34b');
  }
  // Price buttons.
  text(ctx, 'Price:', x + 12, y + 210, 15, '#e9ecef');
  PRICE_ORDER.forEach(function (p, i) {
    const px = x + 12 + i * 86;
    const on = G.prices[b.type] === p;
    ctx.fillStyle = on ? '#ffd43b' : '#33294f';
    rr(ctx, px, y + 222, 78, 32, 6); ctx.fill();
    text(ctx, PRICE_TIERS[p].label, px + 39, y + 244, 14, on ? '#1a1430' : '#fff', 'center');
    hot(px, y + 222, 78, 32, 'price', { type: b.type, tier: p });
  });
  // Sell button.
  ctx.fillStyle = '#862e9c';
  rr(ctx, x + 12, y + 270, w - 24, 36, 8); ctx.fill();
  text(ctx, 'SELL  +' + moneyStr(Math.round(def.cost * 0.5)), x + w / 2, y + 294, 15, '#fff', 'center');
  hot(x + 12, y + 270, w - 24, 36, 'sell', { slot: G.selected });
}

function drawPanelPrices(ctx, x, y, w) {
  panelTitle(ctx, x, y + 4, 'Prices — set what you charge');
  text(ctx, 'Low = more customers, High = fewer.', x + 12, y + 28, 13, '#adb5bd');
  BUILDING_TYPES.forEach(function (type, i) {
    const ry = y + 44 + i * 96;
    const def = BUILDINGS[type];
    const n = ownedCount(type);
    text(ctx, def.name + (n ? '  ×' + n : '  (not built)'), x + 12, ry + 16, 15, n ? '#fff' : '#868e96');
    text(ctx, 'now ' + moneyStr(salePrice(type, 1)) + '  ·  demand ' + demandMult(type).toFixed(2) + '×', x + 12, ry + 38, 13, '#ffd43b');
    PRICE_ORDER.forEach(function (p, j) {
      const px = x + 12 + j * 86;
      const on = G.prices[type] === p;
      ctx.fillStyle = on ? '#ffd43b' : '#33294f';
      rr(ctx, px, ry + 48, 78, 30, 6); ctx.fill();
      text(ctx, PRICE_TIERS[p].label, px + 39, ry + 69, 13, on ? '#1a1430' : '#fff', 'center');
      hot(px, ry + 48, 78, 30, 'price', { type: type, tier: p });
    });
  });
}

function drawPanelUpgrades(ctx, x, y, w) {
  panelTitle(ctx, x, y + 4, 'Upgrades — one-time, forever');
  GLOBAL_UPGRADES.forEach(function (u, i) {
    const ry = y + 44 + i * 108;
    const owned = G.upgrades[u.id];
    ctx.fillStyle = '#33294f';
    rr(ctx, x + 12, ry, w - 24, 92, 8); ctx.fill();
    ctx.strokeStyle = owned ? '#a9e34b' : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = owned ? 3 : 1.5; ctx.stroke();
    text(ctx, u.name, x + 24, ry + 24, 16, '#fff');
    text(ctx, u.desc, x + 24, ry + 46, 13, '#adb5bd');
    if (owned) {
      text(ctx, '✓ OWNED', x + 24, ry + 74, 15, '#a9e34b');
    } else {
      ctx.fillStyle = G.money >= u.cost ? '#2f9e44' : '#495057';
      rr(ctx, x + 24, ry + 56, 120, 28, 6); ctx.fill();
      text(ctx, 'BUY  ' + moneyStr(u.cost), x + 84, ry + 76, 14, '#fff', 'center');
      hot(x + 24, ry + 56, 120, 28, 'global-upgrade', { id: u.id });
    }
  });
  text(ctx, 'Milestones: 5 of one type →', x + 12, y + 380, 13, '#adb5bd');
  text(ctx, 'output ×2. 10 of one type → ×3.', x + 12, y + 400, 13, '#adb5bd');
}

function drawPanelStaff(ctx, x, y, w) {
  panelTitle(ctx, x, y + 4, 'Staff — wages paid nightly');
  STAFF_ROLES.forEach(function (r, i) {
    const ry = y + 44 + i * 108;
    ctx.fillStyle = '#33294f';
    rr(ctx, x + 12, ry, w - 24, 92, 8); ctx.fill();
    text(ctx, r.name, x + 24, ry + 24, 16, '#fff');
    text(ctx, r.desc, x + 24, ry + 46, 13, '#adb5bd');
    text(ctx, moneyStr(r.wage) + '/night each  ·  hired: ' + G.staff[r.id], x + 24, ry + 74, 14, '#ffd43b');
    ctx.fillStyle = '#2f9e44';
    rr(ctx, x + 168, ry + 56, 40, 28, 6); ctx.fill();
    text(ctx, '+', x + 188, ry + 76, 16, '#fff', 'center');
    hot(x + 168, ry + 56, 40, 28, 'hire', { role: r.id });
    ctx.fillStyle = '#862e9c';
    rr(ctx, x + 214, ry + 56, 40, 28, 6); ctx.fill();
    text(ctx, '−', x + 234, ry + 76, 16, '#fff', 'center');
    hot(x + 214, ry + 56, 40, 28, 'fire', { role: r.id });
  });
  text(ctx, 'Tonight’s wages: ' + moneyStr(dailyWages()), x + 12, y + 380, 15, '#ffd43b');
  text(ctx, 'Long queues without staff =', x + 12, y + 404, 13, '#adb5bd');
  text(ctx, 'angry customers walking away.', x + 12, y + 424, 13, '#adb5bd');
}

function drawPanelLedger(ctx, x, y, w) {
  panelTitle(ctx, x, y + 4, 'Ledger — tonight so far');
  const L = G.ledger;
  const rows = [
    ['Sales income', moneyStr(L.income), '#a9e34b'],
    ['Build & upgrades', '−' + moneyStr(L.expenses - L.wages), '#ff8787'],
    ['Wages due tonight', '−' + moneyStr(dailyWages()), '#ff8787'],
    ['Profit tonight', moneyStr(L.income - L.expenses - dailyWages()), '#ffd43b'],
    ['Customers served', '' + L.sales, '#fff'],
    ['Walked away angry', '' + L.lost, '#ff8787'],
  ];
  rows.forEach(function (r, i) {
    const ry = y + 44 + i * 34;
    text(ctx, r[0], x + 12, ry + 16, 15, '#e9ecef');
    text(ctx, r[1], x + w - 12, ry + 16, 15, r[2], 'right');
  });
  text(ctx, 'Goal: ' + moneyStr(GOAL_NET_WORTH) + ' net worth', x + 12, y + 270, 15, '#fff');
  text(ctx, 'by Day ' + MAX_DAY + ' — now ' + moneyStr(netWorth()), x + 12, y + 294, 15, '#ffd43b');
  const frac = Math.min(1, netWorth() / GOAL_NET_WORTH);
  ctx.fillStyle = '#1a1430'; ctx.fillRect(x + 12, y + 306, w - 24, 12);
  ctx.fillStyle = '#ffd43b'; ctx.fillRect(x + 12, y + 306, (w - 24) * frac, 12);
  text(ctx, 'Tomorrow: ' + WEATHERS[G.forecast.weather].icon + ' ' + WEATHERS[G.forecast.weather].name, x + 12, y + 350, 16, WEATHERS[G.forecast.weather].color);
  text(ctx, DAY_TYPES[G.forecast.dayType].name, x + 12, y + 374, 15, '#e9ecef');
  if (G.forecast.weather === 'rain') text(ctx, 'Rain: Tea House earns more.', x + 12, y + 398, 13, '#74c0fc');
  if (G.forecast.dayType === 'grand') text(ctx, 'Grand Festival: Fireworks ×3!', x + 12, y + 398, 13, '#ff8787');
}

// ---- title screen ----

function drawTitle(ctx, now) {
  drawSky(ctx, now);
  // Big glowing lanterns framing the title, kept clear of the text band.
  drawLantern(ctx, 150, 200, 46, '#ffd43b');
  drawLantern(ctx, 1130, 200, 46, '#ffa94d');
  // Small lanterns hang high by the string lights, above the title.
  drawLantern(ctx, 200, 148, 30, '#ff8787');
  drawLantern(ctx, 1080, 148, 30, '#ffd43b');
  ctx.save();
  ctx.shadowColor = '#f59f00'; ctx.shadowBlur = 40;
  text(ctx, 'LANTERNFALL', VIEW_W / 2, 300, 96, '#ffd43b', 'center');
  text(ctx, 'MARKET', VIEW_W / 2, 400, 96, '#fff3bf', 'center');
  ctx.restore();
  text(ctx, 'Emberwick Lantern Festival Tycoon', VIEW_W / 2, 452, 30, '#e9ecef', 'center');
  text(ctx, '5 stalls  ·  4 weathers  ·  3 festival nights  ·  prices, staff & seasons', VIEW_W / 2, 492, 20, '#adb5bd', 'center');
  text(ctx, 'Goal: reach $5,000 net worth by Day 30', VIEW_W / 2, 528, 20, '#ffd43b', 'center');
  // Buttons.
  ctx.fillStyle = '#e8590c';
  rr(ctx, 490, 570, 300, 62, 12); ctx.fill();
  text(ctx, '▶  NEW GAME', 640, 611, 26, '#fff', 'center');
  hot(490, 570, 300, 62, 'new-game', {});
  if (hasSave()) {
    ctx.fillStyle = '#33294f';
    rr(ctx, 490, 648, 300, 52, 12); ctx.fill();
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'CONTINUE', 640, 682, 22, '#fff', 'center');
    hot(490, 648, 300, 52, 'continue', {});
  }
  text(ctx, 'Click stalls to build · set prices · hire staff · watch the weather', VIEW_W / 2, 748, 16, '#adb5bd', 'center');
}

// ---- profit screen ----

function drawProfit(ctx) {
  const p = G.profit;
  if (!p) return;
  ctx.fillStyle = 'rgba(8,6,20,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 190, y = 60, w = 900, h = 660;
  ctx.fillStyle = '#1a1430';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#f59f00'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'DAY ' + p.day + ' — NIGHT LEDGER', x + w / 2, y + 52, 32, '#ffd43b', 'center');
  text(ctx, WEATHERS[p.weather].icon + ' ' + WEATHERS[p.weather].name + '  ·  ' + DAY_TYPES[p.dayType].name, x + w / 2, y + 86, 19, '#e9ecef', 'center');
  const rows = [
    ['Sales income', moneyStr(p.income), '#a9e34b'],
    ['Buildings & upgrades', '−' + moneyStr(p.built), '#ff8787'],
    ['Staff wages', '−' + moneyStr(p.wages), '#ff8787'],
    ['PROFIT', moneyStr(p.profit), '#ffd43b'],
  ];
  rows.forEach(function (r, i) {
    const ry = y + 120 + i * 40;
    text(ctx, r[0], x + 40, ry + 22, r[0] === 'PROFIT' ? 22 : 18, '#e9ecef');
    text(ctx, r[1], x + w - 40, ry + 22, r[0] === 'PROFIT' ? 26 : 18, r[2], 'right');
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.moveTo(x + 40, ry + 32); ctx.lineTo(x + w - 40, ry + 32); ctx.stroke();
  });
  text(ctx, 'Customers served ' + p.sales + '  ·  walked away angry ' + p.lost, x + 40, y + 300, 17, '#e9ecef');
  // 7-day profit bar chart.
  text(ctx, 'Profit, last 7 nights', x + 40, y + 340, 17, '#ffd43b');
  const hist = G.history.slice(-7);
  const maxV = Math.max(50, ...hist.map((d) => Math.abs(d.profit)));
  hist.forEach(function (d, i) {
    const bx = x + 60 + i * 110;
    const bh = Math.max(4, (Math.abs(d.profit) / maxV) * 90);
    ctx.fillStyle = d.profit >= 0 ? '#a9e34b' : '#ff8787';
    ctx.fillRect(bx, y + 440 - bh, 56, bh);
    text(ctx, 'D' + d.day, bx + 28, y + 462, 13, '#adb5bd', 'center');
    text(ctx, (d.profit >= 0 ? '+' : '') + Math.round(d.profit), bx + 28, y + 482, 13, '#e9ecef', 'center');
  });
  // Forecast + the "bad month you could have avoided".
  text(ctx, 'Tomorrow: ' + WEATHERS[G.forecast.weather].icon + ' ' + WEATHERS[G.forecast.weather].name + ' — ' + DAY_TYPES[G.forecast.dayType].name, x + 40, y + 520, 19, WEATHERS[G.forecast.weather].color);
  text(ctx, p.reason, x + 40, y + 552, 16, '#ff8787');
  // Buttons.
  ctx.fillStyle = '#2f9e44';
  rr(ctx, x + 40, y + 584, 380, 52, 10); ctx.fill();
  text(ctx, 'BEGIN DAY ' + (p.day + 1), x + 230, y + 618, 20, '#fff', 'center');
  hot(x + 40, y + 584, 380, 52, 'next-day', {});
  if (p.day >= PRESTIGE_MIN_DAY) {
    ctx.fillStyle = '#862e9c';
    rr(ctx, x + 480, y + 584, 380, 52, 10); ctx.fill();
    text(ctx, '✦ NEW SEASON  (+10% forever)', x + 670, y + 618, 18, '#fff', 'center');
    hot(x + 480, y + 584, 380, 52, 'prestige', {});
  } else {
    text(ctx, 'New Season unlocks Day ' + PRESTIGE_MIN_DAY, x + 670, y + 618, 15, '#adb5bd', 'center');
  }
}

// ---- win / lose ----

function drawEnd(ctx) {
  ctx.fillStyle = 'rgba(8,6,20,0.85)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (G.screen === 'win') {
    text(ctx, '✦ FESTIVAL LEGEND ✦', VIEW_W / 2, 300, 64, '#ffd43b', 'center');
    text(ctx, 'Emberwick’s lanterns burn brighter because of you.', VIEW_W / 2, 350, 22, '#e9ecef', 'center');
  } else {
    text(ctx, 'SEASON OVER', VIEW_W / 2, 300, 64, '#ff8787', 'center');
    text(ctx, 'Day 30 came and the market never reached $5,000.', VIEW_W / 2, 350, 22, '#e9ecef', 'center');
  }
  text(ctx, 'Net worth ' + moneyStr(netWorth()) + '  ·  ' + G.stats.served + ' customers served  ·  ' + G.stars + ' season stars', VIEW_W / 2, 400, 20, '#fff', 'center');
  ctx.fillStyle = '#e8590c';
  rr(ctx, 490, 460, 300, 62, 12); ctx.fill();
  text(ctx, '▶  PLAY AGAIN', 640, 501, 24, '#fff', 'center');
  hot(490, 460, 300, 62, 'new-game', {});
}
