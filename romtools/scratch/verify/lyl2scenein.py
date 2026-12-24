"""検証 582：レイノス・レイノス2 で、面の始めに黒から明るくなる画面が、遊びの画面かを見る。明るさと時計を 1 f ごとに出し、明るくなる途中の絵を残す。 python3 lyl2scenein.py l st_stage3 | l2 l2_begin_m1"""
import sys; sys.path[:0]=['romtools','tools']
import numpy as np
from PIL import Image
g,st=sys.argv[1:3]; N=int(sys.argv[3]) if len(sys.argv)>3 else 900; L=[]; P=[]
if g=='l':
    from emu import Emu
    from leynos_stages import mem,w16
    e=Emu('l'); e.load(open('assets/original/romdata/states/leynos/%s.bin'%st,'rb').read())
    img=lambda:np.asarray(e.em.get_screen())[:,:,:3].copy(); clk=lambda:(w16(mem(e),0xF096),w16(mem(e),0x804C)); key=lambda f:['START'] if f%60<3 else ['C'] if f%60 in(30,31,32) else []
else:
    from saturn_emu import Sat
    e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st'%st,'rb').read()); e.run(1)
    img=lambda:np.asarray(e.img().convert('RGB')).copy(); clk=lambda:(e.peek16(0x0602F9D0),); key=lambda f:[]
for f in range(N): q=img(); L.append((round(float(q.mean()),1),)+clk()); P.append(q[::2,::2]); e.step(key(f))
r=[f for f in range(1,N) if L[f][0]>L[f-1][0]+.3 and min(a[0] for a in L[max(0,f-3):f])<2]; out=[]
for f in r:
    if not out or f>out[-1]+60: out.append(f)
im=[]
for f in out[:8]: print(st,'明るくなり始め f',f,'時計',L[f][1:],'→',L[min(N-1,f+40)][1:],'明るさ',[a[0] for a in L[f:f+44:2]]); im.append(P[min(N-1,f+30)])
if im: Image.fromarray(np.concatenate(im,1)).save('/tmp/sin_%s.png'%st)
