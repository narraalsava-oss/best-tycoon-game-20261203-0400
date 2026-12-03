// main.js — the game loop, the day cycle, and the entry point.
// One job: run the game. Screens, timing, day close, demo screenshot modes.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let lastT = 0;

function startNewGame() {
  G = newGameState();
  firstForecast();
  G.screen = 'game';
  playClick();
}

function startNewSeason() {
  // Prestige: reset the plot, keep the stars (each +10% income forever).
  const stars = G.stars + 1;
  const stats = G.stats;
  G = newGameState();
  G.stars = stars;
  G.stats = stats;
  firstForecast();
  G.screen = 'game';
  showMsg('New Season! Festival Star ✦ — income +' + (stars * 10) + '% forever');
  playDayEnd();
}

function endDay() {
  if (G.screen !== 'game') return;
  // Wages are paid from what is actually in the till (never below $0).
  const wages = Math.min(dailyWages(), G.money);
  G.money -= wages;
  G.ledger.wages = wages;
  G.ledger.expenses += wages;
  const profit = G.ledger.income - G.ledger.expenses;
  G.history.push({ day: G.day, income: G.ledger.income, expenses: G.ledger.expenses, profit: profit });
  G.profit = {
    day: G.day,
    income: G.ledger.income,
    built: G.ledger.built,
    wages: wages,
    profit: profit,
    sales: G.ledger.sales,
    lost: G.ledger.lost,
    weather: G.weather,
    dayType: G.dayType,
    reason: dayReason(),
  };
  G.customers = [];
  G.coins = [];
  // Reset every stall: yesterday's queue and service state must not
  // leak into the new day (a stale busy flag would jam the queue forever).
  for (const b of G.slots) {
    if (!b) continue;
    b.busy = false; b.serving = null; b.serviceT = 0; b.queue = [];
  }
  playDayEnd();
  saveGame();
  if (G.day >= MAX_DAY) {
    G.screen = netWorth() >= GOAL_NET_WORTH ? 'win' : 'over';
    G.won = G.screen === 'win';
    G.over = G.screen === 'over';
    return;
  }
  G.screen = 'profit';
}

// Why tonight went the way it did — the "bad month you could have
// avoided", written from the day's own numbers.
function dayReason() {
  const L = G.ledger;
  if (L.lost > 0 && WEATHERS[G.weather].rain) {
    const highPriced = BUILDING_TYPES.filter((t) => G.prices[t] === 'high').length;
    if (highPriced > 0) return 'Rain + High prices: ' + L.lost + ' customers left angry — lower prices on rainy nights.';
    return 'Rain kept the crowds home: ' + L.lost + ' customers left angry — hire a Cook for longer patience.';
  }
  if (L.lost > 0) return L.lost + ' customers left angry in the queues — hire staff or build more stalls.';
  if (L.income === 0) return 'No sales at all — build your first stall from the bar below.';
  if (G.profit && G.profit.profit < 0) return 'A losing night — wages and building costs outran sales.';
  return 'A good night — the lanterns did their work. Tomorrow looks even better.';
}

function nextDay() {
  G.day += 1;
  G.time = 0;
  G.ledger = { income: 0, expenses: 0, sales: 0, lost: 0, built: 0, wages: 0, lostRain: 0, lostPrice: 0 };
  G.customers = [];
  G.coins = [];
  G.floaters = [];
  G.selected = -1;
  G.armed = null;
  beginDay(G.day);
  G.screen = 'game';
  playClick();
}

function update(dt) {
  if (G.msgT > 0) G.msgT -= dt;
  ambientChime(dt);
  if (G.screen !== 'game' || G.speed === 0) return;
  const sdt = dt * G.speed;
  G.time += sdt;
  updateCustomers(sdt);
  updateCoins(sdt);
  if (G.time >= DAY_SECONDS) endDay();
}

function loop(t) {
  const dt = Math.min(0.1, (t - lastT) / 1000 || 0.016);
  lastT = t;
  update(dt);
  drawScene(ctx, t);
  requestAnimationFrame(loop);
}

// ---- demo setups: ?shot=title|plot|customers|profit ----
// The same game code, with a staged mid-run state, so the screenshots
// are real renders of the game at its best.

function demoSetup(kind) {
  const rng = makeRng(20261203);
  if (kind === 'title') { G.screen = 'title'; return; }
  G = newGameState();
  firstForecast();
  G.screen = 'game';
  if (kind === 'plot') {
    G.day = 12; G.money = 1240; G.time = 22;
    G.weather = 'clear'; G.dayType = 'festival';
    G.rep = 3.2; G.stars = 1;
    G.slots[0] = { type: 'snack', level: 2, busy: true, serving: null, serviceT: 1.2, queue: [] };
    G.slots[1] = { type: 'lantern', level: 1, busy: false, serving: null, serviceT: 0, queue: [] };
    G.slots[2] = { type: 'toy', level: 1, busy: true, serving: null, serviceT: 2.1, queue: [] };
    G.slots[4] = { type: 'tea', level: 2, busy: false, serving: null, serviceT: 0, queue: [] };
    G.slots[6] = { type: 'snack', level: 1, busy: false, serving: null, serviceT: 0, queue: [] };
    G.staff = { runner: 1, cook: 1, keeper: 1 };
    G.ledger = { income: 486, expenses: 210, sales: 31, lost: 3, built: 180, wages: 0, lostRain: 0, lostPrice: 1 };
    G.history = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((d) => ({ day: d, income: 200 + d * 30, expenses: 120, profit: 80 + d * 30 }));
    seedCrowd(rng, 8, 2);
    G.coins.push({ x: 400, y: 300, tx: 150, ty: 34, t: 0.3, amount: 14 });
    G.coins.push({ x: 700, y: 420, tx: 150, ty: 34, t: 0.5, amount: 26 });
    G.floaters.push({ x: 420, y: 280, t: 0.2, text: '+$14', color: '#ffd43b' });
    G.floaters.push({ x: 900, y: 300, t: 0.4, text: '+$26', color: '#ffd43b' });
  } else if (kind === 'customers') {
    G.day = 8; G.money = 860; G.time = 18;
    G.weather = 'rain'; G.dayType = 'normal';
    G.rep = 2.4;
    G.tab = 'ledger';
    G.slots[4] = { type: 'tea', level: 2, busy: true, serving: null, serviceT: 2.4, queue: [] };
    G.slots[0] = { type: 'snack', level: 1, busy: false, serving: null, serviceT: 0, queue: [] };
    G.slots[1] = { type: 'lantern', level: 1, busy: false, serving: null, serviceT: 0, queue: [] };
    G.staff = { runner: 2, cook: 1, keeper: 1 };
    G.ledger = { income: 342, expenses: 96, sales: 18, lost: 5, built: 0, wages: 0, lostRain: 4, lostPrice: 1 };
    // A queue at the Tea House, one angry customer walking away.
    const tea = G.slots[4];
    for (let i = 0; i < 4; i++) {
      const q = queueSpot(4, i);
      const c = { x: q.x + (rng() - 0.5) * 8, y: q.y, tx: q.x, ty: q.y, state: 'queue', slot: 4, speed: 60, patience: 6 + i * 3, maxPatience: 16, mood: 'neutral', color: CUSTOMER_COLORS[i], bob: rng() * 6 };
      tea.queue.push(c);
      G.customers.push(c);
    }
    const angry = { x: 700, y: 560, tx: 640, ty: 660, state: 'leave', slot: 4, speed: 80, patience: 0, maxPatience: 16, mood: 'angry', color: '#ff8787', bob: 1 };
    G.customers.push(angry);
    const happy = { x: 300, y: 500, tx: 640, ty: 660, state: 'leave', slot: 0, speed: 70, patience: 10, maxPatience: 16, mood: 'happy', color: '#69db7c', bob: 2 };
    G.customers.push(happy);
    seedCrowd(rng, 3, 0);
  } else if (kind === 'profit') {
    G.day = 14; G.money = 1680;
    G.weather = 'rain'; G.dayType = 'festival';
    G.forecast = { weather: 'clear', dayType: 'grand' };
    G.slots[0] = { type: 'snack', level: 2, busy: false, serving: null, serviceT: 0, queue: [] };
    G.slots[1] = { type: 'lantern', level: 1, busy: false, serving: null, serviceT: 0, queue: [] };
    G.slots[4] = { type: 'tea', level: 1, busy: false, serving: null, serviceT: 0, queue: [] };
    G.staff = { runner: 1, cook: 1, keeper: 0 };
    G.history = [8, 9, 10, 11, 12, 13, 14].map((d) => ({ day: d, income: 380 + d * 22, expenses: 150, profit: 230 + d * 22 }));
    G.profit = {
      day: 14, income: 688, built: 114, wages: 96, profit: 478,
      sales: 41, lost: 9, weather: 'rain', dayType: 'festival',
      reason: 'Rain + High prices: 9 customers left angry — lower prices on rainy nights.',
    };
    G.screen = 'profit';
  }
}

function seedCrowd(rng, n, queues) {
  for (let i = 0; i < n; i++) {
    const built = [];
    for (let s = 0; s < 8; s++) if (G.slots[s]) built.push(s);
    const slot = built.length ? built[(rng() * built.length) | 0] : -1;
    // The crowd stands in front of a built stall's counter — never in the
    // middle of an empty plot, where a figure would cover its EMPTY PLOT
    // text. With no stalls yet, they gather by the gate.
    let px, py;
    if (slot >= 0) {
      const r = slotRect(slot);
      px = r.x + r.w / 2 + (rng() - 0.5) * 140;
      py = r.y + r.h - 60 + (rng() - 0.5) * 30;
    } else {
      px = 300 + rng() * 600; py = 600 + rng() * 40;
    }
    const c = {
      x: px, y: py,
      tx: 640, ty: 660, state: slot >= 0 ? 'walk' : 'browse', slot: slot,
      speed: 60, patience: 12, maxPatience: 16,
      mood: rng() < 0.3 ? 'happy' : 'neutral',
      color: CUSTOMER_COLORS[(rng() * CUSTOMER_COLORS.length) | 0], bob: rng() * 6,
    };
    if (slot >= 0 && queues > 0 && i < queues) {
      const b = G.slots[slot];
      const q = queueSpot(slot, b.queue.length);
      c.x = q.x; c.y = q.y; c.state = 'queue';
      b.queue.push(c);
    }
    G.customers.push(c);
  }
}

// ---- boot ----

function init() {
  canvas.addEventListener('pointerdown', function (evt) {
    const p = canvasPos(evt, canvas);
    handleClick(p.x, p.y);
  });
  canvas.addEventListener('pointermove', function (evt) {
    const p = canvasPos(evt, canvas);
    const h = findHot(p.x, p.y);
    HOVER = h;
    canvas.style.cursor = h ? 'pointer' : 'default';
  });
  document.addEventListener('keydown', function (evt) { handleKey(evt.key); });
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    demoSetup(shot);
    // Freeze demo scenes so screenshots are stable.
    if (shot === 'plot' || shot === 'customers') G.speed = 0;
  }
  requestAnimationFrame(loop);
}

init();
