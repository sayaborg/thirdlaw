# ヴァルケン：クリアが決まったあと耐久 0 で次の場面へ行くと、次の場面の始めで倒れ、コンティニューはどの場面からか（検証 413.1 の【推定】→ 414 章）
# 使い方：python3 romtools/scratch/verify/vclear0cont.py [状態 st_sc13_play]
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
st=sys.argv[1] if len(sys.argv)>1 else 'st_sc13_play'; e=Emu('v'); e.load(open('assets/original/romdata/states/'+st+'.bin','rb').read()); e.run(5)
r=lambda a:struct.unpack_from('<H',e.ram()[0x7E0000],a)[0]; W=lambda a,v:e.data.memory.assign(0x7E0000+a,'<u2',v)
W(0x1FE,256); W(0x14D2,0x8026); W(0x14D4,0); print('始め 場面',r(0x19D0)); dead=None; pv=None
for f in range(5000):
    e.step(['START'] if dead and f-dead>450 and f%60<4 else []); s=r(0x19D0)
    if s!=pv: print('f',f,'場面',s,'耐久',r(0x14D4)); pv=s
    if dead is None and r(0x202): dead=f; print('f',f,'倒れた 場面',s)
    if dead and f-dead>300 and r(0x14D4)==256 and 0<r(0x19C2)<20 and r(0x14CA): print('f',f,'戻った 場面',s,'耐久',r(0x14D4)); break
