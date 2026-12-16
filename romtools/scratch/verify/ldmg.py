# レイノス：自機が受ける傷を自機の動き別に。耐久（$B044）を毎 f 16 に戻し、減った f に消えた物の ＋$13（力）と並べる
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l')
def blk():
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
W=lambda r,a: struct.unpack_from('>H',r,a)[0]
for st in sys.argv[1:]:
  for name,k in [('止まる',lambda f:[]),('歩く',lambda f:['RIGHT'] if (f//60)%2 else ['LEFT']),('空中',lambda f:['B'] if f%40<30 else []),('しゃがむ',lambda f:['DOWN'])]:
    e.load(open(S+st,'rb').read()); prev={}; C=collections.Counter()
    for f in range(3000):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16); e.step(k(f)); r=blk()
        cur={s:(W(r,s),r[s+0x13]) for s in range(0xA950,0xB710,44) if W(r,s) and s!=0xB030}
        d=16-r[0xB044]
        if d>0: C[(d,tuple(sorted(prev[s][1] for s in prev if s not in cur or cur[s][0]!=prev[s][0]))[:3])]+=1
        prev=cur
    print(st,name,C.most_common(6))
