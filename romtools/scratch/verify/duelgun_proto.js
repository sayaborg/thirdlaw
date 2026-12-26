// 試作：l2duelgun.py と同じ操縦で、任務 3 の 1 人目を武器ごとに倒すまでの f（検証 616 章）。向きは相手の側、照準は水平。使い方：node duelgun_proto.js 武器,… [種の数 3] [f の限り 1800]。HOLD=1 で自機と相手の両方の押される力を測りの間だけ 0 にする
const S = require('../../../src/sim.js'), { play, frame, sow } = require('../../../tests/world.js'), U = S.gameUnits('l2').px, NS = +process.argv[3] || 3, N = +process.argv[4] || 1800;
for (const nm of process.argv[2].split(',')) { const o = []; if (process.env.HOLD) S.L2WPN[nm].kr = 1e-9;
  for (let seed = 1; seed <= NS; seed++) { const w = play('l2:3', { enter: false, gear: { l2: [nm, ...S.l2Start().slice(1)] } }), m = w.m; sow(w, seed * 7919); let e = null, f = 0;
    for (; f < 3000 && !e; f++) { m.hp = m.hpMax; frame(w, {}); e = w.enemies.find(q => q.w && q.pset === 'l2duel1' && q.hp > 0); } for (let i = 0; i < 120; i++) { m.hp = m.hpMax; frame(w, {}); }
    let hit = 0, last = e.hp, t = 0, far = 0, dn = 0, face = 1; const h0 = e.hp; for (; t < N && e.hp > 0; t++) { m.hp = m.hpMax; const dx = (e.x - m.x) / U; if (Math.abs(dx) > 100 || t % 30 < 2) face = Math.sign(dx) || 1; frame(w, { mx: Math.abs(dx) > 100 ? Math.sign(dx) : 0, fire: true, firePressed: t % 8 === 0, aimX: m.x + face * 30, aimY: m.y + 1 }); if (e.hp < last) hit++; last = e.hp; far += Math.abs(dx) > 200; dn += Math.cos(m.th) < 0.62; }
    o.push((e.hp <= 0 ? t + ' f' : '残り ' + (e.hp / h0 * 100).toFixed(0) + '%') + '（傷 ' + hit + ' 回、200 px より遠い ' + (far / t * 100).toFixed(0) + '%、自機が倒れた ' + dn + ' f）'); }
  console.log(nm, o.join(' | ')); }
