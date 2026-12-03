// state.js — the game state object and its lifecycle.
// One job: what a run is. No drawing, no economy math, no input.

const SAVE_KEY = 'lanternfall-market-save-v1';

function newGameState() {
  return {
    money: START_MONEY,
    day: 1,
    time: 0,            // seconds into the current day (0..DAY_SECONDS)
    speed: 1,           // 0 = paused, 1 = 1x, 2 = 2x
    screen: 'title',    // title | game | profit | win | over
    slots: [null, null, null, null, null, null, null, null],
    customers: [],
    coins: [],          // flying coin particles {x,y,tx,ty,t,amount}
    floaters: [],       // floating "+$12" texts {x,y,t,text,color}
    prices: { snack: 'normal', lantern: 'normal', toy: 'normal', tea: 'normal', firework: 'normal' },
    upgrades: { hands: false, bright: false, gate: false },
    staff: { runner: 0, cook: 0, keeper: 0 },
    ledger: { income: 0, expenses: 0, sales: 0, lost: 0, built: 0, wages: 0, lostRain: 0, lostPrice: 0 },
    history: [],        // [{day, income, expenses, profit}]
    weather: 'clear',
    dayType: 'normal',
    forecast: { weather: 'clear', dayType: 'normal' },
    rep: 0,             // reputation 0..5 stars (float, drives footfall)
    stars: 0,           // prestige Festival Stars, +10% income each, forever
    selected: -1,       // selected slot index, -1 = none
    armed: null,        // building type armed from the build bar, or null
    tab: 'build',       // right panel tab: build | prices | upgrades | staff | ledger
    muted: false,
    won: false,
    over: false,
    stats: { totalEarned: 0, served: 0, angry: 0, built: 0 },
    spawnT: 0,
    msg: '',
    msgT: 0,
    profit: null,       // last closed day's ledger summary for the profit screen
  };
}

let G = newGameState();

function saveGame() {
  try {
    const s = Object.assign({}, G, { customers: [], coins: [], floaters: [], screen: 'game', time: 0 });
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch (e) { /* storage unavailable: the run just lives in memory */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    if (!s || typeof s.money !== 'number' || !Array.isArray(s.slots)) return false;
    G = Object.assign(newGameState(), s, { customers: [], coins: [], floaters: [], screen: 'game', time: 0, speed: 1 });
    return true;
  } catch (e) { return false; }
}

function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
}

// Net worth = cash + half the build value of everything standing.
function netWorth() {
  let v = G.money;
  for (const b of G.slots) {
    if (!b) continue;
    v += Math.round(BUILDINGS[b.type].cost * 0.5) + (b.level - 1) * Math.round(BUILDINGS[b.type].cost * 0.3);
  }
  return v;
}

function ownedCount(type) {
  let n = 0;
  for (const b of G.slots) if (b && b.type === type) n++;
  return n;
}

function totalBuildings() {
  let n = 0;
  for (const b of G.slots) if (b) n++;
  return n;
}

// Small deterministic RNG (mulberry32) for demo setups and weather rolls.
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
