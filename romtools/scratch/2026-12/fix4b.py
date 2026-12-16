p='src/leynos.js'; t=open(p).read()
old="    pos: [[2127, (s, w) => { const e = K.ally(w, 64, 0, 0, s); if (e) { e.y = A.groundAt(e.x, s.Y(530)); e.art = 'lyu_guide'; e.pilot = guidePilot; e.pto = null; e.ptype = 11; e.inv = 1; e.keep = 1; e.guide = 1; s.guide = e; say(s, '案内役の味方が来た。入口まで付いていけ', 5); } }]],"
new=("    //  案内役は原作どおり、跳ねて進む物として動かす（試作 168。前は機体の物理で歩かせていたが、建物の段（横 2228 あたり）を越えられず、入口が開かなかった。通しの確認で見つけた）\n"
     "    //  原作 $4472・$44DE（解析 16）：上向き 3.34 px／f で跳ね、着地のたびに 40 フレーム止まる。横の加速 0.02、最高速 0.94 px／f。重力は原作の値（G_ORIG）\n"
     "    pos: [[2127, (s, w) => { const x = s.X(s.camL + 64), e = { type: 'lyguide', art: 'lyu_guide', ls: 1, ly: 1, ext: true, ally: 1, inv: 1, keep: 1, guide: 1, ...bx(9), x, y: A.groundAt(x, s.Y(530)), hp: 12, hp0: 12, vx: 0, vy: 0, wait: 0, artR: 1, col: '#6a8a5a' };\n"
     "      w.enemies.push(e); s.guide = e; say(s, '案内役の味方が来た。入口まで付いていけ', 5); }]],")
assert old in t, 'a'; t=t.replace(old,new)
old2="    tick(s, w) { const p = pc(s, w.m), g = s.guide;\n      if (g && g.arrived && !s.bombSet)"
new2=("    tick(s, w) { const p = pc(s, w.m), g = s.guide;\n"
      "      if (g && !g.arrived) { if (s.mx(g.x) >= 2415) { g.arrived = 1; g.vx = 0; }\n"
      "        else { g.vx = Math.min(g.vx + 0.02, 0.94); const gy = A.groundAt(g.x, g.y + 8 * PX), onG = gy > -1e8 && g.y <= gy + 0.5 * PX && g.vy >= 0;\n"
      "          if (onG) { g.y = gy; g.vy = 0; if (g.wait > 0) g.wait--; else { g.vy = -3.34; g.wait = 40; } } else g.vy += G_ORIG;\n"
      "          const nx = g.x + g.vx * PX; if (!A.solidAt(nx, g.y + 8 * PX)) g.x = nx; g.y -= g.vy * PX; } }\n"
      "      if (g && g.arrived && !s.bombSet)")
assert old2 in t, 'b'; t=t.replace(old2,new2)
open(p,'w').write(t)
