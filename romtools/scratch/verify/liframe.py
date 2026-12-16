# レイノス：自機が傷を受けたあと、次の傷までの間（無敵の長さ）を見る。耐久は 6 より下がったら 16 に戻す（戻した f は数えない）。
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l')
def blk():
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
for st in sys.argv[2:]:
  for name,k in [('止まる',lambda f:[]),('歩く',lambda f:['RIGHT'] if (f//60)%2 else ['LEFT'])]:
    e.load(open(S+st,'rb').read()); hp=blk()[0xB044]; last=None; G=collections.Counter()
    for f in range(int(sys.argv[1])):
        e.step(k(f)); h=blk()[0xB044]
        if h<hp:
            if last is not None: G[f-last]+=1
            last=f
        if h<6: e.data.memory.assign(0xFF0000+0xB044,'|u1',16); h=16
        hp=h
    print(st,name,'傷と傷の間（f、短い順）',sorted(G.items())[:10])
