# ヴァルケン場面 11：残りの砲の数 $0212 を 0 にした f に会話 9C0C が出るかを実機で見る。引数 x を付けると 60 f 目に 0 を書く（検証 451 章）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc11_play.bin','rb').read()); p=None
W=lambda m,a: struct.unpack_from('<h',m,a)[0]
for f in range(2600):
    m=bytes(e.ram()[0x7E0000]); t=W(m,0x1B7A)
    e.data.memory.assign(0x7E14D4,'<u2',400)
    if f==60: e.data.memory.assign(0x7E0212,'<u2',0) if len(sys.argv)>1 else None
    if f>=60:
        for a in range(0x1578,0x17F7,0x3A):
            if (W(m,a)&0xffff) in (0xF71B,) and W(m,a+10)>0: e.data.memory.assign(0x7E0000+a+10,'<u2',0xffff)
    e.step(['A'] if t and f%16<3 else []); m=bytes(e.ram()[0x7E0000])
    k=(W(m,0x212),W(m,0x1B7A)!=0,'%04X'%(W(m,0x6E8)&0xffff),W(m,0x19C2)//400,W(m,0x216),W(m,0x218),W(m,0x1FE),W(m,0x19D0))
    if k!=p: print(f,'門',k[0],'会話',k[1],k[2],'時計',W(m,0x19C2),'傷',W(m,0x20A),'216',k[4],'218',k[5],'次',k[6],k[7])
    p=k
