import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); e.load(open(sys.argv[1],'rb').read()); e.run(2)
def p32(a): return e.peek16(a)<<16|e.peek16(a+2)
seq=sys.argv[3].split(','); shots=[]
for k in seq:
    b,n=(k.split(':')+['90'])[:2]; n=int(n)
    if b!='-': e.run(6,b.split('+'))
    e.run(n); im=e.img().resize((440,320)); ImageDraw.Draw(im).text((4,4),'%s  m%d s%d'%(k,p32(0x06060654),p32(0x06060658)),fill=(255,255,0)); shots.append(im)
cols=4; rows=(len(shots)+cols-1)//cols; o=Image.new('RGB',(440*cols,320*rows))
for i,s in enumerate(shots): o.paste(s,(440*(i%cols),320*(i//cols)))
o.save('/tmp/l2s.png'); open(sys.argv[2],'wb').write(e.save())
