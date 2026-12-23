# ヴァルケン場面 7 の打ち上げの噴射に当たりがあるか（検証 454 章）：打ち上げの前と最中に、自機を画面の格子の点へ置き、8 f の耐久の減りを比べる。使い方：python3 vsilojet.py
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; ram = lambda: bytes(e.ram()[0x7E0000]); put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
e.load(open('assets/original/romdata/states/st_sc07_silo.bin', 'rb').read())
def grid(tag):
    st = e.save(); m = ram(); cx, cy = W(m, 0x19CC), W(m, 0x19CE); print(tag, 'カメラ', cx, cy, '自機', W(m, 0x14EC), W(m, 0x14F0))
    for y in range(24, 224, 16):
        row = []
        for x in range(16, 256, 16):
            e.load(st); put(0x14EC, x); put(0x14F0, y); put(0x14D4, 400)
            for _ in range(8): e.step([])
            row.append('%4d' % (400 - W(ram(), 0x14D4)))
        print('縦%4d' % y, ' '.join(row))
    e.load(st)
U = lambda m, a: struct.unpack_from('<H', m, a)[0]
def ship(m): return next((a for a in range(0x500, 0x1C00, 2) if U(m, a) in (0xE450, 0xE469) and U(m, a + 2) in (0x8282, 0x8283, 0x8482, 0x8483, 0x82, 0x8200)), 0)
done = set()
for f in range(2600):
    m = ram(); talk = W(m, 0x1B7A); put(0x14D4, 400); e.step((['A'] if f % 16 < 3 else []) if talk else ['RIGHT']); m = ram(); a = ship(m); up = W(m, a + 0x26) if a else 0; sil = U(m, a) if a else 0
    if W(m, 0x1B7A): continue
    if W(m, 0x19CC) == 7679 and 'a' not in done: done.add('a'); grid('打ち上げ前')
    if sil in (0xE450, 0xE469):
        for lim in (400, 100, -150):
            if up < lim and lim not in done: done.add(lim); grid('打ち上げ中 シャトルの縦 %d 横 %d' % (up, W(m, a + 0x22)))
    if f % 200 == 0: print('f', f, '%04X' % sil, W(m, 0x19CC), W(m, a + 0x22) if a else '-', up)
    if -150 in done: break
