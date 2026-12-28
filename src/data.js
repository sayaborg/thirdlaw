// 面の中身（当たり・配置・装甲の表）の読み口 1 つ（設計の見直し 78）。src/ と tests/ は DATA.名前 で引く。無い物は null（その面は選べない）。
//  assets/original/     原作から取り出した物（公開前に取り除く）
//  assets/placeholder/  このリポジトリのために作った物（今はステージ1 の単純な床と足場だけ）
//  同じ名前のファイルがあれば原作の方を先に使う。環境変数 THIRDLAW_STAGE=placeholder で、原作の方を見ない（組み立てでは tools/build.py --placeholder）
//  ブラウザでは、tools/build.py がファイルの中身をこのファイルの前に並べる。
const DATA = (function () {
  if (typeof module === 'undefined') return {
    STAGE1: typeof STAGE1 !== 'undefined' ? STAGE1 : null, STAGE2: typeof STAGE2 !== 'undefined' ? STAGE2 : null, STAGE3: typeof STAGE3 !== 'undefined' ? STAGE3 : null,
    VSCENES: typeof VSCENES !== 'undefined' ? VSCENES : null, L2ARMOR: typeof L2ARMOR !== 'undefined' ? L2ARMOR : null,
    LEYNOS1: typeof LEYNOS1 !== 'undefined' ? LEYNOS1 : null, LEYNOS: typeof LEYNOS !== 'undefined' ? LEYNOS : null,
    GUNHAZARD: typeof GUNHAZARD !== 'undefined' ? GUNHAZARD : null, GHBRAIN: typeof GHBRAIN !== 'undefined' ? GHBRAIN : null };
  const fs = require('fs'), path = require('path'), dirs = process.env.THIRDLAW_STAGE === 'placeholder' ? ['placeholder'] : ['original', 'placeholder'];
  const read = f => { for (const d of dirs) { const p = path.join(__dirname, '..', 'assets', d, f + '.js'); if (fs.existsSync(p)) return require(p); } return {}; };
  const out = { STAGE1: null, STAGE2: null, STAGE3: null, VSCENES: null, L2ARMOR: null, LEYNOS1: null, LEYNOS: null, GUNHAZARD: null, GHBRAIN: null };
  return Object.assign(out, ...['stage1data', 'stage2data', 'stage3data', 'vscenes', 'leynos1data', 'leynosdata', 'gunhazarddata', 'gunhazardbrain'].map(read));
})();
if (typeof module !== 'undefined') module.exports = DATA;
