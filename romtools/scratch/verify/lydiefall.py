# レイノス：画面の中の敵を 1 つずつ倒し（耐久 −1）、倒す前・1・2・3・10 f 後の速さ（横 ＋1E・縦 ＋22、px/f、縦は下が＋）と処理の番地、枠が空くまでの f を書く（検証 455 章）
# 使い方：python3 lydiefall.py 状態…（1 状態で処理の番地ごとに、時を変えて 4 回まで。残骸になるかは時計で決まるので、時計の下 2 ビットも書く）
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, SLOTS, D
e = emu(); sb = lambda m, a: (w16(m, a & ~1) >> (0 if a & 1 else 8) & 255 ^ 128) - 128; s16 = lambda v: v - 65536 if v & 32768 else v; r32 = lambda m, a: (s16(w16(m, a)) + w16(m, a + 2) / 65536)
def step(): e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 100); e.step([])
vel = lambda m, a: (round(r32(m, a + 0x1E), 2), round(r32(m, a + 0x22), 2))
for st in sys.argv[1:]:
    b = open(D + st + '.bin', 'rb').read(); e.load(b); m = mem(e); cand = {}
    for f in range(600):
        for a in SLOTS:
            h, hp, y, x = w16(m, a), sb(m, a + 0x14), s16(w16(m, a + 8)), s16(w16(m, a + 0xC))
            if h and hp > 0 and 0 <= x < 320 and 0 <= y < 224 and f > 3:
                q = cand.setdefault(h, [])
                if len(q) < 4 and (not q or f - q[-1][0] >= 41): q.append((f, a))
        step(); m = mem(e)
    for h, q in cand.items():
        for f0, a in q:
            e.load(b)
            for f in range(f0): step()
            m = mem(e)
            if w16(m, a) != h: continue
            hp = sb(m, a + 0x14); o = [vel(m, a)]; ck = w16(m, 0x8076) & 3; e.data.memory.assign(0xFF0000 + a + 0x14, '|u1', 0xFF); H = []; end = None
            for g in range(1, 160):
                step(); m = mem(e); c = w16(m, a)
                if c == 0: end = g; break
                if not H or H[-1] != '%04X' % c: H.append('%04X' % c)
                if g in (1, 2, 3, 10): o.append(vel(m, a))
            print(st, '処理 %04X' % h, '耐久', hp, 'f', f0, '時計', ck, '速さ', o, '枠が空く', end, '処理', H[:6], flush=True)
