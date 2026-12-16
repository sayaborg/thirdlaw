import sys
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from leynos2_vdp1 import parse
from leynos2_sprites import quads, zoom, draw
seq=[int(x) for x in sys.argv[1].split(',')]
e=Sat(); e.run(2)
e.load(open('/home/claude/rom/saturn_save/l2_play_m6_12000.st','rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
t=0
for k in seq:
    e.poke8(0x06018A58,k)
    for i in range(400): e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([]); t+=1
    print('after talk',k,'talk now',e.peek8(0x06018A58),'lim',[L(0x060202E0+4*i)//16-1024 for i in range(4)])
for i in range(1500):
    W32(0x060202E4,(17000+1024)*16); e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['RIGHT'] if i%60<50 else ['RIGHT','A'])
e.img().save('/tmp/m6try_%s.png'%sys.argv[1].replace(',','_'))
open('/tmp/m6try_%s.st'%sys.argv[1].replace(',','_'),'wb').write(e.save())
