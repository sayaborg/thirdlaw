import sys, struct, math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_s4_ready.bin','rb').read())
def R(): return e.ram()[0x7e0000]
def rd(r,a): return struct.unpack_from('<H',r,a)[0]
def s16(v): return v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
def P(r): return rd(r,0x1bc)+s16(rd(r,0x14ec)), rd(r,0x1be)+s16(rd(r,0x14f0))
def V(r): return struct.unpack_from('<i',r,0x14ca+0x18)[0]/65536, struct.unpack_from('<i',r,0x14ca+0x1c)[0]/65536
hx,hy,key=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
def place(x,y):
    r=R(); W(0x14ec,x-rd(r,0x1bc)); W(0x14f0,y-rd(r,0x1be)); W(0x14ca+0x18,0);W(0x14ca+0x1a,0);W(0x14ca+0x1c,0);W(0x14ca+0x1e,0); W(0x14d4,256); e.step([])
x,y=P(R()); gx,gy=int(sys.argv[5]),int(sys.argv[6])
while math.hypot(gx-x,gy-y)>=4:
    d=math.hypot(gx-x,gy-y); x+=4*(gx-x)/d; y+=4*(gy-y)/d; place(int(x),int(y))
for f in range(3): place(hx,hy)
for f in range(int(sys.argv[4])):
    r=R(); hb=rd(r,0x14d4); e.step([key] if key!='-' else []); r=R()
    print(f, P(r), '%.3f %.3f'%V(r), rd(r,0x14d4), rd(r,0x14d4)-hb)
