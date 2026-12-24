# ヴァルケン：一時停止の小さい地図の点を、実機の画面から読む（検証 635 章。試作 654 の照らし）。1 行 ＝ 1 つの状態（JSON）。
# 使い方：python3 romtools/scratch/verify/vpausemap.py 状態:試作の場面 ... > 出力 ／ 比べるのは vpausemap_proto.js 出力
import sys, json; sys.path.insert(0, 'romtools')
from emu import Emu
import numpy as np
D = 'assets/original/romdata/states/'; e = Emu('v')
for q in sys.argv[1:]:
    n, scene = q.split(':')
    e.load(open(D + n + '.bin', 'rb').read())
    for _ in range(4): e.step([])
    r = e.ram()[0x7E0000]; W = lambda a: r[a] | r[a + 1] << 8
    for _ in range(80):
        if W(0x19C2) >= 60: break
        e.step([]); r = e.ram()[0x7E0000]
    for _ in range(4): e.step(['START'])
    S = []
    for _ in range(40): e.step([]); S.append(np.array(e.em.get_screen())[:, :, :3].astype(int))
    r = e.ram()[0x7E0000]; A = S[12:]
    white = np.any([(s == 248).all(2) for s in A], 0) & ~np.all([(s == S[0]).all(2) for s in A], 0)
    grey = np.any([(abs(s - 192) <= 1).all(2) for s in A], 0) & ~np.all([(abs(s - 192) <= 1).all(2) for s in A], 0)
    win = lambda M: [[int(x), int(y)] for y, x in zip(*np.nonzero(M[34:92, 155:245]))]
    print(json.dumps(dict(st=n, scene=int(scene), cam=[W(0x19CC), W(0x19CE)], on=W(0x1A3E), size=[W(0x1A40), W(0x1A42)], org=[W(0x1C00), W(0x1C02)], goal=[W(0x1BCE), W(0x1BD0)], white=win(white), grey=win(grey))))
