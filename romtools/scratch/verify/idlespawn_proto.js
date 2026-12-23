// 試作：自機を置いたまま（無敵）で、時間がたつと新しく出る敵を、種類ごとに数と f で書く（検証 405 章。原作の側は vspawncensus.py）
//  使い方：node romtools/scratch/verify/idlespawn_proto.js f数 面…
const { play, frame } = require('../../../tests/world.js');
const N = +process.argv[2];
for (const id of process.argv.slice(3)) {
  const w = play(id, { enter: false }), seen = new Set(), T = {}; let ph = '', nx = '';
  for (let f = 0; f < N; f++) { w.m.hp = w.m.hp0 || w.m.hp; if (w.st.lost) { nx = '失敗 ' + f + ' ' + w.st.lost; break; } if (w.st.next || w.st.clear) { nx = '次へ・成功 ' + f; break; } frame(w, {});
    for (const e of w.enemies) if (!seen.has(e)) { seen.add(e); const k = (e.h && typeof e.h === 'string' ? e.h : e.type || '?') + (e.k != null ? ':' + (+e.k).toString(16) : ''); (T[k] = T[k] || []).push(f); } }
  console.log(id, nx, Object.entries(T).map(([k, v]) => k + '×' + v.length + ' f ' + v.slice(0, 8).join(',') + (v.length > 8 ? '…' + v[v.length - 1] : '')).join(' ｜ '));
}
