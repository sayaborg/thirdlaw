// 試作：全部の面で、物理の機体（敵・味方）の跳びの、横の進み px・離れた時の横の速さ px/f・高さ・倒れた回を種類ごとに集める（検証 642 章。元は hopall_proto.js。進みの前後は、離れた時に体が向いていた側を正とする）
//  使い方：node romtools/scratch/verify/hopfar_proto.js v|l|l2 [f 数 7200]
//  自機は無敵にし、地図を左から右へ毎 f 1 px ずつ運ぶ。256 f ごとに、地面の上と 96 px 上を入れかえる（自機の高さで跳ぶ種類のため）
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), G = process.argv[2], N = +(process.argv[3] || 7200), P = A.gameUnits(G).px, all = {};
for (const st of Object.keys(GM.STAGES).filter(k => k.startsWith(G + ':'))) { let w; try { w = play(st); } catch (e) { console.log(st, '始められない', e.message); continue; }
  const s = w.st, m = w.m; if (A.G === 0 || !s.X) continue; w.ghost = 1; const x0 = m.x, H = new Map(); let x = 0;
  try { for (let f = 0; f < N && !w.over; f++) { const ux = Math.min(x0 + x++ * P, s.W ? s.X(s.W) - 60 * P : 1e9), g = A.groundAt(ux, m.y + 40 * P);
      m.x = ux; if (g > -1e8) m.y = g + (f >> 8 & 1 ? 130 : 34) * P; m.vx = m.vy = 0; m.hp = m.hpMax;
      for (let i = 0; i < 4; i++) GM.tick(w, {});
      for (const e of [...w.enemies, ...(s.allies || [])]) { const em = e.w && e.w.m; if (!em || e.hp <= 0) continue; if (e.hp0 && !e.boss) e.hp = Math.max(e.hp, e.hp0 * 0.9);
        const air = A.inAir(em); let h = H.get(e); if (!h) H.set(e, h = { air: 1 });
        if (air && !h.air) { h.f = f; h.y0 = em.y; h.top = em.y; h.x0 = em.x; h.vx = em.vx; h.dir = em.facing; } else if (air && h.f !== undefined) h.top = Math.max(h.top, em.y);
        else if (!air && h.air && h.f !== undefined && h.top - h.y0 > 4 * P) (all[[st, e.h || e.type, e.pset || '', e.hk || ''].join(' ')] ||= []).push([Math.round((h.top - h.y0) / P), Math.round((em.x - h.x0) * h.dir / P), h.vx * h.dir / P / 60, em.down ? 1 : 0]);
        h.air = air; } } } catch (e) { console.log(st, '止まった', e.message.slice(0, 100)); } }
const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
const r2 = x => (+x).toFixed(2);
for (const k in all) { const q = all[k], c = i => q.map(r => r[i]); console.log(k.padEnd(30), '回', String(q.length).padStart(3), '高さ 中央', med(c(0)), '最大', Math.max(...c(0)), '｜進み 中央', med(c(1)), '範囲', Math.min(...c(1)) + '〜' + Math.max(...c(1)), '大きさの中央', med(c(1).map(Math.abs)), '｜離れた時の横の速さ 中央', r2(med(c(2))), '最大', r2(Math.max(...c(2))), '｜倒れ', c(3).reduce((a, b) => a + b, 0)); }
