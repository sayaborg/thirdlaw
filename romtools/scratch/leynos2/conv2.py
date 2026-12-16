import sys, math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
G=int(sys.argv[3]); prev={n:L(OT+120*n+4) for n in range(113,300)}; pg=None; shots=[]
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    e.step(sys.argv[4].split(',') if len(sys.argv)>4 else [])
    g=(L(OT+120*G-36+28),L(OT+120*G))
    if g!=pg: print(f,'gun %08X brain %08X'%g, 'hp',e.peek16(OT+120*G+28), pos(G)); pg=g
    for n in range(113,300):
        w=L(OT+120*n+4)
        if w and w!=prev[n]:
            x,y=pos(n); gx,gy=pos(G)
            if abs(x-gx)<90 and abs(y-gy)<90: shots.append((f,n,'%08X'%w,round(x-gx),round(y-gy)))
        prev[n]=w
print(len(shots), shots[:30])
for n in range(12,19): print(n,'hp',e.peek16(OT+120*n+28), pos(n))
