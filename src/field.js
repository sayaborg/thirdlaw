// 面の地図（3 作品で共通。設計の見直し 87）：地図の px と世界の m の直し方、当たり（地形）の渡し方と書きかえ、自機の始めの位置。面の状態 s（w.st）に欄として付ける。
//  frame：直し方だけ（s.X・s.Y・s.mx・s.my と、地図の大きさ s.W・s.H、世界の横 0 の所の地図の横 s.X0）
//  ground：地形も持つ面。s.terrain(四角)・s.layout(並べ方)・s.patch(書きかえ…) が地図の地形 s.stat を作り、s.put(箱…)・s.drop(箱…) が動く当たり s.dyn（壊すと消える物・動く床）を足し引きする。どれも、その場で物理へ渡す
//  start：自機を始めの位置に置く
const FLD = (function () {
  const A = typeof module !== 'undefined' ? require('./sim.js') : { mapRects, setSolids, solidAt, groundAt, getG: () => G, clamp };
  const frame = (s, W, H, px, X0 = 0) => Object.assign(s, { W, H, X0, X: x => (x - X0) * px, Y: y => (H - y) * px, mx: x => x / px + X0, my: y => H - y / px });
  // 四角の並びから、地図の四角 [x0, y0, x1, y1] を抜いた残り（坂の当たりは 1 ますずつなので、重なる坂はまるごと落とす。ますにそろえて抜けば、そのますの坂だけが落ちる）
  const cut = (rects, [x0, y0, x1, y1]) => rects.flatMap(r => { if (r[2] <= x0 || r[0] >= x1 || r[3] <= y0 || r[1] >= y1) return [r]; if (r.length > 5) return [];
    const ya = Math.max(r[1], y0), yb = Math.min(r[3], y1), out = [];
    if (r[1] < y0) out.push([r[0], r[1], r[2], y0, r[4]]); if (r[3] > y1) out.push([r[0], y1, r[2], r[3], r[4]]);
    if (r[0] < x0) out.push([r[0], ya, x0, yb, r[4]]); if (r[2] > x1) out.push([x1, ya, r[2], yb, r[4]]); return out; });
  // 並べ方の区切り [元の横 a, 元の横 b, 置く横 o, 使う高さ h（無ければ全部）, 下へずらす縦 d（無ければ 0）] の分の四角。坂は区切りをまたがない物だけ
  const part = (rects, [a, b, o, h = Infinity, d = 0]) => rects.flatMap(r => { const k = o - a; if (r[2] <= a || r[0] >= b || r[1] >= h) return [];
    if (r.length > 5) return r[0] >= a && r[2] <= b ? [[r[0] + k, r[1] + d, r[2] + k, r[3] + d, r[4], ...r.slice(5).map(y => y + d)]] : [];
    return [[Math.max(r[0], a) + k, r[1] + d, Math.min(r[2], b) + k, Math.min(r[3], h) + d, r[4]]]; });
  // at：世界の原点 [横, 縦] が地図のどこか（無ければ左下の角。ステージ1 だけが、始めの位置を原点にする）。
  // d：面の中身 { W, H, rects }。segs：並べ方（無ければ地図 1 枚をそのまま。絵（page.html）も同じ並びを使う）。grip：床の滑りやすさ [床, 下から抜けられる足場]（無ければ 1。sim.js の gripOf）
  function ground(s, d, px, { segs = [[0, d.W, 0]], grip, at = [0, d.H] } = {}) {
    frame(s, d.W, at[1], px, at[0]); s.dyn = []; const dx = at[0] * px, dy = (at[1] - d.H) * px, move = b => b.map((v, i) => i === 4 ? v : i < 2 ? v - dx : v + dy);
    const give = () => A.setSolids(s.dyn, s.stat);
    s.terrain = rects => { s.cur = rects; s.stat = A.mapRects(rects, s.W, d.H, px); if (dx || dy) s.stat = s.stat.map(move); if (grip) for (const b of s.stat) b.grip = grip[b[4] ? 1 : 0]; give(); };
    s.layout = q => { s.segs = q; s.W = Math.max(...q.map(([a, b, o]) => o + b - a)); s.terrain(q.flatMap(g => part(d.rects, g))); };
    // 地図の書きかえ 1 つ ＝ { cut 当たりを抜く四角の並び, add 足す当たり（どちらも無ければ絵だけ）, cells 絵が書きかわる四角の並び, pic 書きかえ後の絵（無ければ空き）, at その左上, sx 横に並んだ絵の中の左（16 px 四方だけ使う時） }。
    //  書きかえたあとの絵は s.patches の順に重ねる（画面は page.html の mapDraw 1 つ。3 作品で共通。試作 443）
    s.patches = []; s.jobs = [];
    s.patch = (...qs) => { const T = qs.filter(q => q.cut || q.add); if (T.length) s.terrain(T.reduce((r, q) => (q.cut || []).reduce(cut, r).concat(q.add || []), s.cur)); s.patches.push(...qs); };
    // 壊れると少しずつ書きかわる物（物の欄 brk ＝ 仕事の並び。倒れた時に sim.js の felled が渡す）：仕事 ＝ { rows 行の並び（形は tools/breaks.py）, every 何 f ごとか（無ければ 1）, n 1 回の行の数（無ければ 1）, boom 何行ごとに爆発を出すか }
    const tile = ([x, y, i, add]) => { const box = [[x, y, x + 16, y + 16]]; return { cells: box, ...(add ? { cut: box, add } : null), ...(i >= 0 ? { pic: d.brkPic, at: [x, y], sx: i * 16 } : null) }; };
    s.breakMap = jobs => { for (const j of jobs) s.jobs.push({ every: 1, n: 1, ...j, rows: j.rows.slice(), t: 0 }); };
    s.mapStep = w => { if (!s.jobs.length) return; const out = []; for (const j of s.jobs) if (++j.t % j.every === 0) { const q = j.rows.splice(0, j.n); out.push(...q.map(tile)); if (j.boom && j.rows.length % j.boom === 0) w.m.ev.push(['boom', s.X(q[0][0] + 8), s.Y(q[0][1] + 8), 0, 0]); }
      s.jobs = s.jobs.filter(j => j.rows.length); if (out.length) s.patch(...out); };   // 1 f に 1 回、面の係が呼ぶ
    s.put = (...b) => { s.dyn.push(...b); give(); };
    s.drop = (...b) => { s.dyn = s.dyn.filter(r => !b.includes(r)); give(); };
    s.layout(segs); return s;
  }
  // 自機（newWorld が横 0 の地面に立たせた形）を、地図の点 at に置く。壁の中なら上へずらし、重力があれば下の地面に立たせる。無重力か、下に地面が無ければ、足を離して浮かせる
  function start(w, at) { const s = w.st, m = w.m, x = s.X(A.clamp(at[0], 32, s.W - 32)); let y = s.Y(A.clamp(at[1], 32, s.H - 32)), k = 0; const up = s.Y(0) - s.Y(16);
    while (A.solidAt(x, y) && k++ < 200) y += up;
    const g = A.groundAt(x, y), air = !A.getG() || g < -1e8, dx = x - m.x, dy = air ? y - m.y : g;
    m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; if (air) { f.st = 'AIR'; f.mass = false; } } }
  // 原作の出す決まり（ヴァルケンの全部の場面。解析 56 の 6 章）：配置表の物 o（地図の px）は、画面のまわりの幅 32 px の帯に入った時に出る。画面の中にいきなりは出ない
  const band = (s, o) => { const x = o.x - s.camL, y = o.y - s.camT; return x >= -48 && x < 304 && y >= -48 && y < 272 && !(x >= -16 && x < 272 && y >= -16 && y < 240); };
  // 上がっていく縦穴（面の状態の欄 lift ＝ { e 上がった px, loop くり返す段 [上, 下] }。場面 17）：見える縦 Y0〜Y1 に置く絵の段の並び [絵の縦, 置く縦, 高さ]。絵は e だけ下へずれ、loop の下の端より上は loop の間をくり返す。lift が無ければ地図のまま
  const bands = (s, Y0, Y1) => { if (!s.lift) return [[Y0, Y0, Y1 - Y0]]; const { e, loop: [a, b] } = s.lift, d = Math.floor(e), out = [];
    for (let y = Y0; y < Y1;) { const r = y - d, q = r < b ? a + ((r - a) % (b - a) + b - a) % (b - a) : r, h = Math.min(Y1 - y, r < b ? b - q : Infinity); out.push([q, y, h]); y += h; } return out; };
  const api = { bands, frame, ground, start, cut, band };
  if (typeof module !== 'undefined') module.exports = api; return api;
})();
