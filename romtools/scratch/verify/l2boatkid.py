"""検証 216：飛ぶ艇（$060A05D4・$060A05D0、毎 f の処理 $060A0708）が出た順と、次の枠が下げられた機体（$060A1EB0）になったか（実）。
  艇の始めの処理は共通の数え $060A0704（バイト）を 1 足し、3 になった艇だけ次の枠に R1（$060A1D50、r10＋16＝1）を入れる（プ）。python3 l2boatkid.py 状態 f数"""
import sys; sys.path.insert(0, '/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
prev = {}; n = 0; print('始めの数え', e.peek8(0x060A0704))
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 9000 >> 8); e.poke8(0x060189A9, 9000 & 255); e.step([])
    for k in range(4, 300):
        h = L(OT + 120 * k + 4)
        if h == 0x060A0708 and prev.get(k) != 0x060A0708:
            n += 1; print('f%d 艇 %d 番目（物 %d） 次の枠 %08X 数え %d' % (f, n, k, L(OT + 120 * (k + 1) + 4), e.peek8(0x060A0704)))
        prev[k] = h
