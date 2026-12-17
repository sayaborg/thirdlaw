# レイノス 8a：前へ撃つ機体（$C7B2 → $599C → $D2A8）の弾。同じ f に出た威力 1 の弾（処理 $6ED4、絵 $8494）の組を、縦の位置の差と縦の速さで数える。あわせて弾の枠（$BB18 が探す所）の空きを見る
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l')
def blk():
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
W=lambda r,a: struct.unpack_from('>H',r,a)[0]
L=lambda r,a: struct.unpack_from('>i',r,a)[0]
e.load(open(S+'st_stage8_play.bin','rb').read()); prev=set(); C=collections.Counter()
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(['RIGHT'] if (f//90)%3 else ['B'])
    r=blk(); cur=set(); new=[]
    for s in range(0xA950,0xB710,44):
        if W(r,s)==0x6ED4 and r[s+0x13]==1 and W(r,s+4)==0x8494:
            k=(s,); cur.add(s)
            if s not in prev: new.append((W(r,s+8),round(L(r,s+0x22)/65536)))
    prev=cur
    if new:
        y0=min(y for y,_ in new); C[tuple(sorted((y-y0,v) for y,v in new))]+=1
for k,v in C.most_common(): print(v,k)
