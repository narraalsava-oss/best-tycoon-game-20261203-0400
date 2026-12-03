// customers.js — the crowd: spawn, walk, queue, buy, leave.
// One job: customers. Coins and floaters live here too (they are the
// visible result of a sale).

const CUSTOMER_COLORS = ['#ff8787', '#69db7c', '#4dabf7', '#ffa94d', '#e599f7', '#ffd43b', '#63e6be'];
const GATE = { x: 640, y: 660 };
const EXIT = { x: 640, y: 660 };

function spawnCustomer() {
  const built = [];
  for (let i = 0; i < 8; i++) if (G.slots[i]) built.push(i);
  let slot = -1;
  if (built.length > 0) {
    // Pick a stall weighted by tonight's demand for its type.
    let total = 0;
    const weights = built.map((s) => { const w = demandMult(G.slots[s].type); total += w; return w; });
    let r = Math.random() * total;
    for (let i = 0; i < built.length; i++) { r -= weights[i]; if (r <= 0) { slot = built[i]; break; } }
    if (slot < 0) slot = built[built.length - 1];
  }
  const c = {
    x: GATE.x + (Math.random() - 0.5) * 120, y: GATE.y,
    tx: GATE.x, ty: GATE.y, state: 'walk', slot: slot,
    speed: 55 + Math.random() * 35,
    patience: queuePatience(), maxPatience: queuePatience(),
    mood: 'neutral', color: CUSTOMER_COLORS[(Math.random() * CUSTOMER_COLORS.length) | 0],
    // Look: skin tone and headwear are visual only — they never touch
    // the economy. Straw hats, caps, headbands, or bare hair.
    skin: ['#ffe8cc', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'][(Math.random() * 5) | 0],
    hat: (function () { const r = Math.random(); return r < 0.30 ? 'straw' : r < 0.50 ? 'cap' : r < 0.62 ? 'band' : null; })(),
    bob: Math.random() * 6.28, pay: 0,
  };
  if (slot >= 0) {
    const q = queueSpot(slot, G.slots[slot].queue.length);
    c.tx = q.x; c.ty = q.y;
  } else {
    // No stalls yet: window-shop across the plaza, then leave.
    c.tx = 120 + Math.random() * 800; c.ty = 300 + Math.random() * 260;
    c.state = 'browse';
  }
  G.customers.push(c);
}

function queueSpot(slot, qi) {
  const r = slotRect(slot);
  // Queue forms at the stall front, two abreast, rows stepping upward.
  const col = qi % 2, row = Math.floor(qi / 2);
  return { x: r.x + r.w / 2 + (col === 0 ? -42 : 42), y: r.y + r.h - 40 - row * 26 };
}

function updateCustomers(dt) {
  // Spawn: one customer every ~2.4s divided by tonight's footfall.
  G.spawnT += dt;
  const interval = 1.9 / Math.max(0.3, footfallFactor());
  if (G.spawnT >= interval && G.customers.length < 16) {
    G.spawnT = 0;
    spawnCustomer();
  }
  for (const c of G.customers) {
    c.bob += dt * 8;
    if (c.state === 'walk' || c.state === 'browse' || c.state === 'leave') {
      moveToward(c, c.tx, c.ty, c.speed * dt);
      if (reached(c, c.tx, c.ty)) {
        if (c.state === 'walk') {
          const b = G.slots[c.slot];
          if (!b) { c.state = 'leave'; c.tx = EXIT.x; c.ty = EXIT.y; continue; }
          if (b.queue.length >= queueCapacity()) {
            // Queue full: the customer leaves angry — a sale lost.
            c.state = 'leave'; c.mood = 'angry'; c.tx = EXIT.x; c.ty = EXIT.y;
            recordLost(WEATHERS[G.weather].rain ? 'rain' : 'price');
            addFloater(c.x, c.y - 20, 'Too crowded!', '#ff8787');
          } else {
            b.queue.push(c);
            c.state = 'queue';
          }
        } else if (c.state === 'browse') {
          c.state = 'leave'; c.tx = EXIT.x; c.ty = EXIT.y;
        } else {
          c.state = 'gone';
        }
      }
    } else if (c.state === 'queue') {
      const b = G.slots[c.slot];
      if (!b) { c.state = 'leave'; c.tx = EXIT.x; c.ty = EXIT.y; continue; }
      // Front of the queue and the stall is free: start being served.
      if (b.queue[0] === c && !b.busy) {
        b.busy = true; b.serving = c; b.serviceT = serviceTime(b);
        c.state = 'service';
      } else {
        c.patience -= dt;
        // Shuffle forward in the queue as the line moves.
        const qi = b.queue.indexOf(c);
        const q = queueSpot(c.slot, qi);
        c.tx = q.x; c.ty = q.y;
        moveToward(c, c.tx, c.ty, 40 * dt);
        if (c.patience <= 0) {
          // Waited too long: leaves angry, sale lost, reputation dips.
          b.queue.splice(qi, 1);
          c.state = 'leave'; c.mood = 'angry'; c.tx = EXIT.x; c.ty = EXIT.y;
          recordLost(WEATHERS[G.weather].rain ? 'rain' : 'price');
          addFloater(c.x, c.y - 20, 'Waited too long!', '#ff8787');
        }
      }
    } else if (c.state === 'service') {
      const b = G.slots[c.slot];
      if (!b) { c.state = 'leave'; c.tx = EXIT.x; c.ty = EXIT.y; continue; }
      b.serviceT -= dt;
      if (b.serviceT <= 0) {
        // Served: pay, smile, walk home with a lantern glow.
        const price = salePrice(b.type, b.level);
        c.pay = price;
        recordSale(price, c.x, c.y);
        b.queue.shift();
        b.busy = false; b.serving = null;
        c.state = 'leave'; c.mood = 'happy'; c.tx = EXIT.x; c.ty = EXIT.y;
      }
    }
  }
  // Serve timers also tick when the building is busy (kept here so the
  // service clock is one place, not split across render and update).
  G.customers = G.customers.filter((c) => c.state !== 'gone');
}

function moveToward(c, tx, ty, step) {
  const dx = tx - c.x, dy = ty - c.y;
  const d = Math.hypot(dx, dy);
  if (d <= step || d === 0) { c.x = tx; c.y = ty; return; }
  c.x += (dx / d) * step; c.y += (dy / d) * step;
}

function reached(c, tx, ty) {
  return Math.hypot(tx - c.x, ty - c.y) < 3;
}

// ---- coins and floaters: the visible money ----

function spawnCoin(x, y, amount) {
  G.coins.push({ x: x, y: y, tx: 150, ty: 34, t: 0, amount: amount });
  playCoin();
}

function addFloater(x, y, text, color) {
  G.floaters.push({ x: x, y: y, t: 0, text: text, color: color || '#fff' });
}

function updateCoins(dt) {
  for (const c of G.coins) {
    c.t += dt * 1.6;
    c.x += (c.tx - c.x) * dt * 3;
    c.y += (c.ty - c.y) * dt * 3 - 30 * dt;
  }
  G.coins = G.coins.filter((c) => c.t < 1);
  for (const f of G.floaters) { f.t += dt; f.y -= 26 * dt; }
  G.floaters = G.floaters.filter((f) => f.t < 1.4);
}
