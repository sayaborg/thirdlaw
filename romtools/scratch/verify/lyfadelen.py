# レイノス：面を移る時の画面の明るさ（全体の平均）を毎 f 測る（検証 463 章）。使い方：python3 lyfadelen.py 状態 f数 押すキー [書く番地=値（16進。バイト）…]
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); st, N = sys.argv[1], int(sys.argv[2]); keys = [k for k in sys.argv[3].split('+') if k != '-']; e.load(open(D + st + '.bin', 'rb').read()); B = []; H = []
for a in sys.argv[4:]: x, v = a.split('='); e.data.memory.assign(0xFF0000 + int(x, 16), '|u1', int(v, 16))
for f in range(N): e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 90); m = mem(e); H.append('%04X%04X' % (w16(m, 0x8000), w16(m, 0x8002))); B.append(float(e.em.get_screen()[::4, ::4].mean())); e.step(keys)
for f in range(1, N):
    if H[f] != H[f - 1]: print('f', f, '処理', H[f - 1], '→', H[f], '前後の明るさ（2 f おき）', ' '.join('%.0f' % B[k] for k in range(max(0, f - 40), min(N, f + 30), 2)))
