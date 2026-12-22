// ステージ1・最初の場面の当たりの作り方。当たりと配置の中身（STAGE1）は別のファイルにある：
//   assets/original/stage1data.js     原作から取り出したもの（公開前に取り除く）
//   assets/placeholder/stage1data.js  仮の地形（このリポジトリのために作った単純な床と足場）
// ブラウザでは tools/build.py がどちらかをこのファイルの前に並べる。Node.js（tests/）では原作のものがあればそれを、なければ仮のものを読む。
var S1DATA = (function () {
  if (typeof module === 'undefined') return STAGE1;
  const fs = require('fs'), path = require('path'), o = path.join(__dirname, '..', 'assets', 'original', 'stage1data.js');
  return require(fs.existsSync(o) && process.env.THIRDLAW_STAGE !== 'placeholder' ? o : path.join(__dirname, '..', 'assets', 'placeholder', 'stage1data.js')).STAGE1;
})();
// 当たりの四角は、ほかの面と同じ道具（tools/tiles.py）で原作の表から作った物（tools/make_stage1.py。坂の形も表から）。〔訂正 試作 356〕前は「原作の坂の当たりは階段」とみて、幅 16 px の列の段を坂とみなしてつないでいた。
//  原作の表には坂の値があり（検証 317.3）、階段ではない
const stage1Solids = PX => S1DATA.rects.map(r => (typeof module !== 'undefined' ? require('./sim.js').mapRect : mapRect)([r[0] - S1DATA.px0, r[1], r[2] - S1DATA.px0, ...r.slice(3)], S1DATA.py0, PX));
// 敵と物：原作の配置表（objs の [種類, x, y, 副番号]）のうち、下の表の種類を置く。dy：置く高さ（足もとからの px）。耐久力は原作。
//  mapArt：絵は地図に描かれている（壊れたら黒く塗る）。原作の種類 0A 固定砲台・1A 盾持ちの歩く敵・10 敵メカ（vgun：原作の武器。試作 191。sim.js の vGun）・18 円盤・0E 箱（sub：中身の副番号）
function stage1Enemies(PX) {
  const KS = typeof module !== 'undefined' ? require('./sim.js').KINDS : KINDS, PT = typeof module !== 'undefined' ? require('./sim.js').VPTS : VPTS;   // 物の種類の表（sim.js）。砲台の耐久力は KINDS._.hp（原作 72）。〔訂正 試作 281〕前は B.enHp を読んでいたが、段階 3 の整理で無くなり undefined だった（検証 114）
  const K = { 0x0A: { type: 'turret', dy: 0, hp: KS._.hp, mapArt: 1 }, 0x1A: { type: 'walker', dy: 24, hp: KS.walker.hp }, 0x10: { type: 'suit', dy: 24, hp: KS.suit.hp, vgun: 1 }, 0x18: { type: 'saucer', dy: 0, hp: 1 }, 0x0E: { type: 'box', dy: 9, hp: 1, sub: 1 } };
  return S1DATA.objs.filter(o => K[o[0]]).map(o => { const k = K[o[0]], e = { type: k.type, x: (o[1] - 968 - S1DATA.px0) * PX, y: (S1DATA.py0 - (o[2] + k.dy)) * PX, hp: k.hp, pts: PT[o[0]] };
    if (k.vgun) e.vgun = k.vgun; if (k.sub) e.sub = o[3]; if (k.mapArt) e.mapArt = 1; return e; });
}
// 開発用の印：原作の配置表の全部の物 [x, y, 種類]（m）。画面は種類ごとに色を分けて十字を描く
const stage1Marks = PX => S1DATA.objs.map(o => [(o[1] - 968 - S1DATA.px0) * PX, (S1DATA.py0 - o[2]) * PX, o[0]]);
if (typeof module !== 'undefined') module.exports = { STAGE1: S1DATA, stage1Solids, stage1Enemies, stage1Marks };
