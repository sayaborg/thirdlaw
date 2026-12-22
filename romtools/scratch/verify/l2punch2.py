"""検証 299.3 の測り直し（試作 410）：PUNCH を選んだまま、決めた f に押して、回数・自機の装甲の表・拳の位置（画面の中心からの px）を出す。python3 romtools/scratch/verify/l2punch2.py"""
import sys; sys.path[:0]=['romtools/scratch/verify','romtools']
import leynos2_weapon_fire as W
e=W.e; P=lambda n:W.OT+120*n; u=lambda p:e.peek16(p)<<16|e.peek16(p+2)
def go(k,press,N,cnt=4):
    W.load('l2_begin_m1.st'); e.run(2); W.setslot(2,k); e.poke8(W.SLOT+128+8,cnt); e.run(10); print('武器',k,'押す f',press); L=None; fist=[]; was=False
    for f in range(N):
        e.step(['B'] if any(p<=f<p+2 for p in press) else [])
        now=[(n,W.s16(e.peek16(P(n)+32))/16-1024,W.s16(e.peek16(P(n)+34))/16-1024) for n in range(33,81) if u(P(n)+4)==0x06021AF0]
        y=(W.slot(2)[4]>>8, u(0x06025294))
        if y!=L: print(' f',f,'数',y[0],'係数',y[1]); L=y
        if now and not was: fist=[]; f0=f
        if now: fist.append(now[0][1:])
        if was and not now: print(' 拳 f',f0,'〜',f-1,fist)
        was=bool(now)
go(72,[5],90)
go(72,[5,15],110)
go(72,[5,38],110)
go(72,[5]+list(range(20,300,6)),300)
