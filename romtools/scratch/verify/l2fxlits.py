"""検証 506：レイノス2 の任務ごとの敵の処理（$060A0000〜$060AFFFF）と共通の処理から、飾りを作る番地（リテラル）を読む mov.l を全部拾い、係の物（種類の表 $060A の入口は文書で引く）を並べる（プ）。
使い方：python3 l2fxlits.py 任務の番号=状態 …"""
import sys, gzip, struct, re, glob, collections; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
F = {0x06036880: '砂煙', 0x060368A8: '煙', 0x060368D0: '煙2', 0x06036F34: '火花・煙', 0x06036C04: '爆発', 0x06036F58: '爆発2', 0x0603617C: 'かけら', 0x06036E00: 'かけら4', 0x06036E8C: 'かけらの煙', 0x060369AC: '爆発3', 0x06036A84: '爆発4', 0x06036938: 'かけらを出す'}
T = {n: ''.join(open(f).read() for f in g) for n, g in (('src', glob.glob('src/*.js')), ('文', glob.glob('docs/handoff/*.md')))}
e = Sat(); e.run(2)
def near(a):   # a の前で、文書に出てくるいちばん近い番地（0x200 まで）
    for b in range(a, a - 0x200, -2):
        if '$060%05X' % (b - 0x06000000) in T['文'] or '$%08X' % b in T['文']: return '%08X' % b, 'src' if '%05X' % (b & 0xFFFFF) in T['src'] else ''
    return '?', ''
for q in sys.argv[1:]:
    k, st = q.split('='); e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read())
    lo, hi = (0x06020000, 0x0603F000) if k == '共通' else (0x060A0000, 0x060AF000); m = b''.join(struct.pack('>H', e.peek16(a)) for a in range(lo, hi, 2)); W = lambda a: m[a - lo] << 8 | m[a - lo + 1]
    for a in range(lo, hi - 4, 2):
        w = W(a)
        if w >> 12 == 0xD:
            p = (a & ~3) + 4 + (w & 255) * 4
            if p < hi - 4 and (W(p) << 16 | W(p + 2)) in F: print(k, '%08X' % a, F[W(p) << 16 | W(p + 2)], '近い文書の番地', *near(a))
