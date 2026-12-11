// 敵の武器（原作どおり／一式）を比べる：面 202 と 212 で 3600 フレーム、自機は止まって撃たない。敵の弾の数・自機に当たった数・減った耐久力
module.exports = ({ T, frames, sel }) => {
  for (const st of [202, 212]) for (const kit of [0, 1]) {
    sel(st); T.enArms(kit); T.god(false); T.fire(false);
    let shots = 0, kitShots = 0, hits = 0, lost = 0, seen = new Set(), rec = 0, nArm = 0;
    for (let f = 0; f < 3600; f++) { const w = T.w(); const hp0 = w.m.hp; frames(1); const w2 = T.w();
      for (const s of w2.shots) if (!s.own && !seen.has(s)) { seen.add(s); shots++; if (s.eJ) kitShots++; }
      if (w2.m.hp < hp0) { hits++; lost += hp0 - w2.m.hp; }
      if (w2.m.hp < w2.m.hpMax * 0.5) w2.m.hp = w2.m.hpMax;
      for (const e of w2.enemies) if (e.arms && e.hp > 0) nArm++;
    }
    console.log('面', st, kit ? '一式' : '原作', '敵の弾', shots, '（一式の弾', kitShots + '）', '当たり', hits, '減った耐久', lost, '一式を持つ機体×フレーム', nArm, '耐久の上限', T.w().m.hpMax);
  }
};
