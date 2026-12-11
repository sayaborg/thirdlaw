import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_main_loaded.st','rb').read()
e.load(st); e.run(1); print('DB68 before',e.peek8(0x0605DB68)); e.poke8(0x0605DB68,1)
shots=[]
for k in range(20):
    e.run(120); 
    if e.peek8(0x0605DB68)!=1: print('DB68 reset at',k); e.poke8(0x0605DB68,1)
    for a in range(0x0605DE19,0x0605DE21): e.poke8(a,1)
    im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,4),'k%d'%k,fill=(255,255,0)); shots.append(im)
    e.run(6,['B'])
o=Image.new('RGB',(330*5,240*4)); [o.paste(s,(330*(i%5),240*(i//5))) for i,s in enumerate(shots)]; o.save('/tmp/l2d1.png'); open('/home/claude/rom/saturn_save/l2_dbg.st','wb').write(e.save())
