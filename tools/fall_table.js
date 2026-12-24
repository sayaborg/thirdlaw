// 転倒の表（設計の見直し 97）：面ごとに、敵と味方の機体が倒れた回数（起き上がり getup が始まった回数）と、倒れ始めの様子を数える。
//  自機は無敵・撃たない。動かし方は 8 通り（右へ・左へ・止まる・行ったり来たりを、軽く跳びながらと跳ばずに）。
//  様子：胴の傾きが 0.9 rad をこえた時に、壁＝胴が壁に触れていた、着地＝足が着いてから 0.5 秒以内、宙＝足が浮いて 0.2 秒より長い、床＝ほか。頭＝前の 1.5 秒の間に、昇る速さが 1 f で 3 m/s より多く落ちた（天井に頭を打った。設計の見直し 152）。最近 1 秒に弾か爆発を受けていれば「傷」を付ける
//  n=：通りの数。種が動きに効かない面では 8 通りより増やしても同じ動きになるので、9 通り目からは自機の始めの位置を 2.3 m ずつずらす（設計の見直し 99）
//  使い方：node tools/fall_table.js 面 [面 …] [f=3600] [n=8] [detail]。全部の面は、面の名前を xargs -P で分けて渡す。版を比べる時は ROOT=版の根（絶対の道）
const R = process.env.ROOT || require('path').resolve(__dirname, '..'), { sow, play, frame, put } = require(R + '/tests/world.js'), S = require(R + '/src/sim.js');
const a = process.argv.slice(2), N = +(a.find(q => q.startsWith('f=')) || 'f=3600').slice(2), runs = +(a.find(q => q.startsWith('n=')) || 'n=8').slice(2), detail = a.includes('detail'), ids = a.filter(q => q.includes(':'));
// 出た時に、横の速さ（±0.6 m/s）と回る速さ（±0.05 rad/s）を、通りごとに少しずらす：同じ所に出る機体が、どの通りでも同じ動きをして、1 つの転倒を何度も数えるのを防ぐ（設計の見直し 120）
const nudge = (m, r, f, k) => { const h = Math.sin(r * 12.9898 + f * 78.233 + k * 37.7) * 43758.5453, u = h - Math.floor(h) - 0.5; m.vx += u * 1.2; m.om += (u * 7 % 1) * 0.1; };
const PAD = [() => 1, () => -1, () => 0, f => (f / 300 | 0) % 2 ? -1 : 1];
for (const id of ids) { const T = {}, D = [];
  for (let r = 0; r < runs; r++) { const w = play(id, { enter: false }), M = new Map(); w.ghost = 1; if (r >= 8) put(w, w.m.x + (r >> 3) * 2.3, w.m.y); sow(w, 1000 + 7919 * r);
    for (let f = 0; f < N; f++) { w.m.hp = w.m.hpMax; const j = r % 8 < 4; frame(w, { mx: PAD[r % 4](f), jump: j && f % 180 < 40, jumpPressed: j && f % 180 === 0 });
      for (const e of w.enemies) { const m = e.w && e.w.m; if (!m || e.hp <= 0) continue;
        let q = M.get(e); if (!q) nudge(m, r, f, M.size); if (!q) M.set(e, q = { air: 0, gnd: 0, g: 0, hp: e.hp, hit: -99, x: e.x }); const k = (e.type || '?') + '/' + (e.pset || e.type) + (e.ally ? '（味方）' : ''), t = T[k] || (T[k] = { n: 0, f: 0, fall: 0, why: {} });
        if (!q.on) { q.on = 1; t.n++; } t.f++; if (e.hp < q.hp) q.hit = f; q.hp = e.hp;
        if (S.inAir(m)) { q.air++; q.gnd = 0; } else { q.gnd++; if (q.gnd > 6) q.air = 0; }
        if (q.vy > 2 && q.vy - m.vy > 3) q.bonk = f; q.vy = m.vy;
        const th = Math.abs(S.wrap(m.th)); if (th > 0.9 && !q.tip) q.tip = { why: (m.wallN ? '壁' : f - q.bonk < 90 ? '頭' : q.air > 12 && !q.gnd ? '宙' : q.gnd < 30 ? '着地' : '床') + (f - q.hit < 60 ? '＋傷' : ''), f, x: e.x, y: e.y, vx: m.vx, vy: m.vy, mx: e.dir, age: f - (q.f0 ?? (q.f0 = f)) }; else if (th < 0.4) q.tip = null;
        if (q.f0 == null) q.f0 = f; const g = m.getup > 0; if (g && !q.g) { t.fall++; const p = q.tip || { why: '？' }; t.why[p.why] = (t.why[p.why] || 0) + 1; D.push([k, r, f, p]); } q.g = g; } 
      if (w.st.lost || w.st.clear) break; } }
  for (const [k, t] of Object.entries(T)) console.log([id, k, t.n + ' 機', (t.f / 3600).toFixed(1) + ' 分', t.fall + ' 回', (t.fall / (t.f / 3600)).toFixed(2) + ' 回/分', Object.entries(t.why).sort((p, q) => q[1] - p[1]).map(q => q.join(' ')).join('・')].join(' | '));
  if (detail) for (const [k, r, f, p] of D) console.log('  ', k, '通り', r, 'f', f, p.why, p.f == null ? '' : `出て ${p.age} f 位置 (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) 速さ (${p.vx.toFixed(1)}, ${p.vy.toFixed(1)}) 入力 ${(p.mx || 0).toFixed(1)}`); }
