# レイノス2：任務のプログラムが、共有の印（面をまたぐ印・任務の印・時計・罰点など）に書く所と、共有の命令（罰点・放す印・曲・画面の演出）を呼ぶ所を、任務ごとに全部並べる（検証 517 章）
# 使い方：python3 romtools/scratch/verify/l2cmdsets.py   （/tmp/l2wram1〜7.bin：任務ごとの主記憶の写し）
import struct, collections
VAR = {0x002FFC02: '印02', 0x002FFC35: '印35', 0x0602F9CE: '表を止める', 0x0602F9CF: '出した数', 0x0602F9D0: '終わり', 0x0602F9D4: '区域', 0x060FB7FE: '結果', 0x002FFC48: '罰点', 0x002FFC4A: '4A', 0x002FFC4C: '時計', 0x060FB7FF: '結果+1'}
CALL = {0x06032748: '罰点を足す', 0x06032738: '4A を足す', 0x060328D0: '印を付ける', 0x060038EA: '曲', 0x06032918: '演出', 0x060328F0: '印を付ける2', 0x060328FA: '印を付ける3'}
out = collections.defaultdict(list)
for m in range(1, 8):
    r = open('/tmp/l2wram%d.bin' % m, 'rb').read(); w = lambda a: struct.unpack_from('>H', r, a)[0]; l = lambda a: struct.unpack_from('>I', r, a)[0]
    def lit(a): x = w(a); return (x >> 8 & 15, l(((a + 4) & ~3) + (x & 255) * 4)) if x >> 12 == 13 else None
    for a in range(0xA0000, 0xB2000, 2):
        q = lit(a)
        if not q: continue
        rn, v = q
        if v in VAR:
            for b in range(a + 2, a + 40, 2):
                x = w(b)
                if x == 0x000B: break                        # rts
                if x >> 12 == 13 and x >> 8 & 15 == rn: break   # 同じレジスタを読み直す
                if x >> 12 == 2 and x >> 8 & 15 == rn and x & 15 in (0, 1, 2):
                    im = [w(c) for c in range(b - 8, b, 2) if w(c) >> 8 in (0xE0, 0xC9, 0xCB, 0x70)]
                    s = ' '.join({0xE0: '=', 0xC9: '&', 0xCB: '|', 0x70: '+'}[i >> 8] + str(i & 255) for i in im)
                    out[(VAR[v], '%X' % (0x6000000 + b), s)].append(m); break
        elif v in CALL:
            im = [w(c) for c in range(a - 10, a + 10, 2) if w(c) >> 8 in (0xE0, 0xE1, 0xE2)]; k = [l(((c + 4) & ~3) + 0) for c in ()]
            wd = [struct.unpack_from('>h', r, c + 4 + (w(c) & 255) * 2)[0] for c in range(a - 10, a + 10, 2) if w(c) >> 8 in (0x90, 0x91, 0x92)]
            out[(CALL[v], '%X' % (0x6000000 + a), 'r %s 語 %s' % ([(i >> 8 & 15, i & 255) for i in im], wd))].append(m)
for k in sorted(out): print(*k, '任務', ''.join(map(str, out[k])))
