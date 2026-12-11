import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); e.load(open(sys.argv[1],'rb').read()); e.run(2)
N=int(sys.argv[3]); shots=[]
for i in range(N):
    k=['B'] if i%8<6 else []
    ph=(i//2400)%4
    k.append('RIGHT' if ph in (0,1) else 'LEFT')
    if i%240<30: k.append('A')
    e.step(k)
    if i%4==0: e.poke8(0x0601FCB9,24)
    if i%4==0 and e.peek16(0x060189A8)<700 and e.peek16(0x060189A8)>0: e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    if i%(N//10)==N//10-1:
        im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,60),'%d x=%d hp=%d'%(i,e.peek16(0x06018960+0x9E),e.peek16(0x060189A8)),fill=(255,255,0)); shots.append(im)
o=Image.new('RGB',(330*5,480)); [o.paste(s,(330*(i%5),240*(i//5))) for i,s in enumerate(shots)]; o.save('/tmp/l2bot.png'); open(sys.argv[2],'wb').write(e.save()); print('done',e.f)
