import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
e=Sat(); e.run(2); e.load(open(sys.argv[1],'rb').read()); e.run(2)
seq=sys.argv[3].split(','); shots=[]
for k in seq:
    if ':' in k: b,n=k.split(':'); n=int(n)
    else: b,n=k,120
    if b!='-': e.run(6,b.split('+'))
    e.run(n); im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,4),k,fill=(255,255,0)); shots.append(im)
cols=5; rows=(len(shots)+cols-1)//cols; o=Image.new('RGB',(330*cols,240*rows))
for i,s in enumerate(shots): o.paste(s,(330*(i%cols),240*(i//cols)))
o.save('/tmp/l2nav.png'); open(sys.argv[2],'wb').write(e.save()); print('ok',e.f)
