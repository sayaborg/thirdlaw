# レイノス2：何も押さずに N f、自機の状態と耐久の移り変わり。使い方：python3 l2state3.py N 状態…
import sys,collections,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2)
for st in sys.argv[2:]:
    e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1); C=collections.Counter(); seq=[]; last=None
    for f in range(int(sys.argv[1])):
        e.step([]); s=e.peek8(0x06018968+14); hp=e.peek16(0x060189A8); C[s]+=1
        if s!=last: seq.append((f,s,hp)); last=s
    print(st,dict(sorted(C.items())),seq[:30])
