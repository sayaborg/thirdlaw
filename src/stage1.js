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
if (typeof module !== 'undefined') module.exports = { STAGE1: S1DATA, stage1Solids };
