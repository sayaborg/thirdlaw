# レイノス2：ふつうの敵（l2_m5_wave の枠 109）を倒した時と倒さない時の画面を、2 f おきに /tmp/l2body.png へ並べる（検証 457 章。体が 7 f 残るのを目で見る）
import sys; sys.path[:0]=['romtools']
from saturn_emu import Sat
from PIL import Image
import numpy as np
e=Sat(); e.run(2); d=open('/home/claude/rom/saturn_save/l2_m5_wave.st','rb').read()
ims=[]
for kill in (0,1):
    e.load(d); b=0x06018824+120*109
    for f in range(4): e.run(1)
    if kill: e.poke8(b+0x1C,0); e.poke8(b+0x1D,0)
    P=lambda a:e.peek16(a)<<16|e.peek16(a+2); s=lambda v:v-65536 if v&32768 else v
    for g in range(10):
        e.run(1); im=np.array(e.img() if hasattr(e,'img') else e.em.get_screen()); ims.append(im)
        print(kill,g,'%08X'%P(b+4),s(e.peek16(b+0x20))/16-1024,s(e.peek16(b+0x22))/16-1024,im.shape)
h,w=ims[0].shape[:2]
rows=[np.hstack([Image.fromarray(x[:,:,:3]).resize((w//2,h//2)) for x in ims[k*10:k*10+10:2]]) for k in (0,1)]
Image.fromarray(np.vstack(rows)).save('/tmp/l2body.png')
