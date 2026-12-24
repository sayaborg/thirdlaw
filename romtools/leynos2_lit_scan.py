"""レイノス2：どの弾の記録（$060390EC の番号）を撃つ物が、銃口の光の絵を持つか（検証の付け足し。プ）。
  python3 romtools/leynos2_lit_scan.py 主記憶の写し … -> 番地の順に、記録を撃つ所と、光の絵の台本を指す所
主記憶の写し：任務の途中の主記憶 1 MB（$06000000 から）。弾を撃つ所は、弾の動きの処理 $0603523C を積む命令、記録の番号はそのすぐ前の「即値 → 弾の ＋2」。
光の絵は語 E1D4・E1E4（× 8 ＝ VDP1 の 70EA0・70F20）、大きさ 0210。物の処理は番地の順に並ぶので、記録のすぐ近くに台本を指す所がある物が光る"""
import struct, sys, bisect
for F in sys.argv[1:]:
    d = open(F, 'rb').read(0x100000); W = lambda a: struct.unpack('>I', d[a:a + 4])[0]; h = lambda a: struct.unpack('>H', d[a:a + 2])[0]
    P = {}
    for i in range(0xA0000, 0xB0000, 4):
        if 0x060A0000 <= W(i) < 0x060E0000: P.setdefault(W(i) & 0xFFFFF, []).append(i)
    K = sorted(P); ev = set()
    for x in range(K[0], 0xE0000, 2):
        if h(x) == 0xE1D4 and h(x + 2) == 0x0210: v = K[bisect.bisect_right(K, x) - 1]; ev |= {(q, '光の絵 $060%05X' % v) for q in P[v]}
    for pc in range(0xA0000, 0xB0000, 2):
        t = (pc & ~3) + 4 + (h(pc) & 255) * 4
        if h(pc) >> 12 != 0xD or t + 4 > len(d) or W(t) != 0x0603523C: continue
        r0 = rec = None
        for q in range(pc - 60, pc, 2):
            if h(q) >> 8 == 0xE0: r0 = h(q) & 255
            elif h(q) >> 8 == 0x80 and h(q) & 15 == 2: rec = r0
        ev.add((pc, '記録 %s' % rec))
    print(F); [print('  $060%05X %s' % q) for q in sorted(ev)]
