// レイノス 1 面目の進行：何もしないと失敗するか／艦を撃つと成功するか／飛ぶ敵の出方
const S = require('../src/sim.js'); const L1 = require('../src/leynos1.js'); const dt = 1 / 240;
const { play } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function run(name, bot, T, ghost) { const w = play('l:1'), s = w.st, m = w.m; w.ghost = !!ghost; let fly = 0, suit = 0, walk = 0, carry = 0, drop = 0, al = 0, ald = 0, adown = 0, ekill = 0, sdown = 0, sdist = 0, seen = new Set(), hpMin = Infinity, end = null, shipSeen = null;
  for (let t = 0; t < T && !end; t += dt) { const i = bot(t, w, s) || {}; S.step(w, Object.assign({ mx: 0, aimX: m.x + 30, aimY: m.y }, i), dt); L1.step(w, dt); if (ghost) m.hp = m.hpMax;
    for (const e of w.enemies) { if (!seen.has(e)) { seen.add(e); if (e.type === 'lyfly') fly++; if (e.type === 'lywalk') { walk++; e.x00 = e.x; } if (e.type === 'lycarry') carry++; if (e.type === 'lyally') al++; if (e.type === 'lyallyd') ald++; if (e.type === 'lysuit') { suit++; if (e.ptype === 2) drop++; e.x00 = e.x; } } if (e.ally && e.w && e.w.m.downT > 0) adown += dt; if ((e.type === 'lysuit' || e.type === 'lywalk') && e.w) { if (e.w.m.downT > 0) sdown += dt; e.far = Math.max(e.far || 0, Math.abs(e.x - e.x00)); } }
    hpMin = Math.min(hpMin, m.hp); if (shipSeen === null && s.ship && s.mx(s.ship.x) < s.camL + 320) shipSeen = t;
    if (s.clear) end = '成功 ' + t.toFixed(0) + ' 秒'; else if (s.lost) end = '失敗 ' + t.toFixed(0) + ' 秒'; else if (m.hp <= 0) end = '自機が撃破 ' + t.toFixed(0) + ' 秒'; }
  console.log(name + '：' + (end || '終わらず（' + T + ' 秒）') + '、艦が画面に入った ' + (shipSeen === null ? 'なし' : shipSeen.toFixed(0) + ' 秒') + '、出た飛ぶ敵 ' + fly + '、脚で歩く敵 ' + walk + '、運ぶ機体 ' + carry + '、敵の機体 ' + suit + '（うち落ちてきたもの ' + drop + '。歩いた距離の平均 ' + ([...seen].filter(e => e.type === 'lysuit').reduce((a, e) => a + (e.far || 0), 0) / Math.max(1, suit)).toFixed(0) + ' m、倒れていた時間の合計 ' + sdown.toFixed(0) + ' 秒）' + '、味方 ' + al + '＋降りてくる味方 ' + ald + '（撃破された ' + (s.allyLost || 0) + '、倒れていた時間の合計 ' + adown.toFixed(0) + ' 秒）、自機の耐久の最小 ' + hpMin / w.dmgJ + '、基地の残り ' + s.base + '、艦の耐久 ' + Math.max(0, Math.ceil(s.ship.hp) - 1)); }
run('何もしない（無敵）', () => ({}), 260, true);
const aimShip = (t, w, s) => { const sh = s.ship, m = w.m, on = sh && sh.hp > 0 && s.mx(sh.x) < s.camL + 330; return on ? { fire: true, aimX: sh.x, aimY: sh.y } : {}; };
run('艦が見えたら撃ち続ける（無敵）', aimShip, 260, true);
run('艦が見えたら撃ち続ける（被弾あり）', aimShip, 260, false);
