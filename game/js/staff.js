// staff.js — the three hired roles and what they do.
// One job: staff. Wages are paid nightly at the ledger (see economy.js).

function hireStaff(role) {
  const def = STAFF_ROLES.find((r) => r.id === role);
  if (!def) return false;
  if (G.staff[role] >= 3) { playError(); return false; }
  // Hiring costs one night's wage up front (a signing fee).
  if (!spend(def.wage, 'hire')) { playError(); return false; }
  G.staff[role] += 1;
  playBuy();
  return true;
}

function fireStaff(role) {
  if (G.staff[role] <= 0) return false;
  G.staff[role] -= 1;
  playClick();
  return true;
}

function totalStaff() {
  return G.staff.runner + G.staff.cook + G.staff.keeper;
}

// Staff figures drawn near the stalls they help: runners by the queues,
// cooks behind the counters, keepers by the lantern posts.
function staffPositions() {
  const pos = [];
  const built = [];
  for (let i = 0; i < 8; i++) if (G.slots[i]) built.push(i);
  if (built.length === 0) return pos;
  for (let i = 0; i < G.staff.runner; i++) {
    const r = slotRect(built[i % built.length]);
    pos.push({ role: 'runner', x: r.x + r.w - 16, y: r.y + 150, color: '#4dabf7' });
  }
  for (let i = 0; i < G.staff.cook; i++) {
    const r = slotRect(built[(i + 1) % built.length]);
    pos.push({ role: 'cook', x: r.x + 16, y: r.y + 150, color: '#fff' });
  }
  for (let i = 0; i < G.staff.keeper; i++) {
    // Keepers tend the gate lanterns: flanking the gate arch, below the
    // plots' text and above the service bars — never on a name bar.
    pos.push({ role: 'keeper', x: 560 + i * 160, y: 648, color: '#ffd43b' });
  }
  return pos;
}
