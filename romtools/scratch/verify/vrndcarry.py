# ヴァルケンの乱数（$19E2 ← 2·$19E2 ＋ C ＋ $19E0）の桁上がりが、次の ADC に入るか（検証 150）
# 砲台（$82:A063〜A073：AND #$7F・ADC #$40）が目標を選んだ f に、目標 −（$19E2 & 127）− 64 を数え、
# 前の f の $19E2・$19E0 から求めた桁上がり c1 と比べる
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_boss_real.bin','rb').read())
last={}; c=collections.Counter()
for f in range(3000):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([]); r=e.ram()[0x7e0000]
    for b in (0x1578,0x15B2):
        if rd(r,b)!=0xA019: continue
        t=rd(r,b+0x38)
        if b in last and t!=last[b]: c[('目標−(乱数&127)−64', t-(rd(r,0x19E2)&127)-64)]+=1
        last[b]=t
print(dict(c))
