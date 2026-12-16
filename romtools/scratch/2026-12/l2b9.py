import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); shots=[]; st=open('/home/claude/rom/saturn_save/l2_main_loaded.st','rb').read()
for N in (1,3):
    e.load(st); e.run(1); e.poke8(0x0605404E,0xED); e.poke8(0x0605404F,N)
    e.run(400)
    for k in range(60):
        e.run(6,['B']); e.run(100)
        if e.peek16(0x060189A8)>0 and k%6==5:
            im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,60),'body%d k%d f%d'%(N,k,e.f),fill=(255,255,0)); shots.append(im)
        if len(shots)%4==0 and len(shots)>0 and shots and k>40: break
    open('/home/claude/rom/saturn_save/l2_body%d_b.st'%N,'wb').write(e.save())
shots=shots[:10]
o=Image.new('RGB',(330*5,480)); [o.paste(s,(330*(i%5),240*(i//5))) for i,s in enumerate(shots)]; o.save('/tmp/l2b9.png'); print(len(shots))
