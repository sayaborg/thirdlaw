# ヴァルケン場面 14：相手の突進（$82:DA2D）が自機に当たった f の前後の、2 機の横と縦の速さ（検証 466 章）。使い方：python3 v14hit.py f数 キー
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc14_play.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; V = lambda m, a: struct.unpack_from('<i', m, a)[0] / 65536
keys = [k for k in sys.argv[2].split('+') if k != '-']; prev = None; show = 0; n = hit = 0
for f in range(int(sys.argv[1])):
    m = bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4, '<u2', 384); h, p, hp = W(m, 0x1578) & 0xFFFF, W(m, 0x14CA) & 0xFFFF, W(m, 0x14FE)
    q = 'f %d 相手 %04X 横 %d 速さ (%.2f, %.2f) 自機 %04X 横 %d 速さ (%.2f, %.2f)' % (f, h, W(m, 0x159A), V(m, 0x1590), V(m, 0x1594), p, W(m, 0x14EC), V(m, 0x14E2), V(m, 0x14E6))
    if prev and prev[0] == 0xDA2D and h != 0xDA2D:
        n += 1; near = abs(W(m, 0x159A) - W(m, 0x14EC)) < 44; hit += near; print('突進の終わり', '当たり' if near else '時間切れ'); print('  前 ', prev[1]); show = 3
    if show: print('  後 ' if show == 3 else '     ', q); show -= 1
    prev = (h, q); e.step((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else keys)
print('突進', n, '回、当たり', hit)
