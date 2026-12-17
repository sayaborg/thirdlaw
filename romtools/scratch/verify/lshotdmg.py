# レイノス：敵の弾（処理 $6ED4）の威力 ＋$13 を、横・縦の速さ（＋$1E・＋$22）と面の $B76A と並べて数える。自機の耐久（$B044）は毎 f 戻す
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l')
def blk():
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
W=lambda r,a: struct.unpack_from('>H',r,a)[0]
L=lambda r,a: struct.unpack_from('>i',r,a)[0]
N=int(sys.argv[1])
for st in sys.argv[2:]:
    e.load(open(S+st,'rb').read()); seen=set(); C=collections.Counter()
    for f in range(N):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(['RIGHT'] if (f//90)%3 else ['B'])
        r=blk()
        for s in range(0xA950,0xB710,44):
            if W(r,s)==0x6ED4 and s!=0xB030:
                key=(s,W(r,s+8),W(r,s+0xC))
                if (s,f-1) not in seen: C[(r[s+0x13],W(r,s+4),round(L(r,s+0x1E)/65536,2),round(L(r,s+0x22)/65536,2))]+=1
                seen.add((s,f))
    print(st,'B76A=',W(r,0xB76A),'面',W(r,0x805A),sorted(C.items()))
