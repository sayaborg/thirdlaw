import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_n1.st','rb').read()
shots=[]
for b in ('-','A','X','Y','L','R','START','SELECT','UP','DOWN'):
    e.load(st); e.run(2)
    if b!='-': e.run(6,[b])
    e.run(240); im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,4),b,fill=(255,255,0)); shots.append(im)
o=Image.new('RGB',(330*5,480)); [o.paste(s,(330*(i%5),240*(i//5))) for i,s in enumerate(shots)]; o.save('/tmp/l2b5.png')
