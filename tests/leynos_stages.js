// レイノスの面の進行（src/leynos.js の SC）：時刻表・位置の表・くじ・面ごとの物・成功と失敗が、書いたとおりに起きるか
// 自機の歩きは暫定値なので（ユーザーの決定：3 作品そろってから合わせる）、ここでは自機を「運んで」確かめる（move）。歩いて通れるかは見ない
const S = require('../src/sim.js'); const LS = require('../src/leynos.js'); const dt = 1 / 240;
const { play, cross } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function move(w, s, x, y) { const m = w.m, tx = s.X(x), g = S.groundAt(tx, s.Y(y === undefined ? 0 : y)), dx = tx - m.x, dy = (g + (m.y - Math.min(m.feet[0].y, m.feet[1].y))) - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } }
const run = require('./cases.js')(function (sc, name, plan, T, want = '成功') {   // want：終わり方（成功か失敗。違えば NG。試作 383 で足した：前は書き出すだけで、5 面目が終わらなくなっても通っていた）
    // 場合ごとに --case で選べる（tests/cases.js）
  let w = play('l:' + sc, { enter: false }), m = w.m, s = w.st; w.ghost = true; const seen = new Set(), cnt = {}, log = []; let end = null, st = {};
  for (let t = 0; t < T && !end; t += dt) { const v = cross(w); if (v !== w) { w = v; m = w.m; s = w.st; w.ghost = true; log.push('→ 場面 ' + s.name); st.k = -1; st.x = 0; } const i = plan(t, w, s, st, log) || {}; S.step(w, Object.assign({ mx: 0, aimX: m.x + 30, aimY: m.y }, i), dt); LS.step(w, dt); m.hp = m.hpMax;
    for (const e of w.enemies) if (!seen.has(e)) { seen.add(e); cnt[e.type] = (cnt[e.type] || 0) + 1; }
    if (s.msg && s.msg !== st.msg) { st.msg = s.msg; log.push(s.f + ' ' + s.msg); }
    if (s.clear) end = '成功（' + s.f + ' フレーム）'; else if (s.lost) end = '失敗（' + s.f + ' フレーム）'; }
  console.log(sc + '　' + name + '：' + (end || '終わらず') + (end && end.startsWith(want) ? '' : '　NG（' + want + 'のはず）') + '\n  出た物 ' + JSON.stringify(cnt) + '\n  ' + log.join('／')); if (!(end && end.startsWith(want))) process.exitCode = 1; });
// 画面を右へ送る：2 秒ごとに 60 px ずつ運ぶ（歩きの最高速 1 px／フレームの半分ほど）
const carry = (to) => (t, w, s, st) => { const k = Math.floor(t / 2); if (k !== st.k) { st.k = k; const x = Math.min(to, 160 + k * 60); if (x !== st.x) { st.x = x; move(w, s, x); } } };
run('2', '右へ進まない（時刻表だけ）', () => ({}), 345, '失敗');
run('2', '着陸地点まで運び、扉の左で跳ぶ', (t, w, s, st) => { const ld = s.land; if (!ld || ld.ph < 2 || ld.door !== 2) return carry(4780)(t, w, s, st);
  if (!st.at) { st.at = 1; move(w, s, 4904 - 93); return {}; } return { jump: true, jumpPressed: st.at++ === 1 }; }, 400);
run('5', '味方の所へ運び、そのまま待つ', (t, w, s, st) => { if (t > 2 && !st.at) { st.at = 1; move(w, s, 790, s.camT); } }, 215);   // 強い機体が出てから 3584 f 持ちこたえて終わるまで（試作 362）
// 無重力の場面は、自機をそのまま右へ運ぶ（fly）。敵は「弱らせる」（kill：決まった種類の耐久力を 0 にする）
const fly = (w, s, x, y) => { const m = w.m, dx = s.X(x) - m.x, dy = (y === undefined ? 0 : s.Y(y) - m.y); m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } };
const kill = (w, f) => { for (const e of w.enemies) if (e.hp > 0 && !e.hard && !S.isThru(e) && f(e)) e.hp = 0; };
run('8a', '右へ運ぶ → 8b で相手を倒す → 8c で障壁と最後の相手を倒す', (t, w, s, st) => { const k = Math.floor(t * 2); if (k === st.k) return; st.k = k;
  if (s.name === '8c') { kill(w, e => e.type === 'lyrival' || (t > st.t8 + 6 && e.kind === 'barrier') || (t > st.t8 + 8 && e.kind === 'final')); if (!st.t8) { st.t8 = t; fly(w, s, 1100, 1400); } if (t > st.t8 + 4 && !st.t9) { st.t9 = 1; fly(w, s, 2380, 1379); } return; }
  if (s.rival && t > (st.tr = st.tr || t) + 10) kill(w, e => e.type === 'lyrival'); if (!s.rival) fly(w, s, Math.min(s.W - 200, s.mx(w.m.x) + 60)); }, 400);
run('7a', '右へ運ぶ（居住区の中は床の上）→ 7b で艦を倒す', (t, w, s, st) => { const k = Math.floor(t * 2); if (k === st.k) return; st.k = k;
  if (s.name === '7b') { if (t > (st.t7 = st.t7 || t) + 8) kill(w, e => e.type === 'lyboss'); return; }
  const x = st.x7 = Math.min(s.W - 100, Math.max(st.x7 || 0, s.mx(w.m.x)) + 60); if (s.zeroG) fly(w, s, x);   /* 着く所は、いつも前より右：くぼみの壁に触れて押し戻されても、次はその先へ置く */
  else move(w, s, x, s.camT + 100); }, 400);
run('6a', '陸上の艦を倒す → 6b を入口まで運ぶ → 6c で大きい機体の所へ運んで倒す', (t, w, s, st) => { const k = Math.floor(t * 2); if (k === st.k) return; st.k = k;
  if (s.name === '6a') { if (t <= 30) move(w, s, Math.min(2900, 160 + k * 60), s.camT + 100); else if (!s.boss.dead) kill(w, e => e.type === 'lyboss'); else if (s.patches.length === 16) move(w, s, s.mx(w.m.x) + 60, s.camT + 100); return; }   // 番人のうしろの壁が開き切ってから、右へ（検証 406.1）
  if (s.name === '6b') { st.b = (st.b || 0) + 1; if (s.open) { if (!st.in6) { st.in6 = 1; move(w, s, 4176, 380); } return; } if (st.b > 20) return; const pl = [[177, 1380], [1560, 1300], [2440, 700], [3416, 480], [4195, 440]][Math.min(4, st.b >> 2)]; move(w, s, pl[0], pl[1] - 60); return; }   // 入口の右で、味方が入口を開けるのを待ってから、穴へ
  st.c = (st.c || 0) + 1; if (st.c === 4) move(w, s, 2050, 1100); if (st.c > 30) kill(w, e => e.type === 'lymech'); }, 200);
run('4a', '落ちる → 4b を入口まで運ぶ → 4c の底で番人を倒す', (t, w, s, st) => { const k = Math.floor(t * 2); if (k === st.k) return; st.k = k;
  if (s.name === '4b') { st.b = (st.b || 0) + 1; if (st.b === 8) move(w, s, 2000, 600); if (st.b === 16) move(w, s, 2440, 600); if (s.open && !st.in4) { st.in4 = 1; move(w, s, 2419, 600); } return; }   // 入口が開く（案内役の味方が爆破する）のを右で待ってから、開いた所へ
  if (s.name === '4c') { st.c = (st.c || 0) + 1; if (st.c === 4) fly(w, s, 256, 3560); if (st.c > 24) kill(w, e => e.type === 'lyboss'); } }, 200);
const back3 = (w, s, dx, dy) => fly(w, s, s.d.start[0] + 45 + dx, s.d.start[1] - 1 + dy - (w.m.y - S.origY(w.m)) / S.gameUnits('l').px);   // 始めの位置は原作の点（origY）
const hold3 = s => { for (const q of s.ships) if (q.hp > 0) q.hp = q.hp0; };   // 扉へ戻る決まりだけを見るので、艦の耐久力は満ちたままにする（〔訂正 試作 349〕自機が戦わない台本なので、艦が残るかは敵の弾の当たり方しだいだった）
run('3', '艦から離れて待ち（横 1200）、扉が開いたら艦の右の扉へ戻る', (t, w, s, st) => { hold3(s); if (!st.o) { st.o = 1; fly(w, s, 1200, 300); } if (s.f >= 14100 && !st.a) { st.a = 1; back3(w, s, 0, 0); } }, 320);   // 扉は、出てきた所（艦の中心の右 48 px）より 45 px 右
run('3', '艦から離れたまま戻らない', (t, w, s, st) => { if (!st.o) { st.o = 1; fly(w, s, 1200, 300); } }, 320, '失敗');
run('3', '艦のそばで何もしない', () => ({}), 320, '失敗');
run('3', '艦から離れて待ち、扉が開いたらシャトル 2（出てきた艦とは別の艦）に戻る', (t, w, s, st) => { hold3(s); if (!st.o) { st.o = 1; fly(w, s, 1200, 300); } if (s.f >= 14100 && !st.a) { st.a = 1; const h = s.ships[2], q = s.ships[1]; back3(w, s, s.mx(q.x) - s.mx(h.x), s.my(q.y) - s.my(h.y)); } }, 320);   // 出てきた艦（シャトル 3）の扉と同じ所を、シャトル 2 に当てはめる
