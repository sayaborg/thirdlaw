import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_main_loaded.st','rb').read(); c=0x0606E9FA
for N in [int(x) for x in sys.argv[1].split(',')]:
    e.load(st); e.run(1); e.poke8(0x0605404E,0xED); e.poke8(0x0605404F,N); e.run(400)
    for k in range(52): e.run(6,['B']); e.run(100)
    open('/home/claude/rom/saturn_save/l2_body%d_b.st'%N,'wb').write(e.save())
    im=e.img(); im.save('/tmp/l2_body%d.png'%N)
    print('body%d g%d walk%d jump%d hp%d size%s'%(N,e.peek16(c+2),e.peek16(c+12),e.peek16(c+32),e.peek16(0x060189A8),im.size),flush=True)
