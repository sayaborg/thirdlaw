"""場面 16：種類を置き、その画面の横を毎フレーム固定して、弾・傷を書く。python3 s16_hold.py 72 200 150 130 F905,F8BA
（解析 83。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
from valken_put import put
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc16_play.bin','rb').read())
R=lambda: e.ram()[0x7e0000]
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
K=int(sys.argv[1],16); OX=int(sys.argv[2]); OY=int(sys.argv[3]); N=int(sys.argv[4]); WATCH=[int(x,16) for x in sys.argv[5].split(',')]
sl=put(e,K,OX,OY); prev={}
for f in range(N):
    W(0x14D4,256); W(sl+0x22,OX)
    e.step([])
    r=R(); hp=rd(r,0x14D4)
    cur={b:(rd(r,b),s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),rd(r,b+0xA)) for b in range(0x600,0x1A00,2) if rd(r,b) in WATCH and rd(r,b+2) in (0x8283,0x8483)}
    for b,v in cur.items():
        if b not in prev or prev[b][0]!=v[0]: print(f,'でた',hex(b),'%04X'%v[0],v[1:],'vx',s16(rd(r,b+0x1A)),hex(rd(r,b+0x18)))
    for b,v in prev.items():
        if b not in cur: print(f,'きえた',hex(b),'%04X'%v[0],v[1:])
    if hp<256: print(f,'傷',256-hp, sorted((abs(v[1]-s16(rd(r,0x14EC)))+abs(v[2]-s16(rd(r,0x14F0))),'%04X'%v[0]) for v in cur.values())[:2])
    prev=cur
print('slot',hex(sl),'%04X'%rd(R(),sl))
