// 「黙った観測所」（src/lquiet.js）：記録装置を持ち帰ると終わる。持つ機体は撃てない。どちらが持っても帰れる。ジウザリーが傷ついたら、自機が持って帰る（未達）
const { play, frame, GM } = require('./world.js'), A = require('../src/sim.js'), PX = A.gameUnits('l').px;
let bad = 0; const ok = (name, c, v = '') => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
// 目標の行く先へ歩き、撃てる時は近い敵を撃つ。give：拾った後、ジウザリーに渡す。hurt：帰り道でジウザリーが傷つく
function run({ give, hurt, sec = 240, log } = {}) { const w = play('l:quiet'), s = w.st, m = w.m; frame(w, { mx: 0 }); const r = { f: 0, shotHeld: 0, max: 0, back: 0, low: 1 }; const ammo = q => q.wv.n.reduce((a, b) => a + (b > 0 ? b : 0), 0); let down = 0, left = Infinity, was = null;
  for (; r.f < 60 * sec && !s.ending && w.m.hp > 0; r.f++) { const L = w.enemies.filter(e => e.foe && e.hp > 0), foe = L.sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0], g = GM.STAGES['l:quiet'].mod.hud(w).goal, to = g && g.to ? g.to.x : m.x, d = (to - m.x) / PX, em = s.mate.w.m;
    if (hurt && s.i === 2 && !s.hurt) s.mate.hp = s.mate.hp0 * 0.3;
    const near = !s.by && Math.abs(s.box.x - m.x) < 25 * PX, pass = give && s.by === 'me' && s.ph === 'back' && Math.abs(em.x - m.x) < 35 * PX && !s.hurt; down = near || pass ? !down : 0;
    const wait = s.by === 'mate' && em.x > m.x + 60 * PX, far = Math.abs(d) < 6 || near || pass || s.by === 'me' && !s.hurt && m.x < em.x - 110 * PX || wait;
    const n = ammo(m); if (s.by === 'me' && was === 'me' && n < left) r.shotHeld++; left = n; was = s.by; r.max = Math.max(r.max, L.length); r.low = Math.min(r.low, m.hp / m.hpMax); if (s.ph === 'back') r.back++;
    if (log && r.f % log === 0) console.log(r.f / 60 | 0, s.ph, s.by, s.i, 'me', s.mx(m.x) | 0, s.my(m.y) | 0, (100 * m.hp / m.hpMax) | 0, 'J', s.mx(em.x) | 0, s.my(em.y) | 0, s.mate.hp | 0, 'foe', L.map(e => [s.mx(e.x) | 0, s.my(e.y) | 0, e.hp].join(',')).join(' '), 'box', s.mx(s.box.x) | 0);
    frame(w, { mx: far ? 0 : Math.sign(d), jump: !far && A.walled(m, Math.sign(d)), crouch: !!down, aimX: foe ? foe.x : m.x + Math.sign(d || 1) * 9, aimY: foe ? foe.y : m.y, fire: !!foe }); }
  return { w, s, m, ...r, goal: GM.STAGES['l:quiet'].goal(), go: GM.STAGES['l:quiet'].go(w) }; }
module.exports = { run };
if (require.main === module) {
  const say = r => (r.f / 60).toFixed(0) + ' 秒（帰り ' + (r.back / 60).toFixed(0) + ' 秒）、残った耐久 ' + (100 * r.low).toFixed(0) + '%、ジウザリー ' + (100 * r.s.mate.hp / r.s.mate.hp0).toFixed(0) + '%、一度に ' + r.max + ' 機、段 ' + r.s.ph + '、組 ' + r.s.i;
  const a = run(); ok('自機が持って帰ると終わる', a.s.ending === 'quiet' && a.go === GM.FIN, say(a)); ok('持つ間は、自機は撃てない', a.shotHeld === 0);
  const b = run({ give: 1 }); ok('ジウザリーに渡しても帰れる', b.s.ending === 'quiet' && b.s.swap === 1, say(b));
  const c = run({ hurt: 1 }); ok('ジウザリーが傷つくと装置を持てず、目標は未達のまま帰れる', c.s.ending === 'quiet' && c.goal === false, say(c));
  process.exitCode = bad;
}
