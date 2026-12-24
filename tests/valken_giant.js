// ヴァルケン場面 17 の最後の敵（設計の見直し 110）：上がり始め、飛ぶ自機、壊す順番、口と光線、噴射の炎、終わり。場面 5 の動かない画面も
const S = require('../src/sim.js'), { play, frame } = require('./world.js'); let bad = 0;
const ok = (t, c) => { if (!c) bad = 1; console.log((c ? 'ok  ' : 'NG  ') + t); };
const run = (w, n, inp = () => ({}), each = () => {}) => { for (let f = 0; f < n; f++) { frame(w, Object.assign({ mx: 0, my: 0 }, inp(f))); each(f); } };
const kill = (w, e) => { e.hp = 0; S.felled(w, e); }, Y = w => w.st.my(w.m.y) - 1280, flying = () => { const w = play('v:17'); w.ghost = 1; let n = 0; while (!w.fly && n++ < 900) run(w, 1); w.t0 = n; return w; };
{ const w = flying(), s = w.st, m = w.m, g0 = S.getG(); let top = 0, th = 0, lo = 1e9, hi = -1e9; run(w, 900, () => ({}), f => { top = Math.max(top, S.getG()); if (f > 120) { th = Math.max(th, Math.abs(S.wrap(m.th))); lo = Math.min(lo, Y(w)); hi = Math.max(hi, Y(w)); } });
  ok(`上がり始め：${w.t0} f、速めている間の重さ ${(top / 9.8).toFixed(1)} 倍・終わると ${(S.getG() / 9.8).toFixed(1)} 倍、縦穴の速さ ${s.lift.v.toFixed(2)} px/f（原作 5.43）`, top > 9.8 * 1.2 && Math.abs(S.getG() - 9.8) < 0.1 && Math.abs(s.lift.v - 5.427) < 1e-6);
  ok(`何もしなくても巨人と同じ高さに浮く：縦のゆれ ${(hi - lo).toFixed(1)} px、床 ${s.floor ? 'ある' : '無い'}`, hi - lo < 40 && !s.floor);
  ok(`画面は右へ 48 px で止まる：左の端 ${s.camL}、見えてよい縦 ${s.lim[2] - 1280}〜${s.lim[3] - 1280}`, s.camL === 48 && s.lim[3] === 1856); }
{ const w = flying(), m = w.m; const at = []; for (const [mx, my] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { run(w, 240, () => ({ mx, my })); at.push(mx ? Math.round(w.st.mx(m.x)) : Math.round(Y(w))); run(w, 60); }
  ok(`飛べる範囲：左 ${at[0]}・右 ${at[1]}・上 ${at[2]}・下 ${at[3]}（原作 中心で 64・229・40・544）`, Math.abs(at[0] - 64) < 14 && Math.abs(at[1] - 229) < 4 && Math.abs(at[2] - 40) < 12 && Math.abs(at[3] - 544) < 12); }
{ const w = flying(), s = w.st, seen = [], hp0 = s.lock.hp0; S.harmEn(w, s.lock, 500); run(w, 2); const a = s.lock.hp === hp0 && s.lock.hitF == null; kill(w, s.gun); run(w, 118); const b = s.low; run(w, 4); const c = s.low; S.harmEn(w, s.lock, 500); run(w, 2); const d = s.lock.hitF == null ? 0 : hp0 - s.lock.hp; kill(w, s.lock); run(w, 2);
  ok(`壊す順番：砲の前は胸の部品が傷を受けず光らない ${a}、砲を壊して 118 f は ${b}・122 f で ${c}、そのあとの傷は残る ${d}、胸も壊すと ${s.low}・曲 ${s.song && s.song.no}`, a && b === 0 && c === 1 && d === 500 && s.low === 2 && s.song && s.song.no === '10');
  S.harmEn(w, s.core, 1000); run(w, 2); const shut = s.core.hp === s.core.hp0 && s.core.hitF == null; const ph = {}; let len = 0, dir = new Set(); while (s.core.ph !== 1) run(w, 1); const x0 = s.core.x - S.PXM, y0 = s.core.y - S.PXM; run(w, 330, () => ({}), () => { ph[s.core.ph] = (ph[s.core.ph] || 0) + (s.core.ph ? 1 : 0); if (s.core.ph === 2) { len = Math.max(len, (w.deco || []).length); dir.add(s.beam && s.beam.t); if (ph[2] === 60) S.harmEn(w, s.core, 1000); } if (s.core.ph === 0) seen.push(s.core.hp0 - s.core.hp); });
  ok(`口：閉じている間は傷を受けず光らない ${shut}、前へ ${ph[1]} f・開く ${ph[2]} f・戻る ${ph[3]} f（原作 25・181・25 ほど）、開いた時の傷は閉じても残る ${seen[seen.length - 1]}、戻った所のずれ ${Math.hypot(s.core.x - x0, s.core.y - y0).toFixed(2)} m`, shut && Math.abs(ph[1] - 24) < 3 && Math.abs(ph[2] - 180) < 3 && Math.abs(ph[3] - 24) < 3 && seen[seen.length - 1] === 1000 && Math.hypot(s.core.x - x0, s.core.y - y0) < 0.3);
  ok(`光線：伸びた時の絵の数 ${len}`, len > 3);
  while (s.core.ph !== 2) run(w, 1); kill(w, s.core); let fire = 0, has = true, turn = 0; run(w, 260, () => ({}), f => { fire = Math.max(fire, w.blasts.filter(b => b.t).length); has = has && ['v17body', 'v17head'].every(v => w.enemies.some(e => e.vart === v)) && w.enemies.includes(s.arm); if (!turn && s.lift.v < 0) turn = f; });
  ok(`芯を壊すと終わる：${s.result}・${s.ending}、体と頭と腕は残る ${has}、同時に燃える数 ${fire}（原作は枠いっぱいの 32）`, s.result === 'win' && !!s.ending && has && fire >= 30);
  ok(`上がる力が切れる：重さ ${S.getG()}、下がり始め ${turn} f、260 f の縦のずれ ${(Y(w)).toFixed(0)} px`, S.getG() === 0 && (turn > 0 || s.lift.v < 1)); }
{ const w = flying(), m = w.m, s = w.st; for (const e of [s.arm, s.gun]) e.hard = 1; s.arm.ph = 0; s.arm.t = 1e9; s.gun.cd = 1e9; run(w, 300, () => ({ my: -1 })); while (Y(w) < 500) run(w, 1, () => ({ my: -1 })); run(w, 60); w.ghost = 0; m.hp = m.hpMax; run(w, 101); const h = (m.hpMax - m.hp) / w.dmgJ;
  ok(`噴射の炎：100 f で傷 ${h.toFixed(0)}（原作 25 f に 12 ＝ 48〜60）`, h >= 48 && h <= 60); }
{ const w = play('v:5'), s = w.st; w.ghost = 1; const L = s.camL, T = s.camT, at = []; let moved = 0; for (const [mx, my] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { run(w, 200, () => ({ mx, my }), () => { moved = Math.max(moved, Math.abs(s.camL - L) + Math.abs(s.camT - T)); }); at.push(Math.round(mx ? s.mx(w.m.x) - L : s.my(S.origY(w.m)) - T)); }
  ok(`場面 5 の画面は動かない：動いた ${moved} px、自機の端 ${at.join('・')}（原作 15・240・40・192）`, moved === 0 && [16, 240, 40, 192].every((v, i) => Math.abs(v - at[i]) < 4)); }
process.exit(bad);
