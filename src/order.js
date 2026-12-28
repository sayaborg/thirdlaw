'use strict';
// 任務の時刻、任務の前の命令（ブリーフィング）、任務の始まりの独り言。4 作品で同じ形。画面は page.html の #order と #clock、決まりは docs/STORY.md の「命令と時計」。
//  時刻の正本はここの WHEN だけ。日時群、H±、任務中の時計は、どれもここと、任務の経過（src/sim.js の newCarry の clock。H 時からの秒）から作る。
//  命令には、その時に軍が知っている事だけを書く。外れていた情報は、独り言と記録（src/story.js の RECORDS）で分かる。
const ORDER = (function () {
  const node = typeof module !== 'undefined' && module.exports;
  // 任務の時刻：［H 時（UTC）, 場所［名前, 北緯, 東経, UTC との差（時間）］（宇宙は名前だけ。協定世界時だけで書く）, 空（day・dusk・night。面の背景の絵の明るさ。null は空の無い所）, 発令から H 時までの分（命令の無い任務は null）, H 時の決め方（計画した時刻の無い、奇襲や逃走の任務は null。実際の時刻だけを出す）］
  //  gap：場面の間に過ぎる時間（場面 → 秒。続けて動かない任務だけ）
  const AT = { bergen: ['ベルゲン', 60.4, 5.3, 2], ridge: ['ノルウェー西部の山地', 60.6, 6.5, 2], base: ['ノルウェー軍の基地', 60.5, 7, 2], swiss: ['スイス東部', 47, 9.6, 2], pad: ['カザフスタン南部', 43.3, 70, 5], alps: ['アルプス山脈', 46.5, 8, 1], brux: ['ブリュッセル', 50.85, 4.35, 1],
    inland: ['オーストラリア内陸', -26, 133, 9.5], coast: ['オーストラリア東岸', -23, 151, 10], woods: ['アルタイ山脈の西', 49.8, 83.5, 5], altai: ['アルタイ山脈', 49.8, 86.6, 5], bishkek: ['ビシュケク', 42.9, 74.6, 6], baikonur: ['バイコヌール', 45.9, 63.3, 5],
    colony: ['敵のコロニー'], orbit: ['地球の周回軌道'], nova: ['アーク・ノバ'], fall: ['地球の上空'], ganymede: ['ガニメデ'], col2: ['占領されたコロニー'], fleet: ['敵艦隊の宙域'], hardia: ['要塞ハーディアの宙域'] };
  const WHEN = {
    G1: ['2064-10-08T16:40', 'bergen', 'dusk', 10, '港の護衛艦に大統領が着く時刻'], G2: ['2064-10-09T09:00', 'bergen', 'day', null, null], G3: ['2064-10-09T14:20', 'ridge', 'day', null, null], G4: ['2064-10-10T18:50', 'base', 'night', null, null],
    G5: ['2065-05-12T08:00', 'swiss', 'day', null, null], G6: ['2065-05-13T07:30', 'swiss', 'day', 720, 'アルベルト機が降りる時刻'], G7: ['2065-05-14T11:00', 'swiss', 'day', 120, 'アルベルト機が降りる時刻'], G8: ['2065-05-15T09:30', 'swiss', 'day', 45, 'アルベルト機が降りる時刻'],
    G9: ['2065-05-16T08:00', 'swiss', 'day', 120, 'アルベルト機が降りる時刻'], G10: ['2065-05-17T18:30', 'swiss', 'dusk', 20, 'アルベルト機が降りる時刻'], G11: ['2065-05-19T14:00', 'swiss', 'day', 60, 'アルベルト機が降りる時刻'], G12: ['2065-05-21T21:30', 'swiss', 'night', 90, 'アルベルト機が降りる時刻'],
    V1: ['2101-06-14T19:30', 'colony', null, 570, 'ジェイク機が艦を離れる時刻'], V2: ['2101-06-21T08:15', 'orbit', null, 495, 'ジェイク機が艦を離れる時刻'], V3: ['2101-07-06T02:00', 'nova', null, 720, 'ジェイク機が艦を離れる時刻'], V4: ['2101-07-06T03:05', 'fall', null, null, null],
    V5: ['2101-08-02T14:20', 'pad', 'dusk', 380, 'ジェイク機が艦を離れる時刻'], V6: ['2101-11-27T15:30', 'alps', 'dusk', 30, 'ジェイク機が艦を離れる時刻'], V7: ['2101-11-28T04:30', 'brux', 'night', 240, 'ジェイク機が艦を離れる時刻'],
    L1: ['2111-02-02T04:40', 'ganymede', null, 6, 'アサルトスーツ隊が格納庫を出る時刻'], L2: ['2111-02-02T11:20', 'ganymede', null, 40, '先頭の機体が基地を出る時刻'], L3: ['2111-12-05T10:00', 'orbit', null, 180, 'アサルトスーツ隊が艦を離れる時刻'], L4: ['2112-01-18T02:00', 'inland', 'day', 600, '先頭の機体が降下を始める時刻'],
    L5: ['2112-03-22T01:00', 'coast', 'day', null, null], L6: ['2112-05-14T01:30', 'inland', 'day', 720, '先頭の機体が降下を始める時刻'], L7: ['2112-07-02T09:00', 'col2', null, 900, '先頭の機体がコロニーに入る時刻'], L8: ['2112-07-25T17:00', 'fleet', null, 360, 'アサルトスーツ隊が射出される時刻'],
    R1: ['2124-08-29T06:00', 'woods', 'day', 900, 'カイル機が着地する時刻'], R2: ['2124-08-30T14:00', 'altai', 'night', 330, '4 機が登り始める時刻'], R3: ['2124-09-05T12:00', 'bishkek', null, null, null], R4: ['2124-09-08T13:40', 'baikonur', 'dusk', 8, 'カイル機が発進する時刻'],
    R5: ['2124-09-12T21:00', 'hardia', null, 540, 'カイル機が艦を離れる時刻'], R6: ['2124-09-13T03:30', 'hardia', null, 150, 'カイル機が艦を離れる時刻'], R7: ['2124-09-15T18:10', 'fall', null, 4, 'カイル機が QZ に追いつく時刻'],
  };
  const GAP = { 'g:1-5a': 39000, 'v:11': 5400 };   // 捕まって監房で夜を越す（10 時間 50 分）。アルプスの基地を抜けて夜になる（1 時間半）
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], two = n => String(n).padStart(2, '0');
  const hour = id => Date.parse(WHEN[id][0] + 'Z'), local = (id, t) => { const p = AT[WHEN[id][1]]; if (p.length < 4) return null; const d = new Date(t + p[3] * 36e5); return two(d.getUTCHours()) + two(d.getUTCMinutes()); };
  // 日時群：日 時分 Z 月 年（NATO の標準 STANAG 2014 の形「230220Z Jan 2000」）。t はミリ秒
  const dtg = t => { const d = new Date(t); return two(d.getUTCDate()) + two(d.getUTCHours()) + two(d.getUTCMinutes()) + 'Z ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  // H 時からの差：sec 秒 → H−00:00:12・H＋00:03:10
  const hms = sec => { const n = Math.floor(sec), a = Math.abs(n); return 'H' + (n < 0 ? '−' : '＋') + [a / 3600, a / 60 % 60, a % 60].map(q => two(Math.floor(q))).join(':'); };
  // 任務中の時計：H 時のある任務は H±、無い任務は実際の時刻（0412Z）。clock は H 時（無い任務は始まり）からの秒
  const clock = (id, sec) => WHEN[id][4] ? hms(sec) : dtg(hour(id) + sec * 1e3).slice(2, 7);

  //  kind：order ふつうの作戦命令、frag 断片命令（変わった項目だけを書き、ほかは「変更なし」。項目の名は全部残す）
  //  fig：図。map は面の地図から作る（marks は [横, 縦, 名前]。地図の px）。target は目標の絵 pic
  //  mutter：独り言の文。原作の説明の文から、本音だけを残す（用語の読みかえは TALK が行う）。face はその顔の絵
  const KIND = { order: '作戦命令', frag: '断片命令' };
  const ROWS = { state: '1 状況', task: '2 任務', plan: '3 実施', keep: '4 補給と収容', lead: '5 指揮と通信' };   // 作戦命令の 5 つの項目（STANAG 2014 の附属書 B）
  const LIST = {
    V1: { kind: 'order', from: '強襲艦バーシス　艦長', fig: { map: 1, marks: [[1300, 200, '突入口'], [5504, 544, '動力部']] },
      state: '敵はコロニーの中で大型戦艦を建造中。情報部の見立てでは未完成で、主砲は撃てない。',
      task: 'ジェイク小隊は戦艦の動力部を破壊し、出航できないようにする。',
      plan: ['H−10秒　バーシスが外壁を破って突入する', 'H時　ジェイク、ハーマンが降りる。ハーマンは敵の砲を引き受ける', 'H＋3分　カーツが先に艦尾へ回り、動力部までの距離を知らせる', 'H＋10分　ジェイクが動力部を撃つ', '中止　H＋15分までに壊せなければ、全機が艦へ戻る'],
      keep: '弾の補給は無い。壊れた機体は、歩けるうちに艦へ戻す。', lead: '指揮は艦長、誘導はクレア。',
      face: 'v_ed', mutter: ['上層部もムチャな作戦を考えたものだ。'] },
    R7: { kind: 'frag', from: '母艦ライセン　艦長', fig: { target: 'vx_l2_qzBody', name: 'QZ' },
      state: '要塞から出た大型の機動兵器が、地球へ落ちている。呼び名は QZ。性能の記録は、ほとんど無い。',
      task: 'カイル機は QZ を追い、大気圏へ落ちきる前に撃破する。',
      plan: ['H時　カイルが追いついて撃つ。追いつける位置にいるのは、この1機だけ', 'H＋1分　ほかの3機が落ちる線を追い、カイル機の収容に備える', '中止　H＋2分30秒までに撃破できなければ、追撃をやめて軌道へ戻る'],
      face: 'l2_7_0', mutter: ['なんてこった !!! こっちが本命だったのか！', 'どっちみち俺がやるしかないってことか.....'] },
  };
  const of = id => LIST[id] || null;
  // 項目の並び [名前, 文か文の並び]。断片命令で書いていない項目は「変更なし」
  const rows = q => Object.keys(ROWS).map(k => [ROWS[k], q[k] || '変更なし']);
  // 見出し：発令した所と日時群、H 時、命令全体で使う時間帯
  const head = id => { const [, at, , lead, def] = WHEN[id], h = hour(id), L = local(id, h); return { from: LIST[id].from, issued: dtg(h - lead * 6e4), h: dtg(h) + (L ? '（現地 ' + L + '）' : ''), def, zone: '時刻はすべて協定世界時（Z）', at: AT[at][0] }; };
  const api = { AT, WHEN, GAP, KIND, ROWS, LIST, hour, local, dtg, hms, clock, head, of, rows };
  if (node) module.exports = api;
  return api;
})();
