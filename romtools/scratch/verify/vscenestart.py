# ヴァルケン：場面 N の始めと終わりで、自機が自動で動く段を測る（検証 335 章）。場面の番号 $19D0 を N−1 にし、終わりの印（$80:9C63 と同じ $01FE・$14D2）を書いて、原作の場面替えで N へ入る。
# 使い方：python3 romtools/scratch/verify/vscenestart.py N [f の数] [キー]   キーを省くと会話を B で送るだけ
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
N=int(sys.argv[1]); F=int(sys.argv[2]) if len(sys.argv)>2 else 900; K=[k for k in (sys.argv[3] if len(sys.argv)>3 else '-').split('+') if k!='-']
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc13_play.bin','rb').read())
r=lambda a: struct.unpack_from('<h',e.ram()[0x7E0000],a)[0]
W=lambda a,v: [e.data.memory.assign(0x7E0000+a+i,'|u1',(v>>(8*i))&255) for i in(0,1)]
W(0x19D0,N-1); W(0x0202,0); W(0x01FE,2); W(0x14D2,0x8026)
pv=None; st=None; n=0
for f in range(F+1500):
    W(0x14D4,256); e.step((['B'] if f%24<2 else []) if not K or st is None or f-st<30 else K); 
    if st is None:
        if r(0x19D0)==N and f>60 and r(0x14CA): st=f; print('場面',N,'始まり',f)
        else: continue
    g=f-st
    if g>F: break
    h=r(0x14CA)&0xFFFF; v=(round(r(0x14E4)+(r(0x14E2)&0xFFFF)/65536,2),round(r(0x14E8)+(r(0x14E6)&0xFFFF)/65536,2))
    if h!=pv or (h not in(0x8882,0x88B8,0x8907,0x88E5,0x895B,0x8930) and g%40==0): print('  ',g,'処理 %04X'%h,'世界',r(0x14EC)+r(0x19CC),r(0x14F0)+r(0x19CE),'画面',r(0x14EC),r(0x14F0),'速さ',v,'場面',r(0x19D0)); n+=1
    pv=h
    if n>90: break
