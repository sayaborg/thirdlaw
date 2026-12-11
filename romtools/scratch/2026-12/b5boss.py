import sys, pickle; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import leynos2_sprites as S
D='/home/claude/rom/saturn_save/'
e=Sat(); e.run(2); e.load(open(D+'l2_m5_wave.st','rb').read()); e.run(1)
def L(a): return (e.peek16(a)<<16)|e.peek16(a+2)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
hit=[]
for n in range(0,252):
    a=0x06018824+n*120
    for off in range(0,120,4):
        v=L(a+off)
        if 0x06037954<=v<=0x06037C80: hit.append((n,off,'%08X'%v))
print('進行を持つ物体', hit)
n,off,_=hit[0]; W32(0x06018824+n*120+off,0x06037B4C)
acc=S.Acc(); acc.cnt,acc.votes,acc.keep=pickle.load(open('/tmp/l2spr_acc.pkl','rb')); got=0
for t in range(900):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([])
    a=0x06018824+81*120; h=L(a+4)
    if t%60==0: print(t,'物体 81 %08X'%h,'耐久',e.peek16(a+0x1C),'位置',(e.peek16(a+0x20)-0x4000)//16,(e.peek16(a+0x22)-0x4000)//16,'進行 %08X'%L(0x06018824+n*120+off),flush=True)
    if h>>16==0x060A and t%6==0 and t>30: acc.add(5,e.save(),'boss5+%d'%t); got+=1
    if got==1: open(D+'l2_boss_m5.st','wb').write(e.save())
print('集めた',got); e.img().save('/tmp/b5boss.png')
pickle.dump((acc.cnt,acc.votes,acc.keep),open('/tmp/l2spr_acc.pkl','wb'))
