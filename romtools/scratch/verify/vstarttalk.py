# ヴァルケン：場面の始めに出る会話を実機で見る（検証 517 章）。前の場面を成功で終わらせて場面 N へ入り、会話の窓の枠（$1B8C）の ＋2A（文の番地）を見る
# 使い方：python3 romtools/scratch/verify/vstarttalk.py N [f の数]
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
N=int(sys.argv[1]); T=int((sys.argv+['900'])[2])
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc13_play.bin','rb').read())
r=lambda a: struct.unpack_from('<H',e.ram()[0x7E0000],a)[0]
W=lambda a,v: [e.data.memory.assign(0x7E0000+a+i,'|u1',(v>>(8*i))&255) for i in(0,1)]
W(0x19D0,N-1); W(0x0202,0); W(0x01FE,2); W(0x14D2,0x8026); st=None; p=None; t=0
for f in range(6000):
    W(0x14D4,256); op=r(0x1B7A)
    e.step(['A'] if f%16<2 else [])
    if st is None:
        if r(0x19D0)==N and r(0x19D4) in(0,1): st=f
        continue
    b=r(0x1B8C); k='%04X'%r(b+0x2A) if op and b else None
    if k!=p: print('場面',N,'f',f-st,'会話',k,'印 $19D4',r(0x19D4)); p=k
    if f-st>T: break
print('場面',N,'終わり',st)
