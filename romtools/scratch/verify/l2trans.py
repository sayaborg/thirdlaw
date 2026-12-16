import sys,collections,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
OT=0x06018824; seq=collections.defaultdict(list); fam=set()
def mem():
    b=bytearray(e.ram()[0x100000:0x100000+0x40000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
L=lambda m,a: struct.unpack_from('>I',m,a-0x06000000)[0]
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([]); m=mem()
    for k in range(9,108):
        h=L(m,OT+120*k)
        if 0x060A1F00<=h<=0x060A2700:
            s=seq[k]
            if s and s[-1][0]==h: s[-1][2]+=1
            else: s.append([h,f,1])
for k,s in seq.items(): print(k,[('%04X'%(h&0xFFFF),n) for h,f,n in s][:40])
