# 散弾の粒と機関砲の弾の物体（120 バイト）を並べて、威力の欄を探す
# 使い方：python3 romtools/leynos2_sg_obj.py 任務1の状態（例 m1.st）
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
e=Sat(); e.run(2); st=open(sys.argv[1],'rb').read()
def obj(s): b=0x06018824+s*120; return [e.peek16(b+2*i) for i in range(60)]
def proc(s): o=obj(s); return o[2]<<16|o[3]
def fire(btn, warm):
    e.load(st); e.run(10)
    if warm: e.run(6,[btn]); e.run(34)
    pre={s for s in range(128) if proc(s)==0x06021AF0}
    e.step([btn]); e.step([btn])
    new=[s for s in range(128) if proc(s)==0x06021AF0 and s not in pre]
    return new
for name,btn,warm in (('SG','Y',True),('MG','B',False)):
    new=fire(btn,warm); print(name,'objects',len(new))
    for s in new[:3]: print(' ', s, ' '.join('%04X'%v for v in obj(s)))
