// 面の地図（3 作品で共通。設計の見直し 87）：地図の px と世界の m の直し方、当たり（地形）の渡し方と書きかえ、自機の始めの位置。面の状態 s（w.st）に欄として付ける。
//  frame：直し方だけ（s.X・s.Y・s.mx・s.my と、地図の大きさ s.W・s.H、世界の横 0 の所の地図の横 s.X0）
//  ground：地形も持つ面。s.terrain(四角)・s.layout(並べ方)・s.patch(書きかえ…) が地図の地形 s.stat を作り、s.put(箱…)・s.drop(箱…) が動く当たり s.dyn（壊すと消える物・動く床）を足し引きする。どれも、その場で物理へ渡す
//  start：自機を始めの位置に置く
const FLD = (function () {
  const A = typeof module !== 'undefined' ? require('./sim.js') : SIM;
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
  //  s.tall：地図の高さ px（s.H は世界の高さ 0 の所の縦で、ステージ1 だけ違う）
  function ground(s, d, px, { segs = [[0, d.W, 0]], grip, at = [0, d.H] } = {}) {
    frame(s, d.W, at[1], px, at[0]); s.tall = d.H; s.dyn = []; const dx = at[0] * px, dy = (at[1] - d.H) * px, move = b => b.map((v, i) => i === 4 ? v : i < 2 ? v - dx : v + dy);
    const give = () => A.setSolids(s.dyn, s.stat);
    s.terrain = rects => { s.cur = rects; s.stat = A.mapRects(rects, s.W, d.H, px); if (dx || dy) s.stat = s.stat.map(move); if (grip) for (const b of s.stat) b.grip = grip[b[4] ? 1 : 0]; give(); };
    s.layout = q => { s.segs = q; s.W = Math.max(...q.map(([a, b, o]) => o + b - a)); s.terrain(q.flatMap(g => part(d.rects, g))); };
    // 地図の書きかえ 1 つ ＝ { cut 当たりを抜く四角の並び, add 足す当たり（どちらも無ければ絵だけ）, cells 絵が書きかわる四角の並び, pic 書きかえ後の絵（無ければ空き）, at その左上, sx 横に並んだ絵の中の左, size 使う大きさ［横, 縦］（sx がある時。無ければ 16 px 四方） }。
    //  書きかえたあとの絵は s.patches の順に重ねる（画面は page.html の mapDraw 1 つ。3 作品で共通。試作 443）
    s.patches = []; s.jobs = [];
    s.patch = (...qs) => { const T = qs.filter(q => q.cut || q.add); if (T.length) s.terrain(T.reduce((r, q) => (q.cut || []).reduce(cut, r).concat(q.add || []), s.cur)); s.patches.push(...qs); };
    // 少しずつ書きかわる物（壊れた物の欄 brk ＝ 仕事の並び。倒れた時に sim.js の felled が渡す）：仕事 ＝ { rows 行の並び（形は tools/breaks.py。書きかえ patch そのままでもよい）, every 何 f ごとか（無ければ 1）, n 1 回の行の数（無ければ 1） }
    const tile = q => { if (q.cells) return q; const [x, y, i, add] = q, box = [[x, y, x + 16, y + 16]]; return { cells: box, ...(add ? { cut: box, add } : null), ...(i >= 0 ? { pic: d.brkPic, at: [x, y], sx: i * 16 } : null) }; };
    s.breakMap = jobs => { for (const j of jobs) s.jobs.push({ every: 1, n: 1, ...j, rows: j.rows.slice(), t: 0 }); };
    s.mapStep = w => { if (!s.jobs.length) return; const out = []; for (const j of s.jobs) if (++j.t % j.every === 0) { const q = j.rows.splice(0, j.n); out.push(...q.map(tile)); }
      s.jobs = s.jobs.filter(j => j.rows.length); if (out.length) s.patch(...out); };   // 1 f に 1 回、面の係が呼ぶ
    // 弾で欠ける升（面の中身の欄 chip ＝ { pic 16 px の絵を横に並べた物, rows［升の縦, 始まりの升の横, 絵の番号, …］の並び }）：世界の点 a から b へ進んで地形に当たった弾が、道の始めに会う升の絵を、1 度だけ替える。当たりは替わらない
    if (d.chip) { const left = new Map(d.chip.rows.flatMap(([y, x, ...q]) => q.map((i, k) => [y * d.W + x + k, i]))), done = new Set(), C = 16;
      s.chip = (a, b) => { const p = [s.mx(a[0]), s.my(a[1])], q = [s.mx(b[0]), s.my(b[1])], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])) || 1;
        for (let t = 0; t <= n; t++) { const [x, y] = p.map((v, i) => Math.floor((v + (q[i] - v) * t / n) / C)), k = y * d.W + x; if (!left.has(k)) continue;
          if (!done.has(k)) { done.add(k); s.patches.push({ cells: [[x * C, y * C, (x + 1) * C, (y + 1) * C]], pic: d.chip.pic, at: [x * C, y * C], sx: left.get(k) * C }); } return; } }; }
    // 動く升（面の中身の欄 flow ＝ { pic 升の絵を横に、コマを縦に並べた物, n コマ, beat 1 コマの f, rows 形は chip と同じ }）：滝など。画面（page.html の mapDraw）が、地図の上へ今のコマを置く。当たりは替わらない
    s.flows = d.flow ? d.flow.rows.flatMap(([y, x, ...q]) => q.map((i, k) => ({ cells: [[(x + k) * 16, y * 16, (x + k + 1) * 16, y * 16 + 16]], pic: d.flow.pic, at: [(x + k) * 16, y * 16], sx: i * 16, flow: d.flow }))) : [];
    s.put = (...b) => { s.dyn.push(...b); give(); };
    s.drop = (...b) => { s.dyn = s.dyn.filter(r => !b.includes(r)); give(); };
    // 流れる床（走る艦や列車に面を固定した時の、外の地面）：地図の四角 q の箱は止まったまま、面だけが横へ v m/s で流れる。beltStep(拍の長さ) が進める。立つ機体は、動く床（sim.js の r[7]）と同じ道で運ばれる
    s.belt = ([x0, y0, x1, y1], v) => { const r = [s.X(x0), s.X(x1), s.Y(y0), s.Y(y1), 0]; r[7] = [v, 0]; r.run = 0; s.belts = [...(s.belts || []), r]; s.put(r); };
    s.beltStep = dt => { for (const r of s.belts || []) r.run += r[7][0] * dt; };
    s.layout(segs); return s;
  }
  // 自機（newWorld が横 0 の地面に立たせた形）を、地図の点 at に置く。壁の中なら上へずらし、重力があれば下の地面に立たせる。無重力か、下に地面が無ければ、足を離して浮かせる
  function start(w, at) { const s = w.st, m = w.m, x = s.X(A.clamp(at[0], 32, s.W - 32)); let y = s.Y(A.clamp(at[1], 32, s.H - 32)), k = 0; const up = s.Y(0) - s.Y(16);
    while (A.solidAt(x, y) && k++ < 200) y += up;
    const g = A.groundAt(x, y), air = !A.getG() || g < -1e8, dx = x - m.x, dy = air ? y - A.origY(m) : g;
    m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; if (air) { f.st = 'AIR'; f.mass = false; } } }
  // 原作の出す決まり（ヴァルケンの全部の場面。解析 56 の 6 章）：配置表の物 o（地図の px）は、画面のまわりの幅 32 px の帯に入った時に出る。画面の中にいきなりは出ない
  const band = (s, o) => { const [l, r, t, b] = A.spill(s, { ow: 256, oh: 224 }), x = o.x - s.camL, y = o.y - s.camT, inside = d => x >= -d - l && x < 256 + d + r && y >= -d - t && y < 224 + d + b; return inside(48) && !inside(16); };   // 画面を広げている間は、広げた窓のまわり
  //  sendBack：画面の外へ去って消えた物 e（出した行を欄 o に持つ）を、去った所で配置表へ戻す。近づけば、始めの形でまた出る（$82:A2BE → $82:E29B。検証 315.3）
  const sendBack = (s, e) => { Object.assign(e.o, { x: s.mx(e.x), y: s.my(e.y), done: 0 }); e.hp = -1; };
  // 上がっていく縦穴（面の状態の欄 lift ＝ { e 上がった px, loop くり返す段 [上, 下] }。場面 17）：見える縦 Y0〜Y1 に置く絵の段の並び [絵の縦, 置く縦, 高さ]。絵は e だけ下へずれ、loop の下の端より上は loop の間をくり返す。lift が無ければ地図のまま
  const bands = (s, Y0, Y1) => { if (!s.lift) return [[Y0, Y0, Y1 - Y0]]; const { e, loop: [a, b] } = s.lift, d = Math.floor(e), out = [];
    for (let y = Y0; y < Y1;) { const r = y - d, q = r < b ? a + ((r - a) % (b - a) + b - a) % (b - a) : r, h = Math.min(Y1 - y, r < b ? b - q : Infinity); out.push([q, y, h]); y += h; } return out; };
  // 一時停止の間の小さい地図（ヴァルケン。原作 $80:C1F0〜C6A1、解析 86。プ＋実）：地形の 1 ます（16 px）が 1 点で、広さは横 80・縦 48 点まで（地図がそれより小さければ地図の大きさ）。今の画面がまん中に来るように置き、地図の端で止まる。
  //  下から抜けられる足場は、地図の横の奇数の列だけに点を置く。原作の地図は page 単位で、画面に出ないいちばん下の行も地形を持つので、地図の底に届く地形は page の端まで延ばす（検証 635.2。実）。mark：目標の位置（地図の px。無ければ null）。返す値の単位はどれも点で、小さい地図の左上から
  const CHART = { cell: 16, n: [80, 48], lead: [512, 256], page: 256 };   // lead：今の画面の左上から、小さい地図の左上まで。page：原作の地図の大きさの単位（地図の px）
  function chart(s, mark) { if (!s.cur) return null; const C = CHART.cell, [W, H] = [s.W, s.tall].map(v => Math.ceil(v / CHART.page) * CHART.page), n = [Math.min(CHART.n[0], W / C), Math.min(CHART.n[1], H / C)];
    const org = (cam, lead, k, size) => Math.floor(A.clamp(cam - lead, 0, Math.max(0, size - k * C)) / C), ox = org(s.camL, CHART.lead[0], n[0], W), oy = org(s.camT, CHART.lead[1], n[1], H), on = new Set();
    for (const r of s.cur) for (let y = Math.max(oy, Math.floor(r[1] / C)); y < Math.min(oy + n[1], Math.ceil((r[3] >= s.tall ? H : r[3]) / C)); y++) for (let x = Math.max(ox, Math.floor(r[0] / C)); x < Math.min(ox + n[0], Math.ceil(r[2] / C)); x++) if (!r[4] || x & 1) on.add((y - oy) * n[0] + x - ox);
    const at = (x, y) => [Math.floor(x / C) - ox, Math.floor(y / C) - oy], q = mark && at(...mark);
    return { n, dots: [...on].map(i => [i % n[0], Math.floor(i / n[0])]), view: at(s.camL, s.camT), mark: q && q[0] >= 0 && q[0] < n[0] && q[1] >= 0 && q[1] < n[1] ? q : null }; }
  // 画面の色の組を、名前 to の組へ寄せていく：色 1 つずつを per f に 1 段（32 段階の 1）。32 段で着く（原作の色の係 $80:C2F0 の形。実）。毎 f stepSkin が進める。rows は [行き先の組, 1 段の f, 着いてから待つ f（無ければ 0）] の並びで、1 つ着くと次へ移る（原作の台本も、終わると次の台本を呼ぶ）
  const fadeSkin = (s, [[to, per, stay = 0], ...then]) => { s.skinTo = { to, per, stay, then, f: 0 }; }, stepSkin = s => { const q = s.skinTo; if (q && ++q.f >= 32 * q.per + q.stay) { s.skin = q.to; s.skinTo = null; if (q.then.length) fadeSkin(s, q.then); } };
  // 重い気体の層（面の状態の欄 gas）。空気より重く、低い所に厚さ top〜low（地図の縦）でたまり、口 from から左へ、先の縦の線 x が to まで広がる。濃さ n（0〜1）は per f で満ち、off にすると同じ間で薄れる。吸うのは、機体の外にいる人だけ
  //  s.gas ＝ { pic 模様の絵, x, to, v 広がる速さ px／f, top, low, per, edge 先の形（top から 8 px おきの、x からのずれ。重いので下ほど先へ出る） }。描くのは page.html の gasPut
  const gasStep = s => { const q = s.gas; if (!q) return; q.n = A.clamp((q.n || 0) + (q.off ? -1 : 1) / q.per, 0, 1); q.x = Math.max(q.to, q.x - q.v); };
  const inGas = (s, x, y) => { const q = s.gas, X = s.mx(x), Y = s.my(y); return !!q && q.n > 0 && X > q.x && X < q.from && Y > q.top && Y < q.low; };
  const api = { gasStep, inGas, chart, bands, frame, ground, start, cut, band, sendBack, fadeSkin, stepSkin };
  if (typeof module !== 'undefined') module.exports = api; return api;
})();
