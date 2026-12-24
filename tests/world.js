// 試験の世界の作り方（設計の見直し 10）：画面（page.html の reset）と同じ道で作る。面の表 STAGES の重力・値の組・地形・敵と、
//  機体の表 MECHS の機体・武器の一式・耐久力（GM.makeWorld → GM.applyMech）。試験だけの手直し（w.ghost など）は、作ったあとで書く。
//  stage：面の名前（'v:4'・'l:1'・'l2:2'・'t:flat' など）。opt：画面で選ぶ値（g：重力の倍率、mech：機体、enArms、gear、tBack・tSho：噴射の強さ kN、enter: false：始まりの動きをせず、着いた所に立って始める）。
//  既定は画面の初めの値と同じ（重力 1、機体は面の作品の物、噴射は sim.js の B の値）。
//  持ち越す物（GM.carry：ヴァルケンの武器・目標）は、試験どうしが混ざらないよう毎回新しくする（画面は遊んでいる間ずっと持ち越す）。keep: true で持ち越す
const S = require('../src/sim.js'), GM = require('../src/game.js'), CV = require('../src/vscene.js');
function play(stage, opt) { const o = Object.assign({ g: 1, mech: 'auto', enArms: false, tBack: S.B.tBack / 1000, tSho: S.B.tSho / 1000 }, opt);
  if (!o.keep) Object.assign(GM.carry, S.newCarry());
  const w = GM.makeWorld(stage, o); GM.applyMech(w, stage, o); return w; }
// 画面の 1 フレーム（1/60 秒）を進める：画面と同じ GM.tick（物理と面の係）を 1/240 秒ずつ 4 回〔設計の見直し 43〕。前は試験ごとに 1/60 秒の 1 回だった試験があり、
//  地形の当たりのばねが強すぎて体が空中で回るなど、画面に無い動きが出ていた（見直し 37 の残り）
const PER = Math.round(1 / 60 / GM.DT);
function frame(w, inp) { for (let k = 0; k < PER; k++) GM.tick(w, inp); }
// 撃たない試験で、倒さないと先が開かない敵（任務 6 の R16：画面の中心の近くに居続ける。検証 326.2）を倒したことにする。h：処理の番地
const fell = (w, h) => { for (const e of w.st.act) if (e.h === h) e.hp = 0; };
// 自機を置き直す（世界の座標 m。足も一緒に）。画面の端の壁（w.sides）は前の位置のものなので消し、次の拍に作り直させる（残すと、壁の中に置かれた体がはじき飛ばされる）
function put(w, x, y) { const m = w.m, dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; for (const f of m.feet) { f.x += dx; f.y += dy; } w.sides = w.sideS = null; }
// 配置表の物 o（面の状態の s.todo の 1 つ）を、画面と同じ決まり（FLD.band）で出す：物が画面の右の外 16 px に来る所へ自機と画面を運び、出るまで進める
function meet(w, o) { const s = w.st; let at = o.x - 200;
  for (let k = 0; k < 3; k++) { const x = s.X(at); put(w, x, S.groundAt(x, s.Y(o.y - 100)) + 3); CV.cam(w, true); at += o.x - 288 - s.camL; }
  for (let f = 0; f < 30 && !o.done; f++) frame(w, {}); if (!o.done) throw new Error('meet：物が出ない（種類 ' + o.k + '）'); }
// 画面と同じ道で次の場面へ（page.html の advance）：面の表の欄 go が次の面を返したら、持ち越す物を入れて、新しい世界を作る。まだなら同じ世界を返す
function cross(w, opt) { const n = GM.STAGES[w.stage].go(w); if (n == null) return w; GM.leave(w); return play(n, { ...opt, keep: true }); }
module.exports = { play, cross, frame, fell, put, meet, GM };
