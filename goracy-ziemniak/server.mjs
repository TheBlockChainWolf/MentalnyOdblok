// Gorący Ziemniak – serwer gry (sam Node.js, bez zależności).
import http from 'node:http';
import os from 'node:os';
import { randomUUID, randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';

const PORT = Number(process.env.PORT) || 3000;
const META = 40, LIVES = 3, MAX_ROLLS = 3, MAX_PLAYERS = 8;
const ROLL_MS = 1000, PAUSE_MS = 4000, PENALTY = 5;
const FUSE_MIN = Number(process.env.FUSE_MIN) || 10000;
const FUSE_MAX = Number(process.env.FUSE_MAX) || 25000;
const FIELDS = { 4: 'star', 8: 'fire', 11: 'ice', 15: 'hole', 18: 'star', 22: 'fire', 25: 'ice', 29: 'hole', 32: 'star', 35: 'fire', 38: 'hole' };
const ICONS = ['🐸', '🦊', '🐼', '🐙', '🦄', '🐯', '🐧', '🐝'];
const page = readFileSync(new URL('./index.html', import.meta.url));

let players = []; // { id, token, name, icon, pos, lives, conns, timer }
let phase = 'lobby'; // lobby | play | boom | end
let holder = null, rolls = 0, die = null, lastRoll = 0, msg = '', winner = null;
let fuseEnd = 0, fuse = null, pause = null;

const alive = () => players.filter(p => p.lives > 0);
const addresses = () => Object.values(os.networkInterfaces()).flat()
  .filter(i => i.family === 'IPv4' && !i.internal).map(i => i.address)
  .sort((a, b) => b.startsWith('192.168.') - a.startsWith('192.168.'))
  .map(a => `http://${a}:${PORT}`);

function state(me) {
  return JSON.stringify({
    me: me.id, phase, holder, rolls, die, msg, winner, meta: META, maxRolls: MAX_ROLLS, fields: FIELDS,
    players: players.map(p => ({ id: p.id, name: p.name, icon: p.icon, pos: p.pos, lives: p.lives, on: p.conns.size > 0 })),
  });
}
function broadcast() {
  for (const p of players) for (const c of p.conns) c.write(`data: ${state(p)}\n\n`);
}
function setFuse(ms) {
  clearTimeout(fuse);
  fuseEnd = Date.now() + ms;
  fuse = setTimeout(explode, ms);
}
function finish(p) {
  clearTimeout(fuse); clearTimeout(pause);
  phase = 'end'; winner = p.id; holder = null;
}
function give(p) { holder = p.id; rolls = 0; die = null; lastRoll = 0; }
function start() {
  clearTimeout(fuse); clearTimeout(pause);
  players = players.filter(p => p.conns.size);
  for (const p of players) { p.pos = 0; p.lives = LIVES; }
  winner = null; phase = 'play';
  const p = players[randomInt(players.length)];
  give(p);
  msg = `${p.name} zaczyna z ziemniakiem!`;
  setFuse(randomInt(FUSE_MIN, FUSE_MAX + 1));
}
function explode() {
  const p = players.find(x => x.id === holder);
  p.lives--; p.pos = Math.max(0, p.pos - PENALTY);
  phase = 'boom';
  msg = `💥 BUM! ${p.name} traci życie i cofa się o ${PENALTY}` + (p.lives ? '' : ' – odpada!');
  pause = setTimeout(() => {
    const left = alive();
    if (left.length === 1) finish(left[0]);
    else {
      const i = players.indexOf(p);
      const next = [...players.slice(i + 1), ...players.slice(0, i + 1)].find(x => x.lives > 0);
      give(next); phase = 'play';
      msg = `Nowy ziemniak trafia do: ${next.name}`;
      setFuse(randomInt(FUSE_MIN, FUSE_MAX + 1));
    }
    broadcast();
  }, PAUSE_MS);
  broadcast();
}
function roll(p) {
  if (phase !== 'play' || holder !== p.id || rolls >= MAX_ROLLS || Date.now() - lastRoll < ROLL_MS) return;
  lastRoll = Date.now(); rolls++; die = randomInt(1, 7);
  p.pos += die;
  msg = `${p.name} wyrzuca ${die}`;
  const f = FIELDS[p.pos], left = fuseEnd - Date.now();
  if (f === 'star') { p.pos += 2; msg += ' ⭐ +2 pola'; }
  if (f === 'hole') { p.pos -= 3; msg += ' 🕳️ −3 pola'; }
  if (f === 'ice') { setFuse(left + 5000); msg += ' ❄️ lont dłuższy'; }
  if (f === 'fire') { setFuse(Math.max(1000, left - 4000)); msg += ' 🔥 lont krótszy!'; }
  if (p.pos >= META) { p.pos = META; finish(p); }
}
function pass(p, to) {
  const t = players.find(x => x.id === to);
  if (phase !== 'play' || holder !== p.id || !rolls || !t || t === p || t.lives <= 0) return;
  give(t); msg = `${p.name} ➜ ${t.name}: łap ziemniaka!`;
}
function drop(p) { // usuwa nieobecnych, ale nigdy w trakcie gry
  if (p.conns.size || phase === 'play' || phase === 'boom') return;
  players = players.filter(x => x !== p);
  broadcast();
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(page);
  }
  if (req.method === 'GET' && url.pathname === '/info') return json(200, addresses());
  if (req.method === 'GET' && url.pathname === '/events') {
    const p = players.find(x => x.token === url.searchParams.get('t'));
    if (!p) return json(404, {}); // 404 = klient wraca do ekranu z imieniem
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    clearTimeout(p.timer); p.conns.add(res); broadcast();
    req.on('close', () => {
      p.conns.delete(res);
      if (!p.conns.size) p.timer = setTimeout(drop, 15000, p);
      broadcast();
    });
    return;
  }
  if (req.method !== 'POST') return json(404, {});
  let b = '';
  try {
    for await (const c of req) if ((b += c).length > 2000) return req.destroy();
    b = JSON.parse(b);
  } catch { return res.destroyed || json(400, {}); }
  if (!b || typeof b !== 'object') return json(400, {});
  if (url.pathname === '/join') {
    const name = String(b.name || '').trim().slice(0, 12);
    if (!name) return json(400, { error: 'Wpisz imię' });
    if (phase === 'play' || phase === 'boom') return json(409, { error: 'Gra trwa – poczekaj na koniec' });
    if (players.length >= MAX_PLAYERS) return json(409, { error: 'Komplet graczy' });
    const p = { id: randomUUID().slice(0, 8), token: randomUUID(), name, pos: 0, lives: LIVES, conns: new Set(),
      icon: ICONS.find(i => !players.some(x => x.icon === i)) };
    p.timer = setTimeout(drop, 15000, p);
    players.push(p); broadcast();
    return json(200, { token: p.token });
  }
  const p = players.find(x => x.token === b.token);
  if (!p || url.pathname !== '/act') return json(404, {});
  if (b.type === 'start' && (phase === 'lobby' || phase === 'end') && players.filter(x => x.conns.size).length >= 2) start();
  if (b.type === 'roll') roll(p);
  if (b.type === 'pass') pass(p, b.to);
  broadcast(); json(200, {});
}).on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} jest zajęty – gra już działa?` : e);
  process.exit(1);
}).listen(PORT, '0.0.0.0', () => {
  console.log('\n🥔 GORĄCY ZIEMNIAK działa!\n\nW telefonie (to samo Wi-Fi) otwórz:\n');
  for (const a of addresses()) console.log('   ' + a);
  console.log('\nNie zamykaj tego okna w trakcie gry.\n');
});
setInterval(() => { for (const p of players) for (const c of p.conns) c.write(':\n\n'); }, 15000);
