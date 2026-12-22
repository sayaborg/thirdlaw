// 各関節が、今の動きで何度から何度まで動いているかを測る（自機）。node tests/joint_range.js
// 角度の基準（ユーザーの定義）：
//   股関節：胴体の軸にそって大腿が真下のとき 0°。前へ上げる＝屈曲（＋）、後ろへ引く＝伸展（−）
//   膝：まっすぐ 0°、曲げる＝屈曲（＋）
//   足首：足裏がすねに直角のとき 0°。つま先を上げる＝屈曲（＋）、下げる＝伸展（−）
// 脚の形は、画面の絵と同じ計算（src/sim.js の legPose）で出す。
const S = require('../src/sim.js');
const DT = 1 / 240, deg = r => r * 180 / Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LIM = { hip: [-90, 90], knee: [0, 150], ankle: [-60, 60] };
function legAngles(m, ft) { const q = S.legPose(m, ft); return { hip: deg(q.hip), knee: deg(q.knee), kneeSign: m.P.knee, ankle: deg(q.ankle), stretch: q.far }; }
const inp = o => Object.assign({ mx: 0, my: 0, walk: false, jump: false, jumpPressed: false, crouch: false, dash: false, fire: false, cannon: false, hit: false, aimX: null, aimY: null }, o);
function run(label, script, T) {
  S.setWorld(9.8); S.setSolids([[-1e6, 1e6, 0, -50]]); const w = S.newWorld();
  const r = { hip: [1e9, -1e9], knee: [1e9, -1e9], ankle: [1e9, -1e9] }, over = { hip: 0, knee: 0, ankle: 0 }; let n = 0, ks = 0, str = 0, prevJ = false;
  for (let i = 0; i < T * 240; i++) {
    const t = i / 240, o = script(t, w, i); const j = !!o.jump; o.jumpPressed = j && !prevJ; prevJ = j;
    if (o.topple) S.topple(w.m, o.topple);
    S.step(w, inp(o), DT);
    for (const ft of w.m.feet) { const a = legAngles(w.m, ft); n++; ks += a.kneeSign; if (a.stretch) str++;
      for (const k of ['hip', 'knee', 'ankle']) { r[k][0] = Math.min(r[k][0], a[k]); r[k][1] = Math.max(r[k][1], a[k]); if (a[k] < LIM[k][0] - 0.5 || a[k] > LIM[k][1] + 0.5) over[k]++; } }
  }
  const f = k => `${r[k][0].toFixed(0)}〜${r[k][1].toFixed(0)}°` + (over[k] ? `（範囲外 ${(100 * over[k] / n).toFixed(1)}%）` : '');
  console.log(`${label}：股関節 ${f('hip')}　膝 ${f('knee')}　足首 ${f('ankle')}　脚が届かず伸び切り ${(100 * str / n).toFixed(1)}%　膝 ${ks < 0 ? '後ろへ出る（逆関節）' : '前へ出る（正関節）'}`);
}
console.log('範囲（ユーザーの定義）：股関節 −90〜90°、膝 0〜150°、足首 −60〜60°');
run('立つ', () => ({}), 3);
run('歩く', t => ({ mx: 1, walk: true }), 6);
run('歩いて止まる・戻る', t => ({ mx: t % 3 < 1.5 ? 1 : -1, walk: true }), 9);
run('ローラーダッシュ', t => ({ mx: 1, dash: true }), 6);
run('しゃがむ', t => ({ crouch: t > 0.5 }), 3);
run('ジャンプと着地', t => ({ jump: t % 2.5 < 0.3 }), 8);
run('噴射して高く飛んで着地', t => ({ jump: t < 2.2, mx: 1 }), 7);
run('前へ倒す', (t, w, i) => ({ topple: i === 240 ? 1 : 0 }), 6);
run('後ろへ倒す', (t, w, i) => ({ topple: i === 240 ? -1 : 0 }), 6);
{ let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let cur = {};
  run('乱れた入力 60 秒', (t, w, i) => { if (i % 60 === 0) cur = { mx: [-1, 0, 1][Math.floor(rnd() * 3)], walk: rnd() < 0.5, dash: rnd() < 0.3, crouch: rnd() < 0.15, jump: rnd() < 0.3 }; return Object.assign({}, cur); }, 60); }
