// 検証 539：自動の操縦（tools/playthrough.js）で面を終わりまで動かし、画面が止まっている間に、動いて画面の外へ出た敵を並べる。
//  使い方：node lockout_proto.js 面[,面] [f 18000]。画面の外＝物の位置が見える画面から 16 px より外。止まっている＝120 f 続けて画面が動かない
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js'), org = W.frame, R = {};
let id = '', cam = null, still = 0, f = 0, was = null;
W.frame = (w, ...a) => { const r = org(w, ...a); try { look(w); } catch (e) { console.error(String(e).slice(0, 120)); } return r; };
function look(w) { if (w !== was) { was = w; still = 0; cam = null; f = 0; } f++; const v = S.viewOf(w); if (!v) return; const u = S.gameUnits(w.game).px;
  still = cam && Math.abs(v[0] - cam[0]) + Math.abs(v[2] - cam[1]) < u * .05 ? still + 1 : 0; cam = [v[0], v[2]]; if (still < 120) return;
  for (const e of w.enemies) { if (!(e.hp > 0) || e.ally) continue; const x = (e.x - v[0]) / u, y = (v[3] - e.y) / u, ww = (v[1] - v[0]) / u, h = (v[3] - v[2]) / u;
    const T = e._t539 = e._t539 || { x, y, in: 0, path: 0 }; T.path += Math.hypot(x - T.x, y - T.y); T.x = x; T.y = y; const out = Math.max(-x, x - ww, -y, y - h); if (out <= 0) { T.in++; continue; }
    if (out < 16 || !T.in || T.path < 30) continue; const k = (w.st && w.st.name || '') + ' ' + e.type + '/' + (e.k != null && typeof e.k !== 'object' ? e.k : '') + '/' + (e.h || ''), q = R[k] = R[k] || { f: 0, ids: new Set(), 左: 0, 右: 0, 上: 0, 下: 0, 初: f };
    q.f++; q.ids.add(e); q.左 = Math.max(q.左, -x | 0); q.右 = Math.max(q.右, x - ww | 0); q.上 = Math.max(q.上, -y | 0); q.下 = Math.max(q.下, y - h | 0); } }
process.on('exit', () => { for (const k in R) { const q = R[k]; console.log(process.argv[2], k, q.ids.size + '機', q.f + 'f', '初' + q.初, '左' + q.左, '右' + q.右, '上' + q.上, '下' + q.下); } });
require('../../../tools/playthrough.js');
