"""大きい敵が撃つ瞬間（脳が 33BC→35A8）に出た物を追う。python3 big.py 状態 N 物体番号..."""
import sys, math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
who=[int(x) for x in sys.argv[3:]]
pb={n:L(OT+120*n) for n in who}; prev={n:L(OT+120*n+4) for n in range(113,300)}
track={}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    e.step([])
    new=[n for n in range(113,300) if L(OT+120*n+4) and L(OT+120*n+4)!=prev[n]]
    for n in range(113,300): prev[n]=L(OT+120*n+4)
    for m in who:
        b=L(OT+120*m)
        if b!=pb[m]:
            print(f,'obj',m,'brain %08X->%08X'%(pb[m],b), 'pos',pos(m),'player-rel')
            if b in (0x060A35A8,0x060A33BC):
                for n in new: print('   new',n,'%08X %08X'%(L(OT+120*n+4),L(OT+120*n)),pos(n)); track[n]=(f,[])
        pb[m]=b
    for n,(f0,lst) in list(track.items()):
        if f-f0<=120 and f%8==0: lst.append((f-f0,pos(n),'%08X'%L(OT+120*n+4)))
for n,(f0,lst) in track.items(): print(n,f0,lst)
