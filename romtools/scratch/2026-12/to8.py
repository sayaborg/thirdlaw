import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools'); sys.path.insert(0,'.')
from emu import *
e=Emu('v'); e.load(open(sys.argv[1],'rb').read())
def w(r,a): return int(r[a])|int(r[a+1])<<8
last=None
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7e14d4,'|u1',255)
    k=['A'] if f%20<2 else []
    if f%60<40: k=k+['RIGHT']
    e.step(k); r=e.ram()[0x7e0000]; sc=w(r,0x19D0)
    if sc!=last: print(f,'scene',sc,'clk',w(r,0x19C2),'cam',w(r,0x19CC),w(r,0x19CE)); last=sc; open('/tmp/st_v_sc%d.bin'%sc,'wb').write(e.save())
    if sc==8 and f%300==0: open('/tmp/st_v_sc8_%d.bin'%f,'wb').write(e.save())
