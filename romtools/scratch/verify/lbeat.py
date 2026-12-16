# レイノス：操縦で撃つ機体の「拍子」を面ごとに。物が出た f に、40 px 以内の親（＋$15 の操縦が 1〜14 の物）を探し、
# 面のフレームの数え $804C の下 8 ビットを親の操縦ごとに数える。$F0CE（操縦の拍子の AND の値）も出す。
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
W=lambda r,a: struct.unpack_from('>H',r,a)[0]; Lg=lambda r,a: struct.unpack_from('>i',r,a)[0]/65536
e=Emu('l')
def blk():
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
for st in sys.argv[2:]:
    e.load(open(S+st,'rb').read()); prev={}; C=collections.defaultdict(collections.Counter); F0CE=None
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step([]); r=blk(); F0CE=r[0xF0CE]; fc=W(r,0x804C)
        cur={sl:(W(r,sl),Lg(r,sl+0xC),Lg(r,sl+8),r[sl+0x15]) for sl in range(0xA950,0xB710,44) if W(r,sl)}
        for sl,(h,x,y,c) in cur.items():
            if sl in prev and prev[sl][0]==h: continue
            par=[(abs(px-x)+abs(py-y),pc,ph) for s2,(ph,px,py,pc) in cur.items() if s2!=sl and s2 in prev and 1<=pc<=14 and abs(px-x)<40 and abs(py-y)<40]
            if par: d,pc,ph=min(par); C[(pc,'%04X'%ph,'%04X'%h)][(fc-1)&0xFF]+=1
        prev=cur
    print(st,'$F0CE=%02X'%F0CE)
    for k,c in sorted(C.items(),key=lambda kv:-sum(kv[1].values()))[:6]:
        print('  操縦',k[0],'親',k[1],'子',k[2],'回',sum(c.values()),'数えの下 8 ビット',sorted(c))
