import sys,struct,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
st=sys.argv[1]; tag=sys.argv[2]; N=int(sys.argv[3]); mode=sys.argv[4] if len(sys.argv)>4 else 'r'
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
def L(a): return (e.peek16(a)<<16)|e.peek16(a+2)
ims=[]; last=None; f=open('/tmp/l2s/play_%s.log'%tag,'w'); jump=0; lastx=0; stuck=0
for t in range(N):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    if t%4==0:
        for i in range(81,113):
            a=0x06018824+i*120
            if e.peek16(a)==0x060A and 0<e.peek16(a+0x1C)<31000: e.poke8(a+0x1C,0); e.poke8(a+0x1D,0)
    keys=['RIGHT'] if mode!='s' else []
    if t%8<4: keys.append('B')
    if jump>0:
        jump-=1
        if jump>62 or (jump<56 and jump%20>3): keys.append('A')
    if mode=='u' and t%90<60: keys.append('A')
    e.step(keys)
    if t%30==0:
        x=L(0x060189FC)//16; y=L(0x06018A00)//16
        if abs(x-lastx)<8: stuck+=1
        else: stuck=0
        lastx=x
        if stuck>=3 and jump==0 and mode=='r': jump=90
        cur=(tuple(L(0x060202E0+k*4)//16-1024 for k in range(4)),e.peek8(0x06018A58),e.peek16(0x06060656),e.peek16(0x0606065A))
        if cur!=last or t%600==0: f.write('%d x%d y%d lim%s talk%02X state %d/%d\n'%(t,x,y,cur[0],cur[1],cur[2],cur[3])); f.flush(); last=cur
    if t%240==120:
        im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,226),'t%d x%d'%(t,L(0x060189FC)//16),fill=(255,255,0)); ims.append(im)
    if t%3000==2999: open('/home/claude/rom/saturn_save/l2_play_%s_%d.st'%(tag,t+1),'wb').write(e.save())
c=8; ims=ims[-96:]; o=Image.new('RGB',(330*c,240*((len(ims)+c-1)//c))); [o.paste(s,(330*(i%c),240*(i//c))) for i,s in enumerate(ims)]; o.save('/tmp/l2s/play_%s.png'%tag)
