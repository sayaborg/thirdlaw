// 宙の脚（設計の見直し 120）：力を抜いて振れる足が、股関節（±90°）と膝（0〜150°）の範囲の中だけを動くこと。
//  余り IN（°）は、伸びきった脚の長さの余り 8 mm の分（膝で 5° ほど）。範囲の外へ出ると、絵の脚が 1 フレームで後ろから前へ飛ぶ。3 作品の自機で、歩きから長く跳ぶ・走りから軽く跳ぶ・後ろへ跳ぶを、始まりの時をずらして調べる
//  足そのものが 1 フレームに 0.3 m より動いた所は数えない：20 m/s で着いて、脚が畳まれきる時は、本当に速く回る（設計の見直し 159）
const S = require(process.env.ROOT ? process.env.ROOT + '/src/sim.js' : '../src/sim.js'), D = 180 / Math.PI, IN = 6; let bad = 0;
for (const id of ['valken', 'leynos', 'l2', 'lysuit']) { let n = 0, out = 0, over = 0, pop = 0, most = 0;
  for (const dir of [1, -1]) for (let k = 0; k < 24; k++) for (const hold of [14, 40, 90]) { S.setWorld(9.8); S.setSolids([[-1e6, 1e6, 0, -50]]); const w = S.newWorld(S.PSETS[id]), m = w.m; let was = null;
    for (let f = 0; f < 420; f++) { const j = f - 90 - k * 3; S.step(w, { mx: f > 30 && j < hold ? dir : 0, jump: j >= 0 && j < hold, jumpPressed: j === 0, aimX: null, aimY: null }, 1 / 60);
      const now = m.feet.map(t => { if (t.st !== 'AIR' || !t.mass) return null; const hip = S.frame(m).hip, P = m.P, x = (t.px - hip[0]) * m.facing, y = t.py + P.ankle - hip[1], d = Math.hypot(x, y), c = v => Math.acos(Math.max(-1, Math.min(1, v)));
        const knee = d < P.thigh + P.shin ? 180 - c((P.thigh ** 2 + P.shin ** 2 - d * d) / (2 * P.thigh * P.shin)) * D : 0, a1 = S.wrap(Math.atan2(x, -y) + P.knee * (d < P.thigh + P.shin ? c((P.thigh ** 2 + d * d - P.shin ** 2) / (2 * P.thigh * d)) : 0) - m.th * m.facing) * D;
        n++; over = Math.max(over, Math.abs(a1) - 90, knee - 150); if (Math.abs(a1) > 90 + IN || knee > 150 + IN) out++; const z = S.legPose(m, t); return [z.a1, z.a2, m.facing, x, y]; });
      if (was) now.forEach((z, i) => { const p = was[i]; if (z && p && z[2] === p[2]) { const g = Math.max(Math.abs(S.wrap(z[0] - p[0])), Math.abs(S.wrap(z[1] - p[1]))) * D; if (Math.hypot(z[3] - p[3], z[4] - p[4]) > 0.3) return; most = Math.max(most, g); if (g > 45) pop++; } }); was = now; } }
  const ng = out > 0 || pop > 0; bad += ng; console.log(`${ng ? 'NG' : 'ok'}  ${id}：宙の足 ${n} フレームのうち、関節の範囲の外 ${out}（いちばん ${over.toFixed(1)}°）、1 フレームに 45° より大きく動いた ${pop}（いちばん大きい動き ${most.toFixed(0)}°）`); }
process.exit(bad ? 1 : 0);
