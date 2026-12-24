"""検証 574：レイノス2 任務 3 の相手を倒し（耐久 +1C に 0）、新しく出た爆発（$06036938 と $06036C70）の f と位置（相手から px）、相手の処理の替わり目を出し、画面を /tmp に写す。
 python3 l2duelkill.py 状態 …"""
import sys, gzip, os; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
from PIL import Image
e = Sat(); e.run(2); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); S = lambda v: v - 65536 if v > 32767 else v
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
P = lambda a: (S(e.peek16(a + 0x20)) / 16, S(e.peek16(a + 0x22)) / 16); A = [0x06018824 + 120 * n for n in range(0, 330)]
for st in sys.argv[1:]:   # 状態の名前。任務の状態では、画面にいる敵のうち耐久の大きい 1 つ
    p = '/home/claude/rom/saturn_save/%s.st' % st
    e.load(open(p, 'rb').read()) if os.path.exists(p) else e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(1)
    for f in range(200): W16(0x060189A8, 700); e.step([])
    T = [a for a in A[81:113] if 0x060A0000 <= L(a + 4) < 0x060C0000 and 0 < e.peek16(a + 0x1C) < 0x4000]
    print('==', st, [('%d' % A.index(a), '%08X' % L(a + 4), e.peek16(a + 0x1C)) for a in T])
    if not T: continue
    T = [a for a in T if 0x4000 <= e.peek16(a + 0x20) < 0x5400] or T; t = max(T, key=lambda a: e.peek16(a + 0x1C)); b0 = {a: L(a + 4) for a in A}; W16(t + 0x1C, 0); W16(t + 0x20, L(t + 0x20) >> 16); old = L(t + 4); I = []; N = 0
    for f in range(220):
        W16(0x060189A8, 700); e.step([]); n = {a: L(a + 4) for a in A}
        for a in A:
            if n[a] != b0[a] and n[a] and a != t and A.index(a) > 112 and n[a] in (0x06036938, 0x06036C70) : N += 1; print('  f', f, '%08X' % n[a], [round(u - v) for u, v in zip(P(a), P(t))])
        if n[t] != old: print('  f', f, '相手の処理 %08X → %08X' % (old, n[t])); old = n[t]
        b0 = n
        if f in (2, 8, 14, 20, 28, 36, 48, 64, 84, 110): I.append(e.img().convert('RGB').copy())
    print('  爆発の数', N); w, h = I[0].size; c = Image.new('RGB', (w * 5, h * 2))
    for i, m in enumerate(I): c.paste(m, (i % 5 * w, i // 5 * h))
    c.save('/tmp/l2dk_%s.png' % st)
