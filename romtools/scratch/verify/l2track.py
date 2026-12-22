"""検証 352：レイノス2 の、処理（物の ＋0 か ＋4 の番地）を選んで、地図の位置（px）と速さを f ごとに出す。 python3 l2track.py 状態 処理,… f 間 [押すキー]"""
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, H, F, G = sys.argv[1], {int(x, 16) for x in sys.argv[2].split(',')}, int(sys.argv[3]), int(sys.argv[4]); K = sys.argv[5].split(',') if len(sys.argv) > 5 else []
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read()); e.run(1)
OT = 0x06018824; P = 0x06018960; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); s16 = lambda v: v - 65536 if v >= 32768 else v; n = {}
for f in range(F):
    e.step(K); X, Y = L(P + 0x9C) / 16, e.peek16(P + 0xA2) / 16
    for i in range(1, 113):
        a = OT + 120 * i
        if L(a + 4) and (L(a) & 0xFFFFFFF in H or L(a + 4) & 0xFFFFFFF in H or i in n):
            k = n.get(i, 0); n[i] = k + 1
            if k < 4 or k % G == 0: print(st, f, '枠', i, '%08X %08X' % (L(a), L(a + 4)), k, '地図 %.0f %.0f' % (X + e.peek16(a + 0x20) / 16 - 1024, Y + e.peek16(a + 0x22) / 16 - 1024), '速さ', s16(e.peek16(a + 0x10)) / 16, s16(e.peek16(a + 0x12)) / 16, '耐久', e.peek16(a + 0x1C), '自機 %.0f %.0f' % (X, Y))
        else: n.pop(i, None)
