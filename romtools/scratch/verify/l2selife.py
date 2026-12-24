"""検証 584：レイノス2 で、遊びの中で頼まれた音 1 つが何 f 鳴り続けるかを測る。音の表の行を無音の行に替えた走らせ方との差を取る。 python3 l2selife.py 状態 番号 始め 終わり"""
import sys; sys.path[:0] = ['romtools']
import numpy as np
from saturn_emu import Sat
e = Sat(disc='/home/claude/rom/leynos2_quiet/Assault Suit Leynos 2 (Japan).cue'); e.run(2); st, n, a, b = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]), int(sys.argv[4]); S = open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read(); T = 0x06005344 + 4 * n
def run(mute):
    e.load(S); e.run(1); o = []; e.rec = False
    for f in range(b):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
        if mute: [e.poke8(T + i, v) for i, v in enumerate((0, 3, 16, 3))]
        if f == a: e.aud = []; e.rec = True
        k = len(e.aud); e.step(['START'] if f % 90 < 2 and f < 600 else ['RIGHT'] if f % 200 < 60 else [])
        if f >= a: o.append(np.concatenate(e.aud[k:]).astype(float) if len(e.aud) > k else np.zeros(2))
    return o
x, y = run(0), run(1); d = [int(np.sqrt(((p[:min(len(p), len(q))] - q[:min(len(p), len(q))]) ** 2).mean())) for p, q in zip(x, y)]
print(st, '%02X' % n, '差のある f', [a + i for i, v in enumerate(d) if v > 60][:1], '〜', [a + i for i, v in enumerate(d) if v > 60][-1:], '大きさ（4 f ごと）', d[::4])
