import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_main_loaded.st','rb').read()); e.run(1)
M=int(sys.argv[1]); D=int(sys.argv[2]); shots=[]
_run=e.run
def run(n,keys=()):
    for i in range(n):
        e.poke8(0x0605DE10,M); e.poke8(0x0605DB5D,D); e.step(keys)
e.run=run
e.run(300)
def p32(a): return e.peek16(a)<<16|e.peek16(a+2)
def shot(tag): im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,4),'%s m%d s%d de10=%d db5d=%d'%(tag,p32(0x06060654),p32(0x06060658),e.peek8(0x0605DE10),e.peek8(0x0605DB5D)),fill=(255,255,0)); shots.append(im)
for k in range(13): e.run(6,['B']); e.run(110)
shot('after13')
for k in range(4): e.run(6,['B']); e.run(150); shot('B%d'%k)
for k in range(5): e.run(4,['DOWN']); e.run(14)
shot('down5'); e.run(6,['B']); e.run(300); shot('start')
for k in range(int(sys.argv[3])):
    for j in range(8): e.run(6,['B']); e.run(100)
    shot('p%d'%k)
open('/home/claude/rom/saturn_save/l2_go_m%d.st'%(M+1),'wb').write(e.save())
o=Image.new('RGB',(330*4,240*((len(shots)+3)//4))); [o.paste(s,(330*(i%4),240*(i//4))) for i,s in enumerate(shots)]; o.save('/tmp/l2go_%d.png'%(M+1))
print('M%d'%(M+1),'grav',e.peek16(0x0602532C),'flags',' '.join('%02X'%e.peek8(0x060FB7C0+i) for i in range(8)))
