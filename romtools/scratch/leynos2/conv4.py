import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+'l2_m4_r4.st','rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
pos=lambda n: (s16(e.peek16(OT+120*n+0x20))/16-1024, s16(e.peek16(OT+120*n+0x22))/16-1024)
def setpos(n,x,y):
    for o,v in ((0x20,int((x+1024)*16)),(0x22,int((y+1024)*16))): e.poke8(OT+120*n+o,(v>>8)&255); e.poke8(OT+120*n+o+1,v&255)
T=18; en=[n for n in range(81,113) if L(OT+120*n+4) not in (0,0x06034FB8)]; print('enemies',en)
E=en[0]
prev={n:L(OT+120*n+4) for n in range(113,300)}; pg=None; out=[]
hp0=None
for f in range(600):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255)
    tx,ty=pos(T); setpos(E,tx+120,ty-8)
    e.step([])
    hp=e.peek16(OT+120*E+28)
    if hp!=hp0: print(f,'enemy hp',hp); hp0=hp
    g=L(OT+120*T-36+28)
    if g!=pg: print(f,'gun %08X'%g); pg=g
    for n in range(113,300):
        w=L(OT+120*n+4)
        if w and w!=prev[n]:
            x,y=pos(n); tx,ty=pos(T)
            if True: out.append((f,n,'%08X %08X'%(w,L(OT+120*n)),round(x-tx),round(y-ty),s16(e.peek16(OT+120*n+0x10)),s16(e.peek16(OT+120*n+0x12))))
        prev[n]=w
print(len(out)); [print(o) for o in out if o[2].startswith('06035') or o[2].startswith('0603523C')][:40]
print('enemy hp', e.peek16(OT+120*E+28))
