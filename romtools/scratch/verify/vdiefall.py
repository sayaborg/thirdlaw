# ヴァルケン：画面の中の敵を 1 つずつ倒し（耐久 −1）、倒す前・1 f 後・2 f 後・10 f 後の速さと処理の番地、枠が空くまでの f を書く（検証 455 章）
# 横・縦の速さは ＋1A/＋18・＋1E/＋1C（px/f、縦は下が＋）。使い方：python3 vdiefall.py 状態… （1 状態で処理の番地ごとに、時を変えて 3 回まで）
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; U = lambda m, a: struct.unpack_from('<H', m, a)[0]; S = range(0x1578, 0x17F7, 0x3A)
def ram(): return bytes(e.ram()[0x7E0000])
def step(m): e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(['A'] if W(m, 0x1B7A) and W(m, 0x19C2) % 16 < 3 else [])
vel = lambda m, a: (round(W(m, a + 0x1A) + U(m, a + 0x18) / 65536, 2), round(W(m, a + 0x1E) + U(m, a + 0x1C) / 65536, 2))
for st in sys.argv[1:]:
    b = open('assets/original/romdata/states/%s.bin' % st, 'rb').read(); e.load(b); cand = {}; m = ram(); sc = W(m, 0x19D0)
    for f in range(420):
        for a in S:
            h, hp, x, y = U(m, a), W(m, a + 0xA), W(m, a + 0x22), W(m, a + 0x26)
            if h >= 0x9000 and 0 < hp < 8000 and 0 <= x < 256 and 0 <= y < 224 and f > 3:
                q = cand.setdefault((U(m, a + 0x2A) if U(m, a + 0x2A) >= 0x8000 else 0, h), [])
                if len(q) < 3 and (not q or f - q[-1][0] >= 60): q.append((f, a))
        step(m); m = ram()
    for (k, h), q in cand.items():
        for f0, a in q:
            e.load(b); m = ram()
            for f in range(f0): step(m); m = ram()
            if U(m, a) != h: continue
            hp = W(m, a + 0xA); o = [vel(m, a)]; e.data.memory.assign(0x7E0000 + a + 0xA, '<u2', 0xFFFF); H = []; end = None
            for g in range(1, 200):
                step(m); m = ram(); c = U(m, a)
                if c == 0 or (W(m, a + 0xA) > 0 and g > 1): end = g; break
                if not H or H[-1] != '%04X' % c: H.append('%04X' % c)
                if g in (1, 2, 3, 10): o.append(vel(m, a))
            print(st, '場面', sc, '組 %04X 処理 %04X' % (k, h), '耐久', hp, 'f', f0, '速さ', o, '枠が空く', end, '処理', H[:6], flush=True)
