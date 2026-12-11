import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); shots=[]
for N in [int(x) for x in sys.argv[1].split(',')]:
    e.load(open('/home/claude/rom/saturn_save/l2_body%d.st'%N,'rb').read()); e.run(2)
    e.run(6,['START']); e.run(90); a=e.img()
    paused = a.getpixel((100,200))  # 目安
    e.run(50,['RIGHT']); b=e.img(); e.run(4,['A']); e.run(30); c=e.img()
    for im in (a,b,c):
        im=im.resize((330,240)); ImageDraw.Draw(im).text((4,60),'body%d'%N,fill=(255,255,0)); shots.append(im)
o=Image.new('RGB',(330*len(shots),240)); [o.paste(s,(330*i,0)) for i,s in enumerate(shots)]; o.save('/tmp/l2b7.png')
