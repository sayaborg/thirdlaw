# レイノス：物の中心から、その真下の地面の絵（当たりの表の 16 px 下）までの px を、処理ごとに実機で集める（検証 453 章）。使い方：python3 -W ignore lygap.py f 状態…
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
C = collections.defaultdict(list); s = lambda v: v - 65536 if v > 32767 else v
def solid(m, x, y):   # $19D0：画面の点（x, y）のます
    u = lambda a: w16(m, a) & 0xFFFF; X = x + u(0xF096); Y = y + u(0xF098); k = s(u(0xF11A)); col = X >> 4 & 31
    if k < 0: return 0
    a = (u(0xB718) if k else 0x6000) + (col + ((Y & 0xFFF0) << 1) if k else col - ((u(0xF116) - 1 - (Y >> 4)) & 31) * 32 + 0x3E0)
    return (w16(m, a & 0xFFFE) >> (0 if a & 1 else 8)) & 0x7F
def main():
    for st in sys.argv[2:]:
        e = emu(); e.load(open(D + st + '.bin', 'rb').read())
        for f in range(int(sys.argv[1])):
            e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); m = mem(e); txt = w16(m, 0xDA1A) | w16(m, 0xDA1C)
            e.step(['A'] if txt and f % 16 < 3 else ['RIGHT'] if f % 400 > 260 else [])
            if f % 4: continue
            m = mem(e); cy = w16(m, 0xF098) & 0xFFFF
            for a in range(0xB05C, 0xB558, 0x2C):
                h = w16(m, a) & 0xFFFF
                if not h: continue
                x, y = s(w16(m, a + 0xC) & 0xFFFF), s(w16(m, a + 8) & 0xFFFF)
                if not (8 <= x < 312 and 0 <= y < 200): continue
                if solid(m, x, y): C[h].append((-1, st)); continue
                for k in range(1, 16):
                    if solid(m, x, y + 16 * k): C[h].append((((y + cy + 16 * k) & ~15) + 16 - cy - y, st)); break
    for h in sorted(C):
        v = sorted(q for q, _ in C[h] if q >= 0); n = len(v); inn = len(C[h]) - n
        if n: print('%04X' % h, '数', n, '地面まで 最小', v[0], '1 割', v[n // 10], '中', v[n // 2], '9 割', v[n * 9 // 10], '多い', collections.Counter(v).most_common(3), '中心が表の地形の中', inn)
if __name__ == '__main__': main()
