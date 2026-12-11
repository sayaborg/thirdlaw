import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_n1.st','rb').read()
def go():
    e.run(300)
    for k in range(40):
        e.run(6,['START']); e.run(60); e.run(6,['B']); e.run(60)
    e.run(200)
shots=[]
for addr,val in ((0,0),(0x0606EA52,3),(0x0606EA5A,3),(0x0606E981,3),(0x0606E99E,3)):
    e.load(st); e.run(2)
    if addr: e.poke8(addr,val)
    go(); im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,60),'%X=%d walk%d hp%d'%(addr,val,e.peek16(0x0606E9FA+12),e.peek16(0x060189A8)),fill=(255,255,0)); shots.append(im)
    print(hex(addr),'walk',e.peek16(0x0606E9FA+12),'hp',e.peek16(0x060189A8),'b52',e.peek8(0x0606EA52),'b5a',e.peek8(0x0606EA5A),flush=True)
o=Image.new('RGB',(330*5,240)); [o.paste(s,(330*i,0)) for i,s in enumerate(shots)]; o.save('/tmp/l2body.png')
