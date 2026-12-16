exec(open('/tmp/v4/push.py').read().split("hx,hy,key")[0])
import math
from PIL import Image
x,y=P(R()); print('start',x,y, 'cam',rd(R(),0x1bc),rd(R(),0x1be))
gx,gy=int(sys.argv[1]),int(sys.argv[2]); ims=[]; f=0
while math.hypot(gx-x,gy-y)>=2:
    d=math.hypot(gx-x,gy-y); x+=2*(gx-x)/d; y+=2*(gy-y)/d
    r=R(); W(0x14ec,int(x)-rd(r,0x1bc)); W(0x14f0,int(y)-rd(r,0x1be)); W(0x14ca+0x18,0);W(0x14ca+0x1a,0);W(0x14ca+0x1c,0);W(0x14ca+0x1e,0); W(0x14d4,256); e.step([]); f+=1
    if f%6==0: ims.append(e.img())
for k in range(40):
    r=R(); W(0x14d4,256); e.step([]); 
    if k%4==0: ims.append(e.img())
ims=ims[-40:]; W_,H_=ims[0].size; sh=Image.new('RGB',(W_*8,H_*5))
for i,im in enumerate(ims): sh.paste(im,((i%8)*W_,(i//8)*H_))
sh.save('/tmp/v4/br_sheet.png'); print('cam',rd(R(),0x1bc),rd(R(),0x1be))
