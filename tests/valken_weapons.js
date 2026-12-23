// ヴァルケンの武器（検証 316.1・319・320。試作 354）を、遊びと同じ道（面 t:flat の世界）で確かめる。node tests/valken_weapons.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.PXM, VPF = PX * 60; let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) { bad++; process.exitCode = 1; } };
const mk = (k, lv) => { const w = play('t:flat'), m = w.m; w.ghost = 1; w.enemies.length = 0; m.wv = S.valkenArms(); m.wv.cur = k; m.wv.lv[k] = lv; S.setGame(w, 'v'); for (let f = 0; f < 60; f++) frame(w, { mx: 0, aimX: m.x + 50, aimY: m.y }); return { w, m, a: m.wv }; };
const put = (w, x, y, hw = 16, hh = 40, hp = 1e6) => { const e = { type: 'fly', ext: 1, hp, hp0: hp, hb: S.pxBoxes([hw * PX, hh * PX], 1), x, y, ly: 1 }; w.enemies.push(e); return e; };
const go = (w, inp) => { const m = w.m, fr = S.frame(m); frame(w, Object.assign({ mx: 0, aimX: m.x + 50, aimY: fr.sho[1] }, inp)); };
{ // LASER L1：押した拍から光る。160 f 光って 36 f 消える。2 機とも減る。横 32 px の敵は光っている 160 f で 20 回分
  const { w, m } = mk(1, 1), a = put(w, m.x + 60 * PX, m.y), b = put(w, m.x + 100 * PX, m.y), on = []; for (let f = 0; f < 400; f++) { go(w, { fire: true }); on.push(m.beam ? 1 : 0); }
  const i = on.indexOf(0), j = on.indexOf(1, i), k = on.indexOf(0, j), n = 1e6 - a.hp; w.enemies.length = 0; const c = mk(1, 1), d = put(c.w, c.m.x + 60 * PX, c.m.y); for (let f = 0; f < 170; f++) go(c.w, { fire: true }); const q = Math.round((1e6 - d.hp) / 42);
  say(on[0] && Math.abs(i - 160) <= 4 && j - i === 36 && Math.abs(k - j - 160) <= 4 && a.hp === b.hp && n > 0 && Math.abs(q - 20) <= 2, 'LASER L1：光る ' + i + ' f・消える ' + (j - i) + ' f・光る ' + (k - j) + ' f（原作 160・36・160）、並んだ 2 機の傷 ' + n + '・' + (1e6 - b.hp) + '、1 回の光で ' + q + ' 回分（原作 20）'); }
{ // VULCAN：弾倉 1 つで 19 発（検証 419.1）、次の弾までの間は L1 48・L2 36・L3 21 f
  const got = [1, 2, 3].map(L => { const { w } = mk(0, L), at = []; const seen = new Set(); for (let f = 0; f < 300; f++) { go(w, { fire: true }); for (const b of w.shots) if (b.own && !seen.has(b)) { seen.add(b); at.push(f); } } const g = at.map((v, i) => i ? v - at[i - 1] : 0), i = g.findIndex(v => v > 12); return i + '・' + g[i]; });
  const ok = got.every((q, i) => { const [n, d] = q.split('・').map(Number); return n === 19 && Math.abs(d - [48, 36, 21][i]) <= 1; }); say(ok, 'VULCAN：弾倉の弾と次までの間 L1〜L3 ' + got.join('、') + '（原作 19・48、19・36、19・21）'); }
{ // PUNCH：押す間（f）ごとの、続けて殴った時の威力（検証 320.1 の表）
  const T = [24, 30, 36, 44, 52, 60, 90], want = ['12・18・40・80・80・80・80', '12・18・40・100・180・240・240', '12・18・40・100・180・320・400'];
  for (const L of [1, 2, 3]) { const got = T.map(n => { const { w } = mk(3, L); let q = 0; for (let f = 0; f < n * 3 + 2; f++) { const s0 = new Set(w.shots); go(w, { fire: f % n === 0 }); const s = w.shots.find(b => b.punch && !s0.has(b)); if (s) q = s.wd; } return q; }).join('・'); say(got === want[L - 1], 'PUNCH L' + L + '：' + T.join('・') + ' f おきの威力 ' + got + '（原作 ' + want[L - 1] + '）'); }
  const R = [1, 2, 3].map(L => { let r = 0; for (let d = 20; d < 120; d += 2) { const { w, m } = mk(3, L), e = put(w, S.frame(m).sho[0] + d * PX, m.y, 1); for (let f = 0; f < 12; f++) go(w, { fire: f === 0 }); if (e.hp < 1e6) r = d; } return r; }); say(R.every((v, i) => Math.abs(v - [40, 60, 70][i]) <= 4), 'PUNCH の届く所 ' + R.join('・') + ' px（原作 約 40・60・70）'); }
{ // MISSILE：L1 はまっすぐ、毎 f 0.111 px／f² で速くなる。L2 は後ろの的へ一度止まってから戻る。L3 は当たった所に 2×31 の傷の雲
  const v = (() => { const { w } = mk(2, 1); go(w, { fire: true }); const s = w.shots[0], v0 = s.vx; for (let f = 0; f < 30; f++) go(w, {}); return (s.vx - v0) / VPF / 30; })();
  const { w, m } = mk(2, 2); w.m.wv.ms2 = -1; const e = put(w, m.x - 120 * PX, S.frame(m).muz[1]); go(w, { fire: true }); const s = w.shots[0], v1 = s.vx / VPF; let lo = 1, hit = 0; for (let f = 0; f < 170 && !hit; f++) { go(w, {}); lo = Math.min(lo, s.vx / VPF); if (e.hp < 1e6) hit = f; }
  const c = mk(2, 3), t = put(c.w, c.m.x + 90 * PX, c.m.y), u = put(c.w, c.m.x + 90 * PX, c.m.y + 50 * PX, 6, 6); u.inv = 1; go(c.w, { fire: true }); c.m.wv.ms2 = -1; for (let f = 0; f < 140; f++) { go(c.w, {}); if (t.hp < 1e6) u.inv = 0; }
  say(Math.abs(v - 0.111) < 0.002 && v1 > 2.5 && lo < -1 && hit && 1e6 - t.hp === 202 && u.hp < 1e6, 'MISSILE：L1 の加速 ' + v.toFixed(3) + ' px／f²（原作 0.111）、L2 は後ろの的へ（始め ' + v1.toFixed(1) + ' → いちばん後ろ向き ' + lo.toFixed(1) + ' px／f）' + hit + ' f で当たる、L3 の 1 発の傷 ' + (1e6 - t.hp) + '（原作 202）、雲だけに入った敵 ' + (1e6 - u.hp)); }
{ // 的は発ごとの順ぐり
  const { w, m } = mk(2, 2), es = [0, 1, 2].map(k => put(w, m.x + 200 * PX, m.y + (k * 60 + 40) * PX)); const got = new Set(); for (let f = 0; f < 60; f++) { go(w, { fire: true }); for (const s of w.shots) if (s.tgt) got.add(s.k + ':' + es.indexOf(s.tgt)); } const g = [...got].sort().slice(0, 4).join(' '); say(g === '0:0 1:1 2:2 3:0', 'MISSILE L2 の的（発：敵）' + g); }
{ // 跳ねる回数：VULCAN・NAPALM は L1 0・L2 2・L3 3。上と下に床、斜め下へ撃つ。速さは変わらない
  for (const [k, nm] of [[0, 'VULCAN'], [4, 'NAPALM']]) { const got = [1, 2, 3].map(L => { const { w, m } = mk(k, L), y = m.y, H = 90 * PX; S.setSolids([[-1e4, 1e4, 0, -50], [-1e4, 1e4, 60, 0 + H]]); for (let f = 0; f < 60 && !w.shots.length; f++) go(w, { fire: f > 40, aimX: m.x + 50, aimY: m.y - 50 });
      const s = w.shots[w.shots.length - 1], v0 = Math.hypot(s.vx, s.vy); let n = 0, p = s.vy; for (let f = 0; f < 200 && w.shots.includes(s); f++) { go(w, {}); if (s.vy * p < 0) { n++; p = s.vy; } } return n + (Math.abs(Math.hypot(s.vx, s.vy) - v0) < 1e-6 * v0 ? '' : '（速さが変わった）'); }).join('・'); say(got === '0・2・3', nm + ' の跳ねる回数 ' + got + '（原作 0・2・3）'); } }
{ // NAPALM：17 f に 1 発、力は 33・28・23・18・13・8・4、敵 1 体に 600
  const { w, m, a } = mk(4, 1), e = put(w, m.x + 80 * PX, m.y), np = [], at = []; while (S.clockOf(w) % 8 !== 7) go(w, {}); for (let f = 0; f < 110; f++) { const n0 = a.npN; go(w, { fire: true }); if (a.npN > n0) { np.push(a.np); at.push(f); } }
  const d = at.slice(1).map((v, i) => v - at[i]).slice(0, 6); say(np.slice(0, 7).every((v, i) => Math.abs(v - [33, 28, 23, 18, 13, 8, 4][i]) <= 1) && d.every(v => v === 17) && (1e6 - e.hp) % 600 === 0 && e.hp < 1e6, 'NAPALM：力 ' + np.join('・') + '（原作 33・28・23・18・13・8・4）、間 ' + d.join('・') + ' f（原作 17）、傷 ' + (1e6 - e.hp)); }
console.log(bad ? 'NG' : 'ok');
