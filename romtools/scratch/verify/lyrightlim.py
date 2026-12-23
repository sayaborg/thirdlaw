"""検証 526：レイノスで、カメラの右の限りを実機で出す。カメラの横（$F096）を地図の右端の近くへ書き、右を押し続けて止まった所を見る。
 使い方：python3 lyrightlim.py 状態:地図の幅 …　出す値：$F0FA、止まったカメラの横、式（幅−321−$F0FA）"""
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
e = emu(); A = e.data.memory.assign
for a in sys.argv[1:]:
    st, W = a.split(':'); W = int(W); e.load(open(D + st + '.bin', 'rb').read())
    for f in range(30): e.step([])
    fa = s16(w16(mem(e), 0xF0FA)); q = W - 321 - fa; o = []
    for off in (-40, 30):
        A(0xFFF096, '>u2', q + off)
        for f in range(240): A(0xFFB044, '>u1', 16); e.step(['RIGHT'])
        m = mem(e); o.append((q + off, w16(m, 0xF096), s16(w16(m, 0xB03C))))
    print(st, '幅', W, '$F0FA', fa, '式', q, '書いた所・止まったカメラ・自機の画面の横', o)
