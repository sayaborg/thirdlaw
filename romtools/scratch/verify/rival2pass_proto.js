// 試作：レイノス 8c の 2 回目の相手が生きたまま、自機とカメラが原作の限り（カメラ横 1503、自機 1503＋299）を越えられるかを見る（検証 398 章）。自機は相手の少し左へ置き、あとは右へ押し続けるだけ
//  使い方：node romtools/scratch/verify/rival2pass_proto.js
const { play, frame, put } = require('../../../tests/world.js'), w = play('l:8c', { enter: false }), s = w.st, mk = s.mark.rival2;
w.ghost = 1; put(w, s.X(mk[0] - 200), s.Y(mk[1])); console.log('相手の置き場 px', mk, '地図の幅', s.W, '面の bound', s.bound); let hit = 0;
for (let f = 0; f <= 1200; f++) { w.m.hp = 1e9; if (s.rival) s.rival.hp = 65; frame(w, { mx: 1 }); if (f % 100 === 0) console.log('f', f, '自機 px', Math.round(s.mx(w.m.x)), Math.round(s.my(w.m.y)), 'カメラ左', Math.round(s.camL), '相手の耐久', s.rival && Math.round(s.rival.hp)); }
