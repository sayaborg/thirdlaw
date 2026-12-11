import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); shots=[]; st=open('/home/claude/rom/saturn_save/l2_body3.st','rb').read()
for b in ('B','Y','X','L','R','START'):
    e.load(st); e.run(2); e.run(6,[b]); e.run(120)
    im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,60),b,fill=(255,255,0)); shots.append(im)
o=Image.new('RGB',(330*len(shots),240)); [o.paste(s,(330*i,0)) for i,s in enumerate(shots)]; o.save('/tmp/l2b8.png')
