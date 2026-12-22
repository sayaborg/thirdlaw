# ヴァルケン場面 12・13：右へ進んで場面が終わる時の、自機の地図の横と右の限界（検証 330 章）
# 使い方：python3 romtools/scratch/verify/vcityexit.py 状態 [f の数]
import sys; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1]+'.bin','rb').read()); e.run(1); t=None; mx=0
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 6000):
    r=bytes(e.ram()[0x7E0000]); w=lambda a:r[a]|r[a+1]<<8
    if f==0: s0=w(0x19D0)
    x=w(0x14EC)+w(0x19CC); mx=max(mx,x)
    if w(0x1FE) and t is None: t=f; print('f',f,'場面',s0,'待ち',w(0x1FE),'自機の横',x,'右の限界',w(0x19CA),'差',x-w(0x19CA)); break
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['RIGHT']+(['B'] if f%50<25 else [])+(['Y'] if f%6<3 else []))
else: print('終わらない 場面',s0,'いちばん右',mx)
