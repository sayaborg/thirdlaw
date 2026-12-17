"""レイノス2 任務 6 の艇 R31（$060AE7B8）：物が出た f の数え r10＋15（物を回す所が毎拍 1 足すバイト）と、出てからの拍の関係を見る。
試作は数えを出てからの age としている。python3 r31tick.py 状態 f（検証 185 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
seen={}
for n in range(1,113):
    if L(OT+120*n+4) in (0x060AE7B8,0x060AE860): seen[n]=('始めからいた',e.peek8(OT+120*n-36+15))
print('始めの状態の R31',seen)
prev={n:L(OT+120*n+4) for n in range(1,113)}
for f in range(int(sys.argv[2])):
    e.step(['RIGHT'])
    for n in range(1,113):
        h=L(OT+120*n+4)
        if h in (0x060AE7B8,0x060AE860) and prev[n] not in (0x060AE7B8,0x060AE860): print(f,'物',n,'が出た','%08X'%h,'r10＋15＝',e.peek8(OT+120*n-36+15),'物 0 の数え',e.peek8(0x0601880F))
        prev[n]=h
