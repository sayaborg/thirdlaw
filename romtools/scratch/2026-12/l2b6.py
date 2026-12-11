import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_main_loaded.st','rb').read()
shots=[]
for N in [int(x) for x in sys.argv[1].split(',')]:
    e.load(st); e.run(1); e.poke8(0x0605404E,0xED); e.poke8(0x0605404F,N)
    for a in range(0x0605DE19,0x0605DE21): e.poke8(a,1)
    e.run(400)
    for k in range(34): e.run(6,['START']); e.run(60); e.run(6,['B']); e.run(60)
    e.run(200); c=0x0606E9FA
    info='body%d g%d walk%d jump%d hp%d'%(N,e.peek16(c+2),e.peek16(c+12),e.peek16(c+32),e.peek16(0x060189A8)); print(info,flush=True)
    open('/home/claude/rom/saturn_save/l2_body%d.st'%N,'wb').write(e.save())
    im=e.img(); ImageDraw.Draw(im).text((8,120),info,fill=(255,255,0)); shots.append(im)
    e.run(40,['RIGHT']); shots.append(e.img())
o=Image.new('RGB',(660*len(shots),480)); [o.paste(s.resize((660,480)),(660*i,0)) for i,s in enumerate(shots)]; o.save('/tmp/l2b6_%s.png'%sys.argv[1].replace(',','_'))
