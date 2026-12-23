# レイノス：6a から 6b へ移ったあとと、6c の始めの、敵の出やすさ $F0BC・くじ $F0B8・時計 $8076 を見る（検証 456 章）。進み方は ly6aend.py と同じ。使い方：python3 -W ignore ly6brate.py 始めに時計へ足す f
#  時計を先へ進めておくと、画面の横 2560（出やすさ 0）より前に 1296 f（出やすさ 4 段目）を過ぎる＝ゆっくり進んだ時と同じ順になる
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); e.load(open(D + 'st_auto6_EADA.bin', 'rb').read()); add = int(sys.argv[1]); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
main = lambda m: '%X%04X' % (w16(m, 0x8000), w16(m, 0x8002)); old = None; dead = None; top = -1; last = 0; k0 = None
for f in range(9000):
    m = mem(e); byte(0xB044, 100)
    if f == 200 and add: e.data.memory.assign(0xFF8076, '>u2', w16(m, 0x8076) + add)
    q = (w16(m, 0xF0BC), '%X%04X' % (w16(m, 0xF0B8), w16(m, 0xF0BA)), main(m) if main(m) in ('0EADA', '0EAEA', '0EAF6', '0F094', '0F0CA') else None)
    if q != old and q[2]: print('f', f, '出やすさ', q[0], 'くじ', q[1], '主', q[2], '時計', w16(m, 0x8076), '画面', w16(m, 0xF096), w16(m, 0xF098)); old = q
    b = [a for a in range(0xB3A0, 0xB559, 0x2C) if 0x6680 <= w16(m, a) < 0x6800]
    if dead is None and b and w16(m, b[0] + 0xC) < 260: byte(b[0] + 0x14, -1); dead = f; print('f', f, '番人を倒す')
    if main(m) == '0EAEA': k0 = k0 or f
    if k0 and f - k0 > 900: break
    x = w16(m, 0xF096) + w16(m, 0xB03C)
    if x > top: top = x; last = f
    st = f - last; k = ['RIGHT'] + (['B'] if st > 20 and st % 100 < 80 else [])
    if f % 30 < 3 and w16(m, 0xDA1A): k += ['A']
    e.step(k)
