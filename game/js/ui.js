// ui.js — mouse, keyboard and every click in the game.
// One job: input. It only calls state/economy/buildings functions.

function canvasPos(evt, canvas) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - r.left) * (VIEW_W / r.width),
    y: (evt.clientY - r.top) * (VIEW_H / r.height),
  };
}

function findHot(x, y) {
  for (let i = HOT.length - 1; i >= 0; i--) {
    const h = HOT[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

function handleClick(x, y) {
  ensureAudio();
  const h = findHot(x, y);
  if (!h) {
    if (G.screen === 'game') { G.selected = -1; G.armed = null; }
    return;
  }
  doAction(h.action, h.data);
}

function doAction(action, d) {
  if (action === 'new-game') { startNewGame(); return; }
  if (action === 'continue') { if (loadGame()) { G.screen = 'game'; playClick(); } return; }
  if (action === 'mute') { G.muted = !G.muted; return; }
  if (action === 'speed') { G.speed = d.speed; playClick(); return; }
  if (action === 'tab') { G.tab = d.tab; playClick(); return; }
  if (action === 'end-day') { endDay(); return; }
  if (action === 'next-day') { nextDay(); return; }
  if (action === 'prestige') { startNewSeason(); return; }
  if (action === 'slot') {
    const i = d.slot;
    if (G.armed && !G.slots[i]) {
      if (placeBuilding(i, G.armed)) { G.selected = i; G.armed = null; G.tab = 'build'; }
      else showMsg('Not enough money!');
    } else {
      G.selected = i;
      G.tab = 'build';
      playClick();
    }
    return;
  }
  if (action === 'arm') {
    G.armed = G.armed === d.type ? null : d.type;
    G.selected = -1;
    playClick();
    return;
  }
  if (action === 'upgrade') { if (upgradeBuilding(d.slot)) { /* ok */ } else showMsg('Not enough money!'); return; }
  if (action === 'sell') { sellBuilding(d.slot); return; }
  if (action === 'price') {
    G.prices[d.type] = d.tier;
    playClick();
    return;
  }
  if (action === 'global-upgrade') {
    const u = GLOBAL_UPGRADES.find((g) => g.id === d.id);
    if (!u || G.upgrades[u.id]) return;
    if (spend(u.cost, 'build')) { G.upgrades[u.id] = true; playBuy(); }
    else { playError(); showMsg('Not enough money!'); }
    return;
  }
  if (action === 'hire') { hireStaff(d.role); return; }
  if (action === 'fire') { fireStaff(d.role); return; }
}

function showMsg(s) {
  G.msg = s;
  G.msgT = 2;
}

function handleKey(key) {
  if (key === ' ') { G.speed = G.speed === 0 ? 1 : 0; }
  else if (key === '1') G.speed = 1;
  else if (key === '2') G.speed = 2;
  else if (key === 'Escape') { G.selected = -1; G.armed = null; }
}
