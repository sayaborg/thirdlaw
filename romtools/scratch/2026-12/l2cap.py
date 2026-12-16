import sys,struct,numpy as np; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_main_loaded.st','rb').read()); e.run(1)
M=int(sys.argv[1]); D=M+1; got=[None]
def ram(): return np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes()
def run(n,keys=()):
    for i in range(n):
        e.poke8(0x0605DE10,M); e.poke8(0x0605DB5D,D); e.step(keys)
        if got[0] is None:
            p=(e.peek16(0x0602F95C)<<16)|e.peek16(0x0602F95E)
            if 0x00200000<=p<0x00300000:
                r=ram(); o=p&0xFFFFF
                if r[o+8:o+24]!=b'\0'*16 or r[o+4:o+8]!=b'\0'*4:
                    got[0]=p; open('/tmp/l2p/ram0_m%d.bin'%D,'wb').write(r); open('/home/claude/rom/saturn_save/l2_begin_m%d.st'%D,'wb').write(e.save()); print('M%d captured ptr %X'%(D,p))
run(300)
for k in range(13): run(6,['B']); run(110)
for k in range(4): run(6,['B']); run(150)
for k in range(5): run(4,['DOWN']); run(14)
run(6,['B']); run(300)
for j in range(10):
    if got[0]: break
    run(6,['B']); run(100)
