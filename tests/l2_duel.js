// レイノス2 任務 3 の試合の相手 1・3・4・5 人目（段階 4-2。検証 203・204・207〜210 章）
//  足の段は人型の味方と同じ決まり humStep に相手ごとの行（HUM.d1〜d5）。物理の機体（組 l2duel1・l2duel3・l2hum・l2duel5）が計画を追う
//  1 人目の銃は R14 の銃そのもの（型 2：1 組 13 発・10 f おき、組は 244 f おき。検証 204）
//  計画と体の離れ：中央値 40 px 以下（設計の見直し 33。前は 1・4・5 人目が 130〜250 px）
//  画面と同じく 1/240 秒で刻む（地形の当たりのばねは 1/60 秒の刻みでは強すぎて跳ね返りが増える）
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const { play } = require('./world.js');
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const U = 1 / S.PXM, N = 1800;
const want = { 0: ['walk', 'dash', 'rise', 'thrust', 'land'], 2: ['creep', 'near'], 3: ['walk', 'dash', 'slide'], 4: ['walk', 'dash', 'thrust'] };
for (const r of [0, 2, 3, 4]) {
  const w = play('l2:3'), s = w.st; w.ghost = 1; s.round = r; let e = null, body = 0, vmax = 0, bad = 0, px = 0, msl = [], seen = new Set(); const ph = {}, gaps = [];
  for (let i = 0; i < N; i++) { const m = w.m;
    for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); }
    m.hp = m.hpMax; w.shots = w.shots.filter(o => o.own);
    if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; px = e.x; }
    if (!e) continue;
    for (const o of w.enemies) if (o.type === 'l2fly' && !seen.has(o)) { seen.add(o); msl.push(i); }
    const q = e.plan; if (q) ph[q.ph] = (ph[q.ph] || 0) + 1;
    if (e.w) { body++; gaps.push(Math.hypot(q.x - e.x, q.y - e.y) * U); }
    if (!isFinite(e.x) || !isFinite(e.y)) bad++;
    vmax = Math.max(vmax, Math.abs(e.x - px) * U); px = e.x; }
  if (!e) { say(false, (r + 1) + ' 人目：出なかった'); continue; }
  gaps.sort((a, b) => a - b); const H = e.hum, miss = want[r].filter(p => !ph[p]);
  say(!bad && body > N / 2 && vmax <= 2 * H.vmax && !miss.length && gaps[gaps.length >> 1] <= 40,   // 離れの中央値 40 px（約 5.6 m）以下：計画を体の近くに留める（sim.js の pullPlan。設計の見直し 33）
    (r + 1) + ' 人目（' + H.pset + '）：体のある拍 ' + body + '/' + N + '、段 ' + Object.keys(ph).join('・') + (miss.length ? '（無い：' + miss.join('・') + '）' : '') + '、体の横の速さの最大 ' + vmax.toFixed(2) + ' px／f（計画の上限 ' + H.vmax.toFixed(3) + '）、計画と体の離れ 中央値 ' + (gaps[gaps.length >> 1] || 0).toFixed(0) + ' px・90% ' + (gaps[Math.floor(gaps.length * 0.9)] || 0).toFixed(0) + ' px');
  if (r === 0) { const d = msl.slice(1).map((t, k) => t - msl[k]), sets = d.filter(v => v > 10).length;
    say(msl.length >= 13 && d.every(v => v === 10 || v > 100), '1 人目の誘導弾（R14 の型 2）：' + msl.length + ' 発、間 ' + [...new Set(d)].join('・') + ' f、組の切れ目 ' + sets + '（原作 1 組 13 発・10 f おき、組は 244 f おき）'); }
}
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
