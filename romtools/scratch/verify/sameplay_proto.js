// 3 作品の試作：決まった入力で面を動かし、600 f ごとに「画面に居る敵の数・敵の弾の数（平均）・受けた傷・画面の送り」を数える（検証 599 章）。実機の側は sameplay.py（同じ入力・同じ欄）。
// 環境変数 WHO=1：出た物を 1 行ずつ。
// 耐久は毎 f 戻す。傷は作品の単位。使い方：node sameplay_proto.js 面 still|run|道のファイル [f 数 2400] [始めに飛ばす f 0]
const A = require('../../../src/sim.js'), { play, frame, GM } = require('../../../tests/world.js');
const [id, how] = process.argv.slice(2), N = +process.argv[4] || 2400, SK0 = +process.argv[5] || 0;
// 道のファイル（sameplay.py の path）を渡すと、毎 f 自機をその道（地図の px）に置く。縦は始めの高さの差だけずらす（環境変数 DX・DY で、道から試作の地図への差を px で決められる。レイノス2 の道の縦は足の裏）
const J = /json$/.test(how) ? { ...require(how) } : null; if (J && process.env.JOIN) J.path = J.path.slice(J.path.findIndex(q => q[0] >= +process.env.JOIN));   // JOIN=横の px：道のうち、そこへ来てからを使う
const T0 = J ? +(process.env.T0 || J.t0) : 0, path = J && [...Array(T0).fill(J.path[0]), ...J.path], { put } = require('../../../tests/world.js');
const SK = J ? T0 : SK0;   // 道の始めは、実機の面の時計が t0 の所
const w = play(id, { enter: process.env.ENTER === '1' ? undefined : false }), s = w.st, m = w.m, U = A.gameUnits(w.game).px ? A.gameUnits(w.game) : { px: 1 }; let acc = [0, 0, 0, 0, 0], out = [], big = 0, camT = 0;
const inp = f => path ? {} : how === 'still' ? {} : { mx: 1, fire: true, firePressed: f % 90 === 0, jump: f % 90 < 20, jumpPressed: f % 90 === 0 };
let old = []; const al = [], seen = new Set(); if (process.env.SEED) for (const q of [w, s]) if (q.seed != null) q.seed = +process.env.SEED * 7919; m.hp = m.hpMax; const x0 = s.mx(m.x), y0 = s.my(m.y), dy = path ? (process.env.DY != null ? +process.env.DY : y0 - path[0][1]) : 0, dx = +process.env.DX || 0; let cam = s.camL, end = '';
for (let f = 0; f < N + SK && !end; f++) { if (path) { const q = path[Math.min(f, path.length - 1)]; put(w, s.X(q[0] + dx), s.Y(q[1] + dy)); m.vx = m.vy = 0; } frame(w, path ? {} : inp(f)); const v = A.viewOf(w), d = (m.hpMax - m.hp) / w.dmgJ;
  if (f >= SK) { acc[0] += w.enemies.filter(e => e.hp > 0 && !e.ally && !e.inv && e.x > v[0] - 1 && e.x < v[1] + 1 && e.y > v[2] - 1 && e.y < v[3] + 1).length; acc[1] += w.shots.filter(q => !q.own).length; acc[2] += Math.max(0, d); acc[4] += d > 0; acc[3] += Math.abs(s.camL - cam) < 60 ? s.camL - cam : 0; big = Math.max(big, d); }
  if (process.env.WHO) for (const e of w.enemies) if (!seen.has(e)) { seen.add(e); console.log(f, e.type, e.h || e.k7 || e.k || '', isFinite(e.x) ? '画面 ' + (s.mx(e.x) - s.camL).toFixed(0) + ',' + (s.my(e.y) - s.camT).toFixed(0) : '', '左上', s.camL.toFixed(0), '耐久', (e.hp).toFixed(1), e.ally ? '味方' : ''); }
  if (process.env.WHO) { for (const e of old) if (!w.enemies.includes(e) && !e.ally) console.log('   消えた', f, e.type, '最後 画面', (s.mx(e.x) - s.camL).toFixed(0) + ',' + (s.my(e.y) - s.camT).toFixed(0), '耐久', (e.hp / A.gameUnits(w.game).hit || 0).toFixed(1)); old = [...w.enemies]; if (f % 60 === 0) al.push(w.enemies.filter(e => e.ally && e.hp > 0 && e.type !== 'lyp_beam').length); }
  if (process.env.FIXACC) for (const e of w.enemies) if (e.phys && e.w && e.acc && !e.fixed && A.getG() === 0) { e.fixed = 1; const P = e.w.m.P, k = e.acc * U.px * 3600 / P.zgA; P.zgA *= k; P.tBack *= k; P.tSho *= k; }   // 確かめ：書いてある加速（欄 acc）を無重力の噴射に入れる
  cam = s.camL; m.hp = m.hpMax; if (s.lost || w.over || s.clear) end = '終わり f ' + f + ' ' + (s.lost || (s.clear ? 'クリア' : JSON.stringify(w.over)));
  if (f >= SK && (f - SK) % 600 === 599) { out.push(`敵 ${(acc[0] / 600).toFixed(1)} 弾 ${(acc[1] / 600).toFixed(1)} 傷 ${acc[2].toFixed(0)}（${acc[4]} 回） 送り ${acc[3].toFixed(0)}`); acc = [0, 0, 0, 0, 0]; } }
if (process.env.WHO) console.log('味方の数（60 f ごと）', al.join(' '));
console.log('試作', id, path ? '道' : how, '始め', x0.toFixed(0), y0.toFixed(0), path ? '実機の始め ' + path[0] : '', '｜', out.join(' ｜ '), '｜ 1 回の最大の傷', big.toFixed(1), end);
