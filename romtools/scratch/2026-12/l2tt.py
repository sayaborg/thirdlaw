import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_main_loaded.st','rb').read(); rows=[]
for M in range(7):
    e.load(st); e.run(1); e.poke8(0x0605DE10,M); e.run(300); a=None; b=None
    for k in range(14):
        e.poke8(0x0605DE10,M); e.run(6,['B']); e.run(110)
        if k==2: a=e.img().resize((495,360))
        if k==12: b=e.img().resize((495,360)).crop((0,90,495,220))
    rows.append((a,b))
o=Image.new('RGB',(990,7*130)); 
for i,(a,b) in enumerate(rows): o.paste(a.crop((0,90,495,220)),(0,130*i)); o.paste(b,(495,130*i))
o.save('/tmp/l2tt.png')
