import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_setup.st','rb').read()); e.run(2)
for a in range(0x0605DE19,0x0605DE21): e.poke8(a,1)
e.run(6,['LEFT']); e.run(60); shots=[]
for k in range(8):
    for a in range(0x0605DE19,0x0605DE21): e.poke8(a,1)
    im=e.img(); print(k,'idx',e.peek16(0x0606EBC2),im.size); shots.append(im.crop((40,70,640,410)))
    e.run(6,['RIGHT']); e.run(70)
w,h=shots[0].size
o=Image.new('RGB',(w*2,h*4)); [o.paste(s,(w*(i%2),h*(i//2))) for i,s in enumerate(shots)]; o.save('/home/claude/work/l2/leynos2_body_select_0-7.png'); print(o.size)
