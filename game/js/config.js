// config.js — every number the Lanternfall Market economy runs on.
// One job: constants. Nothing here reads or writes game state.

// Canvas logical size (screenshots are taken at exactly this size).
const VIEW_W = 1280;
const VIEW_H = 800;

// A day lasts 40 seconds at 1x speed. The season is 30 days.
const DAY_SECONDS = 40;
const MAX_DAY = 30;
const START_MONEY = 300;
const GOAL_NET_WORTH = 5000;

// Five building types. demand is a multiplier on footfall per day type:
// normal / festival night / grand festival. rainFav is how much the type
// likes rain (Tea House loves it, everyone else hates it).
const BUILDINGS = {
  snack:    { name: 'Snack Stall',      short: 'Snack',   cost: 80,  price: 8,  service: 3.0, color: '#e8590c', dark: '#a63e00', demand: { normal: 1.25, festival: 1.35, grand: 1.50 }, rainFav: 0.80, blurb: 'Cheap eats, big crowds' },
  lantern:  { name: 'Lantern Workshop', short: 'Lantern', cost: 200, price: 16, service: 4.2, color: '#f59f00', dark: '#b97a00', demand: { normal: 1.00, festival: 1.45, grand: 1.65 }, rainFav: 0.90, blurb: 'Lanterns that glow all night' },
  toy:      { name: 'Toy Stall',        short: 'Toy',     cost: 350, price: 24, service: 4.8, color: '#9775fa', dark: '#6741d9', demand: { normal: 0.90, festival: 1.60, grand: 1.40 }, rainFav: 0.80, blurb: 'Festival toys, kids love them' },
  tea:      { name: 'Tea House',        short: 'Tea',     cost: 450, price: 30, service: 6.2, color: '#2f9e44', dark: '#1e6b2e', demand: { normal: 0.80, festival: 1.10, grand: 1.20 }, rainFav: 1.30, blurb: 'Warm tea — shelter from rain' },
  firework: { name: 'Firework Booth',   short: 'Firework',cost: 900, price: 55, service: 6.8, color: '#e64980', dark: '#a61e4d', demand: { normal: 0.60, festival: 1.50, grand: 3.00 }, rainFav: 0.70, blurb: 'Sky-burst finale, grand nights only' },
};
const BUILDING_TYPES = ['snack', 'lantern', 'toy', 'tea', 'firework'];

// Cost curve: base x 1.15^owned. Milestones: 5 owned -> x2 output, 10 -> x3.
const COST_GROWTH = 1.15;

// Sell-price tiers the player sets per building type. Price moves demand.
const PRICE_TIERS = {
  low:    { label: 'Low',    mult: 0.80, demand: 1.25 },
  normal: { label: 'Normal', mult: 1.00, demand: 1.00 },
  high:   { label: 'High',   mult: 1.30, demand: 0.70 },
};
const PRICE_ORDER = ['low', 'normal', 'high'];

// Weather: footfall multiplier for the whole market, plus a rain flag
// (rain shifts demand toward the Tea House through rainFav above).
const WEATHERS = {
  clear:  { name: 'Clear',  icon: '☀', footfall: 1.15, rain: false, color: '#ffd43b' },
  cloudy: { name: 'Cloudy', icon: '☁', footfall: 1.00, rain: false, color: '#ced4da' },
  rain:   { name: 'Rain',   icon: '☂', footfall: 0.60, rain: true,  color: '#74c0fc' },
  storm:  { name: 'Storm',  icon: '⛈', footfall: 0.45, rain: true,  color: '#b197fc' },
};
const WEATHER_KEYS = ['clear', 'cloudy', 'rain', 'storm'];

// Day types: festival nights are the money nights.
const DAY_TYPES = {
  normal:   { name: 'Ordinary Night', mult: 1.00 },
  festival: { name: 'Festival Night', mult: 1.50 },
  grand:    { name: 'Grand Festival', mult: 2.20 },
};

// Three global upgrades, each bought once.
const GLOBAL_UPGRADES = [
  { id: 'hands',  name: 'Fast Hands',     cost: 300, desc: 'Service 25% faster everywhere' },
  { id: 'bright', name: 'Bright Lanterns', cost: 400, desc: '+10% footfall, every night' },
  { id: 'gate',   name: 'Wide Gate',      cost: 500, desc: '+25% customer flow' },
];

// Three staff roles. Wages are paid every night at the ledger.
const STAFF_ROLES = [
  { id: 'runner', name: 'Runner',        wage: 18, desc: 'Service 8% faster each' },
  { id: 'cook',   name: 'Cook',          wage: 24, desc: '+1 queue space, +2s patience each' },
  { id: 'keeper', name: 'Lantern-Keeper', wage: 20, desc: '+5% footfall each' },
];

// Prestige: "New Season" resets the plot and pays +10% income per star.
const PRESTIGE_MIN_DAY = 7;

// Layout (canvas pixels). Top strip, plaza, right panel, bottom build bar.
const LAYOUT = {
  hudH: 64,
  buildBarY: 688,
  buildBarH: 112,
  panelX: 992,
  panelW: 288,
  plazaX: 16,
  plazaY: 76,
  plazaW: 960,
  plazaH: 600,
  slotW: 224,
  slotH: 288,
  slotGapX: 16,
  slotGapY: 16,
};
