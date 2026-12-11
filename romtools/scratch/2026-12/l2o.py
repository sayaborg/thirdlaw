import sys,struct,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2)
e.load(open('/home/claude/rom/saturn_save/%s'%sys.argv[1],'rb').read()); e.run(1)
r=np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes(); H=0x100000
for i in range(257):
    o=r[H+0x18824+i*120:H+0x18824+(i+1)*120]
    if o[:4]!=b'\0\0\0\0':
        print(i,' '.join('%04X'%struct.unpack('>H',o[k:k+2])[0] for k in range(0,120,2)))
