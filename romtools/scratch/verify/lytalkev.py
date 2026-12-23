# レイノス：面の出来事の文（$DA1A に置かれる番地）が、どの出来事で出るかを実機で見る（検証 406 章）。使い方：python3 -W ignore romtools/scratch/verify/lytalkev.py
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, SLOTS, D
e = emu(); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
L = lambda m, a: (w16(m, a) << 16) | w16(m, a + 2)
def watch(n, each=None, key=True):
    p = None
    for f in range(n):
        byte(0xB044, 16)
        if each: each(f, mem(e))
        e.step(['A'] if key and f % 16 < 3 else []); m = mem(e); q = '%X' % L(m, 0xDA1A)
        if q != p: print('   f', f, '文', q, '主処理 %X' % L(m, 0x8000), '画面', w16(m, 0xF096), w16(m, 0xF098), '面の時間', w16(m, 0x8076), '成功の旗', w16(m, 0xB750)); p = q
def go(st, t): print(t); e.load(open(D + st + '.bin', 'rb').read())
go('st_stage6_play', '6a：位置の表の横 3120 の行の処理 $F9FC を呼ばせる（行を主記憶に作り、表の番地をそこへ向ける）')
def a(f, m):
    if f == 30: [put(0xDF00 + 2 * i, v) for i, v in enumerate((0, 0, 0xF9FC, 0xFFFF, 0, 0xF55C))]; put(0xB756, 0xFF); put(0xB758, 0xDF00)
watch(700, a)
go('st_scene7b', '7b：艦の耐久を尽きさせる'); print('  物', ['%X:%04X 耐久 %d' % (s, w16(mem(e), s), mem(e)[s + 0x14]) for s in SLOTS if w16(mem(e), s)])
def b(f, m):
    if f == 60:
        for s in SLOTS:
            if w16(m, s) in (0x6A18, 0x6A6A) or 0x6A00 <= w16(m, s) <= 0x6C20: byte(s + 0x14, 0xFF); print('   f', f, '尽きさせた', '%04X' % w16(m, s))
watch(1500, b)
go('st_stage5_play', '5 面目：強い機体が来る所（$8086 を立てる）')
def c(f, m):
    if f == 200: put(0x8086, 1)
watch(500, c)
