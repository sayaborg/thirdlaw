import sys, pickle; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import leynos2_sprites as S
D='/home/claude/rom/saturn_save/'
M=int(sys.argv[1]); IDX=int(sys.argv[2]); ST=sys.argv[3]
e=Sat(); e.run(2); e.load(open(D+ST,'rb').read()); e.run(1)
def L(a): return (e.peek16(a)<<16)|e.peek16(a+2)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
tbl=[L(0x060A0000+i*4) for i in range(24)]; IDX=tbl.index(IDX) if IDX>100 else IDX; typ=tbl[IDX]; print('種類', IDX, '%08X'%typ, ['%08X'%x for x in tbl])
# 任務 5 の最後の敵を出す所（$06037B4C〜）と同じ書き方で、物体 81 に出す。位置は自機から右へ 120 px（原作は左 480 px から）
r1=0x0601ADF8
W32(r1+32,0); W32(r1+44+32,0)
W16(r1+44+24,0x4000+120*16); W16(r1+44+26,0x4000)
W16(r1+16,1); W32(r1+40,typ)
acc=S.Acc(); acc.cnt,acc.votes,acc.keep=pickle.load(open('/tmp/l2spr_acc.pkl','rb')); got=0
a=0x06018824+81*120
for t in range(600):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([])
    h=L(a+4)
    if t%60==0: print(t,'物体 81 %08X'%h,'耐久',e.peek16(a+0x1C),'位置',(e.peek16(a+0x20)-0x4000)//16,(e.peek16(a+0x22)-0x4000)//16,flush=True)
    if h>>16==0x060A and t%6==0 and t>20 and abs(e.peek16(a+0x20)-0x4000)<16*250: acc.add(M,e.save(),'spawn%d+%d'%(M,t)); got+=1
print('集めた',got); e.img().save('/tmp/b%dboss.png'%M)
pickle.dump((acc.cnt,acc.votes,acc.keep),open('/tmp/l2spr_acc.pkl','wb'))
