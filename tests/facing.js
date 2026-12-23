// 物の向き face（1 右、−1 左）の決まり（試作 434。検証 395）。画面は、絵を左向きにそろえておき、face が 1 の物だけ返す。
//  ここでは、面を進めて、毎 f 自機の側を見る物・進む方を見る物・向きが固定の物を確かめる
const { play, frame, put } = require('./world.js');
let ng = 0; const ok = (t, c) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) ng = 1; };
// 面を n f 進め、f(w, e) を物ごとに呼ぶ
const run = (id, n, f, set) => { const w = play(id); w.ghost = 1; if (set) for (let i = 0; i < 30; i++) frame(w, {}); if (set) set(w); for (let i = 0; i < n; i++) { const m = w.m; m.hp = m.hpMax; const x0 = new Map([...w.enemies, ...(w.deco || [])].map(e => [e, e.x])); frame(w, { mx: i % 700 < 560 ? 1 : 0, jump: i % 120 < 30, jumpPressed: i % 120 === 0, aimX: m.x + 10, aimY: m.y, fire: i % 9 === 0, cannon: false }); for (const e of [...w.enemies, ...(w.deco || [])]) f(w, e, e.x - (x0.has(e) ? x0.get(e) : e.x), i); } return w; };
const tally = () => ({ n: 0, bad: 0 }), add = (q, good) => { q.n++; if (!good) q.bad++; }, line = (t, q) => ok(`${t}（見た ${q.n}、違い ${q.bad}）`, q.n > 0 && q.bad === 0);
// 自機の側：動く順（物が先か自機が先か）で 1 f ずれるので、横に近い所は見ない
const toward = (w, e) => Math.abs(w.m.x - e.x) < 3 || Math.sign(w.m.x - e.x) === e.face;
{ const k78 = tally(), mine = tally(), big = tally(), fix = tally();
  run('v:16', 2400, (w, e) => { if (e.k === 0x78) add(k78, toward(w, e)); if (e.k === 0x76 || e.k === 0x7A) add(fix, e.face === undefined); });
  line('場面 16：種類 78 は自機の側を見る', k78); line('場面 16：木箱と落ちる物は向きが固定', fix);
  // 種類 72 と、最後の 7E は、画面の右に置いて出す
  const last = k => w => { const s = w.st; s.todo.forEach(o => { o.done = 1; }); s.todo.push({ k, x: s.camL + 290, y: s.camT + 60 }); };
  run('v:16', 60, (w, e) => { if (e.k === 0x72) add(mine, toward(w, e)); }, last(0x72)); line('場面 16：種類 72 は自機の側を見る', mine);
  run('v:16', 600, (w, e) => { if (e.k === 0x7E && (e.c36 & 127) < 0x5F && e.c36) add(big, toward(w, e)); }, last(0x7E)); line('場面 16：種類 7E は自機の側を見る（向きを変えない 33 f のほか）', big); }
{ const h = tally(); run('v:12', 1500, (w, e) => { if (e.type === 'v12hover') add(h, toward(w, e)); }); line('場面 12：種類 64 は自機の側を見る', h); }
{ const r = tally(); run('v:14', 2400, (w, e, dx) => { if (e.type === 'v14man' && e.run && dx) add(r, Math.sign(dx) === e.face); }); line('場面 14：走る人は走る方を向く', r); }
{ const c = tally(), a = tally(); run('v:11', 2400, (w, e, dx) => { if (e.type !== 'v11boss' || !dx) return; if (e.ph === 2) add(c, Math.sign(dx) === e.face); else if (e.face) add(a, true); }); line('場面 11：ボスの突進は進む方を向く', c); line('場面 11：ボスは向きを持つ', a); }
{ const s = tally(); run('v:8', 2400, (w, e) => { if (e.type === 'v8esc' && e.face !== undefined) add(s, e.face === -1); }); line('場面 8：護衛は向きが固定（左）', s); }
{ const k = tally(); run('v:3', 1200, (w, e) => { if (e.type === 'suit' && e.art === 's3walk' && e.wd && e.face !== undefined) add(k, e.face === e.wd); }); line('ステージ3：脚の多い敵は歩く方を向く', k); }
// レイノス（検証 396.3）：4b の案内役と、浮いて撃つ敵（車体は進む方、砲塔は自機の側）
{ const g = tally(), b = tally(), t = tally(), seen = new Set(); run('l:4b', 5400, (w, e, dx) => { if (e.type === 'lyfloat' && e.plan && e.w && e.plan.vx && e.hp > 0) { const bad = !e.w.m.fallen && !(e.w.m.getup > 0) && Math.abs(e.plan.vx) > 0.03 && e.face !== Math.sign(e.plan.vx); add(b, !(bad && e.wasBad)); e.wasBad = bad;   /* 物の動きのあとに体が向くので、替わった f だけ 1 f 遅れる。倒れて起きるまでは操縦が止まり、向きも替わらない〔試作 472〕 */ if (e.top.face) add(t, toward(w, { x: e.x, face: e.top.face })); seen.add(e.top.fr); } });
  run('l:4b', 600, (w, e, dx) => { if (e.type === 'lyguide' && Math.abs(dx) > 1e-4) add(g, Math.sign(dx) === e.face); }, w => put(w, w.st.X(2310), w.m.y));
  line('レイノス 4b：案内役は歩く方を向く', g); line('レイノス 4b：浮く砲台の車体は進む方を向く', b); line('レイノス 4b：浮く砲台の砲塔は自機の側を向く', t); }
process.exit(ng);
