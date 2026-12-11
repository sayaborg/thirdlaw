import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_n1.st','rb').read(); e.load(st); e.run(2)
print('before: copy walk',e.peek16(0x0606EA06+12),'hp',e.peek16(0x060189A8))
cand=[a for a in range(0x0606E800,0x0606EA60) if e.peek8(a)==1]; print(len(cand),[hex(a) for a in cand])
def go():
    e.run(300)
    for k in range(40):
        e.run(6,['START']); e.run(60); e.run(6,['B']); e.run(60)
        if e.peek16(0x060189A8) in (400,500,600,700,800,900,1000) and e.peek16(0x0606EA06)==1536 and k>3: return k
    return -1
k=go(); print('k',k,'walk',e.peek16(0x0606EA06+12),'hp',e.peek16(0x060189A8),'frames',e.f)
