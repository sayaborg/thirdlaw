// ステージ1・最初の場面の当たりの作り方。当たりと配置の中身は DATA.STAGE1（src/data.js）
const S1DATA = (typeof module !== 'undefined' ? require('./data.js') : DATA).STAGE1;
// 当たりの四角は、ほかの面と同じ道具（tools/tiles.py）で原作の表から作った物（tools/make_stage1.py。坂の形も表から）。〔訂正 試作 356〕前は「原作の坂の当たりは階段」とみて、幅 16 px の列の段を坂とみなしてつないでいた。
//  原作の表には坂の値があり（検証 317.3）、階段ではない
//  横も縦も原作の地図の px（始まりの戦艦が居る左の端 0 から 5632 まで）。at：世界の原点（始めの位置）
//  〔訂正 試作 465〕前は地図の絵が横 968 から始まり、左の端の 968 px は「1 周した続き」として右の端に 1 行ずれて付いていた。始めの位置の左 312 px は絵が 16 px 上にずれていて、梁がちぎれて見えた
const S1MAP = { W: 5632, H: 976, rects: S1DATA.rects, at: [S1DATA.px0, S1DATA.py0] };
// 面の状態 s にステージ1 の地形を付ける（src/field.js）。stage1Solids：地形の一覧だけ（試験で使う）
const stage1Ground = (s, PX) => (typeof module !== 'undefined' ? require('./field.js') : FLD).ground(s, S1MAP, PX, { at: S1MAP.at }), stage1Solids = PX => stage1Ground({}, PX).stat;
// 敵と物：原作の配置表（objs の [種類, x, y, 副番号]）のうち、下の表の種類を置く。dy：置く高さ（足もとからの px）。耐久力は原作。
//  砲台の絵は地図に描かれていて、壊れるとますが書きかわる（中身の欄 brk。検証 407.2。足場の上の 9 台（副番号 4）は、足場にも 48 px の穴が空く。〔訂正 試作 443〕前は壊れた所を黒く塗るだけだった）。原作の種類 0A 固定砲台・1A 盾持ちの歩く敵・10 敵メカ（vgun：原作の武器。試作 191。sim.js の vGun）・18 円盤・0E 箱（sub：中身の副番号）
function stage1Enemies(PX) {
  const VO = typeof module !== 'undefined' ? require('./sim.js').vOff : vOff, KS = typeof module !== 'undefined' ? require('./sim.js').KINDS : KINDS, HP = typeof module !== 'undefined' ? require('./sim.js').needHp : needHp, VK = typeof module !== 'undefined' ? require('./sim.js').vKind : vKind;   // 物の種類の表（sim.js）。砲台の耐久力は KINDS._.hp（原作 72）。〔訂正 試作 281〕前は B.enHp を読んでいたが、段階 3 の整理で無くなり undefined だった（検証 114）
  const K = { 0x0A: { type: 'turret', dy: 0, hp: HP('v', KS._.hp), sub: 1 }, 0x1A: { type: 'walker', dy: 24, hp: KS.walker.hp }, 0x10: { type: 'suit', dy: 24, hp: KS.suit.hp, vgun: 1 }, 0x18: { type: 'saucer', dy: 0, hp: 1 }, 0x0E: { type: 'box', dy: 9, hp: 1, sub: 1 } };
  return S1DATA.objs.map((o, i) => { if (!K[o[0]]) return null; const k = K[o[0]], e = { type: k.type, x: (o[1] - S1MAP.at[0]) * PX, y: (S1DATA.py0 - (o[2] + k.dy)) * PX, hp: k.hp, ...VK(o[0]) };
    if (k.vgun) Object.assign(e, { vgun: k.vgun, off: VO(i) }); if (k.sub) e.sub = o[3]; const b = S1DATA.brk && S1DATA.brk[i]; if (b) e.brk = [{ rows: b }]; return e; }).filter(e => e);
}
// 開発用の印：原作の配置表の全部の物 [x, y, 種類]（m）。画面は種類ごとに色を分けて十字を描く
const stage1Marks = PX => S1DATA.objs.map(o => [(o[1] - S1MAP.at[0]) * PX, (S1DATA.py0 - o[2]) * PX, o[0]]);
if (typeof module !== 'undefined') module.exports = { STAGE1: S1DATA, S1MAP, stage1Ground, stage1Solids, stage1Enemies, stage1Marks };
