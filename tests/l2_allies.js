// レイノス2 の人型の味方 R26・R27・R30（段階 4-1。検証 138〜140 章。設計の見直し 29）
//  1. 任務 2 の 3 機：倒れない（耐久力 30000 のまま）、物理の体で計画を追う、撃つのは記録 $060390EC を 4 発・6 拍おき、組は 85 拍ごと
//  2. 任務 4 の指図 9：止まって待ち、自機が横 64 px の中に来ると会話 5、そのまま残り、自機が右へ通りこして画面の外になると消える
const S = require('../src/sim.js'), VS = require('../src/vscene.js'); require('../src/l2scene.js');
const { play } = require('./world.js');
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const run = (w, n, f, mx = () => 0) => { const m = w.m; for (let i = 0; i < n; i++) { S.step(w, { mx: mx(i), aimX: m.x + 10, aimY: m.y }, 1 / 60); VS.cam(w); VS.step(w, 1 / 60); m.hp = m.hpMax; if (f && f(i)) return i; } return -1; };
{ const w = play('l2:2'), s = w.st; w.ghost = 1; const hum = new Set(), at = new Map(), gaps = [], phs = new Set(); let minHp = Infinity;
  run(w, 3000, i => { for (const e of s.mine) if (e.plan) { hum.add(e); minHp = Math.min(minHp, e.hp); phs.add(e.plan.ph); if (e.w) gaps.push(Math.hypot(e.plan.x - e.x, e.plan.y - e.y) / S.PXM); }
    for (const q of w.shots) if (q.own && q.rec === '060390EC' && !q.seen) { q.seen = 1; let b = null, bd = Infinity; for (const e of hum) { const d = Math.abs(Math.hypot(e.x - q.x, e.y - q.y) - 12 * S.PXM); if (d < bd) { bd = d; b = e; } }   /* 弾は撃った機体の胴から 12 px の所に出る */ if (b) (at.get(b) || at.set(b, []).get(b)).push(i); } },
    i => ((i % 600) < 400 ? 1 : 0));
  gaps.sort((a, b) => a - b);
  say(hum.size === 3 && minHp === 30000 && at.size > 0 && ['walk', 'dash', 'stand'].every(p => phs.has(p)),
    '任務 2 の人型の味方：' + hum.size + ' 機、耐久力のいちばん少ない時 ' + minHp + '（倒れない）、撃った機体 ' + at.size + '、段 ' + [...phs].join('・') + '、計画と体の離れ（体のある間）中央値 ' + (gaps[gaps.length >> 1] || 0).toFixed(1) + ' px・90% ' + (gaps[Math.floor(gaps.length * 0.9)] || 0).toFixed(1) + ' px'); }
// 1b. 銃：的が居続ければ、4 発・6 拍おき、組は 85 拍ごと（間 6・6・6・67 のくり返し）。的は動かない物を置く（l2_rules の 3 と同じ形）
{ const w = play('l2:2'), s = w.st; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 2); const c = [s.camL + s.vw / 2, s.camT + s.vh / 2];
  s.act.push({ h: '60A0060', x: s.X(c[0] + 60), y: s.Y(c[1] - 40), hp: 1e9, hp0: 1e9, age: 0, k7: 100, still: 1 }); const at = new Map();
  run(w, 400, i => { for (const q of w.shots) if (q.own && q.rec === '060390EC' && !q.seen) { q.seen = 1; let b = null, bd = Infinity; for (const e of s.mine) if (e.plan) { const d = Math.abs(Math.hypot(e.x - q.x, e.y - q.y) - 12 * S.PXM); if (d < bd) { bd = d; b = e; } } (at.get(b) || at.set(b, []).get(b)).push(i); } });
  const L = [...at.values()][0] || [], d = L.slice(1).map((f, j) => f - L[j]);
  say(d.length >= 8 && d.every((v, j) => v === (j % 4 === 3 ? 67 : 6)), '人型の味方の銃（的が居続ける）：弾の間 ' + d.join('・') + ' f（原作 6・6・6・67 のくり返し。1 回り 85 拍）'); }
{ const w = play('l2:4'), s = w.st; w.ghost = 1; let e = null, talkAt = -1, gone = -1, talk = -1, near = Infinity;
  run(w, 4000, i => { e = e || s.mine.find(q => q.plan && (q.par >> 8) === 9); if (!e) return; const dx = Math.abs(s.mx(w.m.x) - s.mx(e.plan.x)); if (talkAt < 0 && e.plan.ph === 'stay') { talkAt = i; talk = s.tk; near = dx; } if (e.gone) { gone = i; return 1; } }, () => 1);
  say(e && talk === (e.par & 255) && near < 64 && gone > talkAt, '任務 4 の指図 9：会話 ' + talk + '（原作 5）、その時の横の差 ' + near.toFixed(0) + ' px（64 未満）、そのあと ' + (gone - talkAt) + ' f で消えた'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
