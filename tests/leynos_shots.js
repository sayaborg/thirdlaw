// レイノスの敵の弾と失敗の文（検証 146・147・160。試作 292）
//   node tests/leynos_shots.js
const S = require('../src/sim.js'), LS = require('../src/leynos.js'), L1 = require('../src/leynos1.js'); const dt = 1 / 240;
const { play } = require('./world.js'); const PX = LS.PX;
const frame = (w, mod) => { const f = w.st.f; while (w.st.f === f) { S.step(w, { mx: 0, aimX: w.m.x + 30, aimY: w.m.y }, dt); mod.step(w, dt); } };
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + t); };
// 1. 1 面：基地の残りが負になった時に失敗。わけは文 $1E136（検証 146）
{ const w = play('l:1'), s = w.st; w.ghost = true; for (let f = 0; f < 20000 && !(s.ship && s.ship.ph === 2); f++) { if (s.ship) s.ship.x -= 4 * PX; frame(w, L1); }
  const at = s.base; s.base = 0; const msgs = new Set(); for (let f = 0; f < 64 && !s.lost; f++) { frame(w, L1); if (s.msg) msgs.add(s.msg); }
  say(s.lost === '（通信）基地の守りがもたない' && ![...msgs].some(m => /破壊/.test(m)), '1 面の基地：艦が着いた時の残り ' + at + '、残りが負で失敗のわけ「' + s.lost + '」'); }
// 2. 6c の番人の弾：足もとから 59 px 上（検証 147）
{ const w = play('l:6c'), s = w.st, e = s.mech; w.ghost = true; for (let f = 0; f < 60; f++) frame(w, LS); e.awake = 1; const seen = new Set(w.shots); let h = null;
  for (let f = 0; f < 200 && h === null; f++) { frame(w, LS); for (const q of w.shots) if (!seen.has(q)) { seen.add(q); if (q.dmg === LS.MECH.dmg) h = (q.y - q.vy * dt * 0 - e.y) / PX; } }
  say(h !== null && Math.abs(h - 59) < 4, '6c の番人の弾：足もとから ' + (h === null ? '-' : h.toFixed(1)) + ' px 上（原作 59）'); }
// 3. 8a の前へ撃つ機体 L35：4 発、上下に対称、威力はいつも 1（面の値は 2）。ふつうの弾は面の値（検証 160）
{ const w = play('l:8a'), s = w.st, m = w.m; w.ghost = true; frame(w, LS); const n0 = w.enemies.length; const r = LS.zgTwo(w, s), e = r && r.gun === 'two' ? r : w.enemies.find(q => q.gun === 'two'); w.enemies = w.enemies.filter(q => q === e || q.ally); w.shots = [];
  const seen = new Set(w.shots); let got = [];
  for (let f = 0; f < 400 && !got.length; f++) { e.x = m.x + 60 * PX; e.y = m.y; e.vx = -0.1; frame(w, LS); const nw = w.shots.filter(q => !seen.has(q) && !q.own); nw.forEach(q => seen.add(q)); if (nw.length >= 2) got = nw; }
  // 出てくる砲 L55 の弾の威力も、面の値によらず 1（$A7D4。居るのは 6c）
  const w3 = play('l:6c'), pe = w3.enemies.find(q => q.kind === 'pop'), pop = []; if (pe) { const s3 = w3.st; w3.ghost = true; s3.nd = 2; pe.ph = 3; pe.c = 100; w3.shots = []; s3.camL = s3.mx(pe.x) - 100; s3.camT = s3.my(pe.y) - 100; for (let i = 0; i < 9; i++) { s3.f = i; pe.move(w3, s3, pe); } w3.shots.forEach(q => pop.push(q.dmg)); }
  const dy = got.map(q => Math.round((q.y - got[0].y) / PX)).sort((a, b) => a - b), vy = got.map(q => Math.round(q.vy / S.gameUnits('l').vpf)).sort();
  say(got.length === 4 && got.every(q => q.dmg === 1) && LS.edmg(s) === 2 && pop.length > 0 && pop.every(d => d === 1) && dy.join() === '-18,-16,-2,0', '8a の L35：' + got.length + ' 発、縦の差 ' + dy.join('・') + '、縦の速さ ' + vy.join('・') + '、威力 ' + got.map(q => q.dmg).join('・') + '（ふつうの弾 ' + LS.edmg(s) + '、出てくる砲 ' + pop.join('・') + '）'); }
// 4. BURST の段は全体の時計に合わせて変わる（検証 186）：0→1 は時計の 16 の桁が 0 の拍、1 は時計 & 3 が 0 の拍を 12 回、2→1 も 16 の桁が 0 の拍
{ const w = play('l:1'); w.ghost = true; w.enemies = []; w.shots = []; const q = { path: 'bu', per: 4, bmode: 0, bf: 1, x: w.m.x, y: w.m.y + 60 * PX, vx: 6 * 60 * S.LY_PX, vy: 0, life: 600 / 60, hitE: 0 };
  w.shots.push(q); const log = [[0, 0]]; let last = 0;
  for (let i = 0; i < 4 * 200 && w.shots.includes(q); i++) { S.step(w, { mx: 0 }, dt); const c = S.clockOf(w); if (q.bmode !== last) { log.push([q.bmode, c]); last = q.bmode; } }
  const ok01 = log.length >= 3 && log[1][0] === 1 && !(log[1][1] & S.BURST.mark), ok12 = log[2] && log[2][0] === 2 && !(log[2][1] & 3) && log[2][1] - log[1][1] >= 4 * (S.BURST.down - 1), ok21 = !log[3] || (log[3][0] === 1 && !(log[3][1] & S.BURST.mark));
  say(ok01 && ok12 && ok21, 'BURST の段：' + log.map(r => r[0] + '@' + r[1]).join(' → ')); }
// 5. 8c の 2 回目の一騎打ち：倒した時に文 $1ED18、171 f 後に文 $1ED56（検証 189）
{ const w = play('l:8c'), s = w.st; w.ghost = true; s.rival = { hp: 0 }; const seen = []; let f0 = null, gap = null;
  for (let f = 0; f < 300 && gap === null; f++) { frame(w, LS); const m = s.msg || ''; if (seen[seen.length - 1] !== m && /相手/.test(m)) { seen.push(m); if (/倒した/.test(m)) f0 = f; if (/消えた/.test(m)) gap = f - f0; } }
  say(seen.length === 2 && gap === 171, '8c の 2 回目の相手を倒した後の文：' + seen.join('・') + '（間 ' + gap + ' f、原作 171）'); }
process.exit(bad ? 1 : 0);
