// レイノス2 の人型の味方 R26・R27・R30・R32（段階 4-1。検証 43・44・50・138〜140 章。設計の見直し 29・30）
//  1. 任務 2 の 3 機：倒れない（耐久力 30000 のまま）、物理の体で計画を追う、撃つのは記録 $060390EC を 4 発・6 拍おき、組は 85 拍ごと
//  2. 任務 4 の指図 9：止まって待ち、自機が横 64 px の中に来ると会話 5、そのまま残り、自機が右へ通りこして画面の外になると消える
const S = require('../src/sim.js'), VS = require('../src/vscene.js'); require('../src/l2scene.js');
const { play, frame, fell, launchTeam } = require('./world.js');
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const run = (w, n, f, pad = () => ({})) => { const m = w.m; for (let i = 0; i < n; i++) { frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y, ...pad(i) }); m.hp = m.hpMax; fell(w, 'r16'); if (f && f(i)) return i; } return -1; };   // 1 フレーム＝画面と同じ 1/240 秒 4 回（world.js の frame。見直し 43）
{ const w = play('l2:2'), s = w.st; w.ghost = 1; const hum = new Set(), at = new Map(), gaps = [], phs = new Set(); let minHp = Infinity;
  const cen = () => [s.X(s.camL + s.vw / 2 + 60), s.Y(s.camT + s.vh / 2 - 40)], [tx, ty] = cen(), tgt = { h: 'gen3b', x: tx, y: ty, hp: 1e9, hp0: 1e9, age: 0, k7: 100, still: 1 }; s.act.push(tgt);   // 的（1b と同じ物）を画面の中に置き続ける。見直し 66：前は自機が進んだ先の敵まかせで、跳ぶ高さが変わると敵に会えず、撃つかどうかを見られなかった
  run(w, 3000, i => { [tgt.x, tgt.y] = cen(); for (const e of s.mine) if (e.plan) { hum.add(e); minHp = Math.min(minHp, e.hp); phs.add(e.plan.ph); if (e.w) gaps.push(Math.hypot(e.plan.x - e.x, e.plan.y - e.y) / S.gameUnits('l2').px); }
    for (const q of w.shots) if (q.own && q.rec === '060390EC' && !q.seen) { q.seen = 1; let b = null, bd = Infinity; for (const e of hum) { const d = Math.abs(Math.hypot(e.x - q.x, e.y - q.y) - 12 * S.gameUnits('l2').px); if (d < bd) { bd = d; b = e; } }   /* 弾は撃った機体の胴から 12 px の所に出る */ if (b) (at.get(b) || at.set(b, []).get(b)).push(i); } },
    i => ({ mx: 1, jump: i % 120 < 30, jumpPressed: i % 120 === 0 }));   // 右へ歩き、120 フレームごとに跳ぶ（段を上る）
  gaps.sort((a, b) => a - b);
  // 撃った機体の数は見るだけ（この道で敵に出会うかは跳ぶ高さしだいで、〔設計の見直し 65〕のあとは出会わない）。銃は次の項で、的を置いて確かめる
  say(hum.size === 3 && minHp > 29000 && ['walk', 'dash', 'stand'].every(p => phs.has(p)),
    '任務 2 の人型の味方：' + hum.size + ' 機、耐久力のいちばん少ない時 ' + minHp + '（倒れない）、撃った機体 ' + at.size + '、段 ' + [...phs].join('・') + '、計画と体の離れ（体のある間）中央値 ' + (gaps[gaps.length >> 1] || 0).toFixed(1) + ' px・90% ' + (gaps[Math.floor(gaps.length * 0.9)] || 0).toFixed(1) + ' px'); }
// 1b. 銃：的が居続ければ、4 発・6 拍おき、組は 85 拍ごと（間 6・6・6・67 のくり返し）。的は動かない物を置く（l2_rules の 3 と同じ形）
{ const w = play('l2:2'), s = w.st; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 2); const c = [s.camL + s.vw / 2, s.camT + s.vh / 2];
  s.act.push({ h: 'gen3b', x: s.X(c[0] + 60), y: s.Y(c[1] - 40), hp: 1e9, hp0: 1e9, age: 0, k7: 100, still: 1 }); const at = new Map();
  run(w, 400, i => { for (const q of w.shots) if (q.own && q.rec === '060390EC' && !q.seen) { q.seen = 1; let b = null, bd = Infinity; for (const e of s.mine) if (e.plan) { const d = Math.abs(Math.hypot(e.x - q.x, e.y - q.y) - 12 * S.gameUnits('l2').px); if (d < bd) { bd = d; b = e; } } (at.get(b) || at.set(b, []).get(b)).push(i); } });
  const L = [...at.values()][0] || [], d = L.slice(1).map((f, j) => f - L[j]);
  say(d.length >= 8 && d.every((v, j) => v === (j % 4 === 3 ? 67 : 6)), '人型の味方の銃（的が居続ける）：弾の間 ' + d.join('・') + ' f（原作 6・6・6・67 のくり返し。1 回り 85 拍）'); }
{ const w = play('l2:4'), s = w.st; w.ghost = 1; let e = null, talkAt = -1, gone = -1, talk = -1, near = Infinity;
  run(w, 4000, i => { e = e || s.mine.find(q => q.plan && (q.par >> 8) === 9); if (!e) return; const dx = Math.abs(s.mx(w.m.x) - s.mx(e.plan.x)); if (talkAt < 0 && e.plan.ph === 'stay') { talkAt = i; talk = s.tk; near = dx; } if (e.gone) { gone = i; return 1; } }, () => ({ mx: 1 }));
  say(e && talk === (e.par & 255) && near < 64 && gone > talkAt, '任務 4 の指図 9：会話 ' + talk + '（原作 5）、その時の横の差 ' + near.toFixed(0) + ' px（64 未満）、そのあと ' + (gone - talkAt) + ' f で消えた'); }
// 3. 任務 6 の R32（見ている間は耐久を満たす。〔見直し 35〕要塞の中の R14 が地面を歩くようになり、その誘導弾で R32 が倒れることがある）：無重力の間は飛ぶ（加速は −1・0・＋1 の 1/16 px／f²、速さ 5.5 px／f まで）。重力が入ると地上の段（歩きは 10/16、後ずさり 5/16。選んだ拍は 0）。倒されると罰点 ＋1000
{ const w = play('l2:6'), s = w.st; w.ghost = 1; const R = new Set(), phs = new Set(), acc = new Set(), walk = new Set(); let vmax = 0, gOn = -1;
  // 要塞前の敵が残っている間は進めない。味方に任せず、近い R14 を狙う。
  const advance = i => {
    const pad = { mx: i % 900 < 700 ? 1 : 0 };
    if (s.seq[0].i !== 1) return pad;
    const distance = e => Math.hypot(e.x - w.m.x, e.y - w.m.y);
    const target = s.act.filter(e => e.h === 'r14' && e.hp > 0).sort((a, b) => distance(a) - distance(b))[0];
    if (!target) return pad;
    const [left, bottom, right, top] = S.enBox(target);
    return { ...pad, aimX: target.x + (left + right) / 2, aimY: target.y + (bottom + top) / 2, fire: true };
  };
  const bodies = new Map();
  let lostBody = false;
  run(w, 5000, i => {
    if (s.gOn && gOn < 0) gOn = i;
    for (const e of s.mine) if (e.h === 'r32' && e.plan) {
      const q = e.plan;
      R.add(e); e.hp = e.hp0;
      if (bodies.has(e) && bodies.get(e) !== e.w) lostBody = true;
      if (e.w) bodies.set(e, e.w);
      phs.add((s.gOn ? '重力:' : '無重力:') + q.ph);
      if (q.ph === 'fly') {
        acc.add(q.ax * 16); acc.add(q.ay * 16);
        vmax = Math.max(vmax, Math.abs(q.vx), Math.abs(q.vy));
      }
      if (q.ph === 'walk' && !q.pull) walk.add(Math.abs(q.vx) * 16);
    }
  }, advance);
  say(!lostBody && bodies.size === R.size, 'R32 が画面外に出ても同じ機体で飛行・着地・歩行を続ける');
  const e = [...R].find(q => q.hp > 0 && q.w);
  s.pen = 0;
  const pen = s.pen;
  if (e) {
    e.hp = 1;
    const b = e.w.m;
    w.shots.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 1, dmg: 99, solidFrom: Infinity, box: null });
    run(w, 2);
  }
  say(R.size >= 3 && phs.has('無重力:fly') && phs.has('重力:walk') && [...acc].every(v => [-1, 0, 1].includes(v)) && vmax <= 5.5 && walk.size > 0 && [...walk].every(v => [0, 5, 10].includes(v)) && s.pen - pen === 1000,
    '任務 6 の R32：' + R.size + ' 機、重力が入った拍 ' + gOn + '、段 ' + [...phs].join('・') + '、飛ぶ加速 ' + [...acc].sort().join('・') + '/16・速さの最大 ' + vmax.toFixed(2) + ' px／f、歩きの速さ ' + [...walk].sort((a, b) => a - b).join('・') + '/16、倒した時の罰点 ＋' + (s.pen - pen)); }
// 3c. R25 の発進と重力復帰。
const {px, vpf} = S.gameUnits('l2');
// 発進の指示は画面中心が配置表の鍵を通った時。発進口の空きは実際の機体で判定する。
for (const [n, keys, x, y] of [[5, [3925, 3941, 3957], 3734, 1296], [6, [544, 869, 885], 662, 1296]]) {
  const w = play('l2:' + n, { enter: false }), s = w.st, [ox, oy] = s.d.l2.o;
  w.ghost = 1;
  const rows = Object.values(s.zn.byG).flat().filter(t => t.o[7] === 'r25');
  const orders = [], starts = [];
  let correct = s.allies.length === 0 && rows.length === 3, prev = -Infinity;
  for (let i = 1; i <= 180; i++) {
    frame(w, { mx: 1, aimX: w.m.x + 10, aimY: w.m.y });
    w.m.hp = w.m.hpMax;
    const center = s.zn.gx + ox - 1024;
    for (let j = 0; j < rows.length; j++) {
      if (!rows[j].used || orders[j]) continue;
      correct &&= prev < keys[j] && center >= keys[j];
      orders[j] = i;
    }
    for (const a of s.allies.slice(starts.length)) {
      const [bx, by] = rows[starts.length].o;
      correct &&= orders[starts.length] <= i && bx + ox - 1024 === x && by + oy - 1024 === y;
      correct &&= Math.abs(s.mx(a.x) - bx - 1.7) < 1e-6 && Math.abs(s.my(a.y) - by) < 1e-6;
      const clear = (bx, by) => Math.abs(a.x - bx) >= 16 * px || Math.abs(a.y - by) >= 38 * px;
      correct &&= clear(w.m.x, S.origY(w.m)) && s.allies.every(b => a === b || clear(b.x, b.y));
      starts.push(i);
    }
    prev = center;
  }
  say(correct && starts.length === 3 && orders.length === 3 && !s.departures.length,
    '任務 ' + n + ' の発進口 (' + x + ', ' + y + ') の 1.7 px 前、指示 ' + orders + ' f、重なりを避けて発進 ' + starts + ' f');
}
{ const w = play('l2:6'), s = w.st, m = w.m; w.ghost = 1; let air = 0, gnd = 0, all = 0, pv = null; const ph = new Set(), da = new Set();
  const bodies = new Map();
  let lag = 0, transition = 0, matched = 0, buried = 0, drift = 0, dv = 0, continuous = true;
  for (let i = 0; i < 5000; i++) {
    for (let k = 0; k < 4; k++) S.step(w, { mx: (i % 900) < 700 ? 1 : 0, aimX: m.x + 10, aimY: m.y }, 1 / 240);
    // 重力を切り替える面の更新と、その前後で力を積分する物理の更新を分けて測る。
    const before = [];
    if (transition < 2) for (const unit of s.allies) {
      const b = unit.w?.m;
      if (!b) continue;
      if (!bodies.has(unit)) bodies.set(unit, b);
      if (bodies.get(unit) !== b) continuous = false;
      if (!s.gOn && (S.solidAt(b.x, b.y) || [1, 39].some(h => S.solidAt(unit.x, unit.y + h * px)))) buried++;
      before.push({unit, x: b.x, y: b.y, vx: b.vx, vy: b.vy});
    }
    VS.cam(w); VS.step(w, 1 / 60); m.hp = m.hpMax; fell(w, 'r16');
    if (s.gOn && transition < 2) {
      for (const old of before) {
        const b = old.unit.w.m;
        lag = Math.max(lag, Math.abs(m.x - b.x) / px);
        continuous &&= bodies.get(old.unit) === b;
        drift = Math.max(drift, Math.hypot(b.x - old.x, b.y - old.y) / px);
        dv = Math.max(dv, Math.hypot(b.vx - old.vx, b.vy - old.vy) / vpf);
        matched++;
      }
      transition++;
    }
    const a = s.allies[0]; if (!a) continue; if (!s.gOn) { if (a.hum) air++; continue; } all++; const q = a.plan; if (!q) continue; gnd++; ph.add(q.ph);
    if (q.ph === 'dash' && !q.pull && pv != null && Math.abs(q.vx) > Math.abs(pv) && Math.abs(q.vx) < 128 / 16) da.add(Math.round(Math.abs(q.vx - pv) * 16)); pv = q.ph === 'dash' && !q.pull ? q.vx : null; }
  say(continuous && matched === 6 && lag < 640 && buried === 0 && drift === 0 && dv === 0,
    '任務 6 の同じ 3 機で重力復帰前後を比較。自機との横距離は最大 ' + lag.toFixed(1) + ' px、地形内の頭・胴・足元 ' + buried + ' 回、面の処理による移動は最大 ' + drift.toFixed(3) + ' px、速度変化 ' + dv.toFixed(3) + ' px/f');
  say(s.allies.length === 3 && air === 0 && all > 0 && gnd >= all - 1 && ph.has('walk') && [...da].every(v => v === 4), '任務 6 の味方の機体：無重力の所で足の形 ' + air + ' 拍、重力のある所で足の形 ' + gnd + '／' + all + ' 拍、段 ' + [...ph].join('・') + '、滑りの 1 f の速め ' + ([...da].join('・') || 'なし') + '/16（原作 4/16）'); }
// 3b. R32 の銃：始めの画面の真ん中に 1 機だけ出し、動かない的を置くと 20 拍ごとに 1 発（記録 $060392F4）。画面の外の味方は的を選ばないので、画面の中に出す（試作 366）
{ const w = play('l2:6'), s = w.st; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 2); for (const q of s.mine) { q.hp = 0; q.gone = 1; } const o = s.d.l2.sp.find(q => q[7] === 'r32').slice(), L = [];
  o[0] = s.camL + s.vw / 2; o[1] = s.camT + s.vh / 2; const e = VS.kit.l2t.L2MK(s, w, o);
  s.act.push({ h: 'gen3b', x: e.x + 40 * S.gameUnits('l2').px, y: e.y, hp: 1e9, hp0: 1e9, age: 0, k7: 100, still: 1 });
  run(w, 200, i => { for (const q of w.shots) if (q.own && q.rec === '060392F4' && !q.seen) { q.seen = 1; L.push(i); } });
  const d = L.slice(1).map((f, j) => f - L[j]);
  say(d.length >= 5 && d.every(v => v === 20), 'R32 の銃（的が居続ける）：弾の間 ' + d.join('・') + ' f（原作 20 拍ごと）'); }
// 任務 5・6 の味方は、画面の中心が世界の横 10944 px（中心 0x2EC00）以上なら、的のない時に左を向く（$060A63C6／$060A9712。検証 270。〔試作 319〕）。足の形 R32 の leftAt も同じ世界の横（前は 11968 を地図の px と比べ、任務 6 で 1424 px 遅かった）
{ const face = wx => { const w = launchTeam(6), s = w.st, m = w.m; w.ghost = 1; VS.kit.l2t.l2free(s, 1); const dx = s.X(wx - s.d.l2.o[0] + 1024) - m.x; m.x += dx; for (const f of m.feet || []) f.x += dx; VS.cam(w, Infinity);
    run(w, 120); for (const e of s.act) e.hp = 0; s.act.length = 0; run(w, 60); return { mid: Math.round(s.camL + s.vw / 2) + s.d.l2.o[0] - 1024, f: s.allies.map(a => a.face) }; };
  const a = face(10800), b = face(11100), H = VS.kit.l2t.HUM.r32;
  say(a.f.length === 3 && b.f.length === 3 && a.mid < 10944 && b.mid >= 10944 && a.f.every(v => v === 1) && b.f.every(v => v === -1) && H.leftAt === 10944, '任務 6 の味方（飛ぶ形・的なし）の向き：中心 ' + a.mid + ' px で ' + a.f.join('・') + '、' + b.mid + ' px で ' + b.f.join('・') + '、R32 の leftAt ' + H.leftAt + '（原作：10944 px 以上で左。検証 270）'); }
// 味方の銃：的がいない間は前（0）へ 1 f に 24 ずつ戻る（検証 429.2。プ＋実。試作 468）
{ let arm = true; const w = launchTeam(5), s = w.st; w.ghost = 1; run(w, 60, null); const a = s.allies.filter(e => e.hp > 0), q = []; for (const e of a) { e.gun = -200; e.tg = null; }
  run(w, 10, i => { for (const e of s.act) if (!a.includes(e)) e.hp = 0; if (i < 3) q.push(a[0].gun); arm = arm && a.every(e => e.arm === e.gun); }); say(a.length === 3 && q.join() === '-176,-152,-128' && arm /* 絵の腕も同じ角（試作 531） */ && a.every(e => Math.round(e.gun) === 0), '味方の銃は的がいない間に前へ戻る：−200 から ' + q.join('・') + '、10 f 後 ' + a.map(e => e.gun).join('・') + '（原作 1 f に 24）'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
