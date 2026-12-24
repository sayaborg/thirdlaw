"""検証 575：任務 2 で、艇に吊られた機体（$060A1EB0）と、艇を倒して離れたあとの姿を画面で見る。艇は自機の左上の見える所へ寄せる（位置と耐久だけを書く）。写しは /tmp/hq3.png（原作の絵なので外へ出さない）。 python3 l2hangpix.py"""
import sys; sys.path[:0]=['romtools','tools']
from saturn_emu import Sat
from PIL import Image
e=Sat();e.run(2);L=lambda a:e.peek16(a)<<16|e.peek16(a+2);A=[0x06018824+120*n for n in range(330)]
def W16(a,v): e.poke8(a,v>>8&255);e.poke8(a+1,v&255)
e.load(open('/home/claude/rom/saturn_save/l2_m2_base.st','rb').read());e.run(1);tr=None;I=[];old=None
for f in range(2600):
    W16(0x060189A8,700);e.step([])
    if tr is None:
        for n in range(81,113):
            if L(A[n]+4)==0x060A1EB0: tr=n;f0=f;print('始め',f,n)
    if tr is not None:
        t=A[tr]
        if L(t+4)==0x060A1EB0 and f-f0<60: W16(A[tr-1]+0x20,(1024-110)*16);W16(A[tr-1]+0x22,(1024-85)*16);W16(A[tr-1]+0x1C,9000);W16(t+0x1C,9000)
        if f-f0==60: W16(A[tr-1]+0x1C,0)
        s=('%X'%L(t+4),e.peek16(t+0x1c))
        if s!=old: print(f-f0,s,e.peek16(t+0x20)/16-1024,e.peek16(t+0x22)/16-1024);old=s
        if f-f0 in(3,20,40,58,64,72,84,100,130,200): I.append(e.img().convert('RGB').copy())
        if len(I)==10: break
c=Image.new('RGB',(5*352,480))
for i,m in enumerate(I): c.paste(m.resize((350,238)),(i%5*352,i//5*240))
c.save('/tmp/hq3.png')
