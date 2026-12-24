// レイノスの敵と味方の姿（検証の外で見つけた違い。試作 647）：表 POSE の絵とコマがそろっているか、歩く・宙・着地・砲台の向きで、原作の決まりどおりのコマになるか。node tests/leynos_pose.js
const fs = require('fs'), S = require('../src/sim.js'), L1 = require('../src/leynos1.js'), LS = require('../src/leynos.js'), { play, frame, put } = require('./world.js');
const K = L1.kit, art = JSON.parse(fs.readFileSync(__dirname + '/../assets/original/art.json', 'utf8')), PX = S.LY_PX; let bad = 0;
const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok  ' : 'NG  ') + t); };
const frames = n => { const v = art['vx_shot_' + n]; if (!v) return 0; const b = Buffer.from(v.split(',')[1], 'base64'); return b.readUInt32BE(16) / b.readUInt32BE(20); };
const no = Object.entries(K.POSE).filter(([, p]) => !frames(p[0])).map(([k]) => k); ok(!no.length, '姿の表 ' + Object.keys(K.POSE).length + ' 行の絵が、全部ある ' + no);
const st = { mx: x => x, f: 0 }, at = (k, e) => { const q = { art: k, x: 0, ...e }; K.pose(st, q); return q.fr; }, G = { w: { m: { feet: [{ st: 'STANCE' }, { st: 'STANCE' }], vx: 0 } } }, F = { w: { m: { feet: [{ st: 'AIR' }, { st: 'AIR' }], vx: 0 } } };
const walk = (k, px, n) => Array.from({ length: n }, (_, i) => at(k, { ...G, x: i * px })).join('');
ok(walk('lysuit', 4, 5) === '01210' && at('lysuit', F) === 3, '機体：横 4 px ごとに 0・1・2・1、宙は 3');
ok(walk('lywalk', 2, 9) === '012333310', '脚で歩く敵：横 2 px ごと');
ok([0, 4, 8, 12, 16, 20, 24, 28].map(f => at('lywalk', { ...G, hold: 1, tLand: f / 60 })).join('') === '04566540', '脚で歩く敵：着いて止まる 32 f は 4 f ごと');
ok(at('lyu_ace', { ...G, wt: 6 }) === 1 && at('lyu_ace', { ...G, wt: 2 }) === 0 && at('lyu_ace', F) === 2, '強い機体：着いて沈む・立つ・宙');
ok([[0.3, 1], [0.9, 1], [0.1, 1], [-0.1, 2], [0.5, 0]].every(([v, f], i) => at('lyu_guard', { ov: [1.5, i === 0 ? 0.1 : v], y: 0, tgt: { y: 40 * PX } }) === f), '護衛：縦の速さで傾く');
ok([[0, 40, 1], [0, 32, 1], [0, 31, 2], [-1, 40, 0]].every(([vy, wait, f]) => at('lyu_guide', { vy, wait }) === f), '案内役：跳ねる・着く・待つ');
// 面を進めて、出た物のコマが絵の枚数に収まるか。絵の替わる物が、動いて替わるか
const seen = new Map(); for (const id of ['l:1', 'l:2', 'l:4b', 'l:5', 'l:6a', 'l:6c', 'l:7a']) { const w = play(id, { enter: false }); w.ghost = 1; for (let f = 0; f < 1500; f++) { frame(w, { mx: 1, jump: f % 90 < 30 }); for (const e of w.enemies) if (e.pic && e.hp > 0 && K.POSE[e.art]) { if (!seen.has(e.art)) seen.set(e.art, new Set()); seen.get(e.art).add(e.fr); } } }
const out = [...seen].filter(([k, s]) => k !== 'lyu_mine' && [...s].some(f => !(f >= 0 && f < frames(K.POSE[k][0])))).map(q => q[0]); ok(!out.length, '面に出た ' + seen.size + ' 種類のコマが、絵の枚数に収まる ' + out);
ok(['lysuit', 'lyu_suit2', 'lyu_fall16'].every(k => seen.has(k) && seen.get(k).size === 4), '機体は歩く 3 枚と宙の 1 枚が全部出る');
// 砲台：自機の居る方へ、撃てる向きの中だけで砲が向く
{ const w = play('l:6c', { enter: false }), s = w.st, T = {}; w.ghost = 1; frame(w, {}); const ts = w.enemies.filter(e => e.tguns && e.pic); let n = 0, ng = 0;
  for (const e of ts.slice(0, 12)) for (const [dx, dy] of [[60, 0], [-60, 0], [0, 60], [0, -60], [50, 50], [-50, -50]]) { for (let f = 0; f < 150; f++) { put(w, e.x + dx * PX, e.y + dy * PX); w.m.vx = w.m.vy = 0; w.m.hp = 1e9; frame(w, {}); }
    const g = e.tur.g, want = Math.round(Math.atan2(dx, -dy) / (2 * Math.PI) * (g[7] || 8) + (g[7] || 8)) % (g[7] || 8); if (g[5] >> want & 1) { n++; if (e.fr !== want) ng++; } else if (!(g[5] >> e.fr & 1)) ng++; }
  ok(n > 20 && !ng, '建物の砲台 ' + Math.min(12, ts.length) + ' 台：撃てる向き ' + n + ' 回とも、自機の方を向く（違い ' + ng + '）'); }
{ const P = S.PSETS.lydrop; ok(Math.abs((P.hStand - P.hip[1] + P.head) / PX - 16) < 0.5, '落ちてくる小さい機体の全高 16 px'); }
console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
