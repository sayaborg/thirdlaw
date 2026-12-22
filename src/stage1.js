// ステージ1・最初の場面の当たりの作り方。当たりと配置の中身（STAGE1）は別のファイルにある：
//   assets/original/stage1data.js     原作から取り出したもの（公開前に取り除く）
//   assets/placeholder/stage1data.js  仮の地形（このリポジトリのために作った単純な床と足場）
// ブラウザでは tools/build.py がどちらかをこのファイルの前に並べる。Node.js（tests/）では原作のものがあればそれを、なければ仮のものを読む。
var S1DATA = (function () {
  if (typeof module === 'undefined') return STAGE1;
  const fs = require('fs'), path = require('path'), o = path.join(__dirname, '..', 'assets', 'original', 'stage1data.js');
  return require(fs.existsSync(o) && process.env.THIRDLAW_STAGE !== 'placeholder' ? o : path.join(__dirname, '..', 'assets', 'placeholder', 'stage1data.js')).STAGE1;
})();
// 原作の当たりは16pxのブロック単位で、絵が坂のところも当たりは階段になっている。幅16pxの列が 16px 以内の段差で隣と続いているところは、坂としてつなぐ
function stage1Solids(PX) {
  const R = S1DATA.rects, out = [];
  const nb = (r, side) => R.find(s => !s[4] && s !== r && (side < 0 ? s[2] === r[0] : s[0] === r[2]) && Math.abs(s[1] - r[1]) <= 16 && s[3] > r[1] && r[3] > s[1]);
  for (const r of R) {
    let yl = r[1], yr = r[1];
    if (!r[4] && r[2] - r[0] <= 16) {
      const L = nb(r, -1), Rr = nb(r, 1);
      if (L) yl = L[2] - L[0] > 16 ? L[1] : (L[1] + r[1]) / 2;
      if (Rr) yr = Rr[2] - Rr[0] > 16 ? Rr[1] : (Rr[1] + r[1]) / 2;
    }
    const o = [(r[0] - S1DATA.px0) * PX, (r[2] - S1DATA.px0) * PX, (S1DATA.py0 - Math.min(yl, yr)) * PX, (S1DATA.py0 - r[3]) * PX, r[4] || 0];
    if (yl !== yr) o.push((S1DATA.py0 - yl) * PX, (S1DATA.py0 - yr) * PX);
    out.push(o);
  }
  return out;
}
// 敵と物：原作の配置表（objs の [種類, x, y, 副番号]）のうち、下の表の種類を置く。dy：置く高さ（足もとからの px）。耐久力は原作。
//  mapArt：絵は地図に描かれている（壊れたら黒く塗る）。原作の種類 0A 固定砲台・1A 盾持ちの歩く敵・10 敵メカ（vgun：原作の武器。試作 191。sim.js の vGun）・18 円盤・0E 箱（sub：中身の副番号）
function stage1Enemies(PX) {
  const KS = typeof module !== 'undefined' ? require('./sim.js').KINDS : KINDS, PT = typeof module !== 'undefined' ? require('./sim.js').VPTS : VPTS;   // 物の種類の表（sim.js）。砲台の耐久力は KINDS._.hp（原作 72）。〔訂正 試作 281〕前は B.enHp を読んでいたが、段階 3 の整理で無くなり undefined だった（検証 114）
  const K = { 0x0A: { type: 'turret', dy: 0, hp: KS._.hp, mapArt: 1 }, 0x1A: { type: 'walker', dy: 24, hp: 80 }, 0x10: { type: 'suit', dy: 24, hp: 160, vgun: 1 }, 0x18: { type: 'saucer', dy: 0, hp: 1 }, 0x0E: { type: 'box', dy: 9, hp: 1, sub: 1 } };
  return S1DATA.objs.filter(o => K[o[0]]).map(o => { const k = K[o[0]], e = { type: k.type, x: (o[1] - 968 - S1DATA.px0) * PX, y: (S1DATA.py0 - (o[2] + k.dy)) * PX, hp: k.hp, pts: PT[o[0]] };
    if (k.vgun) e.vgun = k.vgun; if (k.sub) e.sub = o[3]; if (k.mapArt) e.mapArt = 1; return e; });
}
// 開発用の印：原作の配置表の全部の物 [x, y, 種類]（m）。画面は種類ごとに色を分けて十字を描く
const stage1Marks = PX => S1DATA.objs.map(o => [(o[1] - 968 - S1DATA.px0) * PX, (S1DATA.py0 - o[2]) * PX, o[0]]);
if (typeof module !== 'undefined') module.exports = { STAGE1: S1DATA, stage1Solids, stage1Enemies, stage1Marks };
