# ステージ3 の丸い部屋：発射機を 1 基だけ壊したあと、残りの 1 基と部屋の係がどう動くか（試作 478）。自機は無敵。
#  python3 v3one.py [どちらを壊すか 0/1] [何 f 目に壊すか] [f 数]：係の状態 ＋30・向き ＋2A・数え ＋36・残りの数 ＋38 と、残った発射機の処理・位置・耐久の移りかわりを並べる
import sys, struct, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
rd = lambda r, a: struct.unpack_from('<H', r, a)[0]; sg = lambda v: v - 0x10000 if v & 0x8000 else v
which, at, N = (int(sys.argv[i]) if len(sys.argv) > i else d for i, d in ((1, 0), (2, 60), (3, 700)))
e = Emu('v'); e.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/original/romdata/states/st_s3_room.bin'), 'rb').read())
slots = range(0x1578, 0x17BC, 0x3A); prev = None; hp0 = None
r = e.ram()[0x7e0000]; print('自機の位置', sg(rd(r, 0x14EC)), sg(rd(r, 0x14F0)), '耐久', rd(r, 0x14D4))
for f in range(N):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
    e.step([]); r = e.ram()[0x7e0000]
    L = [o for o in slots if rd(r, o + 2) == 0x8283 and rd(r, o) in (0xC441, 0xC42A, 0xC49D, 0xC460, 0xC493)]
    M = rd(r, L[0] + 0x28) if L else None
    if f == at and len(L) > which: e.data.memory.assign(0x7E0000 + L[which] + 0x0A, '<u2', 0xFFFF); print(f, '壊した', hex(L[which]), '＋10', rd(r, L[which] + 0x10))
    if M is None:
        if prev != 'none': print(f, '発射機なし', '重力 $1958', rd(r, 0x1958)); prev = 'none'
        continue
    k = (rd(r, M + 0x30), rd(r, M + 0x38), tuple((o, rd(r, o)) for o in L)); hp = rd(r, 0x14D4)
    if k != prev or (f % 20 == 0 and rd(r, M + 0x38) < 2):
        print(f, '係 %04X 向き %04X 数え %d 残り %d' % (rd(r, M + 0x30), rd(r, M + 0x2A), rd(r, M + 0x36), rd(r, M + 0x38)), ' '.join('%s:%04X (%d,%d) r%d hp%d' % (hex(o), rd(r, o), sg(rd(r, o + 0x22)), sg(rd(r, o + 0x26)), rd(r, o + 0x2C), sg(rd(r, o + 0x0A))) for o in L), '自機', hp)
    prev = k
