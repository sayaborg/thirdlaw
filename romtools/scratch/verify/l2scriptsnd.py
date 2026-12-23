"""レイノス2：絵の台本の中の音の命令（14 07 ff 00 00 04 66 00 00 番号）を拾い、その台本の始まり（プログラムが絵の欄へ書く定数）と、書く所を出す（試作 459）
  python3 -W ignore romtools/scratch/verify/l2scriptsnd.py 主記憶の写し（0x06000000 から）"""
import sys, struct
d = open(sys.argv[1], 'rb').read(); hi = min(len(d), 0xC0000); PAT = bytes.fromhex('1407ff0000046600')
refs = {}
for a in range(0xA0000, hi - 4, 4):
    v = struct.unpack('>I', d[a:a + 4])[0]
    if 0x060A0000 <= v < 0x06000000 + hi and not v & 1: refs.setdefault(v, []).append(0x06000000 + a)
S = sorted(refs); i = 0xA0000 - 1
while (i := d.find(PAT, i + 1)) >= 0 and i < hi:
    at = 0x06000000 + i; s = max((v for v in S if v <= at), default=0)
    print('%06X 音 %02X 台本 %06X（＋%d） 書く所の定数 %s' % (at & 0xFFFFFF, d[i + 9], s & 0xFFFFFF, at - s, ' '.join('%06X' % (r & 0xFFFFFF) for r in refs.get(s, [])[:6])))
