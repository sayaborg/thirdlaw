# ヴァルケン場面 11：対空砲を何門か壊した時に、母艦が落ちる（$0202 が立つ）までの時間を測る（検証 330 章）
# 使い方：python3 romtools/scratch/verify/v11fail.py 壊す数 壊す f [状態]
import sys; sys.path[:0]=['romtools']
from emu import Emu
n,at=int(sys.argv[1]),int(sys.argv[2]); st=sys.argv[3] if len(sys.argv)>3 else 'st_sc11_play'
e=Emu('v'); e.load(open('assets/original/romdata/states/'+st+'.bin','rb').read()); e.run(1)
def R():
    r=bytes(e.ram()[0x7E0000]); return lambda a:r[a]|r[a+1]<<8
def put(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',v>>8)
w=R(); print('場面',w(0x19D0),'時計',w(0x19C2),'傷',w(0x20A),'砲',w(0x212)); last=None
for f in range(20000):
    put(0x14D4,256); e.step([]); w=R()
    if f==at:
        g=[a for a in range(0x600,0x1A00,2) if w(a)==0xF71B and w(a+0xA)==2000][:n]; [put(a+0xA,0xFFFF) for a in g]; print('壊した',[hex(a) for a in g])
    k=(w(0x212),w(0x38) if 0 else 0,w(0x202)!=0)
    if k!=last: print(f,'時計',w(0x19C2),'傷',w(0x20A),'砲',w(0x212),'$0202 %X'%w(0x202)); last=k
    if w(0x202) or w(0x19D0)!=11: print('終わり f',f,'場面',w(0x19D0),'時計',w(0x19C2),'傷',w(0x20A)); break
