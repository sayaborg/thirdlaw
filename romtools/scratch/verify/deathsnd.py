# 3 作品の自機が倒れてから 300 f の間に頼まれる音の番号と f、画面の明るさ、（レイノス2 は）体の絵が消える f を並べる（検証 560 章）。使い方：python3 -W ignore deathsnd.py v|l|l2 状態
#  音の見方：ヴァルケンは待ち行列 $0104〜、レイノスは $8088（1 f ごとに消して読む。原作は 4 f に 1 回しか送らないので、始まりを 1 f ずつずらした 4 回を合わせる）、レイノス2 は $06004DB4 の 8 口
import sys, struct; sys.path[:0] = ['romtools']
from PIL import Image, ImageStat
g, st = sys.argv[1:3]; N = 300; T = '/tmp/_death_%s.png' % g; lum = []; S = []
def light(f, save):
    if f % 10 == 0: save(T); lum.append((f, round(ImageStat.Stat(Image.open(T).convert('L')).mean[0])))
if g == 'v':
    from emu import Emu
    e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); ram = lambda: bytes(e.ram()[0x7E0000]); w0 = ram()[0x100]
    for f in range(-60, N):
        if f == 0: e.data.memory.assign(0x7E14D4, '<u2', 0); S.append('｜倒れた｜')
        e.step([]); m = ram(); w1 = m[0x100]
        while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; S.append((f, '%02x' % m[0x100 + w0]))
        if f >= 0: light(f, e.shot)
elif g == 'l':
    from leynos_watch import emu, mem, w16, D
    e = emu(); B = open(D + st + '.bin', 'rb').read(); put = lambda a, t, v: e.data.memory.assign(0xFF0000 + a, t, v); A = set()
    for o in range(4):
        e.load(B)
        for f in range(-20 - o, N):
            if f == 0: put(0xB044, '|u1', 255)
            elif f < 0: put(0xB044, '|u1', 16)
            put(0x8088, '>i2', 0); e.step([]); v = w16(mem(e), 0x8088) & 0xFFFF
            if v: A.add((f, '%02X' % (v - 1)))
            if o == 0 and f >= 0: light(f, e.shot)
    S = sorted(A)
else:
    import leynos2_weapon_fire as W
    e = W.e; W.load(st + '.st'); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); gone = None
    for f in range(-30, N):
        if f == 0: e.poke8(0x060189A8, 255); e.poke8(0x060189A9, 255); S.append('｜倒れた｜')
        for c in range(8): e.poke8(0x06004DB4 + 4 * c, 0); e.poke8(0x06004DB5 + 4 * c, 0x28)
        e.step([])
        for c in range(8):
            v = e.peek16(0x06004DB4 + 4 * c)
            if v != 0x28: S.append((f, '%02X' % v))
        if f >= 0: light(f, lambda p: e.img().save(p))
        if f >= 0 and gone is None and L(0x0601898C) == 0: gone = f
    print('体の絵のありか $0601898C が 0 になる f', gone, '自機の処理', '%08X' % L(0x06018990))
print('音', S); print('明るさ', lum)
