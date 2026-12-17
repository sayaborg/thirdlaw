"""レイノス2：物が新しく出た f の数え r10＋15 を並べる（出る時に 0 にされるか）。python3 slottick.py 状態 f（検証 185 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
prev={n:L(OT+120*n+4) for n in range(1,100)}
for f in range(int(sys.argv[2])):
    e.step(['RIGHT'])
    for n in range(1,100):
        h=L(OT+120*n+4)
        if h and not prev[n]: print(f,'物',n,'%08X'%h,'r10＋15',e.peek8(OT+120*n-36+15))
        prev[n]=h
