# 0x66（組 $83:C342）の跳ぶ速さ：撃たれた印 ＋14 を 10 に書いて跳ばせ、跳んだ f の縦の速さと空中の加速を測る（検証 115）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); out=collections.Counter(); acc=collections.Counter()
for st in sys.argv[1:]:
    e.load(open(D+st,'rb').read())
    for f in range(400):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        r0=e.ram()[0x7e0000]; bs={b:v32(r0,b,0x1C) for b in range(0x600,0x1A00,2) if rd(r0,b+2)==0x8283 and rd(r0,b+0x2A)==0xC342 and rd(r0,b)>=0x8000}
        if f%100==10:
            for b in bs: e.data.memory.assign(0x7E0000+b+0x14,'<u2',10)
        e.step(['A'] if f%20<2 else []); r=e.ram()[0x7e0000]
        for b,vy in bs.items():
            ny=v32(r,b,0x1C)
            if ny<vy-0.5: out[round(ny,3)]+=1
            elif ny!=0 and ny!=vy: acc[round(ny-vy,5)]+=1
print('跳んだ f の縦の速さ',dict(out),'空中の加速',acc.most_common(3))
