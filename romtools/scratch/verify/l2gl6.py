# レイノス2：2 周目（$002FFC19 のビット 7）では難しさ GL $002FFC00 が毎 f 6 になるか、敵が表の 6 段目の値を取るか（検証 332 章）
# 使い方：python3 romtools/scratch/verify/l2gl6.py 状態...   （2 周目の状態は l2loop2.py が作る l2_m2_base_v81.st）
import sys,ctypes as C; sys.path[:0]=['romtools']
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; e=Sat(); e.run(2)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
def low8(a,v): C.memmove(e.L.retro_get_memory_data(2)+((a-0x00200000)^1),bytes([v&255]),1)
for st in sys.argv[1:]:
    e.load(open(SAVE+st,'rb').read()); e.run(1); a=e.peekL8(0x002FFC00); low8(0x002FFC00,3); r=[]
    for f in range(4): e.run(1); r.append(e.peekL8(0x002FFC00))
    print(st,'2 周目の印 %02X'%e.peekL8(0x002FFC19),'GL',a,'3 を書いたあと',r)
    for n in range(4,200):
        h=L(OT+120*n+4); b=OT+120*n-36
        if (h>>16)==0x060A: print('  物',n,'%08X'%h,'r10+0..3',[e.peek8(b+k) for k in range(4)],'+22',e.peek16(b+22),'+24',e.peek16(b+24),'+30',e.peek16(b+30),'r9+12,14',e.peek16(b+92),e.peek16(b+94))
