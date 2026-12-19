# $01FE（面の終わりの数え）：ステージ1 の最後の敵の本体を壊したあと、砲台が戻らなくなるか（検証 284）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def poke(e,a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&0xFF); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&0xFF)
mode=sys.argv[1]  # body：本体を 2 回壊す（1 回目で 2 段目へ、2 回目で尽きる） / gun：砲台を先に壊し、上へ去ったあとに本体を壊す
e=Emu('v'); e.load(open(D+'st_boss_real.bin','rb').read())
G=0x1578; BODY=0x15EC; last=None
for f in range(1,int(sys.argv[2])):
    if mode=='body' and f in (1,30): poke(e,BODY+0x0A,0xFFFF)
    if mode=='gun' and f==1: poke(e,G+0x0A,0xFFFF)
    if mode=='gun' and f in (20,40): poke(e,BODY+0x0A,0xFFFF)
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([]); r=e.ram()[0x7e0000]
    key=(rd(r,G),rd(r,BODY),rd(r,0x1FE)>0,rd(r,0x14D2))
    if key!=last or f%200==0:
        print(f,'gun %04X'%rd(r,G),'y',s16(rd(r,G+0x26)),'+12',rd(r,G+0x12),'hp',s16(rd(r,G+0x0A)),'body %04X'%rd(r,BODY),'1FE',rd(r,0x1FE),'202',rd(r,0x202),'14D2 %04X'%rd(r,0x14D2),'7A',rd(r,0x7A))
    last=key
