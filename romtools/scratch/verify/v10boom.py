"""検証 576：場面 10 の走る物が止まってからの画面を、決まった f で写す。写しは /tmp/s10.png（原作の絵なので外へ出さない）。 python3 v10boom.py"""
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
from PIL import Image
e=Emu('v');e.load(open('assets/original/romdata/states/st_sc10_k5C.bin','rb').read())
h=lambda m,a:struct.unpack_from('<h',m,a)[0]
def W(a,v): [e.data.memory.assign(0x7E0000+a+i,'|u1',v>>8*i&255) for i in(0,1)]
S=None;t0=None;I=[]
for f in range(2600):
    W(0x14D4,256);e.step(['RIGHT','B'] if f%60<24 else ['RIGHT']);m=bytes(e.ram()[0x7E0000])
    R={a:h(m,a)&0xffff for a in range(0x600,0x1A00,2) if h(m,a+2)&0xffff in(0x8283,0x8483) and h(m,a)}
    if S is None: S=next((a for a,q in R.items() if q in(0xCC50,0xCC60,0xCC6B)),None)
    if S is None: continue
    q=h(m,S)&0xffff
    if q==0xCD65 and t0 is None: t0=f;print('燃え始め',f,'物は画面の',h(m,S+0x22),h(m,S+0x26))
    if t0 is not None and f-t0 in(4,20,36,52,68,84,100,120,140,170): I.append(Image.fromarray(e.em.get_screen()[:,:,:3].copy()))
    if len(I)==10: break
c=Image.new('RGB',(1600,290))
for i,m in enumerate(I): c.paste(m.resize((160,140)),(i*160,0))
c.save('/tmp/s10.png')
