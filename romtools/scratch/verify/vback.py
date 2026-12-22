"""検証 353：ヴァルケンの敵の枠の物を、配置の件の番号（＋28。負なら書き戻さず二度と出ない。検証 315.3）の正負に分けて、出た時の処理ごとに数え、画面の外で消えた数も出す。 python3 vback.py 状態 f [キー]"""
import sys, collections; sys.path[:0] = ['romtools']
from emu import Emu
S, F, K = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(',') if len(sys.argv) > 3 else []
e = Emu('v'); e.load(open(f'assets/original/romdata/states/{S}.bin', 'rb').read()); T = {}; R = collections.Counter()
for f in range(F):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
    e.step(K); m = e.ram()[0x7E0000]; W = lambda a: int(m[a]) | int(m[a + 1]) << 8; s = lambda a: W(a) - 65536 if W(a) & 32768 else W(a)
    for a in range(0x1578, 0x17BD, 0x3A):
        live = W(a) >= 0x8000 and W(a + 2) in (0x8283, 0x8483); t = T.get(a)
        if not live:
            if t: R[(t[0], t[1], '外で消えた' if not (0 <= t[3] < 256 and 0 <= t[4] < 224) else '画面の中で終わった')] += 1; T.pop(a)
            continue
        if not t: t = T[a] = ['%04X' % W(a), '一度きり' if W(a + 0x28) & 32768 else '書き戻す', f, 0, 0]; R[(t[0], t[1], '出た')] += 1
        t[3:] = [s(a + 0x22), s(a + 0x26)]
for k, n in sorted(R.items()): print(S, *k, n)
