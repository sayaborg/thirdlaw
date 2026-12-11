import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
from PIL import Image
D='/home/claude/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(D+'st_sc16_play.bin','rb').read()); ims=[]
for f in range(330):
    e.step([])
    if f>=216 and f%12==0: ims.append(e.img().convert('RGB'))
ims=ims[:10]; w,h=ims[0].size; S=Image.new('RGB',(w*5,h*2))
for i,im in enumerate(ims): S.paste(im,((i%5)*w,(i//5)*h))
S.save('/tmp/s16fall.png'); print(S.size)
