// ステージ1 の最後の敵：出る・砲台が撃つ・2 段階で壊れる・昇りきると失敗、を自機を置いて確かめる
//   node tests/stage1boss_func.js
const S = require('../src/sim.js'), S1B = require('../src/stage1boss.js');
const DT = 1 / 240;
const I = o => Object.assign({ mx: 0, my: 0, walk: false, crouch: false, jump: false, jumpPressed: false, dash: false, fire: false, cannon: false, hit: false, aimX: null, aimY: null }, o);
function mk() { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(); S1B.init(w); return w; }
function put(w, x) { const m = w.m, g = S.groundAt(x, S1B.Y(400)); m.x = x; m.y = g + m.P.hStand; m.vx = m.vy = 0; m.feet.forEach(f => { f.x = x; f.y = g; f.st = 'ST'; f.mass = false; }); }
function run(w, sec, fn) { for (let t = 0; t < sec; t += DT) { S.step(w, I(fn ? fn(t) : {}), DT); S1B.step(w, DT); if (w.god) w.m.hp = w.m.hpMax; } }
// 最後の敵に会う：上の道から壁を越える所（配置表の点が画面の帯に入る。検証：vs1bossin.py）を通ってから、戦う所に立つ
function meet(w) { const m = w.m; m.x = S1B.X(5270); m.y = S1B.Y(244); S1B.step(w, 1 / 60); put(w, S1B.X(5380)); }
const out = [];
{ // 撃ち続けて倒す（本体だけを撃つ。試作 373 から弾は画面の外で消えるので、本体が画面の上へ出る前に倒す。砲台は壊れても戻ってくる）
  const w = mk(), m = w.m, s = w.st; w.god = true; meet(w); run(w, 0.5, () => ({}));
  const appeared = s.on; let hurt = 0, t = 0, ph2 = null; const hp0 = m.hp;
  w.god = false; S.fullHp(w, 99999);
  for (; t < 120 && !s.end && !s.lost; t += 0.25) {
    const b = s.boss, tg = b; if (b && b.ph === 2 && ph2 === null) ph2 = t;
    run(w, 0.25, () => tg ? { fire: true, cannon: true, aimX: tg.x, aimY: tg.y } : {});
  }
  hurt = +(99999 - S.hpN(w)).toFixed(6);
  out.push('最後の敵：' + (appeared ? '出た' : '出ない') + '、2 段目 ' + (ph2 !== null ? ph2.toFixed(1) + ' 秒' : 'なし') + '、' + (s.end ? '倒した ' + t.toFixed(1) + ' 秒' : s.lost ? '昇りきった（失敗）' : '終わらない') + '、受けた傷 ' + hurt + '、表示「' + s.msg + '」');
}
{ // 撃たないと昇りきって失敗
  const w = mk(), m = w.m, s = w.st; w.god = true; meet(w); run(w, 0.5, () => ({}));
  let t = 0; for (; t < 200 && !s.lost; t += 0.5) run(w, 0.5, () => ({}));
  out.push('撃たないとき：' + (s.lost ? t.toFixed(0) + ' 秒で昇りきって「' + s.msg + '」' : '失敗にならない'));
}
{ // 砲台の動き（検証 104・106 章。試作 277）：目標は画面の横 64／192・縦 64〜191。本体を倒すと上へ去って消える。床に立つ自機とほぼ同じ高さまで降り、床で跳ね返る（検証 593。プ＋実：床で縦 499〜634、中央は自機の 23 px 上）
  const w = mk(), m = w.m, s = w.st; w.god = true; meet(w); run(w, 0.5, () => ({})); const ty = new Set(), tx = new Set(); let vmax = 0; const gy = [];
  for (let t = 0; t < 30; t += 1 / 60) { run(w, 1 / 60, () => ({})); for (const g of s.guns) { ty.add(g.sy); tx.add(g.sx); if (t > 4) gy.push(s.my(g.y)); vmax = Math.max(vmax, Math.abs(g.vyp)); } }
  const ys = [...ty], dy = s.my(S.origY(m)); gy.sort((a, b) => a - b); const [lo, mid, hi] = [gy[0], gy[gy.length >> 1], gy[gy.length - 1]].map(y => y - dy); s.boss.ph = 2; s.boss.hp = -1; let gone = -1;
  for (let t = 0; t < 20 && gone < 0; t += 1 / 60) { run(w, 1 / 60, () => ({})); if (!s.guns.length) gone = t; }
  const ok = ys.length >= 3 && ys.every(y => y >= 64 && y <= 191) && [...tx].sort().join() === '192,64' && gone >= 0 && hi < 20 && hi > 0 && mid > -50 && mid < -5;
  out.push((ok ? 'ok  ' : 'NG  ') + '砲台：目標の縦 ' + ys.length + ' 通り（画面の ' + Math.min(...ys) + '〜' + Math.max(...ys) + '。原作 64〜191）、自機からの縦 ' + [lo, mid, hi].map(v => v.toFixed(0)).join('・') + '（いちばん上・中央・いちばん下。原作 −121・−23・14。床ではね返る所は 自機の点の 5 px 下）、横 ' + [...tx].join('・') + '、縦の速さの最大 ' + vmax.toFixed(2) + ' px/f（原作の実 4.22）、本体を倒したあと ' + (gone >= 0 ? gone.toFixed(1) + ' 秒で消えた' : '消えない')); if (!ok) process.exitCode = 1;
}
console.log(out.join('\n'));
// ステージ1 の砲台（種類 0x0A）の耐久力：画面と同じ道（play）で作った世界で、原作の 72（KINDS._.hp）が入っているか（検証 114。試作 281。前は undefined で壊せなかった）
{ const { play } = require('./world.js'), w = play('v:0'), t = w.enemies.filter(e => e.type === 'turret'), ok = t.length > 0 && t.every(e => e.hp === 73 && e.hp0 === 73);
  console.log((ok ? 'ok  ' : 'NG  ') + 'ステージ1 の砲台：' + t.length + ' 個、耐久 ' + [...new Set(t.map(e => e.hp))].join('・') + '（原作 72。負になるまで倒れないので、要る傷は 73。試作 456）'); }
// 砲台の数えと狙い・戻ってくること（検証 149・150。試作 291）：1 基が 240 f に 1 発、2 基は 32 f ずれる。弾は砲の向き（1 f に 1/256 周回る）へ 2.5 px/f。壊れると上へ去り、160〜223 f 待って耐久 72 で戻る
{ const w = mk(), m = w.m, s = w.st; w.god = true; meet(w); run(w, 0.5, () => ({})); const PX = S.PXM, VPF = S.gameUnits('v').vpf, seen = new Set(), at = [[], []]; let f = 0, vbad = 0;
  for (; f < 800; f++) { const c0 = s.guns.map(g => g.c); run(w, 1 / 60, () => ({})); s.guns.forEach((g, k) => { if (g.c < c0[k]) at[g.side > 0 ? 1 : 0].push(f); }); for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); if (Math.abs(Math.hypot(q.vx, q.vy) / VPF - 2.5) > 1e-6) vbad++; } }
  const gap = a => a.slice(1).map((v, k) => v - a[k]), okN = at.every(a => a.length >= 3 && gap(a).every(v => v === 240)) && Math.abs(at[1][0] - at[0][0]) === 32;
  const g = s.guns[0], a0 = g.a8; run(w, 1 / 60, () => ({})); const turn = Math.abs(((g.a8 - a0 + 128) % 256 + 256) % 256 - 128);
  g.hp = -1; S.felled(w, g); let back = -1, up = -1; for (let k = 0; k < 600 && back < 0; k++) { run(w, 1 / 60, () => ({})); if (up < 0 && g.fall === 2) up = k; if (up >= 0 && !g.fall) back = k - up; }
  const ok = okN && vbad === 0 && turn <= 1 && s.guns.includes(g) && g.hp === 73 && back >= 160 && back <= 224;
  console.log((ok ? 'ok  ' : 'NG  ') + '砲台の数え：撃った f ' + at.map(a => a.join('・')).join(' / ') + '（1 基 240 f に 1 発、2 基のずれ 32）、速さの違う弾 ' + vbad + '、1 f の回り ' + turn + '/256、壊れて上へ出てから ' + back + ' f で耐久 ' + g.hp + ' で戻った（原作 160〜223）'); if (!ok) process.exitCode = 1; }
// 付属物（検証 347.3。試作 371）：本体の 32〜64 px 下を 256 f で往復し、受けた傷を本体へ渡す。本体の耐久が 1 回尽きると外れて落ち、地形に触れて消える
{ const w = mk(), s = w.st, PX = S.PXM; w.god = true; meet(w); run(w, 0.5, () => ({})); const b = s.boss, a = s.pod, d = [];
  for (let f = 0; f < 600; f++) { run(w, 1 / 60, () => ({})); d.push(Math.round((b.y - a.y) / PX)); }
  const lo = Math.min(...d), hi = Math.max(...d), at = d.map((v, i) => v === lo && d[i - 1] !== lo ? i : -1).filter(i => i > 0), h = b.hp; S.harmEn(w, a, 100); const pass = h - b.hp;
  S.harmEn(w, a, b.hp + 1); let f = 0, up = 0; const y0 = a.y; for (; f < 600 && s.pod; f++) { run(w, 1 / 60, () => ({})); up = Math.max(up, (a.y - y0) / PX); }
  const ok = lo === 32 && hi === 64 && at[1] - at[0] === 256 && pass === 100 && b.ph === 2 && b.hp === 1001 && !s.pod && !w.enemies.includes(a);
  console.log((ok ? 'ok  ' : 'NG  ') + '付属物：本体の ' + lo + '〜' + hi + ' px 下を ' + (at[1] - at[0]) + ' f で往復（原作 32〜64・256）、傷 100 で本体が減る量 ' + pass + '、尽きて ' + b.ph + ' 段目（耐久 ' + b.hp + '）、外れて ' + up.toFixed(0) + ' px 上がり ' + f + ' f で消えた（原作 63 f）'); if (!ok) process.exitCode = 1; }
// 出る時（試作 412）：上の道で画面が右へ進み、配置表の点 (5488, 256) が画面の帯（横 272〜303）に入った時に出る。低い道（壁の手前の床）では出ない
{ const go = (y, x0, x1) => { const w = mk(), m = w.m, s = w.st; for (let x = x0; x <= x1; x += 2) { m.x = S1B.X(x); m.y = S1B.Y(y); S1B.step(w, 1 / 60); if (s.on) return 5488 - s.camL; } return null; };
  const hi = go(244, 5000, 5350), lo = go(540, 5000, 5215), ok = hi > 296 && hi < 304 && lo === null;
  console.log((ok ? 'ok  ' : 'NG  ') + '最後の敵の出る時：上の道では点が画面の横 ' + (hi === null ? 'なし' : hi.toFixed(0)) + '（原作の帯の外の端 304 から）、低い道では' + (lo === null ? '出ない' : '出た')); }
// 面の終わり（試作 431）：どこで倒しても、本体が床に落ちて穴が空き、自機がそこから宇宙へ出て艦の甲板に立ち、艦が去って成功になる。穴の縁（地図の横 5408〜5584）を通ること・宇宙で重さが 0 になることも見る
{ const { play, frame, put: at } = require('./world.js'), I0 = { mx: 0, my: 0 }, E = S1B.END, P = S.PXM, r = [], scr = [], mids = []; let early = 0, flames = 0, burst = 0;
  for (const [x, y] of [[5380, 640], [5520, 640], [5450, 624], [5250, 288], [5330, 280], [5420, 500], [5580, 344], [5470, 165], [5446, 175], [5488, 440], [5572, 220]]) {
    const w = play('v:0', { enter: false }), s = w.st, m = w.m; w.ghost = true; at(w, S1B.X(5270), S1B.Y(244)); frame(w, I0); at(w, S1B.X(x), S1B.Y(y) + m.P.hStand + 0.2); for (let k = 0; k < 60; k++) frame(w, I0);
    s.boss.ph = 2; s.boss.hp = -1; let f = 0, out = null, hole = -1, v = 0; for (; f < 2400 && !s.clear; f++) { frame(w, I0); if (s.end && !s.end.t) { early += w.blasts.filter(b => b.B.turn).length; flames = Math.max(flames, w.loose.filter(o => o.pic === 'vboom').length); } if (s.end && s.end.t === 1) burst += w.blasts.some(b => b.B.turn); if (hole > 0 && f === hole + 60 && s.camT > 616 - 224 + 80) { const L = w.loose.filter(o => o.pic === 'v1scrap'); scr.push(L.length); mids.push(L.filter(o => Math.abs(s.mx(o.x) - 5512) < 140).length / L.length); } if (hole < 0 && s.end && s.end.ship) hole = f; if (!out && s.end && s.end.out) { out = [s.mx(m.x), S.getG()]; v = -m.vy; } }
    const go = s.end.ship.box[0]; for (let k = 0; k < 120; k++) frame(w, I0);
    r.push([s.clear && !s.lost && out && out[0] > 5408 && out[0] < 5584 && out[1] === 0 && hole >= E.blast && s.end.ship.box[0] - go > 20 * P && m.feet.some(q => q.st !== 'AIR'), x + '・' + y + ' は ' + f + ' f（穴 ' + hole + ' f、抜ける速さ ' + v.toFixed(0) + ' m/s）']); }
  { const good = scr.length && scr.every(n => n >= 20 && n <= 60) && mids.every(q => q > 0.9); console.log((good ? 'ok  ' : 'NG  ') + '穴へ吸いこまれるがれき（試作 616）：穴が画面に入っている時の、空いて 60 f 後の数 ' + scr.join('・') + '（原作 28〜31）、穴のまん中から 140 px の内 ' + mids.map(q => (q * 100).toFixed(0) + '%').join('・')); if (!good) process.exitCode = 1; }
  { const good = !early && burst === r.length && flames >= 8 && flames <= 14; console.log((good ? 'ok  ' : 'NG  ') + '最後の敵の倒れ方（検証 576）：落ちる間の火の玉 ' + early + '（原作 0）、一度に見える炎 ' + flames + '（原作 10 ほど）、床に着いた f に火の玉 ' + burst + '/' + r.length); if (!good) process.exitCode = 1; }
  const ok = r.every(q => q[0]); console.log((ok ? 'ok  ' : 'NG  ') + '面の終わり：倒した所（地図 px）ごとの、成功まで：' + r.map(q => (q[0] ? '' : '×') + q[1]).join('、') + '。原作は 420 f（穴 132 f）'); process.exitCode = ok ? process.exitCode : 1; }
