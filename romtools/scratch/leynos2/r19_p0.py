"""任務 6 の 68 機：添え値 1 の弾（記録 $06039394）の飛び方を追い、添え値 0 の撃つ状態（$060A6FF0）を物 96 に入れて撃つ物を見る。
python3 r19_p0.py l2_m6_route1.st 800（レイノス2 解析 58）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
def pokeL(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
pokeL(OT+120*96-36+24,0x060A6FF0)
track=None; tr=[]; prevh={}; m=[]
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(9,249):
        h=L(OT+120*n+4)
        if h==0x06036528 and prevh.get(n)!=h:
            b=OT+120*96
            m.append((f,n,'威力',s16(e.peek16(OT+120*n-20)),'爆発',s16(e.peek16(OT+120*n-10)),'曲がる間',s16(e.peek16(OT+120*n-18)),'物96から',(s16(e.peek16(OT+120*n+0x20))-s16(e.peek16(b+0x20)))/16,(s16(e.peek16(OT+120*n+0x22))-s16(e.peek16(b+0x22)))/16))
        if track is None and h in (0x06035374,0x06035380) and prevh.get(n) not in (0x06035374,0x06035380,0x0603523C) and L(OT+120*n)==0x06039394: track=n; t0=f
        prevh[n]=h
    if track is not None and f-t0<90 and (f-t0)%6==0: tr.append((f-t0,'%08X'%L(OT+120*track+4),s16(e.peek16(OT+120*track+0x10)),s16(e.peek16(OT+120*track+0x12))))
print('添え値 1 の弾（速さは 1/16 px/f）',tr)
print('添え値 0 の撃つ状態で出た誘導弾'); [print(' ',x) for x in m[:12]]; print(' 数',len(m),'出た f',[x[0] for x in m][:20])
