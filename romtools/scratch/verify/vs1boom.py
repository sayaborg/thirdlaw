"""検証 576：ステージ1 の最後の敵の 2 段目が尽きてからの画面を、決まった f で写す。写しは /tmp/s1hw.png（原作の絵なので外へ出さない）。 python3 vs1boom.py"""
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
from PIL import Image
e=Emu('v');e.load(open('assets/original/romdata/states/st_boss_real.bin','rb').read())
def W(a,v): [e.data.memory.assign(0x7E0000+a+i,'|u1',v>>8*i&255) for i in(0,1)]
F=[4,14,24,36,50,64,78,92,110,130];I=[]
for f in range(200): W(0x14D4,232); e.step([])
for f in range(300):
    if f in(5,150): W(0x15ec+0xA,-1)
    if f<150: W(0x14D4,232)
    e.step([])
    if f-151 in F: I.append(Image.fromarray(e.em.get_screen()[:,:,:3].copy()))
c=Image.new('RGB',(1600,320))
for i,m in enumerate(I): c.paste(m.resize((160,140)),(i*160,0))
c.save('/tmp/s1hw.png')
