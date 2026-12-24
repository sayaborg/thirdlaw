# レイノス 3 面目：艦に乗って待つ間（18032 f）に、外に残った味方が燃えながら落ちて来る場面（原作 $41F0）を実機で見る（検証 626 章）。
#  使い方：python3 romtools/scratch/verify/lyleft.py 1（艦に乗る）／0（乗らない） [絵を置く所の頭]
#  面の経過 $8076 を進めて扉を開け、自機を艦の扉の前へ置いて乗せる。時刻表は行を順に見るので、
#  行の直前（todo）へ少しずつ進めて 18032 へ着く。自機の耐久は 16 に保つ。
import sys; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, s16, D
ride = int(sys.argv[1]); out = sys.argv[2] if len(sys.argv) > 2 else None
e = emu(); e.load(open(D + 'st_stage3_play.bin', 'rb').read()); e.step([])
def put(a, v, n=2):
    for i in range(n): e.data.memory.assign(0xFF0000 + a + i, '|u1', (v >> (8 * (n - 1 - i))) & 255)
print('引数', sys.argv[1:]); n = 0; clk = None; todo = [382, 397, 526, 910, 13918, 14046, 14062]; on = None; seen = 0; last = None
for f in range(4000):
    m = mem(e); put(0xB044, 16, 1)
    if on is None and not todo:
        if ride and w16(m, 0xB75E): on = f; print('乗った f', f, '自機の処理 %X' % w16(m, 0xB030))
        elif ride:
            for a in range(0xB05C, 0xB3A0, 0x2C):
                if w16(m, a) in (0x49AE, 0x49C0): put(0xB03C, w16(m, a + 12) + 93); put(0xB038, w16(m, a + 8) + 4); put(0xB04E, 0, 4); put(0xB052, 0, 4); break
        else: on = f
        if on is not None: todo = [15718, 16286, 17518, 17598, 17622, 17646, 18024]
    talk = w16(m, 0x8000) == 1 and w16(m, 0x8002) not in (0xEA56, 0x0294)   # 会話の仕事の間は世界が止まるので、ボタンで送る
    if w16(m, 0x8076) != clk: n += 1
    clk = w16(m, 0x8076)
    if todo and n >= 6 and not talk: put(0x8076, todo.pop(0)); n = 0
    e.step([['A'], ['C'], ['START']][f // 8 % 3] if talk and f % 8 < 4 else []); m = mem(e)
    if f % 250 == 0: print('  f%d 仕事 %X%04X 経過 %d 扉の印 %d' % (f, w16(m, 0x8000), w16(m, 0x8002), w16(m, 0x8076), w16(m, 0xB760)))
    for a in range(0xA950, 0xB710, 0x2C):
        if w16(m, a) == 0x41F0:
            t = w16(m, a + 0x1A); seen += 1; last = f
            if t % 10 == 1 or t > 88: print('f%d 経過 %d 枠 %04X 画面 %d,%d 数え %d 耐久 %d 線 %d 画面の縦 %d' % (f, w16(m, 0x8076), a, s16(w16(m, a + 12)), s16(w16(m, a + 8)), t, m[a + 0x14], w16(m, 0xB732), w16(m, 0xF098)))
            if out and t % 15 == 1:
                from PIL import Image; Image.fromarray(e.em.get_screen()).save('%s_%d.png' % (out, t))
m = mem(e); print('見えた f の数', seen, '最後', last, 'おわり 経過', w16(m, 0x8076), '乗っている印', w16(m, 0xB75E), '自機の処理 %X' % w16(m, 0xB030))
