// レイノスのくじで出る物の、出る所（検証 351。試作 378）。遊びの世界で面を流し（くじの引く割合 rate を上げて）、出た拍の画面の px を見る。node tests/leynos_lot.js
const S = require('../src/sim.js'), L1 = require('../src/leynos1.js'), { play, frame, put } = require('./world.js'), { px: PX } = S.gameUnits('l'), K = L1.kit;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
// 1. 表の引き方：帯の決まり 0xAF は 4 つの帯だけ、4a の味方は横 2 つの帯。地図の左の端では中に収める
{ const w = play('l:8a'), at = k => { const out = new Set(); for (let i = 0; i < 4000; i++) { const st = w.st; st.camL = 2000; const [x, y] = K.lotPx(st, k); out.add(k === 'ally4a' ? x : y); } return [...out].sort((a, b) => a - b); };
  const bands = v => v.reduce((q, n) => { if (q.length && n - q[q.length - 1][1] <= 2) q[q.length - 1][1] = n; else q.push([n, n]); return q; }, []).map(q => q.join('〜')).join('・'), r = ['rayE', 'cruE', 'ally4a', 'zg', 'zgAim', 'fly'].map(k => bands(at(k)));
  say(r[0] === '0〜15・32〜47・128〜143・160〜175' && r[1] === r[0] && r[2] === '0〜63・256〜319' && r[3] === '0〜127' && r[4] === '112〜112' && r[5] === '0〜63', '出る所：光と艦の縦 ' + r[0] + '、4a の味方の横 ' + r[2] + '、無重力の敵の縦 ' + r[3] + '、ねらう敵 ' + r[4] + '、飛ぶ敵 ' + r[5]); }
// 2. 遊びの中で出た味方と飛ぶ敵：味方は画面の左の外から出て、右へ歩いて入る（原作は出て 60 f で横 7 px）
for (const [n, sec, rate] of [['l:1', 60, 2000], ['l:5', 60, 2000], ['l:6a', 60, 2000], ['l:8a', 60, 30000]]) { const w = play(n), s = w.st; w.ghost = 1; const seen = new Set(w.enemies), al = [], fl = [];
  for (let f = 0; f < sec * 60; f++) { w.m.hp = w.m.hpMax; if (s.rate != null) s.rate = rate; w.enemies = w.enemies.filter(e => !e.ally || al.length < 1 || al[al.length - 1][1] > f - 200); const L0 = s.camL, T0 = s.camT; frame(w, { mx: 1, jump: f % 200 < 30 }); for (const e of w.enemies) { if (!seen.has(e)) { seen.add(e); const x = s.mx(e.x) - L0; if (e.type === 'lyallyd') al.push([e, f, x]); if (e.type === 'lyfly') fl.push(s.my(e.y) - T0); } } }
  const X = al.map(q => q[2]); say(al.length > 0 && X.every(x => x > -40 && x < 30) && fl.every(y => y > -8 && y < 72), n + '：味方 ' + al.length + ' 機の出た横 ' + (X.length ? Math.min(...X).toFixed(0) + '〜' + Math.max(...X).toFixed(0) : 'なし') + ' px（原作 -24）、飛ぶ敵 ' + fl.length + ' 機の縦 ' + (fl.length ? Math.min(...fl).toFixed(0) + '〜' + Math.max(...fl).toFixed(0) : 'なし') + '（原作 0〜63）'); }
// 出やすさ（検証 403.1・404.1。試作 440）：7a の居住区の中 536・画面の横 4320 から 0、3 面目の番人を倒すといつでも 480、5 面目の合流のおまけ 256 は次の 256 f ごとの見直しで消える
{ const at = (n, f, g) => { const w = play(n, { enter: false }), s = w.st; w.ghost = 1; for (let i = 0; i < f; i++) { w.m.hp = w.m.hpMax; g(w, s, i); frame(w); } return s; };
  const c7 = [1000, 1600, 4400].map(x => at('l:7a', 60, (w, s, i) => { if (i === 40) s.camL = x; if (i > 40) put(w, s.X(x + 176), w.m.y); }).rate);
  const c3 = [100, 1000].map(f => at('l:3', f + 5, (w, s, i) => { if (i === f) s.bossDead = 1; }).rate);
  const c6 = [10, 600].map(f => at('l:6c', f, () => {}).rate);   // 検証 456.2（試作 500）
  const b5 = []; at('l:5', 700, (w, s, i) => { if (i === 5 && s.wait) put(w, s.wait.x, s.wait.y + 16 * PX); if (s.met && (s.f === 10 || s.f === 260 || s.f === 520)) b5.push(s.rate + s.bonus); });
  const ok = c7.join() === '608,536,0' && c3.join() === '480,480' && c6.join() === '608,608' && b5[0] === 864 && b5[2] === 608; say(ok, '出やすさ：7a の画面の横 1000・1600・4400 で ' + c7.join('・') + '、3 面目の番人を 100・1000 f に倒すと ' + c3.join('・') + '、6c は ' + c6.join('・') + '、5 面目の合流のあと 10・260・520 f で ' + b5.join('・')); }
{ // 5 面目の味方と合流する所（箱の表 $BDA4 の 21 番：横 ±32。検証 597.2。試作 635）：左から歩いて近づく
  const w = play('l:5', { enter: false }), s = w.st, a = s.wait; w.ghost = 1; frame(w, {}); put(w, a.x - 60 * PX, a.y + 20 * PX);
  let d = null; for (let f = 0; f < 900 && d == null; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: 1 }); if (s.met) d = (w.m.x - a.x) / PX; } say(d != null && Math.abs(d + 32) < 2, '5 面目の味方と合流する横の差 ' + (d == null ? '合流しない' : d.toFixed(1)) + ' px（原作 −32）'); }
// 乱数（検証 600。試作 642）：長く引いても同じ並びに戻らない。くじの「いつ」の種は面の始めに決まった値へ戻り、「何が」の種は面をまたいで続く
{ const q = { seed: 20261130 }; let mark = 0, lim = 1, n = 0, back = 0; for (let i = 0; i < 1e6 && !back; i++) { S.rnd(q); if (q.seed === mark) back = i; if (++n === lim) { mark = q.seed; lim *= 2; n = 0; } }
  const go = (luck, pad) => { const w = play('l:2', { enter: false }), out = []; w.ghost = 1; w.st.luck.seed = luck; let was = new Set(w.enemies); for (let f = 0; f < 1500; f++) { w.m.hp = w.m.hpMax; frame(w, pad(f)); for (const e of w.enemies) if (!was.has(e)) out.push([f, e.type + (e.ptype || '')]); was = new Set(w.enemies); } return { w, out }; };
  const a = go(1, () => ({})), b = go(5000, () => ({})), T = r => r.out.map(e => e[0]).join(), K2 = r => r.out.map(e => e[1]).join(), last = a.w.st.luck.seed, c = play('l:2', { keep: true });
  say(!back && a.w.st.seed === b.w.st.seed && T(a).split(',')[0] === T(b).split(',')[0] && K2(a) !== K2(b) && c.st.luck.seed === last && c.st.seed === 20261130, '乱数：100 万回で同じ並びに戻らない、「何が」の種を替えると出た物が替わり（' + a.out.length + '・' + b.out.length + ' 体）、初めに出る f は同じ ' + T(a).split(',')[0] + '・' + T(b).split(',')[0] + '、面をやり直しても「何が」の種は続く'); }
