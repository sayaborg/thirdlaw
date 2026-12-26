// レイノス2 の誘導弾・続く爆発・武器ごとの画面の倍率（検証 296・297.3。試作 344）を、遊びと同じ道（面 l2:1・l2:7 の世界）で確かめる
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.gameUnits('l2').px, VPF = PX * 60;
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
// 敵のいない任務の世界に、選んだ武器 1 つを持って立つ
const mk = (nm, stage = 'l2:1') => { const w = play(stage), m = w.m, s = w.st; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.act = []; w.enemies.length = 0; m.wv = S.l2Arms([].concat(nm)); m.wv.out = true; for (let i = 0; i < 90; i++) frame(w, {}); w.shots.length = 0; return { w, m, s }; };
const mine = w => w.shots.filter(b => b.own), foot = m => Math.min(...m.feet.map(f => f.y)), r2 = v => Math.round(v * 100) / 100;
const put = (w, x, y, hp = 9999, hr = 10) => { const e = { type: 'l2fly', ext: 1, h: 'x', par: 0, hp, hp0: hp, hb: S.pxBoxes([hr * PX, hr * PX], 1), x, y, vx: 0, vy: 0, ly: 1, age: 0, pts: 0 }; w.enemies.push(e); return e; };
// 1. 出る数・所・向き・減り（原作：検証 296.2 の表。道具 l2pmsl.py で 41・42・59・60 を撃ち直して同じ）。押し続けても 1 回
for (const [nm, n, deg] of [['MSL.45-A', 1, '22.5'], ['MSL.47-A', 2, '90・84.4'], ['MSL.55-XP', 2, '90・84.4'], ['MSL.100-S', 8, '90・85.8・81.6・77.3・73.1・68.9・64.7・60.5'], ['RL-V4', 4, '0・0・0・0']]) {
  const { w, m } = mk(nm), mag = m.wv.ws[nm].mag, up = Math.round((m.y - foot(m)) / PX) >= 0; frame(w, { fire: true, aimX: m.x + 30, aimY: m.y + 30 });
  const b = mine(w), d = b.map(q => Math.round(Math.atan2(Math.sin(q.h), Math.cos(q.h) * m.facing) * 1800 / Math.PI) / 10), at = b.map(q => Math.round((q.x - m.x) * m.facing / PX) + ',' + Math.round((q.y - foot(m)) / PX)); for (let i = 0; i < 100; i++) frame(w, { fire: true, aimX: m.x + 30, aimY: m.y + 30 });
  say(up && b.length === n && d.join('・') === deg && mag - m.wv.ws[nm].mag === n, nm + '：' + b.length + ' 発、出る角 ' + d.join('・') + '（原作 ' + deg + '）、出る所 ' + [...new Set(at)].join(' ') + '（原作 -3,34。RL-V4 は 8 px ずつ下）、押し続けて 100 f で弾の減り ' + (mag - m.wv.ws[nm].mag)); }
// 2. 速さ：出てから f 目の速さの語（原作は px/f × 256 ÷ 倍率）。MSL.45-A は 0.0625 から 7 f 目より 1 f に 1/32、RL-V4 は 17 f 目より 1 で 31 まで
for (const [nm, want] of [['MSL.45-A', [0.5, 1.13, 1.75]], ['RL-V4', [4, 24, 31]]]) { const { w } = mk(nm); frame(w, { fire: true }); const b = mine(w)[0], v = []; for (let f = 1; f <= 60; f++) { frame(w, {}); if (f % 20 === 0) v.push(r2(Math.hypot(b.vx - b.base[0], b.vy - b.base[1]) / VPF)); }
  say(v.every((x, i) => Math.abs(x - want[i]) < 0.04 + (nm === 'RL-V4' ? 1 : 0)), nm + '：20・40・60 f の速さ ' + v.join('・') + ' px／f（原作 ' + want.join('・') + '）'); }
// 3. 追う：MSL.45-A は 31 f 目から弾の体を 1 f に 8/1024 周まで回し、速度は噴射の分だけ変わる。敵がいなければまっすぐ。画面から遠い敵（横 480 px の外）は追わない
{ const got = {}; let over = 0; for (const [k, dx] of [['いる', -100], ['いない', null], ['遠い', -900]]) { const { w, m } = mk('MSL.45-A'); frame(w, { fire: true }); const b = mine(w)[0]; if (dx != null) put(w, m.x + dx * PX * m.facing, m.y);
    const a = []; for (let f = 1; f <= 60; f++) { const h0 = b.h, v0 = [b.vx, b.vy]; frame(w, {}); const d = b.h - h0; a.push(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 512 / Math.PI); if (f > 8) over = Math.max(over, Math.hypot(b.vx - v0[0], b.vy - v0[1]) * 60 / (b.accH * 3600 * PX)); }
    const on = a.findIndex(x => x > 0.5) + 1; got[k] = on ? on + ' f 目から ' + r2(Math.max(...a)) + '/1024 周' : 'まっすぐ'; }
  say(/^3[0-3] f 目から 8\//.test(got['いる']) && got['いない'] === 'まっすぐ' && got['遠い'] === 'まっすぐ' && over < 1.001, 'MSL.45-A の追い方：敵がいる ' + got['いる'] + '、いない ' + got['いない'] + '、遠い ' + got['遠い'] + '（原作 31 f 目から 8）。速度の変わり方は噴射の ' + r2(over) + ' 倍まで'); }
// 3b. 重力のある任務と無重力の任務で、止まった的と動く的 24 通りのうち 22 通り以上に、噴射だけで曲がって当たる
for (const stage of ['l2:1', 'l2:5']) for (const nm of ['MSL.45-A', 'MSL.55-XP', 'MSL.100-S']) { let n = 0, all = 0;
  for (const X of [-160, -80, 80, 160]) for (const Y of [30, 80]) for (const v of [-1, 0, 1]) { const { w, m } = mk(nm, stage), e = put(w, m.x + X * PX * m.facing, foot(m) + (30 + Y) * PX, 1e7, 12); all++; const seen = new Set();
    for (let f = 0; f < 270; f++) { e.x += v * PX; w.enemies = [e]; frame(w, { fire: f === 0 }); mine(w).forEach(q => seen.add(q)); if ([...seen].some(q => q.hit)) { n++; break; } if (f > 5 && !mine(w).length) break; } }
  say(n >= 22, stage + ' ' + nm + '：' + n + '/' + all + ' 回で 1 発以上当たる'); }
// 4. MSL.100-S：同時に 48 発まで。4 f おきに押すと 6 回で止まる（原作：f 1・5・9・13・17・21 の 6 回）
{ const { w } = mk('MSL.100-S'), fr = []; let n0 = 0; for (let f = 0; f < 60; f++) { const a = new Set(w.shots); frame(w, { fire: f % 4 < 2 }); if (w.shots.some(b => b.own && !a.has(b))) fr.push(f); n0 = Math.max(n0, mine(w).length); }
  say(fr.join() === '0,4,8,12,16,20' && n0 === 48, 'MSL.100-S の斉射：撃った f ' + fr.join('・') + '、同時に ' + n0 + ' 発'); }
// 5. 続く爆発（任務 7 の QZ の部品が弾をさえぎらないように、的の 2 つだけを置く）：直撃した敵（傷 200 以上で 17 f 受けない）は残りの 5〜6 f だけ、直撃しなかった隣の敵は 23 f 全部、爆発の傷を受ける
{ const { w, m } = mk('MSL.45-A', 'l2:7'), q = S.L2WPN['MSL.45-A'], a = put(w, m.x + 200 * PX, m.y + 60 * PX), b = put(w, a.x, a.y + 24 * PX), hitA = [], hitB = [];
  w.shots.push({ x: a.x - 14 * PX, y: a.y + 2 * PX, vx: 4 * VPF, vy: 0, life: 2, big: 0, own: 1, pw: q.pw, pt: q.pt, bl: q.bl, eJ: S.kitJ(m), E: 1 });
  for (let f = 0; f < 60; f++) { const h = [a.hp, b.hp]; w.enemies = [a, b]; frame(w, {}); if (a.hp < h[0]) hitA.push(Math.round(h[0] - a.hp)); if (b.hp < h[1]) hitB.push(Math.round(h[1] - b.hp)); }
  say(hitA[0] > 200 && hitA.length >= 5 && hitA.length <= 8 && hitB.length === 23, 'MSL.45-A の爆発：直撃した敵 ' + hitA.join('・') + '、隣の敵 ' + hitB[0] + ' が ' + hitB.length + ' 回（原作 直撃のあと 5〜6 回、隣は 23 回。試作は拍の順のちがいで 1 回多い）'); }
// 6. 画面の倍率は、選んでいる武器の値へ寄る。誘導弾は前のまま。演出 0 の間は変わらず、3 で武器の値へ戻る。装備の無い機体は 320（武器を選んだあと＝欄 out。検証 552）
{ const T = require('../src/vscene.js').kit.l2t, { w, m, s } = mk(['MG-100', 'MSL.45-A', 'ASR-15']), out = [], go = n => { for (let i = 0; i < 250; i++) frame(w, {}); out.push(n + ' ' + s.z); };
  go('MG-100'); m.wv.cur = 1; go('MSL.45-A'); m.wv.cur = 2; go('ASR-15'); T.l2fx(s, w, 0); go('演出 0'); T.l2fx(s, w, 3); go('演出 3');
  say(out.join('、') === 'MG-100 384、MSL.45-A 384、ASR-15 128、演出 0 576、演出 3 128', '画面の倍率：' + out.join('、')); }
{ const { w, s } = mk('SG-V20', 'l2:5'); for (let i = 0; i < 250; i++) frame(w, {}); say(s.z === 208, '宇宙の任務 5 も武器の値：SG-V20 で ' + s.z + '（原作 208。前の試作は 256）'); }
// 弾の置き場は武器をまたいで分けあう（検証 295・298.1。試作 386）：誘導弾 13、ほか 48
{ const { w } = mk('MSL.47-A'); let n = 0; for (let f = 0; f < 254; f++) { frame(w, { fire: f % 30 < 2 }); n = Math.max(n, mine(w).length); }
  say(n === 12, 'MSL.47-A を 30 f おきに押し続ける：同時に ' + n + ' 発（2 発ずつなので、限り 13 の下の 12 で止まる）'); }
// 敵の誘導弾の絵は、出した敵ごとの大きさ（原作の ＋0A。検証 27.1）で 3 つ。尾は自機のと同じ表（試作 541）
{ const T = require('../src/vscene.js').kit.l2t, fs = require('fs'), F = __dirname + '/../assets/original/art.json', art = fs.existsSync(F) && fs.readFileSync(F, 'utf8'), got = {};
  for (const k of Object.keys(T.MSLPW)) { const { w, m, s } = mk('MG-100', 'l2:5'); T.l2msl(s, w, m.x + 9, m.y, -1, 4, T.MSLPW[k]); const e = w.enemies.find(q => q.h === 'msl'); got[k] = e && e.vart; }
  const want = { r14: '', r14line: '', big: '', duel4: 1, r16: 1, r11: 2, r19: 2 };
  say(Object.keys(got).length === 7 && Object.keys(got).every(k => got[k] === 'l2_msl' + want[k] && (!art || art.includes('"vx_' + got[k] + '"'))), '敵の誘導弾の絵の大きさ：' + Object.entries(got).map(q => q.join(' ')).join('、')); }
// 敵の誘導弾の煙と光（romtools/scratch/verify/l2mslphase.py。プ＋実）：押し出される間はどちらも無し、ねらう間は煙が 4 f ごとと光、まっすぐ飛ぶ物は煙だけ
{ const T = require('../src/vscene.js').kit.l2t, run = turn => { const { w, m, s } = mk('MG-100', 'l2:5'); T.l2msl(s, w, m.x + 9, m.y + 9, -1, turn, T.MSLPW.r19); const e = w.enemies.find(q => q.h === 'msl'), at = {}, pre = new Set(w.loose); let k = 0;
    for (let f = 0; f < 150 && e.hp > 0 && e.ph !== 'blast'; f++) { e.x = m.x + 90 * PX; e.y = m.y + 50 * PX; e.hp = 1e9; w.ghost = 1; const ph = e.ph; frame(w, {}); const n = [...w.deco || [], ...w.loose].filter(q => !pre.has(q) && (q.art || q.pic) === 'l2smokeb'); n.forEach(q => pre.add(q)); const o = at[ph] = at[ph] || { f: 0, sm: [], jet: 0 }; o.f++; if (n.length) o.sm.push(f); if (e.jet) o.jet++; } return at; };
  const a = run(4), b = run(-6), gap = o => o.sm.slice(1).map((v, i) => v - o.sm[i]);
  say(a.push && a.home && !a.push.sm.length && a.home.sm.length > 3 && gap(a.home).every(v => v === 4) && a.home.jet >= a.home.f - 1 && a.push.jet <= 1 && b.line && !b.line.jet && gap(b.line).every(v => v === 4), '敵の誘導弾の煙と光：押し出し ' + a.push.f + ' f は無し、ねらう間は煙 ' + gap(a.home)[0] + ' f ごとと光、まっすぐは煙だけ'); }
{ const v = [1, 4, 5, 6, 7].filter(n => play('l2:' + n, { enter: false }).st.vac); say(v.join() === '5,6,7', '青い尾と噴射器の任務：' + v.join('・') + '（原作 5・6・7）'); }
process.exit(bad ? 1 : 0);
