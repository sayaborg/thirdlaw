# レイノスの実機：面の途中で成功の旗 $B750 を立て、数えの変数を書いて、結果の画面で得点の合計 $808E がいくつ増えるかを見る（検証 648 章。512 章の加点の表の確かめ）
# 使い方：python3 lyendbonus.py 状態 変数の番地=値[,…]（16 進。2 バイト） [見る f 2400]
import sys, os; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); b2 = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v); tot = lambda m: int('%04X%04X' % (w16(m, 0x808E) & 0xFFFF, w16(m, 0x8090) & 0xFFFF))
st = sys.argv[1]; p = D + st + '.bin'; p = p if os.path.exists(p) else 'assets/original/romdata/states/leynos/' + st + '.bin'; V = [tuple(int(v, 16) for v in x.split('=')) for x in sys.argv[2].split(',')]
for on in (0, 1):
    e.load(open(p, 'rb').read()); e.step([]); a = a0 = tot(mem(e)); L = []; seen = {}
    for f in range(int(sys.argv[3]) if len(sys.argv) > 3 else 2400):
        e.data.memory.assign(0xFFB044, '|u1', 16)
        if on: b2(0xB750, 1) if f < 5 else 0; [b2(k, v) for k, v in V] if f < 400 else 0
        e.step(['A'] if f > 600 and f % 60 < 3 else []); m = mem(e); n = tot(m)
        for k in range(0xD16A, 0xD172, 2):
            v = w16(m, k) & 0xFFFF
            if v and (k, v) not in seen and len(seen) < 12: seen[(k, v)] = f
        if n != a: L.append((f, n - a)); a = n
    print(st, '旗を立てる' if on else 'そのまま', '合計の増え', a - a0, '回数', len(L), L[:4], '…', L[-3:], '数えの欄', ['%X=%X@%d' % (k, v, g) for (k, v), g in seen.items()], flush=True)
