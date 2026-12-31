// vmind.py の出力（原作）を読み、開発版を同じ場面・同じ自機の所・同じ押し方で動かして、敵ごとに並べる（検証：ヴァルケンの精査し直し）。
//  node romtools/scratch/verify/vmind.js 原作.json [状態の一部] [--t=30：道筋を 30 f ごとに書く]
//  横・縦は自機からの差（四分位）。止＝1 f に 0.1 px も動かない割合、宙＝縦に動く割合、区切り＝同じ向きに動き続けた（止まり続けた）長さの中央値、弾＝1000 f あたり
const S = require('../../../src/sim.js'), { play, frame, put, GM } = require('../../../tests/world.js'), PX = S.gameUnits('v').px;
const arg = process.argv.slice(3), opt = Object.fromEntries(arg.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), only = arg.find(a => !a.startsWith('--')) || '', ALL = JSON.parse(require('fs').readFileSync(process.argv[2]));
const qs = L => { const a = [...L].sort((p, q) => p - q); return [.1, .25, .5, .75, .9].map(k => Math.round(a[a.length * k | 0])).join('/'); }, med = L => L.length ? [...L].sort((p, q) => p - q)[L.length >> 1] : 0;
function show(name, L, me, n) { const len = L.x.length, d = i => [L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]], dx = L.x.map((x, i) => x - (me[L.f0 + i] || me.at(-1))[0]), dy = L.y.map((y, i) => y - (me[L.f0 + i] || me.at(-1))[1]);
  const W = 8, run = { 止: [], 横: [], 宙: [] }; let still = 0, air = 0, was = null, c = 0; for (let i = W; i < len; i += W) { const ax = Math.abs(L.x[i] - L.x[i - W]), ay = Math.abs(L.y[i] - L.y[i - W]), k = ay > 3 ? '宙' : ax > 1.5 ? '横' : '止'; still += k === '止'; air += k === '宙'; if (k !== was) { if (was) run[was].push(c * W); was = k; c = 0; } c++; }
  const t = Math.max(1, len / W | 0), g = L.shot.map((s, i) => i ? s[0] - L.shot[i - 1][0] : 0).slice(1);
  console.log(`  ${name} f${L.f0} ${len}f 始${Math.round(L.x[0])},${Math.round(L.y[0])} 横${qs(dx)} 縦${qs(dy)} 止${100 * still / t | 0}% 宙${100 * air / t | 0}% 区切り 止${med(run.止)} 横${med(run.横)} 宙${med(run.宙)} 弾${(1000 * L.shot.length / len).toFixed(1)} 間${med(g)}`);
  if (opt.t) { const o = []; for (let i = 0; i < len; i += +opt.t) o.push(`${Math.round(L.x[i])},${Math.round(L.y[i])}`); console.log('     ' + o.join(' ')); } }
for (const o of ALL) { if (!o.state.includes(only)) continue; const w = play('v:' + o.scene, { enter: false }), s = w.st, m = w.m, [mx, my] = o.me[0], seq = []; const own = [1, 5, 6, 8].includes(o.scene);   // 画面が勝手に進む場面は、運ばずに同じ時計（場面 1 はボスが出る）まで進める
  const one = o.state.split('@')[1]; if (one) { const [k, x, y, sub] = one.split(','); s.todo = [{ k: parseInt(k, 16), x: +x, y: +y, at: [+x, +y], sub: +(sub || 0), off: S.vOff(0), i: 0 }]; w.enemies = []; if (s.act) s.act = []; }
  for (const q of o.push.split(',')) { const [k, c] = q.split(':'), i = {}; for (const b of k.split('+')) Object.assign(i, { RIGHT: { mx: 1 }, LEFT: { mx: -1 }, B: { jump: 1, jet: 1 } }[b]); for (let j = 0; j < +c; j++) seq.push(i); }
  if (own) for (let f = 0; f < 9000 && w.st === s && (o.scene === 1 ? !s.boss : s.clock < o.clock); f++) { m.hp = m.hpMax; frame(w, {}); for (const e of w.enemies) if (e.x < m.x - 60 * PX && o.scene === 1) e.hp = 0; }
  if (!own && 'clock' in s) s.clock = Math.max(0, o.clock - 60); if (!own) s.f = Math.max(0, o.clock - 60);
  const from = +(opt.from || 160); if (!own) for (let f = 0; f <= 60; f++) { const x = s.X(mx - from * (1 - f / 60)); m.vx = m.vy = 0; put(w, x, s.Y(my) + (m.y - S.origY(m))); frame(w, {}); m.hp = m.hpMax; }
  if (one) { const q = s.todo[0], L = s.lim && [...s.lim]; for (let f = 0; f < 8 && !q.done; f++) { put(w, s.X(mx), s.Y(my) + (m.y - S.origY(m))); s.camL = q.x - 290; s.camT = o.me[0][3]; frame(w, {}); } if (L) s.lim.splice(0, 4, ...L); s.camL = o.me[0][2]; s.camT = o.me[0][3]; put(w, s.X(mx), s.Y(my) + (m.y - S.origY(m))); m.vx = m.vy = 0; m.hp = m.hpMax; if (!q.done) console.log('出ない'); }
  w.enemies = w.enemies.filter(e => !e.ally);   // 原作にいない味方は外す
  const live = new Map(), seen = new WeakSet(), me = [], hurt = []; for (const q of w.shots) seen.add(q);
  for (let f = 0; f < o.n && w.st === s; f++) { m.hp = m.hpMax; frame(w, seq[f % seq.length]); if (m.hp < m.hpMax) hurt.push([f, Math.round((m.hpMax - m.hp) / w.dmgJ)]); me.push([s.mx(m.x), s.my(S.origY(m)), s.camL, s.camT]);
    for (const e of w.enemies) { if (!isFinite(e.x) || e.hide && !e.boss) continue; let L = live.get(e); if (!L) live.set(e, L = { f0: f, k: e.k ?? e.pset ?? e.type, x: [], y: [], shot: [] }); const b = e.w && e.w.m; e.hp = e.hp > 0 && e.hp0 ? e.hp0 : e.hp; L.x.push(s.mx(b ? b.x : e.x)); L.y.push(s.my(b ? S.origY(b) : e.y)); }
    for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); const x = s.mx(q.x), y = s.my(q.y); let n = null, d = 90; for (const L of live.values()) { if (L.f0 + L.x.length < f) continue; const r = Math.abs(L.x.at(-1) - x) + Math.abs(L.y.at(-1) - y); if (r < d) { d = r; n = L; } } if (n) n.shot.push([f, q.type]); } }
  console.log(`== ${o.state} 場面${o.scene} 自機 原${o.me[0]} 開${me[0] ? me[0].map(Math.round) : ''} 終 原${o.me.at(-1)} 開${me.at(-1).map(Math.round)}`);
  for (const L of o.foes) if (L.x.length > 40) show('原 ' + L.h.slice(0, 3).map(h => h[0].toString(16).toUpperCase()).join('→') + ' 組' + L.set.toString(16), L, o.me, o.n);
  for (const L of live.values()) if (L.x.length > 40 && L.x.some((x, i) => Math.abs(x - me[L.f0 + i][0]) < 300)) show('開 ' + (typeof L.k === 'number' ? '種' + L.k.toString(16).toUpperCase() : L.k), L, me, o.n);
  const hs = H => `${H.length} 回 計${Math.round(H.reduce((a, h) => a + h[1], 0))} ` + H.slice(0, 6).map(h => h.join(':')).join(' '); console.log('  傷 原 ' + hs(o.hurt) + ' ｜ 開 ' + hs(hurt)); }
