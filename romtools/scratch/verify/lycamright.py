# レイノス：$F0FA がカメラの右の限りを縮めるかを確かめる（検証 398 章）。値を書いて右へ進み、カメラ横 $F096 の止まる所と、地図の幅 $F114×16−321−$F0FA を比べる。縦の揺れも見る
#  使い方：python3 -W ignore romtools/scratch/verify/lycamright.py 状態.bin …
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu()
def ww(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 65535)
for st in sys.argv[1:]:
    for back in (None, -8, 40):   # None：そのまま。−8：限りを今のカメラの 8 px 左に（すぐ引き戻されるはず）。40：40 px 右に
        e.load(open(D + st, 'rb').read()); e.step([]); m = mem(e); W = w16(m, 0xF114) * 16; c0 = w16(m, 0xF096); v0 = w16(m, 0xF0FA); cs = []
        if back: ww(0xF0FA, W - 321 - c0 - back)
        for f in range(400):
            e.data.memory.assign(0xFFB044, '>u1', 9); e.step(['RIGHT'] + (['C'] if f % 40 < 20 else [])); m = mem(e); cs.append(w16(m, 0xF096))
        F = w16(m, 0xF0FA); F = F - 65536 if F > 32767 else F; print(st, '限りを動かす', back, '$F0FA', v0, '→', F, '式の限り', W - 321 - F, 'カメラ横 始め', c0, '2 f 後', cs[1], '最大', max(cs), '最小', min(cs))
