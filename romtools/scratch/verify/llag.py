# レイノス：状態ごとの処理落ち。物の枠（$A950〜$B710、44 B）の数え ＋$1A・＋$1B が全部止まる f と、$804C が進まない f
import sys,struct,re; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/leynos/'
e=Emu('l')
def blk():
    b=bytearray(e.data.memory.blocks[0xFF0000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
N=int(sys.argv[1])
for st in sys.argv[2:]:
    e.load(open(S+st,'rb').read()); r=blk(); s=''; t=''
    po=None; pc=struct.unpack_from('>H',r,0x804C)[0]
    for f in range(N):
        e.step([]); r=blk()
        o=bytes(r[a+0x1A] for a in range(0xA950,0xB710,44))+bytes(r[a+0x1B] for a in range(0xA950,0xB710,44))
        c=struct.unpack_from('>H',r,0x804C)[0]
        if po is not None: s+= '.' if o==po else '+'; t+= '.' if c==pc else '+'
        po=o; pc=c
    iso=len(re.findall(r'(?<=\+)\.{1,3}(?=\+)',s))
    print(st,'物が全部止まる',s.count('.'),'短い止まり',iso,'$804C 止まる',t.count('.'),s[:120],flush=True)
