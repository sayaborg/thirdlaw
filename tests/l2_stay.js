// レイノス2 の、当たっても消えない弾と、大きい傷のあとの無敵（検証 599.2。試作 638）。命 40 f の弾を体に重ねておく。node tests/l2_stay.js
const { play, frame } = require('./world.js'), S = require('../src/sim.js'), VS = require('../src/vscene.js'); require('../src/l2scene.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const run = (rec, n) => { const w = play('l2:1', { enter: false }), m = w.m, at = []; w.hurtK = null; const q = S.foeShot(w, m.x, m.y, 0, 0, n, { life: 40 / 60, solidFrom: Infinity }); VS.kit.l2t.l2b(q, rec); q.pw = null; q.p = 0;
  for (let f = 0; f < 36; f++) { const h = m.hp; for (const e of w.enemies) e.x = m.x + 1e3; w.shots = w.shots.filter(o => o === q); q.x = m.x; q.y = m.y; frame(w, {}); if (h - m.hp > w.dmgJ) at.push(f); } return at; };
const gap = a => [...new Set(a.slice(2).map((f, i) => f - a[i + 1]))].join();   // 始めの 1 回は f の途中で当たるので、2 回目から数える
const a = run('06039150', 10), b = run('06039150', 60), c = run('06039150', 250), d = run('06039114', 10);
say(gap(a) === '1' && a.length > 30, '消えない弾、傷 10：' + a.length + ' f 続けて（毎 f）');
say(gap(b) === '10', '傷 60：' + gap(b) + ' f おき（50 以上は 9 f 受けない）'); say(gap(c) === '18', '傷 250：' + gap(c) + ' f おき（200 以上は 17 f 受けない）');
say(d.length === 1, 'ふつうの弾（＋17 が 0）：' + d.length + ' 回で消える');
