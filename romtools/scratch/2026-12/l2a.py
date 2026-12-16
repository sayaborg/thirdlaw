import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np, struct
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_body1_b.st','rb').read()); e.run(5)
raw=np.frombuffer(e.ram(),np.uint8).reshape(-1,2)[:,::-1].reshape(-1).tobytes(); hi=raw[0x100000:]
open('/home/claude/work/l2/hi_m1.bin','wb').write(hi)
d=open('/home/claude/work/l2/disc/DIR04/A.BIN','rb').read()
for off in range(0,len(d)-64,0x400):
    i=hi.find(d[off:off+64])
    if i>=0: print('A.BIN off',hex(off),'->',hex(0x06000000+i),'base',hex(0x06000000+i-off)); break
# 任務のプログラム（DIR01_4 など）のうち、いま主記憶にあるもの
import glob
for f in sorted(glob.glob('/home/claude/work/l2/disc/DIR01/*')):
    x=open(f,'rb').read()
    for off in (0x60,0x400,0x1000):
        i=hi.find(x[off:off+48])
        if i>=0: print(f[-11:],'off',hex(off),'->',hex(0x06000000+i)); break
