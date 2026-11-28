// ステージの読み込み。地形と配置の中身（STAGE1）は別のファイルにある。
//   assets/original/stage1.js    原作から取り出したもの（公開前に取り除く）
//   assets/placeholder/stage1.js 仮のステージ（このリポジトリのために作った単純な地形）
// ブラウザでは tools/build.py がどちらかをこのファイルの前に並べる。
// Node.js（tests/）では、原作のものがあればそれを、なければ仮のものを読む。THIRDLAW_STAGE=placeholder で仮のものに固定できる。
if (typeof module !== 'undefined') {
  const fs = require('fs'), path = require('path');
  const orig = path.join(__dirname, '..', 'assets', 'original', 'stage1.js'), ph = path.join(__dirname, '..', 'assets', 'placeholder', 'stage1.js');
  const useOrig = process.env.THIRDLAW_STAGE !== 'placeholder' && fs.existsSync(orig);
  globalThis.STAGE1 = require(useOrig ? orig : ph).STAGE1;
  globalThis.STAGE_IS_ORIGINAL = useOrig;
}
// 原作の当たりは16pxのブロック単位で、絵が坂のところも当たりは階段になっている。幅16pxの列が 16px 以内の段差で隣と続いているところは、坂としてつなぐ
function stage1Solids(PX) {
  const R = STAGE1.rects, out = [];
  const nb = (r, side) => R.find(s => !s[4] && s !== r && (side < 0 ? s[2] === r[0] : s[0] === r[2]) && Math.abs(s[1] - r[1]) <= 16 && s[3] > r[1] && r[3] > s[1]);
  for (const r of R) {
    let yl = r[1], yr = r[1];
    if (!r[4] && r[2] - r[0] <= 16) {
      const L = nb(r, -1), Rr = nb(r, 1);
      if (L) yl = L[2] - L[0] > 16 ? L[1] : (L[1] + r[1]) / 2;
      if (Rr) yr = Rr[2] - Rr[0] > 16 ? Rr[1] : (Rr[1] + r[1]) / 2;
    }
    const o = [(r[0] - STAGE1.px0) * PX, (r[2] - STAGE1.px0) * PX, (STAGE1.py0 - Math.min(yl, yr)) * PX, (STAGE1.py0 - r[3]) * PX, r[4] || 0];
    if (yl !== yr) o.push((STAGE1.py0 - yl) * PX, (STAGE1.py0 - yr) * PX);
    out.push(o);
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = { STAGE1, stage1Solids, isOriginal: STAGE_IS_ORIGINAL };
