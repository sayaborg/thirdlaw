import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_main_loaded.st','rb').read()
for M in [int(x) for x in sys.argv[1].split(',')]:
    e.load(st); e.run(1); e.poke8(0x0605DE10,M); e.run(300); shots=[]
    for k in range(70):
        e.poke8(0x0605DE10,M); e.poke8(0x0605DB5D,M)
        e.run(6,['B']); e.run(104)
        if k in (11,24,36,48,58,69): im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,4),'M%d k%d'%(M+1,k),fill=(255,255,0)); shots.append(im)
    fl=' '.join('%02X'%e.peek8(0x060FB7C0+i) for i in range(8))
    print('M%d flags %s hp %d grav %d de10 %d'%(M+1,fl,e.peek16(0x060189A8),e.peek16(0x0602532C),e.peek8(0x0605DE10)),flush=True)
    open('/home/claude/rom/saturn_save/l2_mis%d.st'%(M+1),'wb').write(e.save())
    o=Image.new('RGB',(330*6,240)); [o.paste(s,(330*i,0)) for i,s in enumerate(shots)]; o.save('/tmp/l2mis%d.png'%(M+1))
