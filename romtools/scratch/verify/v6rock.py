# ヴァルケン場面 6：母艦が地面をこする間に飛ぶ岩のかけら（処理 $82:D21C）の、出る f・所・速さ（検証 477 章）。使い方：python3 romtools/scratch/verify/v6rock.py
import sys; sys.path[:0]=['romtools']
from emu import Emu; import struct,collections
for st,K in(('st_s6_start',['RIGHT']),):
    e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); prev=set(); T=[]
    for f in range(1900):
        r=bytes(e.ram()[0x7E0000]); H=lambda a:struct.unpack_from('<H',r,a)[0]; S=lambda a:struct.unpack_from('<h',r,a)[0]; e.data.memory.assign(0x7E14D4,'<u2',250)
        now={s for s in range(0x610,0x1A00,0x3A) if H(s)==0xD21C}
        for s in now-prev: T.append((f,H(0x19C2),S(s+0x22),S(s+0x26),S(s+0x18+2)+H(s+0x18)/65536,S(s+0x1e)+H(s+0x1c)/65536))
        prev=now; e.step((['A'] if f%16<3 else []) if H(0x1B7A) else K+(['Y'] if f%8<4 else []))
    print(st,len(T)); [print(t) for t in T[:14]]; print(T[-1:])
