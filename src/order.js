'use strict';
// 任務の前の命令（ブリーフィング）と、任務の始まりの独り言。4 作品で同じ形。画面は page.html の #order、決まりは docs/STORY.md の「命令と独り言」。
//  命令には、その時に軍が知っている事だけを書く。外れていた情報は、独り言と記録（src/story.js の RECORDS）で分かる。
//  kind：order ふつうの作戦命令（全部の項目）、frag 途中で変わった事だけを伝える緊急命令。命令の無い任務は、表に行を置かず独り言だけにする
//  fig：図。map は面の地図から作る（marks は [横, 縦, 名前]。地図の px）。target は目標の絵 pic。
//  mutter：独り言の文。原作の説明の文から、本音だけを残す（用語の読みかえは TALK が行う）。face はその顔の絵
const ORDER = (function () {
  const node = typeof module !== 'undefined' && module.exports;
  const KIND = { order: '作戦命令', frag: '緊急命令' };
  const ROWS = { state: '状況', task: '任務', plan: '実施', limit: '中止の条件', keep: '補給と収容', lead: '指揮と通信' };   // 並びは、実際の作戦命令の 5 つの項目。中止の条件は、実施のうちの大事な所を分けた物
  const LIST = {
    V1: { kind: 'order', from: '強襲艦バーシス　艦長', fig: { map: 1, marks: [[1300, 200, '突入口'], [5504, 544, '動力部']] },
      state: '敵はコロニーの中で大型戦艦を建造中。情報部の見立てでは未完成で、主砲は撃てない。',
      task: 'ジェイク小隊は戦艦の動力部を破壊し、出航できないようにする。',
      plan: ['バーシス　外壁を破って突入し、小隊を降ろす', 'カーツ　先に艦尾へ回り、動力部の位置を測って知らせる', 'ハーマン　ジェイクの側で、敵の砲を引き受ける', 'ジェイク　艦尾へ進み、動力部を撃つ'],
      limit: '動力部が艦につながる前に壊せなければ、全機が艦へ戻る。', keep: '弾の補給は無い。壊れた機体は、歩けるうちに艦へ戻す。', lead: '指揮は艦長、誘導はクレア。',
      face: 'v_ed', mutter: ['上層部もムチャな作戦を考えたものだ。'] },
    R7: { kind: 'frag', from: '母艦ライセン', fig: { target: 'vx_l2_qzBody', name: 'QZ' },
      state: '要塞から大型の機動兵器が出て、地球へ落ち始めた。呼び名は QZ。性能の記録は、ほとんど無い。',
      task: 'カイル機は QZ を追い、大気圏へ落ちきる前に撃破する。',
      plan: ['カイル　追って撃つ。追いつける位置にいるのは、この1機だけ', 'ほかの3機　落ちる線を追い、カイル機の収容に備える'],
      limit: '追い始めて2分半を過ぎると、自力では軌道へ戻れない。', lead: 'ほかは、要塞への潜行の命令のまま。',
      face: 'l2_7_0', mutter: ['なんてこった !!! こっちが本命だったのか！', 'どっちみち俺がやるしかないってことか.....'] },
  };
  const of = id => LIST[id] || null;
  // 項目の並び [名前, 文か文の並び]。無い項目は出さない
  const rows = q => Object.keys(ROWS).filter(k => q[k]).map(k => [ROWS[k], q[k]]);
  const api = { KIND, ROWS, LIST, of, rows };
  if (node) module.exports = api;
  return api;
})();
