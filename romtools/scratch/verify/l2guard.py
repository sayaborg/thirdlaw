"""検証 299：PUNCH・SCREEN（枠 2、B）の数・エネルギー・自機の装甲の表 $06025294 を毎 f 見る。
  python3 romtools/scratch/verify/l2guard.py 武器の番号 状態 フレーム 押す長さ [押し始め=0]   （PUNCH は 12 f ごとに 2 f 押す。SCREEN は押し続ける）"""
import sys, os; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
import leynos2_weapon_fire as W, l2energy as E
e=W.e; P=lambda n:W.OT+120*n
u=lambda p:e.peek16(p)<<16|e.peek16(p+2)
arm=lambda:[u(0x06025294+4*i) for i in range(6)]
S=int(sys.argv[5]) if len(sys.argv)>5 else 0; k=int(sys.argv[1]); st=sys.argv[2]; N=int(sys.argv[3]); H=int(sys.argv[4])
W.load(st); e.run(2); W.setslot(2,k); e.run(5); last=None; E0=E.g(160); print(k,st,'E',E0)
for f in range(N):
    e.step(['B'] if S<=f<S+H and (k in (6, 63) or (f-S)%12<2) else [])
    s=W.slot(2); a=arm()
    x=('種%d'%e.peek8(0x060FB7C1),'数%04x +10 %04x'%(s[4],s[5]),'装甲表',a[0],a[1],'自機耐久',E.g(164),'E',E.g(160))
    y=(x[0],s[4]>>8 if k in(3,70,72) else s[4]//50,a[0],E.g(160)//(1 if k in(3,70,72) else 25))
    if y!=last: print('f',f,*x); last=y
    for n in range(20,81):
        if u(P(n)+4) not in(0,0x06034FB8) and S<f and k in(3,70,72): print('   弾',n,'%08X'%u(P(n)+4),e.peek16(P(n)+32)/16-1024,e.peek16(P(n)+34)/16-1024)
