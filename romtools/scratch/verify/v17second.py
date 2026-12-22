# ヴァルケン場面 17：動く部品 A（$82:DD1D）の 2 段目が、下の部品が壊れてから最初に前へ出るまでの f を実機で測る（検証 381 章）。
# 使い方：python3 romtools/scratch/verify/v17second.py 状態 [A を壊してから、下の部品が壊れた印 $0084 を立てるまでの f]
import sys; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1]+'.bin','rb').read()); GAP=int(sys.argv[2]) if len(sys.argv)>2 else 200
W=lambda m,a:int(m[a])|int(m[a+1])<<8
def put(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0001+a,'|u1',v>>8&255)
S=range(0x610,0x1A00,0x3A); e.step([]); m=e.ram()[0x7E0000]; hp=W(m,0x14D4)
f=lambda m,h:[a for a in S if W(m,a)==h and W(m,a+2)&0xFF==0x83]
A=f(m,0xDD1D); print('A',[hex(a) for a in A],'印 $84',W(m,0x84))
if A:
    a=A[0]; put(a+0xA,0xFFFF); old=None; t84=None
    for i in range(2200):
        put(0x14D4,hp)
        if i>=GAP and not W(m,0x84):
            put(0x84,1)   # 原作が「下の部品が壊れた」を数える所（$82:DEF7 などの INC $0084）。A はこれだけを見る
        e.step([]); m=e.ram()[0x7E0000]
        if W(m,0x84) and t84 is None: t84=i; print(i,'下の部品が壊れた印')
        k=W(m,a+0x2C)
        if k!=old: print(i,'状態',k,'数え',W(m,a+0x2E)); old=k
