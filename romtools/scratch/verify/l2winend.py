# レイノス2：任務の終わりの流れ（最後の敵を倒す → 終わりの印 $0602F9D0 → 会話 → 演出 0・1 → 次）を実機で見る（検証 452.3）
# 使い方：python3 -W ignore l2winend.py 状態 [flag=値（印を直に書く） | 物の番号（耐久を 0 にする）…] [seg=台本の段の番地（$0601FDB8 へ書く。任務 1 の印を待つ段は 06038D58）] [f=見る長さ]
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(1)
s16 = lambda a: (e.peek16(a) ^ 0x8000) - 0x8000; W = lambda a, v: (e.poke8(a, v >> 8 & 255), e.poke8(a + 1, v & 255))
P = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); N = 2400; flag = seg = None; ob = []
for a in sys.argv[2:]:
    if a.startswith('f='): N = int(a[2:])
    elif a.startswith('flag='): flag = int(a[5:])
    elif a.startswith('seg='): seg = int(a[4:], 16)
    else: ob.append(int(a))
big = lambda: [(n, '%08X' % P(OT + 120 * n + 4), s16(OT + 120 * n + 0x1C)) for n in range(81, 125) if s16(OT + 120 * n + 0x1C) > 0]
print(sys.argv[1], '任務', e.peekL16(0x002FFC18) & 255, '時計', e.peekL16(0x002FFC4C), '敵', big()[:14]); last = None; k0 = None
for f in range(N):
    W(OT + 360 + 0x1C, 700); talk = e.peek16(0x06018A58)
    if f == 60:
        k0 = f
        for n in ob: W(OT + 120 * n + 0x1C, 0)
        if seg: W(0x0601FDB8, seg >> 16); W(0x0601FDBA, seg & 0xFFFF)
        if flag is not None: e.poke8(0x0602F9D0, flag)
    e.step(['A'] if talk and f % 12 < 4 else [])
    k = (e.peek8(0x0602F9D0), '%02X' % e.peek8(0x060FB7FE), '%04X' % e.peek16(0x06018A58), e.peekL16(0x002FFC18) & 255)
    if k != last: print('＋%d' % (f - 60), '印 %d 演出 %s 会話 %s 任務 %d' % k, '時計', e.peekL16(0x002FFC4C), '敵の数', len(big())); last = k
