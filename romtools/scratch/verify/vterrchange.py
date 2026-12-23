# ヴァルケン：場面を進めながら、出ている物の耐久を全部尽きさせ、地図の当たり（区画の番号 → 属性）が変わるますを拾う（検証 407 章）
#  地図の読み方は vmapcheck.py と同じ。kill：倒す（0 なら置いたまま）。使い方：python3 -W ignore romtools/scratch/verify/vterrchange.py f数 kill 状態…
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
import numpy as np
S = 'assets/original/romdata/states/'; e = Emu('v'); N, KILL = int(sys.argv[1]), int(sys.argv[2])
def big():
    m = e.ram(); b = m[0x7E0000]; return bytes(b) if len(b) > 0x10000 else bytes(b) + bytes(m[0x7F0000])
def grid(b):
    W = b[0x1A40] * 16; n = 0x4000   # 高さは見ない。表の入る所まで全部
    if not W: return None
    n -= n % W; lo = np.frombuffer(b, np.uint8, n, 0x12B92).astype(int); bits = np.unpackbits(np.frombuffer(b, np.uint8, (n + 7) // 8, 0x11312))[:n].astype(int)
    t = lo | bits << 8; return t.reshape(-1, W), np.frombuffer(b, np.uint8, 512, 0x11112)[t].reshape(-1, W)
w = lambda b, a: struct.unpack_from('<h', b, a)[0]
SL = [a for a in range(0x0600, 0x1A00 - 0x3A, 2)]
for st in sys.argv[3:]:
    try: e.load(open(S + st + '.bin', 'rb').read())
    except Exception as x: print(st, '読めない', x); continue
    e.step([]); b = big(); sc = w(b, 0x19D0); g = grid(b); hp0 = w(b, 0x14CA + 0xA); died = {}; ch = {}
    if g is None: print(st, '地図なし'); continue
    for f in range(N):
        b = big()
        if w(b, 0x19D0) != sc: print(st, 'f', f, '場面が', w(b, 0x19D0), 'へ'); break
        e.data.memory.assign(0x7E0000 + 0x14CA + 0xA, '<i2', hp0)
        if KILL and f >= 30 and f % 10 == 0:
            for a in range(0x1504, 0x1A00 - 0x3A, 0x3A):
                h = b[a + 2:a + 4]; hp = w(b, a + 0xA)
                if w(b, a) and h in (b'\x83\x82', b'\x83\x84', b'\x82\x82', b'\x85\x82') and hp > 0:
                    died['%02X:%04X' % (b[a + 3], w(b, a) & 0xFFFF)] = f; e.data.memory.assign(0x7E0000 + a + 0xA, '<i2', -1)
        e.step(['B'] if f % 20 == 0 else [])
        if f % 4 == 3:
            n = grid(big())
            if n is None: continue
            if n[0].shape != g[0].shape: print(st, 'f', f, '地図の幅が', g[0].shape[1], 'から', n[0].shape[1], 'へ'); g = n; continue
            d = np.argwhere(n[0] != g[0])
            if len(d) > 2000: print(st, 'f', f, '地図の入れかえ', len(d)); g = n; continue
            for r, c in d: ch.setdefault((int(r), int(c)), [f, int(g[1][r, c]), None])[2] = int(n[1][r, c])
            g = n
    q = {}
    for (r, c), (f, a, z) in ch.items(): q.setdefault((a, z), []).append((r, c, f))
    print(st, '場面', sc, '絵だけ変わる', sum(len(v) for k, v in q.items() if k[0] == k[1]), '当たりが変わる', [('%02X→%02X' % k, len(v), '横', min(p[1] for p in v) * 16, '〜', max(p[1] for p in v) * 16 + 16, '縦', min(p[0] for p in v) * 16, '〜', max(p[0] for p in v) * 16 + 16, 'f', min(p[2] for p in v), '〜', max(p[2] for p in v)) for k, v in q.items() if k[0] != k[1]], '倒した', sorted(died)[:14], flush=True)
