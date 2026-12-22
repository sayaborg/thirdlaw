"""検証 299：PUNCH の拳の物の位置と、敵の減り。python3 romtools/scratch/verify/l2punch.py 押し始めの f 押す周期"""
import sys, os; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
import leynos2_weapon_fire as W
e=W.e; P=lambda n:W.OT+120*n; u=lambda p:e.peek16(p)<<16|e.peek16(p+2); S=int(sys.argv[1])
W.load('l2_run_m4_12000.st'); e.run(2); W.setslot(2,72); W_=W.SLOT+128; e.poke8(W_+8,4); e.run(10)
en=[n for n in range(81,113) if u(P(n)+4) not in(0,0x06034FB8)]
for n in en: e.poke8(P(n)+0x1C,0x4e); e.poke8(P(n)+0x1D,0x20)
hp={n:20000 for n in en}; h0={n:u(P(n)+4) for n in range(33,81)}
for f in range(S+90):
    e.step(['B'] if f>=S and (f-S)%int(sys.argv[2])<2 else [])
    if f>=S:
        for n in range(33,81):
            h=u(P(n)+4)
            if h!=h0[n]: print(' f',f-S,'物',n,'%08X→%08X'%(h0[n],h),(W.s16(e.peek16(P(n)+32))/16-1024,W.s16(e.peek16(P(n)+34))/16-1024))
    for n in range(33,81): h0[n]=u(P(n)+4)
    if f>=S and f-S<90:
        for n in range(33,81):
            if u(P(n)+4)==0x06021AF0: print(' f',f-S,'拳',n,W.s16(e.peek16(P(n)+32))/16-1024,W.s16(e.peek16(P(n)+34))/16-1024,'敵104',W.s16(e.peek16(P(104)+32))/16-1024,W.s16(e.peek16(P(104)+34))/16-1024)
    for n in en:
        q=e.peek16(P(n)+0x1C)
        if q!=hp[n]: print(' f',f-S,'敵',n,'減',hp[n]-q,'無敵',e.peek8(P(n)+12),'差',W.s16(e.peek16(P(n)+32))/16-1024); hp[n]=q
print('数',W.slot(2)[4]>>8)
