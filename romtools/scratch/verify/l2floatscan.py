"""検証 325：レイノス2 の浮く道具 $06032D5C（横は 3/16 ずつ）を呼ぶ所を任務ごとの主記憶の写しから全部拾い、渡す値（頭の点・上への加速・上への上限・横の上限）を書く（プ）。
  python3 l2floatscan.py 写し.bin …   写しは番地 $06000000 から。値は 1/16 px"""
import sys, struct
def s8(v): return v - 256 if v > 127 else v
def s16(v): return v - 65536 if v > 32767 else v
for p in sys.argv[1:]:
    m = open(p, 'rb').read(); W = lambda a: struct.unpack_from('>H', m, a)[0]; seen = 0
    for a in range(0x0A0000, 0x0B8000, 2):
        w = W(a)
        if w >> 12 != 0xD or struct.unpack_from('>I', m, min(((a + 4) & ~3) + (w & 255) * 4, len(m) - 4))[0] != 0x06032D5C: continue
        r = {}; r0 = None
        for b in range(a - 24, a + 6, 2):   # 呼ぶ所の前 12 語と、飛んだあとの 1 語
            v = W(b); n = v >> 8 & 15
            if v >> 12 == 0xE: r[n] = s8(v & 255)
            elif v >> 12 == 9: r[n] = s16(W(b + 4 + (v & 255) * 2))
            elif v >> 8 == 0x85: r[0] = 'r%d+%d' % (v >> 4 & 15, (v & 15) * 2)
        print(p.split('/')[-1], '%08X' % (0x06000000 + a), '頭', r.get(0), '上へ', r.get(2), '上限', r.get(4), '横の上限', r.get(3))
