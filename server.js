'use strict';
// TWO WORLDS, ONE STORY: authoritative co-op server (M1). Exactly two real players.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const W = require('./world');
const INT = require('./interiors');

const PORT = process.env.PORT === undefined ? 3000 : +process.env.PORT;
const DATA = process.env.TW_DATA || path.join(__dirname, 'data', 'state.json');
const SCALE = +process.env.TW_TIMESCALE || 1;   // in-game minutes per real second
const TEST = process.env.TW_TEST === '1';
const T = W.TILE, SPEED = 130, R = 10, NPC_SPEED = 70;
const NAMES = ['Mara', 'Kai'], ROLES = ['Nurse', 'IT Engineer'];

const STARTER = {}; Object.keys(INT.CATALOG).forEach(k => { if (INT.CATALOG[k].start) STARTER[k] = INT.CATALOG[k].start; });
function fresh() {
  return { v: 1, time: 7 * 60, day: 1, tokens: [null, null], pos: [{ ...W.spawn[0], loc: 'city' }, { ...W.spawn[1], loc: 'city' }], memory: [], collection: [],
    flags: { met: false, photos: 0, gift: false, garden: false, seed: false, missions: 0 },
    mission: { stage: 'idle', lastDay: 0, target: null, wrong: 0 },
    // ---- M2 ----
    friend: {}, apt: { owned: STARTER, items: [], wall: 0, nextId: 1 }, bond: {}, notes: [], treasures: {}, scenic: {},
    orders: [null, null], favs: [{}, {}], walks: 0, lastWalkDay: 0, sits: 0, sitDay: {},
    m2: { active: null, last: {}, phone: null, outage: null, done: {} } };
}
function merge(def, src) {
  if (def === null || typeof def !== 'object' || Array.isArray(def)) return src === undefined ? def : src;
  const o = {}; for (const k in def) o[k] = merge(def[k], src && typeof src === 'object' ? src[k] : undefined);
  if (src && typeof src === 'object') for (const k in src) if (!(k in o)) o[k] = src[k];
  return o;
}
function load() {
  try {
    const j = JSON.parse(fs.readFileSync(DATA, 'utf8'));
    if (j && j.v === 1) {
      const st = merge(fresh(), j);
      st.pos.forEach(p => { if (!p.loc) p.loc = 'city'; });
      if (st.m2.active === 'rush') st.m2.active = null; // rush is not persisted mid-run
      return st;
    }
  } catch (e) { /* first run */ }
  return fresh();
}
let state = load();
let dirty = true;
function save() {
  try {
    fs.mkdirSync(path.dirname(DATA), { recursive: true });
    const tmp = DATA + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state)); fs.renameSync(tmp, DATA); dirty = false;
  } catch (e) { console.error('save failed:', e.message); }
}

// ---------- runtime ----------
const conns = [null, null];
const P = [0, 1].map(i => ({ x: state.pos[i].x, y: state.pos[i].y, loc: state.pos[i].loc, dx: 0, dy: 0, f: 0, confirm: 0, sit: null }));
const hooks = { tick: [], providers: [], welcome: [], msg: {}, join: [], leave: [] };
let plateHold = 0;
const hourOf = () => Math.floor(state.time / 60) % 24;
const curWeather = () => W.weatherAt(state.day, hourOf());
const clock = () => ({ time: Math.floor(state.time), day: state.day, weather: curWeather(), season: W.seasonOf(state.day), weekday: W.weekdayOf(state.day), outage: state.m2.active === 'outage' });

function send(slot, o) { const c = conns[slot]; if (c && c.readyState === 1) c.send(JSON.stringify(o)); }
function bcast(o) { send(0, o); send(1, o); }
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const nearestPlace = (x, y) => W.landmarks.reduce((b, l) => { const d = Math.hypot(l.x * T - x, l.y * T - y); return d < b.d ? { d, n: l.name } : b; }, { d: 1e9, n: 'Aurelia' }).n;

function addMemory(type, text, extra) {
  const last = state.memory[state.memory.length - 1];
  const e = Object.assign({ id: last ? last.id + 1 : 1, type, text, day: state.day, time: Math.floor(state.time), weather: curWeather() }, extra || {});
  state.memory.push(e);
  if (state.memory.length > 200) state.memory.shift();
  const withImg = state.memory.filter(m => m.img);
  while (withImg.length > 40) delete withImg.shift().img;
  bcast({ t: 'memory', entry: e }); dirty = true;
  if (ctx.onMemory) ctx.onMemory(e);
  return e;
}
function say(from, name, text) { bcast({ t: 'say', from, name, text }); }
function toast(slot, text) { send(slot, { t: 'toast', text }); }

// ---------- NPCs ----------
const npcs = W.npcs.map(def => {
  const e = schedFor(def, hourOf());
  const p = W.nodes[e[2]];
  return { def, id: def.id, name: def.name, x: p[0] * T, y: p[1] * T, at: e[2], target: e[2], hideAtTarget: !!e[3], path: [], hidden: !!e[3] };
});
function schedFor(def, hour) { return def.sched.find(s => hour >= s[0] && hour < s[1]) || def.sched[0]; }
function updateNpcs(dt) {
  const h = hourOf();
  for (const n of npcs) {
    const e = schedFor(n.def, h);
    if (e[2] !== n.target) {
      n.target = e[2];
      const from = n.path.length ? n.path[0] : n.at;
      n.path = (n.path.length ? [n.path[0]] : []).concat(W.route(from, n.target));
    }
    n.hideAtTarget = !!e[3];
    if (!n.path.length && n.at !== n.target) n.path = W.route(n.at, n.target);
    if (n.path.length) {
      n.hidden = false;
      const tp = W.nodes[n.path[0]], tx = tp[0] * T, ty = tp[1] * T, d = Math.hypot(tx - n.x, ty - n.y), step = NPC_SPEED * dt;
      if (d <= step) { n.x = tx; n.y = ty; n.at = n.path.shift(); } else { n.x += (tx - n.x) / d * step; n.y += (ty - n.y) / d * step; }
    } else n.hidden = n.hideAtTarget;
  }
}

// ---------- players ----------
function hit(x, y, g) {
  const a = Math.floor((x - R) / T), b = Math.floor((x + R) / T), c = Math.floor((y - R) / T), d = Math.floor((y + R) / T);
  return W.solid(a, c, g) || W.solid(b, c, g) || W.solid(a, d, g) || W.solid(b, d, g);
}
function blocked(p, x, y) { return p.loc === 'city' ? hit(x, y, state.flags.garden) : INT.hit(state, p.loc, x, y, R); }
function movePlayer(p, dt) {
  if (p.sit || (!p.dx && !p.dy)) return;
  let nx = p.x + p.dx * SPEED * dt; if (!blocked(p, nx, p.y)) p.x = nx;
  let ny = p.y + p.dy * SPEED * dt; if (!blocked(p, p.x, ny)) p.y = ny;
  p.f = Math.atan2(p.dy, p.dx);
}
function enter(slot, loc) { const p = P[slot], it = INT.interiors[loc]; p.sit = null; p.loc = loc; p.x = it.spawn.x + (slot ? 20 : -20); p.y = it.spawn.y; p.dx = p.dy = 0; }
function leaveInside(slot) { const p = P[slot], it = INT.interiors[p.loc]; if (!it) return; p.sit = null; p.x = it.outside.x + (slot ? 14 : -14); p.y = it.outside.y; p.loc = 'city'; p.dx = p.dy = 0; }

// ---------- dialogue ----------
const LINES = {
  pim: { morning: ['Fresh Ember Buns! Forty percent butter, sixty percent joy.', 'You two look like you need coffee. Or a plan. I sell coffee.'],
    day: ["Today's special is whatever Juno hasn't eaten yet.", 'The oven and I have an understanding. It stays hot, I stay calm.'],
    evening: ['Closing soon. Take a bun, or the bun takes you.', 'The sunset from the plaza is free. I checked.'],
    rain: ['Rain on the roof makes the dough rise faster. Science. Probably.'], memory: ['Heard you two sorted out that parcel mess. Legends.'] },
  tomas: { morning: ['Caught nothing. Again. The fish are on strike.'], day: ['Patience is just boredom with good PR.', 'My best catch was a boot. It fit.'],
    evening: ['The sea gets honest after dark.', 'Sit a while. The bench has no deadlines.'], rain: ["Rain's fine. The fish don't mind. I do."], memory: ['Saw you two sprinting between doors. Good cardio, that.'] },
  lin: { morning: ['Hydrate. That is my entire prescription for today.'], day: ['If the laptop crashes, call IT. If you crash, call me.', 'Nurses run this hospital. I just sign things.'],
    evening: ['My shift ended nine minutes ago. Still here. That is love for the job.'], rain: ['Rain means sniffles. Stock up on tea.'], memory: ['Word is you two make a good team. The nurse and the engineer.'] },
  juno: { morning: ['I am not late. The street was early.'], day: ['No parcels left today. Come back tomorrow, I am sorting them. Mostly.'],
    evening: ['My feet have filed a complaint with HR.'], rain: ['Rain makes parcels soggy. And my mood.'], memory: ['You two are my favourite customers. Please keep ordering things.'] },
};
const WRONG = ['A man in a bathrobe studies the parcel. "Wrong house," he says, gently.', 'The door opens a crack. A cat stares. The cat means no.',
  '"We ordered nothing," says a voice. "Except peace and quiet. Not delivered."', 'Nobody answers, but a curtain moves with judgment.'];
const pick = a => a[Math.floor(Math.random() * a.length)];
function npcLine(id) {
  const L = LINES[id], h = hourOf(), w = curWeather();
  if (state.flags.missions > 0 && Math.random() < 0.3) return pick(L.memory);
  if (w === 'rain' && Math.random() < 0.6) return pick(L.rain);
  return pick(h < 11 ? L.morning : h >= 17 ? L.evening : L.day);
}

// ---------- mission: The Wrong Delivery ----------
function sendMission(slot) {
  const m = state.mission;
  if (m.stage !== 'active') return send(slot, (ctx.m2Msg && ctx.m2Msg(slot)) || { t: 'mission', stage: 'idle' });
  const house = W.houses.find(h => h.id === m.target);
  const clue = slot === 0 ? 'The label on your parcel says: ' + house.street + '. The house number is smudged.'
    : 'The label on your parcel says: House number ' + house.number + '. The street name is torn off.';
  send(slot, { t: 'mission', stage: 'active', title: 'The Wrong Delivery', clue, wrong: m.wrong });
}
function startMission() {
  const m = state.mission; if (state.m2.active) return;
  m.stage = 'active'; m.target = pick(W.houses).id; m.wrong = 0; P[0].confirm = P[1].confirm = 0;
  say('juno', 'Juno', 'Oh no! I swapped your parcels. Mara has the street, Kai has the number. Compare notes and find the house!');
  sendMission(0); sendMission(1); dirty = true;
}
function knock(slot, house) {
  if (ctx.outageKnock && ctx.outageKnock(slot, house)) return;
  const m = state.mission;
  if (m.stage !== 'active') return toast(slot, 'Nobody is home. The welcome mat says: Try Again Later (Politely).');
  if (house.id !== m.target) { m.wrong++; say('door', 'Resident', pick(WRONG)); sendMission(0); sendMission(1); return; }
  const now = Date.now(); P[slot].confirm = now;
  const other = P[1 - slot].confirm;
  if (other && now - other < 15000) {
    const first = state.flags.missions === 0;
    state.flags.missions++; m.stage = 'idle'; m.lastDay = state.day; P[0].confirm = P[1].confirm = 0;
    say('door', 'Resident', 'The door swings open. "My parcels! I had given up and bought two new ones!" Everyone laughs.');
    addMemory(first ? 'first_mission' : 'mission', (first ? 'First cooperative mission: ' : 'Mission: ') + 'delivered the mixed-up parcels to ' + house.street + ' ' + house.number + '. Wrong doors knocked: ' + m.wrong + '.');
    sendMission(0); sendMission(1);
  } else toast(slot, 'Right door! Now your partner needs to knock too (within 15 seconds).');
}

// ---------- interaction ----------
function m1Talk(slot, n) { // M1 special NPC behaviours, preserved
  if (n.id === 'juno' && state.mission.stage === 'idle' && !state.m2.active && state.day > state.mission.lastDay) { startMission(); return true; }
  if (n.id === 'pim' && !state.flags.gift && hourOf() >= 6 && hourOf() < 17) {
    state.flags.gift = true; state.collection.push({ id: 'ember_bun', name: 'Ember Bun', day: state.day });
    say('pim', 'Pim', 'Here. On the house. Do not tell the oven.');
    addMemory('first_gift', 'First gift: Pim handed over a warm Ember Bun for no reason at all.');
    bcast({ t: 'collection', collection: state.collection }); return true;
  }
  return false;
}
function coreProvider(slot, p) {
  const c = [];
  for (const n of npcs) if (!n.hidden) c.push({ loc: 'city', x: n.x, y: n.y, label: 'Talk to ' + n.name, run: s2 => ctx.talk(s2, n) });
  for (const h of W.houses) c.push({ loc: 'city', x: (h.door.x + 0.5) * T, y: (h.door.y + 0.5) * T, label: 'Knock on door ' + h.number, run: s2 => knock(s2, h) });
  c.push({ loc: 'city', x: (W.sign.x + 0.5) * T, y: (W.sign.y + 0.5) * T, label: 'Read the stone', run: s2 => toast(s2, 'Two worn stone plates in the grass. They look like they want company.') });
  if (state.flags.garden && !state.flags.seed) c.push({ loc: 'city', x: (W.seed.x + 0.5) * T, y: (W.seed.y + 0.5) * T, label: 'Pick up the packet', run: s2 => {
    state.flags.seed = true; state.collection.push({ id: 'rooftop_seed', name: 'Garden Seed Packet', day: state.day });
    addMemory('secret', NAMES[s2] + ' found a seed packet in the hidden garden. Label: "Plant me somewhere you will both visit."');
    bcast({ t: 'collection', collection: state.collection }); if (ctx.grant) ctx.grant('garden_pot'); } });
  const home = W.buildings[0], cafe = W.buildings[2];
  c.push({ loc: 'city', x: (home.door.x + 0.5) * T, y: (home.door.y + 0.5) * T, label: 'Go inside: our apartment', run: s2 => enter(s2, 'home') });
  c.push({ loc: 'city', x: (cafe.door.x + 0.5) * T, y: (cafe.door.y + 0.5) * T, label: 'Go inside: Little Ember Cafe', run: s2 => {
    const pim = npcs.find(n => n.id === 'pim'); if (pim.hidden || hourOf() < 6 || hourOf() >= 20) return toast(s2, 'The cafe is closed. A sign says: Back at six. Gerald is resting.'); enter(s2, 'cafe'); } });
  for (const k of ['home', 'cafe']) c.push({ loc: k, x: INT.interiors[k].exit.x, y: INT.interiors[k].exit.y, label: 'Go outside', run: s2 => leaveInside(s2) });
  return c;
}
hooks.providers.push(coreProvider);
function candidates(slot) {
  const p = P[slot];
  if (p.sit) return [{ loc: p.loc, x: p.x, y: p.y, label: 'Stand up', run: s2 => ctx.stand(s2) }];
  const out = []; for (const f of hooks.providers) for (const c of f(slot, p)) if (c.loc === p.loc) out.push(c);
  return out;
}
function nearest(slot) {
  const p = P[slot]; let best = null, bd = 1e9;
  for (const c of candidates(slot)) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < (c.reach || 56) && d < bd) { bd = d; best = c; } }
  return best;
}
function interact(slot) { const c = nearest(slot); if (c) c.run(slot); }
const lastHint = ['', ''];
function sendHints() { for (const i of [0, 1]) { if (!conns[i]) continue; const c = nearest(i), l = c ? c.label : ''; if (l !== lastHint[i]) { lastHint[i] = l; send(i, { t: 'hint', label: l }); } } }


// ---------- shared context for feature modules ----------
const ctx = { state, P, conns, hooks, W, INT, T, NAMES, ROLES, TEST, npcs, send, bcast, toast, say, addMemory, clean, pick, hourOf, curWeather, clock,
  enter, leaveInside, sendMission, startMission, m1Talk, knock, markDirty: () => { dirty = true; }, save,
  sendMissions: () => { sendMission(0); sendMission(1); }, nearestPlace, talk: (sl, n) => { if (!m1Talk(sl, n)) say(n.id, n.name, '...'); } };
['choice', 'dialogue', 'apartment', 'social', 'walk', 'missions'].forEach(m => { try { require('./lib/' + m)(ctx); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND' || !String(e.message).includes('lib/' + m)) throw e; } });

// ---------- ticking ----------
function tick(dt) {
  state.time += dt * SCALE;
  while (state.time >= 1440) { state.time -= 1440; state.day++; dirty = true; }
  for (const i of [0, 1]) { movePlayer(P[i], dt); state.pos[i].x = P[i].x; state.pos[i].y = P[i].y; state.pos[i].loc = P[i].loc; }
  updateNpcs(dt);
  for (const f of hooks.tick) f(dt);
  if (conns[0] && conns[1] && P[0].loc === 'city' && P[1].loc === 'city') {
    if (!state.flags.met && Math.hypot(P[0].x - P[1].x, P[0].y - P[1].y) < 100) {
      state.flags.met = true;
      addMemory('first_meeting', 'First meeting. Mara and Kai found each other near ' + nearestPlace(P[0].x, P[0].y) + '.');
    }
  }
  if (!state.flags.garden && P[0].loc === 'city' && P[1].loc === 'city') {
    const on = (p, pl) => Math.hypot(p.x - (pl.x + 0.5) * T, p.y - (pl.y + 0.5) * T) < 24;
    const ok = (on(P[0], W.plates[0]) && on(P[1], W.plates[1])) || (on(P[0], W.plates[1]) && on(P[1], W.plates[0]));
    plateHold = ok ? plateHold + dt : 0;
    if (plateHold >= 1) {
      state.flags.garden = true; dirty = true;
      bcast({ t: 'gate', open: true });
      addMemory('secret', 'Two-key secret: standing on both stone plates opened a hidden garden.');
    }
  }
}
let snapN = 0;
function snapshot() {
  bcast({ t: 'snap', clock: clock(), online: [!!conns[0], !!conns[1]],
    players: P.map((p, i) => ({ s: i, x: Math.round(p.x), y: Math.round(p.y), f: +p.f.toFixed(2), loc: p.loc, sit: p.sit ? 1 : 0, mv: (p.dx || p.dy) && !p.sit ? 1 : 0 })),
    npcs: npcs.map(n => ({ id: n.id, x: Math.round(n.x), y: Math.round(n.y), h: n.hidden ? 1 : 0 })) });
}
let last = Date.now(), lastSave = Date.now();
const loop = setInterval(() => {
  const now = Date.now(), dt = Math.min(0.2, (now - last) / 1000); last = now;
  tick(dt);
  if (++snapN % 2 === 0) snapshot();
  if (snapN % 4 === 0) sendHints();
  if (now - lastSave > 10000) { lastSave = now; save(); }
}, 50);

// ---------- network ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u === '/healthz') { res.writeHead(200); return res.end('ok'); }
  const rel = path.normalize(u === '/' ? '/index.html' : u).replace(/^(\.\.[\/\\])+/, '');
  const file = path.join(__dirname, 'public', rel);
  if (!file.startsWith(path.join(__dirname, 'public'))) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(buf);
  });
});
const wss = new WebSocketServer({ server, maxPayload: 120000 });

function welcome(slot, token) {
  send(slot, { t: 'welcome', slot, token, names: NAMES, roles: ROLES, world: W.publicWorld, clock: clock(), flags: state.flags,
    memory: state.memory, collection: state.collection, partnerOnline: !!conns[1 - slot], test: TEST, loc: P[slot].loc,
    interiors: INT.publicInteriors, catalog: INT.publicCatalog });
  hooks.welcome.forEach(f => send(slot, f(slot)));
  sendMission(slot);
  lastHint[slot] = '';
}
wss.on('connection', ws => {
  let slot = -1, count = 0, t0 = Date.now();
  const joinTimer = setTimeout(() => { if (slot < 0) ws.close(); }, 5000);
  ws.on('message', raw => {
    const now = Date.now(); if (now - t0 > 1000) { t0 = now; count = 0; }
    if (++count > 80) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (slot < 0) {
      if (m.t !== 'join') return;
      let s = typeof m.token === 'string' ? state.tokens.indexOf(m.token) : -1;
      if (s < 0) {
        const free = [0, 1].filter(i => !state.tokens[i]);
        if (!free.length) { ws.send(JSON.stringify({ t: 'full' })); return ws.close(); }
        const want = m.role === 'engineer' ? 1 : 0;
        s = free.includes(want) ? want : free[0];
        state.tokens[s] = crypto.randomBytes(16).toString('hex'); dirty = true; save();
      }
      slot = s; clearTimeout(joinTimer);
      if (conns[slot] && conns[slot] !== ws) { try { conns[slot].close(4000, 'replaced'); } catch (e) { /* ignore */ } }
      conns[slot] = ws;
      welcome(slot, state.tokens[slot]);
      send(1 - slot, { t: 'presence', slot, online: true });
      hooks.join.forEach(f => f(slot));
      return;
    }
    switch (m.t) {
      case 'input': {
        let dx = +m.dx || 0, dy = +m.dy || 0; dx = Math.max(-1, Math.min(1, dx)); dy = Math.max(-1, Math.min(1, dy));
        const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        P[slot].dx = dx; P[slot].dy = dy; break;
      }
      case 'interact': interact(slot); break;
      case 'choose': if (ctx.choose) ctx.choose(slot, m); break;
      case 'chat': { const text = clean(m.text, 80); if (text) bcast({ t: 'chat', slot, text }); break; }
      case 'photo': {
        const img = String(m.img || '');
        if (!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(img) || img.length > 80000) return toast(slot, 'Photo too large.');
        const first = state.flags.photos === 0; state.flags.photos++;
        const cap = clean(m.caption, 60) || 'Aurelia';
        const pe = addMemory(first ? 'first_photo' : 'photo', (first ? 'First shared photograph: ' : 'Photo: ') + cap + ' (by ' + NAMES[slot] + ')', { img });
        if (ctx.onPhoto) ctx.onPhoto(slot, pe);
        break;
      }
      case 'tp': if (TEST) { P[slot].x = +m.x; P[slot].y = +m.y; if (m.loc) { P[slot].loc = m.loc; P[slot].sit = null; } } break;
      case 'set_day': if (TEST) { state.day = +m.day; } break;
      case 'set_time': if (TEST) { state.time = +m.time; if (m.day) state.day = +m.day; } break;
      case 'save': if (TEST) { save(); } break;
      default: if (hooks.msg[m.t]) hooks.msg[m.t](slot, m);
    }
  });
  ws.on('close', () => {
    clearTimeout(joinTimer);
    if (slot >= 0 && conns[slot] === ws) { conns[slot] = null; P[slot].dx = P[slot].dy = 0; hooks.leave.forEach(f => f(slot)); send(1 - slot, { t: 'presence', slot, online: false }); }
  });
  ws.on('error', () => {});
});

function shutdown() { clearInterval(loop); save(); process.exit(0); }
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
server.listen(PORT, () => console.log('Aurelia listening on ' + server.address().port));
