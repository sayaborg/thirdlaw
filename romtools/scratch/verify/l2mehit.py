# レイノス2：自機が傷を受けた f から、耐久・数え・画面の駒の色の組を f ごとに出す（検証 397 章）。画面は /tmp/zf5.png にだけ書く
import sys,gzip,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
from leynos2_vdp1 import parse
from leynos2_sprites import quads
from PIL import Image
e=Sat(); e.run(2); D='assets/original/romdata/states/leynos2/'
def W16(a,v): e.poke8(a,v>>8&255); e.poke8(a+1,v&255)
e.load(gzip.open(D+'l2_m4_r4b.st.gz').read()); e.run(1)
for f in range(40): W16(0x060189A8,700); e.step([])
ims=[]; hp0=700; k=0; out=[]
for f in range(1500):
    if not k: W16(0x060189A8,700)
    e.step(['RIGHT'] if f%60<30 else [])
    hp=e.peek16(0x060189A8)
    if not k and hp<700: k=1
    if k:
        out.append((hp,e.peek16(0x06018998)>>8)); ims.append(e.img().convert('RGB').crop((80,60,250,170))); k+=1
        qs=quads(parse(e.save())[0]); C=collections.Counter('%04X'%(i[0]['colr']&0xFFC0) for i in qs); out[-1]+=(dict(C.most_common(7)),)
        if k>14: break
print(f); [print(o) for o in out]
o=Image.new('RGB',(7*172,2*112))
for i,c in enumerate(ims): o.paste(c,(i%7*172,i//7*112))
o.save('/tmp/zf5.png')
