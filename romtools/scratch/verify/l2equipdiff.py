"""検証 632：l2equip.py が残した主記憶どうしを比べ、任務の中の守りの行・動きの値・手の武器の行のうち替わった所を書く。
  python3 l2equipdiff.py もとの.bin 比べる.bin …"""
import sys, os
w = lambda m, o: int.from_bytes(m[o:o + 2], 'big'); s = lambda v: v - 65536 if v > 32767 else v
b = open(sys.argv[1], 'rb').read()
for p in sys.argv[2:]:
    m = open(p, 'rb').read(); print('==', os.path.basename(p), '耐久', w(b, 0x189A8), '→', w(m, 0x189A8))
    for lo, hi, st, nm in ((0x25290, 0x253C0, 2, '守りの行（$06025296〜）・動きの値（$060252DA〜）'), (0xFB740, 0xFB780, 1, '手の武器の行')):
        g = w if st == 2 else (lambda q, o: q[o])
        print(nm, *('$%08X %d→%d' % (0x6000000 + a, *((s if a >= 0x252DA and st == 2 else int)(g(q, a)) for q in (b, m))) for a in range(lo, hi, st) if g(m, a) != g(b, a)))
