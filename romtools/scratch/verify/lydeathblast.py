# レイノス：倒れた敵の爆発（$BBF0 → $77F4 → 処理 $7A30）が自機を傷つけるかを測る（検証 322 章）
# 使い方：python3 romtools/scratch/verify/lydeathblast.py 横のずれ 縦のずれ [状態] [2つ目の敵の横のずれ]。敵の枠の先頭に、飛ぶ敵の処理（$576A）を耐久 −1 で置いて倒し、自機の耐久の減りと爆発の物を出す
import sys; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, s32, D
dx, dy = int(sys.argv[1]), int(sys.argv[2]); st = sys.argv[3] if len(sys.argv) > 3 else 'st_stage2_play'
e = emu(); e.load(open(D + st + '.bin', 'rb').read()); e.run(1)
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>i2', v - 65536 if v > 32767 else v); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255); s16 = lambda v: v - 65536 if v > 32767 else v
S = 0xB030; EN = range(0xB3A0, 0xB558, 0x2C); BL = [*range(0xACC0, 0xB030, 0x2C)]
second = int(sys.argv[4]) if len(sys.argv) > 4 else None; RTS = 0x6F82; tot = 0
def clear():
    for a in EN: put(a, 0)
    for a in BL: put(a, 0)
for f in range(60): clear(); e.step([])
m = mem(e); byte(S + 0x14, 16); a = 0xB3A0
for o in range(0, 0x2C, 2): put(a + o, 0)
put(a, 0x576A); put(a + 8, w16(m, S + 8) + dy); put(a + 0xC, w16(m, S + 0xC) + dx); byte(a + 0x10, 6); byte(a + 0x14, 0xFF); put(a + 0x18, 0x100)
if second is not None:   # 2 つ目：動かない的（箱 6 番）
    b = a + 0x2C
    for o in range(0, 0x2C, 2): put(b + o, 0)
    put(b, RTS); put(b + 8, w16(m, S + 8) + dy); put(b + 0xC, w16(m, S + 0xC) + second); byte(b + 0x10, 6); byte(b + 0x14, 100); th = 100
hp = 16; old = {}
for f in range(70):
    e.step([]); m = mem(e)
    for x in EN:
        if x != a and (second is None or x != b): put(x, 0)
    now = {x: (s16(w16(m, x + 0xC)) - s16(w16(m, S + 0xC)), s16(w16(m, x + 8)) - s16(w16(m, S + 8)), s32(m, x + 0x1E), s32(m, x + 0x22), int(m[x + 0x13])) for x in range(0xA950, 0xB030, 0x2C) if w16(m, x) in (0x7A30, 0x7A24)}
    for x in now:
        if x not in old: print('f%d 爆発が出る %X 位置 %d,%d 速さ %.2f,%.2f 威力 %d 時計&15=%d' % ((f, x) + now[x] + (w16(m, 0x804C) & 15,)))
    for x in old:
        if x not in now: print('f%d 爆発が消える %X' % (f, x), old[x][:2])
    h = int(m[S + 0x14])
    if h != hp: print('f%d 自機の耐久 %d → %d（時計&15=%d）' % (f, hp, h, w16(m, 0x804C) & 15)); hp = h
    if second is not None and int(m[b + 0x14]) != th: print('f%d 2 つ目の敵の耐久 %d → %d' % (f, th, int(m[b + 0x14]))); th = int(m[b + 0x14])
    old = now
