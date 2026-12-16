// 敵の武器（原作どおり／機体の作品の一式）を面ごとに比べる（計画 2026-12-12 の段階 3。試作 185 の tools/scratch/ea_plan.js を広げた）
//   PT_STAGES=1,7,121 TL_NODRAW=1 TL_CANVAS=<…/canvas> node tools/render_shots.js dist/thirdlaw_dev.html /tmp/shots $PWD/tools/enarms_compare.js
// 自機は止まって撃たない。耐久力が半分を切ったら満たす。数えるのは：敵の弾の数（うち一式の弾）、自機に当たった数、減った耐久力（面の単位）、一式を持つ機体の数（フレームの延べ）
module.exports = ({ T, frames, sel, key }) => {   // PT_WALK=1：自機を右へ歩かせる（詰まったら跳ぶ。撃たない）
  const sts = (process.env.PT_STAGES || '1,7,202,212,121,124').split(',').map(Number), N = +(process.env.PT_F || 3600);
  for (const st of sts) for (const kit of [0, 1]) {
    sel(st); T.enArms(kit); T.god(false); T.fire(false); const walk = !!process.env.PT_WALK; if (walk) key('ArrowRight', true); let lx = 0;
    let shots = 0, kitShots = 0, hits = 0, lost = 0, seen = new Set(), nArm = 0;
    for (let f = 0; f < N; f++) { const w = T.w(); const hp0 = w.m.hp; frames(1); const w2 = T.w();
      for (const s of w2.shots) if (!s.own && !seen.has(s)) { seen.add(s); shots++; if (s.eJ) kitShots++; }
      if (w2.m.hp < hp0) { hits++; lost += hp0 - w2.m.hp; }
      if (w2.m.hp < w2.m.hpMax * 0.5) w2.m.hp = w2.m.hpMax;
      for (const e of w2.enemies) if (e.arms && e.hp > 0) nArm++;
      if (walk && f % 60 === 0) { const x = w2.m.x; key('Space', Math.abs(x - lx) < 0.5); lx = x; } }
    if (walk) { key('ArrowRight', false); key('Space', false); }
    console.log(['面 ' + st, kit ? '一式' : '原作', '敵の弾 ' + shots + '（一式 ' + kitShots + '）', '当たり ' + hits, '減った耐久 ' + Math.round(lost) + '／上限 ' + T.w().m.hpMax, '一式を持つ機体×フレーム ' + nArm, walk ? '（歩いた）' : '（止まった）'].join('　'));
  } };
