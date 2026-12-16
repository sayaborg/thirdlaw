import sys,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
def mem():
    b=bytearray(e.ram()[0x100000:0x100000+0x40000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
L=lambda m,a: struct.unpack_from('>I',m,a-0x06000000)[0]; S=lambda m,a: struct.unpack_from('>h',m,a-0x06000000)[0]
H=int(sys.argv[3],16); seen={}
for f in range(int(sys.argv[2])):
    e.step([]); m=mem()
    for k in range(0,300):
        b=OT+120*k
        if L(m,b+4)==H or L(m,b)==H:
            seen.setdefault(k,[]).append((f,S(m,b+0x20)/16,S(m,b+0x22)/16,S(m,b+0x10)/16,S(m,b+0x12)/16))
for k,t in list(seen.items())[:3]:
    print(k,[(a,round(x,2),round(y,2),vx,vy) for a,x,y,vx,vy in t[:14]])
