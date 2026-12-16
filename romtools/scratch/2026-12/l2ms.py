import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_main_loaded.st','rb').read(); shots=[]
for addr,val in [(int(a,16),int(v)) for a,v in (x.split('=') for x in sys.argv[1].split(','))]:
    e.load(st); e.run(1); e.poke8(addr,val); e.run(300)
    for k in range(16):
        e.poke8(addr,val); e.run(6,['B']); e.run(110)
        if k in (3,12,13): im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,4),'%X=%d k%d'%(addr,val,k),fill=(255,255,0)); shots.append(im)
o=Image.new('RGB',(330*3,240*(len(shots)//3))); [o.paste(s,(330*(i%3),240*(i//3))) for i,s in enumerate(shots)]; o.save('/tmp/l2ms.png')
