# ヴァルケン場面 6：空を落ちる物が地に着く時の色の移り変わりを、画面の空と下の帯の色が替わる時計（$19C2）で数える（検証 523 章。試作 563 の照らし）。/tmp/vplace_06.sfc（vplace0.py が作る、始めの場面を 6 にした ROM の写し）を始めから動かす
import sys, struct; sys.path[:0] = ['romtools']
import numpy as np
import emu; emu.ROM['v'] = '/tmp/vplace_06.sfc'
e = emu.Emu('v'); A = e.data.memory; e.run(1500); p = None; o = []
for f in range(3600):
    A.assign(0x7E19DC, '|u1', 0); e.step(['START'] if f % 104 < 4 and f < 300 else (['Y'] if f % 20 < 4 else [])); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]
    if W(0x19D0) != 6 or not 930 < W(0x19C2) < 1180: 
        if W(0x19D0) == 6 and W(0x19C2) > 1180: break
        continue
    q = np.array(e.em.get_screen()).astype(int); c = tuple(int(q[a:b].mean()) for a, b in ((16, 40), (90, 120), (190, 210)))
    if c != p: o.append((W(0x19C2), c)); p = c
print(len(o)); print(' '.join('%d:%d/%d/%d' % (t, *c) for t, c in o))
