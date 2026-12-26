// 敵の攻撃が、だれに当たるか（検証 414。試作 452）：味方 → 盾 → 自機の誘導弾 → 自機 の順に、最初の 1 つ（sim.js の struck）
const S = require('../src/sim.js'), { play, frame, put, GM } = require('./world.js'), VS = require('../src/vscene.js'), T = VS.kit.l2t, PX = S.L2_PX;
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
const mk = sh => { const w = play('l2:1', { enter: false }), m = w.m, s = w.st, I = () => ({ shield: sh, aimX: m.x + m.facing * 14, aimY: m.y }); s.todo.forEach(t => { t.done = 1; }); for (let i = 0; i < 120; i++) { s.act = []; w.enemies.length = 0; w.shots.length = 0; frame(w, I()); } return { w, m, s, I }; };
// 敵の誘導弾（当たり 528・爆発 42）を、前から高さ 25 px に水平に飛ばす
const msl = (w, x, y) => { const e = { type: 'l2fly', ext: 1, h: 'msl', par: 0, hp: 1, hp0: 1, hb: S.pxBoxes([4 * PX, 4 * PX], 1), x, y, vx: 0, vy: 0, ly: 1, age: 0, pts: 0, glw: 0, k7: 100, turn: 9, face: 1, pw: [528, 42, 's8', '2e'], ph: 'free' }; w.st.act.push(e); w.enemies.push(e); return e; };
const fly = (sh, down) => { const { w, m, s, I } = mk(sh); if (down) m.wv.sh.hp = 0; const y = Math.min(...m.feet.map(t => t.y)) + 25 * PX, q = msl(w, m.x + m.facing * 60 * PX, y), h = m.hp, p = m.wv.sh.hp; q.vx = -m.facing * 3;
  for (let f = 0; f < 60; f++) { if (q.ph !== 'blast') { q.y = y; q.vy = 0; } frame(w, I()); } return [Math.round((h - m.hp) / S.kitJ(m)), Math.round(p - m.wv.sh.hp)]; };
{ const a = fly(true), b = fly(false), c = fly(true, true);
  say(a[0] === 0 && a[1] === 42, '構えた盾に敵の誘導弾：機体 −' + a[0] + '、盾 −' + a[1] + '（原作 0・42）'); say(b[0] === 64 && b[1] === 0, '構えない時：機体 −' + b[0] + '、盾 −' + b[1] + '（静止時の直撃 42 ＋ 爆発 1 × 22 f）'); say(c[0] === 64, '盾が尽きたあと：機体 −' + c[0]); }
{ const { w, m } = mk(false); m.wv = S.l2Arms(['MSL.45-A']); frame(w, { fire: true, aimX: m.x + 30, aimY: m.y + 30 }); const b = w.shots.find(q => q.own), h = m.hp, e = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, life: 1, big: 0, own: 0, dmg: 10, solidFrom: Infinity }; w.shots.push(e); frame(w, {}); frame(w, {});
  say(!w.shots.includes(b) && !w.shots.includes(e) && m.hp === h && !w.blasts.length, '自機の誘導弾は敵の弾で撃ち落とされ、敵の弾も消える（傷のある爆発は残らない）'); }
{ const { w, m } = mk(false), mark = { type: 'l2mine', hb: S.pxBoxes([8 * PX, 8 * PX], 1), x: m.x, y: m.y, hp: 1e4, hp0: 1e4, ly: 1, ext: 1, ally: 1, ar: 4 }; let fell = 0; mark.onFell = () => fell++; w.enemies.push(mark);
  const h = m.hp, r = S.struck(w, [[m.x, m.y]], { pw: [528], pt: 0 }); say(r === mark && m.hp === h && 1e4 - mark.hp === 35, '味方と重なると、味方だけが受ける：−' + (1e4 - mark.hp) + '（原作 35）');
  mark.hp = 10; S.struck(w, [[m.x, m.y]], { pw: [528], pt: 0 }); say(fell === 1, '味方が倒れた時の後始末 ' + fell + ' 回'); say(S.struck(w, [[m.x, m.y]], { pw: [528], pt: 0 }) === m, '倒れた味方のあとは自機に当たる'); mark.hp = 1e4; mark.thru = 1; say(S.struck(w, [[m.x, m.y]], { pw: [1], pt: 0 }) === m, '弾に当たらない味方（thru）は通りぬける'); }
{ // レイノス：盾も撃ち落とせる誘導弾も無い作品では、味方と自機だけ
  const w = play('l:3'), s = w.st, e = s.ships[0], h = e.hp; frame(w, {}); const r = S.struck(w, [[e.x, e.y]], { dmg: 1 }); say(r === e && h - e.hp === 1, 'レイノスの味方の艦に威力 1：耐久 −' + (h - e.hp));
  for (let n = 0; n < 5; n++) { e.hp = 0.5; S.struck(w, [[e.x, e.y]], { dmg: 1 }); frame(w, {}); } say(!e.dead && e.hp > 0, '艦の段は 5 回まで戻る'); e.hp = 0.5; S.struck(w, [[e.x, e.y]], { dmg: 1 }); frame(w, {}); say(!!e.dead, '6 回目で落ちる'); }
{ // ヴァルケンの敵の弾の広さ（検証 546。プ＋実）：ステージ2 の射出機の弾 ±12 px と、場面 11 の落とす物 ±8 px は四角で、ほかは点で当たる。当たる幅は、点の弾より四角の分だけ広い
  const P = S.PXM, wide = r => { let n = 0; for (let d = -50; d <= 50; d++) { const w = play('t:flat'), m = w.m; S.setGame(w, 'v'); m.hp = m.hpMax; const h = m.hp; S.foeShot(w, m.x + d * P, m.y, 0, 0, 1, { solidFrom: Infinity, thick: r * P }); frame(w, {}); if (m.hp < h) n++; } return n; }, a = [0, 8, 12].map(wide);
  say(Math.abs(a[1] - a[0] - 16) <= 1 && Math.abs(a[2] - a[0] - 24) <= 1 && a[0] > 10, '敵の弾が自機に当たる横の幅：点 ' + a[0] + '、±8 px の四角 ' + a[1] + '、±12 px の四角 ' + a[2] + '（原作 20・36・44）'); }
{ // 盾は、離してから下ろしきるまで（一式の欄 shield.down）構えたままで、撃てない（検証 550.2。プ＋実）。短く押しても同じ
  const PER = Math.round(1 / 60 / GM.DT), lag = (st, len) => { const w = play(st, { enter: false }), m = w.m; w.ghost = 1; w.st.todo && w.st.todo.forEach(t => { t.done = 1; }); let off = -1, shot = -1;
    for (let f = -30; f < 20; f++) for (let k = 0; k < PER; k++) { GM.tick(w, { shield: f >= -len && f < 0, fire: f >= -1, aimX: m.x + 50, aimY: m.y }); if (f < 0) { if (f >= -len && !m.shield) off = -9; continue; } if (off === -1 && !m.shield) off = f; if (shot === -1 && w.shots.some(q => q.own)) shot = f; }
    return off + '・' + shot; }, got = [['v:1', 1], ['v:1', 20], ['l2:1', 1], ['l2:1', 20]].map(q => lag(...q));
  say(got.join() === '4・4,4・4,6・6,6・6', '盾を離してから、守りが切れる f・弾が出る f：ヴァルケン ' + got[0] + '、' + got[1] + '、レイノス2 ' + got[2] + '、' + got[3]); }
process.exit(bad ? 1 : 0);
