# レイノス2：自機の近くの敵を 1 つずつ倒し（耐久 0）、倒す前・1・2・3・10・30 f 後の速さ（px/f、縦は下が＋）、処理の番地、枠が空くまでの f を書く（検証 455 章）
# 使い方：python3 l2diefall.py 状態…（1 状態で処理の番地ごとに、時を変えて 2 回まで）
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); s16 = lambda v: v - 65536 if v & 32768 else v; P = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); OT = 0x06018824
def step():
    a = OT + 360 + 0x1C
    e.poke8(a, 0x0F); e.poke8(a + 1, 0); e.run(1)
vel = lambda b: (s16(e.peek16(b + 0x10)) / 16, s16(e.peek16(b + 0x12)) / 16)
for st in sys.argv[1:]:
    d = open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read(); e.load(d); cand = {}
    for f in range(400):
        for n in range(90, 135):
            b = OT + 120 * n; h = P(b + 4); hp = s16(e.peek16(b + 0x1C))
            if 0x060A0000 <= h < 0x060B0000 and hp > 0 and f > 3 and abs(s16(e.peek16(b + 0x20)) / 16 - 1024) < 200:
                q = cand.setdefault(h, [])
                if len(q) < 2 and (not q or f - q[-1][0] >= 90): q.append((f, n))
        step()
    for h, q in cand.items():
        for f0, n in q:
            e.load(d); b = OT + 120 * n
            for f in range(f0): step()
            if P(b + 4) != h: continue
            hp = e.peek16(b + 0x1C); o = [vel(b)]; e.poke8(b + 0x1C, 0); e.poke8(b + 0x1D, 0); H = []; end = None
            for g in range(1, 200):
                step(); c = P(b + 4)
                if c == 0: end = g; break
                if not H or H[-1] != '%08X' % c: H.append('%08X' % c)
                if g in (1, 2, 3, 10, 30): o.append(vel(b))
            print(st, '枠', n, '処理 %08X' % h, '耐久', hp, 'f', f0, '速さ', o, '枠が空く', end, '処理', H[:6], flush=True)
