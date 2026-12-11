import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()); e.run(3)
shots=[]
for i in range(700):
    e.step(['RIGHT'])
    if i in (250,330,420,699): im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,60),'walk f%d x%d'%(i,e.peek16(0x06018960+0x9E)),fill=(255,255,0)); shots.append(im)
e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()); e.run(3)
for i in range(1000):
    e.step(['RIGHT']+(['B'] if i%8<6 else []))
    if i in (450,600,900,999): im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,60),'walk+fire f%d x%d'%(i,e.peek16(0x06018960+0x9E)),fill=(255,255,0)); shots.append(im)
open('/home/claude/rom/saturn_save/l2_m1_enemy.st','wb').write(e.save())
o=Image.new('RGB',(330*4,480)); [o.paste(s,(330*(i%4),240*(i//4))) for i,s in enumerate(shots)]; o.save('/tmp/l2ob.png')
