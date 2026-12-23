# レイノス2：撃たれた時の数え（r11＋4＝物の ＋0C）に 5・9・17 を書き、色の組（物の ＋26）が 0x2000 になる f を数える（検証 397 章）。画面は /tmp/zf3.png にだけ書く
import sys,gzip; sys.path[:0]=['romtools']
from saturn_emu import Sat
from PIL import Image
e=Sat(); e.run(2); D='assets/original/romdata/states/leynos2/'
def W16(a,v): e.poke8(a,v>>8&255); e.poke8(a+1,v&255)
L=lambda a:e.peek16(a)<<16|e.peek16(a+2)
ims=[]
for n0 in(5,9,17):
    e.load(gzip.open(D+'l2_m4_r4b.st.gz').read()); e.run(1); out=[]
    for f in range(60):
        W16(0x060189A8,700); o=next((0x06018824+120*i for i in range(81,113) if 0<=L(0x06018824+120*i+4)-0x060A05D0<0x400),None)
        if o: W16(o+0x20,0x4000+70*16); W16(o+0x22,0x4000-30*16)
        if f==20: e.poke8(o+0xC,n0)
        if f>=20: 
            if n0==17 and f<28: ims.append(e.img().convert('RGB').crop((100,60,320,170)))
        e.step([]); out.append(('%04X'%e.peek16(o+0x26),e.peek16(o+0xC)>>8))
    print(n0,out[18:40])
o=Image.new('RGB',(4*224,2*114))
for i,c in enumerate(ims[:8]): o.paste(c,(i%4*224,i//4*114))
o.save('/tmp/zf3.png')
