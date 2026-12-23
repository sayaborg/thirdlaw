// 試作：全部の面で、物理の機体（敵・味方）が跳んだ高さ px と長さ f を種類ごとに集める（検証 430 章）
//  使い方：node romtools/scratch/verify/hopall_proto.js v|l|l2 [f 数 7200]
//  自機は無敵にし、地図を左から右へ毎 f 1 px ずつ運ぶ。256 f ごとに、地面の上と 96 px 上を入れかえる（自機の高さで跳ぶ種類のため）
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), G = process.argv[2], N = +(process.argv[3] || 7200), P = G === 'l' ? A.LY_PX : A.PXM, all = {};
for (const st of Object.keys(GM.STAGES).filter(k => k.startsWith(G + ':'))) { let w; try { w = play(st); } catch (e) { console.log(st, '始められない', e.message); continue; }
  const s = w.st, m = w.m; if (A.G === 0 || !s.X) continue; w.ghost = 1; const x0 = m.x, H = new Map(); let x = 0;
  try { for (let f = 0; f < N && !w.over; f++) { const ux = Math.min(x0 + x++ * P, s.W ? s.X(s.W) - 60 * P : 1e9), g = A.groundAt(ux, m.y + 40 * P);
      m.x = ux; if (g > -1e8) m.y = g + (f >> 8 & 1 ? 130 : 34) * P; m.vx = m.vy = 0; m.hp = m.hpMax;
      for (let i = 0; i < 4; i++) GM.tick(w, {});
      for (const e of [...w.enemies, ...(s.allies || [])]) { const em = e.w && e.w.m; if (!em || e.hp <= 0) continue; if (e.hp0 && !e.boss) e.hp = Math.max(e.hp, e.hp0 * 0.9);
        const air = A.inAir(em); let h = H.get(e); if (!h) H.set(e, h = { air: 1 });
        if (air && !h.air) { h.f = f; h.y0 = em.y; h.top = em.y; h.v = em.vy; } else if (air && h.f !== undefined) h.top = Math.max(h.top, em.y);
        else if (!air && h.air && h.f !== undefined && h.top - h.y0 > 4 * P) (all[[st, e.h || e.type, e.pset || '', e.hk || ''].join(' ')] ||= []).push([Math.round((h.top - h.y0) / P), f - h.f]);
        h.air = air; } } } catch (e) { console.log(st, '止まった', e.message.slice(0, 100)); } }
const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
for (const k in all) { const q = all[k]; console.log(k, '回', q.length, '高さ px 中央', med(q.map(r => r[0])), '最小〜最大', Math.min(...q.map(r => r[0])) + '〜' + Math.max(...q.map(r => r[0])), '長さ f 中央', med(q.map(r => r[1])), '最長', Math.max(...q.map(r => r[1])), '高い順', JSON.stringify(q.slice().sort((a, b) => b[0] - a[0]).slice(0, 5))); }
