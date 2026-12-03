// economy.js — every money decision in the game.
// One job: prices, costs, demand, income. No drawing, no input.

// Cost of the next building of this type: base x 1.15^owned.
function buildCost(type) {
  return Math.round(BUILDINGS[type].cost * Math.pow(COST_GROWTH, ownedCount(type)));
}

// Output multiplier from milestones: 5 owned -> x2, 10 owned -> x3.
function milestoneMult(type) {
  const n = ownedCount(type);
  return n >= 10 ? 3 : n >= 5 ? 2 : 1;
}

// Upgrade price: level 1->2 costs 60% of base, 2->3 costs 120% of base.
function upgradeCost(type, level) {
  return Math.round(BUILDINGS[type].cost * (level === 1 ? 0.6 : 1.2));
}

// The price a customer actually pays at this building.
function salePrice(type, level) {
  const b = BUILDINGS[type];
  const tier = PRICE_TIERS[G.prices[type]];
  return Math.max(1, Math.round(
    b.price * tier.mult * (1 + 0.5 * (level - 1)) * milestoneMult(type) * (1 + 0.1 * G.stars)
  ));
}

// How much this building type is wanted tonight (0..~3).
function demandMult(type) {
  const b = BUILDINGS[type];
  const w = WEATHERS[G.weather];
  const dt = DAY_TYPES[G.dayType];
  const tier = PRICE_TIERS[G.prices[type]];
  let d = b.demand[G.dayType] * dt.mult * w.footfall * tier.demand;
  if (w.rain) d *= b.rainFav; // rain pushes customers toward the Tea House
  d *= 1 + 0.05 * G.rep;     // reputation brings the crowd
  if (G.upgrades.bright) d *= 1.10;
  d *= 1 + 0.05 * G.staff.keeper;
  return d;
}

// Overall footfall tonight: drives how fast customers arrive.
function footfallFactor() {
  const w = WEATHERS[G.weather];
  const dt = DAY_TYPES[G.dayType];
  let f = w.footfall * dt.mult * (1 + 0.05 * G.rep);
  if (G.upgrades.bright) f *= 1.10;
  if (G.upgrades.gate) f *= 1.25;
  f *= 1 + 0.05 * G.staff.keeper;
  return f;
}

// Service time for one customer at this building (seconds).
function serviceTime(b) {
  let t = BUILDINGS[b.type].service * (b.level >= 2 ? 0.8 : 1) * (b.level >= 3 ? 0.8 : 1);
  if (G.upgrades.hands) t *= 0.75;
  t *= Math.pow(0.92, G.staff.runner);
  return Math.max(1.2, t);
}

// Queue capacity at a building: 3 base, +1 per cook.
function queueCapacity() {
  return 3 + G.staff.cook;
}

// Patience of a customer in a queue (seconds): 14 base, +2 per cook.
function queuePatience() {
  return 14 + 2 * G.staff.cook;
}

// Book a sale: money, ledger, stats, coins and a floater.
function recordSale(amount, x, y) {
  G.money += amount;
  G.ledger.income += amount;
  G.ledger.sales += 1;
  G.stats.totalEarned += amount;
  G.stats.served += 1;
  G.rep = Math.min(5, G.rep + 0.03);
  spawnCoin(x, y, amount);
  addFloater(x, y - 18, '+$' + amount, '#ffd43b');
}

// Book a lost customer: the ledger remembers why, for the profit screen.
function recordLost(reason) {
  G.ledger.lost += 1;
  G.stats.angry += 1;
  if (reason === 'rain') G.ledger.lostRain += 1;
  if (reason === 'price') G.ledger.lostPrice += 1;
  G.rep = Math.max(0, G.rep - 0.05);
}

// Spend money on a build/upgrade/hire. Returns false when broke.
function spend(amount, kind) {
  if (G.money < amount) return false;
  G.money -= amount;
  G.ledger.expenses += amount;
  if (kind === 'build') G.ledger.built += amount;
  return true;
}

// Wages for the whole staff, paid at the end of every day.
function dailyWages() {
  let w = 0;
  for (const r of STAFF_ROLES) w += r.wage * G.staff[r.id];
  return w;
}
