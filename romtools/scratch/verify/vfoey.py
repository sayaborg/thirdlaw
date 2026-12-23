# ヴァルケン：組を指定した敵の、画面の地図での縦 px と縦の速さの動きを実機で書く（検証 431 章）
# 使い方：python3 romtools/scratch/verify/vfoey.py 組(16進) f数 状態 [状態 …]   自機は動かさない。会話は A で送る
import os, sys, struct; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', '..')]
from emu import Emu
e = Emu('v'); SET, N = int(sys.argv[1], 16), int(sys.argv[2]); D = os.path.join(H, '..', '..', '..', 'assets', 'original', 'romdata', 'states')
for S in sys.argv[3:]:
    e.load(open(os.path.join(D, S + '.bin'), 'rb').read()); Y = []; k0 = None; seg = []; X = []
    for f in range(N):
        e.data.memory.assign(0x7E14D4, '<u2', 256); e.step(['A'] if f % 40 < 3 else []); r = e.ram()[0x7E0000]; u = lambda a: struct.unpack_from('<H', r, a)[0]
        for a in range(0x1578, 0x17BC, 0x3A):
            if u(a) and u(a + 0x2A) == SET:
                y = struct.unpack_from('<h', r, a + 0x26)[0]; vy = struct.unpack_from('<i', r, a + 0x1C)[0] / 65536; Y.append((f, y, vy, u(a))); X.append(u(a + 0x22))
                if u(a) != k0: seg.append((f, '%04X' % u(a), y, round(vy, 2))); k0 = u(a)
                break
    if not Y: print(S, 'いない'); continue
    ys = [q[1] for q in Y]; print(S, 'いた f', len(Y), '画面の縦 最小', min(ys), '最大', max(ys), '縦の速さ', round(min(q[2] for q in Y), 2), round(max(q[2] for q in Y), 2), '段の移り', seg[:16]); print('   20 f ごとの 横,縦', ' '.join('%d,%d' % q for q in list(zip(X, ys))[::20][:75]))
