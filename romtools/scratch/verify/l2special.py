"""検証 298：選ぶ武器（枠 2、B）の弾 $06021AF0・爆発 $06021FD4 の出入りと、敵（81〜112 番）の減り・無敵の残りを毎 f 書く。
  python3 romtools/scratch/verify/l2special.py 武器の番号 状態 フレーム [押し始める f=0] [押す周期=999（毎回 2 f 押す）]
敵の耐久は 20000 に書きかえる。"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e=W.e; k=int(sys.argv[1]); P=lambda n:W.OT+120*n
u=lambda p:e.peek16(p)<<16|e.peek16(p+2)
W.load(sys.argv[2]); e.run(2); W.setslot(2,k); e.run(10)
for n in range(81,113):
    if u(P(n)+4) not in(0,0x06034FB8): e.poke8(P(n)+0x1C,0x4e); e.poke8(P(n)+0x1D,0x20)
S = int(sys.argv[4]) if len(sys.argv) > 4 else 0; C = int(sys.argv[5]) if len(sys.argv) > 5 else 999
hp={n:e.peek16(P(n)+0x1C) for n in range(81,113)}; seen={}
for f in range(int(sys.argv[3])):
    e.step(['B'] if f>=S and (f-S)%C<2 else [])
    for n in list(range(20,81))+list(range(160,252)):
        h=u(P(n)+4); q=seen.get(n)
        if h and (not q or q[0]!=h):
            if h in (0x06021AF0, 0x06021FD4): print('f',f,n,'%08X'%h,'x',W.s16(e.peek16(P(n)+32))/16,W.s16(e.peek16(P(n)+34))/16,'v',W.s16(e.peek16(P(n)+0x16))/16,W.s16(e.peek16(P(n)+0x18))/16)
            seen[n]=(h,f)
        elif q and h!=q[0]:
            if q[0] in (0x06021AF0, 0x06021FD4): print('f',f,n,'終 %08X→%08X'%(q[0],h),f-q[1],'x',W.s16(e.peek16(P(n)+32))/16,W.s16(e.peek16(P(n)+34))/16)
            seen.pop(n)
    for n in range(81,113):
        q=e.peek16(P(n)+0x1C)
        if q!=hp[n]: print('   f',f,'敵',n,'減',hp[n]-q,'無敵',e.peek8(P(n)+12),'x',W.s16(e.peek16(P(n)+32))/16,W.s16(e.peek16(P(n)+34))/16); hp[n]=q
