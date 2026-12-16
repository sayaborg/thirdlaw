import sys
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2)
e.load(open('/home/claude/rom/saturn_save/l2_play_m6_12000.st','rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
e.poke8(0x06018A58,7)
for i in range(3000):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    if 300<i<1200 and i%10==0:
        for n in range(81,113):
            a=0x06018824+n*120
            if L(a) or L(a+4):
                for k in range(8): e.poke8(a+k,0)
    e.step(['RIGHT'] if (i>1200 and i%60<50) else [])
    if i%300==0: print(i,'talk',e.peek8(0x06018A58),'lim',[L(0x060202E0+4*j)//16-1024 for j in range(4)],'x',L(0x060189FC)//16)
e.img().save('/tmp/m6try2.png'); open('/tmp/m6try2.st','wb').write(e.save())
