// 天井の低い所で跳んでも、頭を強く打たず、倒れないか（設計の見直し 97）。頭の上のすき間 0.5〜4 m。立って・歩きながら・ローラーで（ローラーはある機体だけ）、短く押す・押している間（0.25 秒。敵の操縦と同じくらい）。
//  天井が、跳ぶ高さより高い時は、跳ぶ高さが変わらない。ローラーは、体が傾いたまま入るので、48 回に 2 回までは許す（前は 12 回ほど）
const S = require(process.env.ROOT ? process.env.ROOT + '/src/sim.js' : '../src/sim.js');
let bad = 0; const ok = (c, t) => { console.log((c ? 'OK ' : 'NG ') + t); if (!c) bad++; };
function go(set, gap, hold, inp, wall) { const P = S.newWorld(S.PSETS[set]).m.P, roof = P.hStand - P.hip[1] + P.head + gap;
  S.setSolids([[-1e4, 1e4, 0, -50], ...(gap < 99 ? [[-1e4, 1e4, 1e3, roof]] : []), ...(wall ? [[12, 1e4, 1e3, 0]] : [])]); const w = S.newWorld(S.PSETS[set]), m = w.m; let hit = 0, fell = false, y0 = 0, top = -1e9;
  for (let i = 0; i < 240 * 7; i++) { const t = i / 240 - 3, vy = m.vy, y = m.y + P.head * Math.cos(m.th); if (i === 240 * 3) y0 = m.y; S.step(w, Object.assign({ aimX: m.x + 50, aimY: m.y, jump: t >= 0 && t < hold, jumpPressed: i === 240 * 3 }, inp), 1 / 240);
    if (y > roof - 0.05) hit = Math.max(hit, vy); if (t > 0) top = Math.max(top, m.y); if (Math.abs(m.th) > 1.2) fell = true; }
  return { hit, fell, top }; }
for (const set of ['valken', 'leynos', 'l2', 'suit', 'lysuit', 'lyallyd']) { let fell = 0, n = 0, hit = 0; const at = [];
  for (const gap of [0.5, 1, 1.5, 2, 3, 4]) for (const hold of [0.05, 0.25]) for (const [k, inp, wall] of [['立つ', {}], ['歩く', { mx: 1 }], ['壁へ', { mx: 1 }, 1], ['ローラー', { mx: 1, dash: true }]]) { const r = go(set, gap, hold, inp, wall); n++; hit = Math.max(hit, r.hit); if (r.fell) { fell++; at.push(k + gap); } }
  const a = go(set, 1e9, 0.05, {}).top, b = go(set, 30, 0.05, {}).top;
  ok(at.every(q => q.startsWith('ローラー')) && fell <= 2 && hit < 7 && Math.abs(a - b) < 1e-9, `${set}：倒れた ${fell}/${n} 回 ${at.join(' ')}、天井に当たる速さの最大 ${hit.toFixed(1)} m/s、天井が高い時の跳ぶ高さは同じ（${a.toFixed(2)}・${b.toFixed(2)} m）`); }
// 蹴り始めた時に肩の 10 cm 先から天井が続く。足が離れるまでに肩が入り、後から頭が通る。
for (const set of ['valken', 'v110', 'suit', 'leynos']) {
  let cases = 0, entered = 0, fell = 0, hit = 0;
  for (const gap of [1, 2]) for (const mx of [-1, 1]) for (const dash of [false, true]) {
    S.setWorld(S.G0);
    const ground = [-1e4, 1e4, 0, -50];
    S.setSolids([ground]);
    const w = S.newWorld(S.PSETS[set]), m = w.m, P = m.P, roof = P.hStand - P.hip[1] + P.head + gap;
    let edge, inside = false, fallen = false;
    for (let i = -720; i < 780; i++) {
      S.step(w, { mx, dash, aimX: m.x + mx * 50, aimY: m.y, jump: i >= 0 && i < 12, jumpPressed: i === 0 }, 1 / 240);
      const pose = S.frame(m);
      if (m.jump && !m.jPrep) {
        const front = mx * pose.loc([P.box[2], P.box[3]])[0];
        if (edge == null) {
          edge = front + 0.1;
          S.setSolids([ground, mx > 0 ? [edge, 1e4, 1e3, roof] : [-1e4, -edge, 1e3, roof]]);
        }
        if (front > edge) inside = true;
      }
      const [x, y] = pose.loc([0, P.head]);
      if (mx * x > edge && y > roof - 0.05) hit = Math.max(hit, m.vy);
      if (m.fallen || m.getup) fallen = true;
    }
    cases++;
    if (inside) entered++;
    if (fallen) fell++;
  }
  ok(entered === cases && !fell && hit < 3, `${set}：踏み切り中に天井の下へ入った ${entered}/${cases} 回、転倒 ${fell} 回、頭が当たる速さの最大 ${hit.toFixed(1)} m/s`);
}
// 敵の操縦者が跳ぶのボタンを押し続けても（宙では噴射になる）、勢いだけで天井に届く間は噴かない（sim.js の roofNear。設計の見直し 99。前は噴き足した勢いで頭を打った）。30 秒ずつ
//  〔試作 472〕敵の噴射は尽きないので、30 秒噴き続ける。s3walk は遊びでは噴かない（試作 469 から脚だけ）ので、脚だけで跳び続ける
for (const [set, fly] of [['suit', 1], ['s3walk', 0], ['lysuit', 1]]) { let hit = 0, fell = 0, n = 0; const E = S.PSETS[set];
  for (const gap of [2, 3, 4, 6, 8]) for (const d of [0, 1]) { const P = S.newWorld(E).m.P, roof = P.hStand - P.hip[1] + P.head + gap; S.setSolids([[-1e4, 1e4, 0, -50], [-1e4, 1e4, 1e3, roof]]);
    const w = S.newWorld(), en = { type: 'suit', pset: set, x: 0, y: 0, hp: 1e9, ext: 1, land: S.VLAND }, IN = { aimX: 400, aimY: 5 }; let i = 0; en.pilot = (w2, e2, em) => { const o = { mx: d, jump: i % 480 > 60 }; return fly ? S.flyPad(em, o) : o; }; w.enemies = [en]; w.m.x = -100; for (const f of w.m.feet) f.x -= 100; n++; let f1 = false;
    for (; i < 240 * 30; i++) { const m = en.w && en.w.m, vy = m ? m.vy : 0, y = m ? m.y + P.head * Math.cos(m.th) : 0; S.step(w, IN, 1 / 240); if (y > roof - 0.05) hit = Math.max(hit, vy); if (m && Math.abs(m.th) > 1.2) f1 = true; }
    if (f1) fell++; }
  // 噴き続ける機体は、30 秒ずっと天井をかすり続けるので、10 回に 2 回までは許す（すき間と拍子を変えた 36 通りでは、前の版でも 10 回倒れた。設計の見直し 164）
  ok(fell <= (fly ? 2 : 0) && hit < 7, `敵 ${set}：${fly ? '押し続けて噴く' : '脚で跳び続ける'}。倒れた ${fell}/${n} 回、天井に当たる速さの最大 ${hit.toFixed(1)} m/s`); }
process.exit(bad ? 1 : 0);
