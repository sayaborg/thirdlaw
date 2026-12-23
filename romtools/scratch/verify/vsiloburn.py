# ヴァルケン場面 7 の終わり：打ち上げの噴射で自機がやられる範囲（検証 459 章）。打ち上げのあと何 f かで状態を保ち、自機を画面の格子の点へ置いて 2 f 進め、耐久の減りを見る
# 使い方：python3 vsiloburn.py [打ち上げからの f…] [fine：左下を 2 px おきに]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); ram = lambda: bytes(e.ram()[0x7E0000]); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; wr = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
e.load(open('assets/original/romdata/states/st_sc07_silo.bin', 'rb').read()); fine = 'fine' in sys.argv; T = [int(v) for v in sys.argv[1:] if v != 'fine'] or [80, 200]; X, Y = (range(-16, 48, 2), range(140, 172, 2)) if fine else (range(16, 256, 8), range(16, 224, 16)); t = None
shut = lambda m: 0x17BC   # シャトルの枠
for f in range(3000):
    m = ram(); wr(0x14D4, 400); s = shut(m); h = W(m, s) & 0xFFFF if s else 0
    if h in (0xE450, 0xE469): t = 0 if t is None else t + 1
    if t in T and t is not None:
        st = e.save(); cx, cy = W(m, 0x19CC), W(m, 0x19CE); print('打ち上げから', t, 'シャトル 画面', W(m, s + 0x22), W(m, s + 0x26), 'カメラ', cx, cy, '自機', W(m, 0x14EC), W(m, 0x14F0))
        for y in Y:
            row = ''
            for x in X:
                e.load(st); wr(0x14D4, 400); wr(0x14EC, x); wr(0x14F0, y); e.step([]); e.step([]); d = 400 - W(ram(), 0x14D4); row += '.' if d == 0 else '#' if d > 200 else '+'
            print('%4d' % y, row)
        e.load(st)
    if t is not None and t > max(T): break
    e.step((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else ['RIGHT'])
print('終わり f', f, 't', t)
