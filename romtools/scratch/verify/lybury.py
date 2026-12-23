# レイノス：地面に立っている敵を下へずらして地形に埋め、そのあとの動きを実機で見る（検証 432 章）
# 使い方：python3 romtools/scratch/verify/lybury.py 状態 [下へずらす px …]   物の枠の ＋8・＋C は画面の座標（縦・横。16.16）
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
from leynos_watch import emu, mem, w16, s16, s32, D, SLOTS
st = sys.argv[1]; raw = open(os.path.join(D, st + '.bin'), 'rb').read(); GND = (0x4E52, 0x4E9A)
for d in [int(v) for v in sys.argv[2:]] or [0, 4, 8, 12, 16, 24, 32, 40]:
    e = emu(); e.load(raw); a = None; still = {}
    for f in range(2500):
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step([]); m = mem(e)
        for s in SLOTS:
            if w16(m, s) & 0xFFFF and w16(m, s) in GND:
                vy = s32(m, s + 0x22); still[s] = still.get(s, 0) + 1 if vy == 0 else 0
                if still[s] > 20 and a is None and 0 < s16(w16(m, s + 8)) < 224 and 0 < s16(w16(m, s + 0xC)) < 320: a = s
        if a: break
    if not a: print(st, '立つ敵がいない'); break
    Y = lambda m: s16(w16(m, a + 8)) + s16(w16(m, 0x805C)); y0 = Y(m); e.data.memory.assign(0xFF0000 + a + 8, '>i2', s16(w16(m, a + 8)) + d); L = []
    for f in range(40): e.data.memory.assign(0xFFB044, '|u1', 16); e.step([]); m = mem(e); L.append((Y(m) - y0, round(float(s32(m, a + 0x22)), 2), '%04X' % w16(m, a)))
    print(st, '枠 %04X' % a, '下へ', d, 'px → 1 f ごとの［元の高さからの差 px（下が＋）, 縦の速さ］', L[:14], '40 f 後', L[-1])
