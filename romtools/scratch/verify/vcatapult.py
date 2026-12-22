# ヴァルケン：射出機（種類 0x24、$82:AD22／$82:AD34）の拍子を実機で測る（検証 380 章）。
# 射出機の無い状態では、空いた枠に原作のひな形（$83:9B42）どおりの物を画面の中へ置く。出てから最初の弾までと、弾の間の f を出す。
# 使い方：python3 romtools/scratch/verify/vcatapult.py 状態 [f 数]
import sys; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1]+'.bin','rb').read()); N=int(sys.argv[2]) if len(sys.argv)>2 else 900
R=lambda:e.ram()[0x7E0000] if isinstance(e.ram(),dict) else e.ram()
def W(m,a): return int(m[a])|int(m[a+1])<<8
def put(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',v>>8&255)
S=range(0x610,0x1A00,0x3A); e.step([]); m=R(); hp=W(m,0x14D4)
have=[s for s in S if W(m,s) in(0xAD22,0xAD34) and W(m,s+2)&0xFF==0x82]; placed=None
if not have:
    s=next(s for s in S if W(m,s)==0); T=[0xAD22,0x8283,0,0,0x8026,0x2000,1,0,0,0xAD4D] ; rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()[0x19B42:0x19B54]
    for i in range(0,0x3A,2): put(s+i,0)
    for i in range(0,18,2): put(s+i,rom[i]|rom[i+1]<<8)
    put(s+0x22,200); put(s+0x26,60); put(s+0x28,0xFFFF); placed=s; print('置いた枠 %X'%s)
t={}; log={}
for f in range(1,N):
    m=R(); b={s:W(m,s) for s in S}; put(0x14D4,hp); e.step([]); m=R()
    for s in S:
        if W(m,s) in(0xAD22,0xAD34) and b[s] not in(0xAD22,0xAD34): t[s]=f; log.setdefault(s,[])
        if b[s]==0xAD34 and W(m,s)==0xAD22: log.setdefault(s,[]).append(f)
for s in log: print('%X'%s,'出た f',1 if s==placed else t.get(s),'撃った f',log[s],'間',[b-a for a,b in zip(log[s],log[s][1:])])
