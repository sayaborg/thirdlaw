# レイノス：面の処理が直に置く出やすさ $F0BC・おまけ $F0BE が、そのあとどう変わるかを実機で見る（検証 404 章）
#  使い方：python3 -W ignore romtools/scratch/verify/lybonus.py
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, SLOTS, D
e = emu(); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
S = lambda st: e.load(open(D + st + '.bin', 'rb').read())
def watch(n, keys=lambda f: [], each=None):
    p = None
    for f in range(n):
        byte(0xB044, 16)
        if each: each(f)
        e.step(keys(f)); m = mem(e); q = (w16(m, 0xF0BC), w16(m, 0xF0BE))
        if q != p: print('   f', f, '時計の下 8 ビット', w16(m, 0x804C) & 255, '出やすさ', q[0], 'おまけ', q[1], '画面の横', w16(m, 0xF096), '面の時間', w16(m, 0x8076)); p = q
print('5 面目：味方の所へ自機を運ぶ'); S('st_stage5_play'); m = mem(e)
L = [(a, w16(m, a)) for a in SLOTS if w16(m, a)]; print('  物', ['%X:%04X (%d,%d)' % (a, h, w16(m, a + 12), w16(m, a + 8)) for a, h in L])
def near(f):
    if f % 40 == 20 and f < 700:
        m = mem(e)
        for a in SLOTS:
            if 0x4280 <= w16(m, a) <= 0x42E0: put(0xB03C, w16(m, a + 12)); put(0xB038, w16(m, a + 8)); (f < 60 or w16(m, a + 12) < 352) and print('   f', f, '運んだ', '%04X' % w16(m, a), '味方の横', w16(m, a + 12))
watch(1400, keys=lambda f: ['A'] if f > 200 and f % 20 < 4 else [], each=near)
print('3 面目：番人の耐久を尽きさせる'); S('st_stage3_play'); m = mem(e)
print('  物', ['%X:%04X (%d,%d) 耐久 %d' % (a, w16(m, a), w16(m, a + 12), w16(m, a + 8), m[a + 0x14]) for a in SLOTS if w16(m, a)])
def kill(at):
    def g(f):
        m = mem(e)
        for a in SLOTS:
            if w16(m, a) == 0x5F36:
                if f % 100 == 0: print('   f', f, '番人 (%d,%d) ＋1A %d' % (w16(m, a + 12), w16(m, a + 8), w16(m, a + 0x1A)), '耐久', m[a + 0x14])
                if f == at: byte(a + 0x14, 0xFF); put(a + 0x1A, 0xFFFF); put(a, 0x5F3E); print('   f', f, '耐久を尽きさせた')
    return g
for t, at in ((None, 100), (16280, 100)):
    S('st_stage3_play'); print(' 面の時間を', t or 'そのまま', 'にして始める')
    if t: put(0x8076, t); put(0xB752, 0); put(0xB754, 0xF46E + 6 * 12)
    watch(420, each=kill(at))
