"""検証 83：任務 7 の QZ の本体 2 つ目（物体 100）の耐久力を 0 にして、芯（物体 99）の「こわれる」間を記録する（実）。
出た大爆発 $06036C70 の芯からのずれ、こわれた部品（耐久力 0 になった物体 100〜112）、部品から出た弾・誘導弾の数を書く。
  python3 l2_qz_die.py l2_begin_m7.st"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
from collections import Counter
SAVE = '/home/claude/rom/saturn_save/'; OT = 0x06018824
e = Sat(); e.run(2); e.load(open(SAVE + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
def W16(a, v): v &= 0xFFFF; e.poke8(a, v >> 8); e.poke8(a + 1, v & 255)
P = lambda n: (s16(e.peek16(OT + 120 * n + 0x20)) / 16, s16(e.peek16(OT + 120 * n + 0x22)) / 16)
for f in range(60): W16(0x060189A8, 9000); e.step([])
W16(OT + 120 * 100 + 0x1C, 0)
prev = {}; booms = []; dead = []; shots = Counter(); hp = {n: s16(e.peek16(OT + 120 * n + 0x1C)) for n in range(100, 113)}; t0 = None
for f in range(400):
    W16(0x060189A8, 9000); e.step([])
    core = L(OT + 120 * 99 + 4)
    if t0 is None and core == 0x060A06D4: t0 = f; print('こわれる段の始め', f)
    if t0 is None: continue
    c = P(99)
    for n in range(100, 113):
        h = s16(e.peek16(OT + 120 * n + 0x1C))
        if h <= 0 < hp.get(n, 0): dead.append((f - t0, n))
        hp[n] = h
    for n in range(113, 300):
        b = L(OT + 120 * n + 4)
        if b != prev.get(n):
            if b == 0x06036C70: p = P(n); booms.append((f - t0, p[0] - c[0], p[1] - c[1]))
            if b in (0x06036454, 0x0603523C) or (0x060390EC <= L(OT + 120 * n) < 0x06039470 and b): shots['%08X' % b, (f - t0) // 60] += 1
        prev[n] = b
    if core != 0x060A06D4 and f - t0 > 2: print('芯が変わった', f - t0, '%08X' % core, '$0602F9D0', e.peek8(0x0602F9D0)); break
print('大爆発', len(booms)); print(' 横', min(b[1] for b in booms), max(b[1] for b in booms), sorted(set(b[1] for b in booms)))
print(' 縦', sorted(set(b[2] for b in booms)))
print('こわれた部品', dead)
print('弾（番地, 60 f ごと）', sorted(shots.items()))
