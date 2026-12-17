# レイノス2 R16（動き $060A1D58、任務 5・6）：横の速さ r11＋8（物体 ＋16、1/16 px/f）と向きのビット r11＋6（物体 ＋14 のビット 0）を毎 f 記録し、速さが 10 px/f から下がる所を出す
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); s16=lambda v:v-65536 if v>=32768 else v
e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
H={}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    for n in range(1,113):
        a=OT+120*n
        if L(a+4)!=0x060A1D58: continue
        H.setdefault(n,[]).append((f,s16(e.peek16(a+16)),e.peek8(a+14)&1))
for n,h in H.items():
    out=[]; 
    for i in range(1,len(h)):
        if h[i][1]!=h[i-1][1] or h[i][2]!=h[i-1][2]: out.append(h[i])
    # compress: print runs where vx changes
    print(n,len(h),out[:80])
