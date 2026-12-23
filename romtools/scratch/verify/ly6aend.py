# レイノス：6a を右へ進み続け、番人（陸上の艦。処理 $669C）を倒したあと、何で 6b へ移るかを見る（検証 406 章）。
#  使い方：python3 -W ignore romtools/scratch/verify/ly6aend.py 倒したあとの進み方（right か stay）
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, sb, SLOTS, D
e = emu(); e.load(open(D + 'st_auto6_EADA.bin', 'rb').read()); how = sys.argv[1]
byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
main = lambda m: '%X' % ((w16(m, 0x8000) & 0xFFFF) << 16 | (w16(m, 0x8002) & 0xFFFF))
def row(m, y):   # 縦 y の所の、地図の列 184〜196 の地形の種類（$19D0 の引き方）
    b = bytes(m); w = lambda a: int.from_bytes(b[a:a + 2], 'big', signed=True); base = w(0xB718) & 0xFFFF; r = y // 16; md = w(0xF11A)
    return ' '.join('%02X' % (b[(base + r * 32 + (c & 31)) & 0xFFFF] if md > 0 else b[0x6000 + ((r - w(0xF116)) & 31) * 32 + (c & 31)]) for c in range(184, 197))
dead = old = None; top = -1; last = 0; pos = []
for f in range(9000):
    m = mem(e); byte(0xB044, 16); h = [(a, w16(m, a) & 0xFFFF) for a in SLOTS]; b = [a for a, k in h if 0x6680 <= k < 0x6800]
    if dead is None and b and f % 60 == 0: print('f', f, '艦', ['%X:%X 耐久 %d 画面の横 %d' % (a, w16(m, a) & 0xFFFF, sb(m[a + 0x14]), w16(m, a + 0xC)) for a in b], '画面', w16(m, 0xF096), w16(m, 0xF098)) if len(pos) < 6 or f % 600 == 0 else None; pos.append(f)
    if dead is None and b and w16(m, b[0] + 0xC) < 260: byte(b[0] + 0x14, -1); dead = f; print('f', f, '艦の耐久を −1 に。画面', w16(m, 0xF096), w16(m, 0xF098))
    x = w16(m, 0xF096) + w16(m, 0xB03C); go = dead is None or how == 'right'
    if x > top: top = x; last = f
    st = f - last; k = []
    if go: k = ['RIGHT'] + (['B'] if st > 20 and st % 100 < 80 else [])
    if f % 30 < 3 and w16(m, 0xDA1A): k += ['A']
    e.step(k); m = mem(e)
    if dead is not None and (f - dead) % 120 == 0 and f - dead <= 2400: print('  種類 列 184〜196（縦 1392・1440）', row(m, 1392), '｜', row(m, 1440)); print('  倒してから', f - dead, '主処理', main(m), '画面', w16(m, 0xF096), w16(m, 0xF098), '自機の地図の横', w16(m, 0xF096) + w16(m, 0xB03C), '艦', ['%X:%X' % q for q in h if 0x6680 <= q[1] < 0x6800])
    if dead is not None:
        r = row(m, 1392)
        if r != old: print('  倒してから', f - dead, '列 184〜196（縦 1392）の種類が変わった', r, '艦の数え', w16(m, 0xB3A0 + 0x2A)); old = r
    if main(m) == 'EAEA' : print('f', f, '6b へ。倒してから', f - (dead or 0), '前の自機の地図の横の最大', top); break
    if dead is not None and f - dead > 2400: print('移らないまま 2400 f'); break
print('終わり 最大の横', top, '画面', w16(m, 0xF096), w16(m, 0xF098), main(m))
