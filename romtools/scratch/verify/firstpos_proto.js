// 検証 352：試作で、物が最初に出た位置（画面の px。横＝カメラの左から、縦＝カメラの上から）と初めの速さ（px/f）を種類ごとに集める。
//  使い方：node firstpos_proto.js 面 秒 [右]   （自機は無敵。敵は 1 f 見たら消して枠を空ける＝くじを速く回す）
const { play, frame, GM } = require('/home/user/thirdlaw/tests/world.js');
const [st, sec, right] = process.argv.slice(2), w = play(st, { enter: false }), s = w.st, H = {}, seen = new WeakSet();
w.ghost = true; const PX = s.PX || (s.mx && 1 / (s.mx(1) - s.mx(0))) || 0.19;
const camL = () => s.camL ?? s.cam?.x ?? 0, camT = () => s.camT ?? s.cam?.y ?? 0;
for (const e of w.enemies) seen.add(e);
for (let f = 0; f < sec * 60; f++) { w.m.hp = Math.max(w.m.hp, 1e7); if (s.rate !== undefined && s.rate) s.rate = 4096;
  try { frame(w, { mx: right ? 1 : 0, my: 0 }); } catch (e) { console.log('止まった', f, e.message); break; }
  for (const e of [...w.enemies, ...(s.act || [])]) { if (seen.has(e)) continue; seen.add(e);
    const cy = e.cy || 0, k = [e.type, e.h, e.dk, e.art, e.ally ? '味方' : ''].filter(Boolean).join('/');
    (H[k] = H[k] || []).push([Math.round(s.mx(e.x) - camL()), Math.round(s.my(e.y + cy) - camT()), +((e.vx || 0)).toFixed(2), +((e.vy || 0)).toFixed(2), +((e.vx0 || 0) / PX / 60).toFixed(2), +((e.vy0 || 0) / PX / 60).toFixed(2)]);
    if (right !== 'keep' && !e.keep && s.camL !== undefined) e.hp = 0, e.gone = 1; }
  if (s.lost || s.clear) { console.log('面が終わった', f, s.lost || '成功'); break; } }
const r = a => { const u = [...new Set(a)].sort((x, y) => x - y); return u.length > 6 ? u[0] + '〜' + u[u.length - 1] : u.join(','); };
for (const k in H) console.log(st, k, H[k].length, '横', r(H[k].map(q => q[0])), '縦', r(H[k].map(q => q[1])), '速さ', r(H[k].map(q => q[2])), r(H[k].map(q => q[3])), '物理の初速', r(H[k].map(q => q[4])), r(H[k].map(q => q[5])));
