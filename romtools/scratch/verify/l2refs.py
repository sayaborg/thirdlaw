"""検証 271〜：主記憶の写し（l2stram.py の出力）で、mov.l @(disp,PC) が値 v を読む命令の番地を並べる（呼ぶ所・書く所をさがす）。
  python3 romtools/scratch/verify/l2refs.py <写し> <値 hex> [始め hex] [終わり hex]"""
import sys, struct
d = open(sys.argv[1], 'rb').read(); v = int(sys.argv[2], 16); B = 0x06000000
lo = int(sys.argv[3], 16) if len(sys.argv) > 3 else B; hi = int(sys.argv[4], 16) if len(sys.argv) > 4 else B + len(d)
for a in range(lo, hi, 2):
    w = struct.unpack('>H', d[a - B:a - B + 2])[0]
    if w >> 12 == 0xD:
        p = (a & ~3) + 4 + (w & 0xFF) * 4 - B
        if 0 <= p <= len(d) - 4 and struct.unpack('>I', d[p:p + 4])[0] == v: print('%08X r%d' % (a, (w >> 8) & 15))
