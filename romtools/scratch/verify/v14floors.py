# ヴァルケン 場面 14：エースを倒したあと、自機が上の階へ突き抜ける所（$84:C6F9 → 自機の処理 $82:8CD2、床の係 $82:DC25）を測る（検証 334 章）
# 使い方：python3 romtools/scratch/verify/v14floors.py [f の数] [エースを倒す f]
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc14_s14.bin','rb').read()); N=int(sys.argv[1]) if len(sys.argv)>1 else 5000; K=int(sys.argv[2]) if len(sys.argv)>2 else 1200
def ram(): return e.ram()[8257536]
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v:v-65536 if v&32768 else v
def poke(a,v): e.data.memory.assign(8257536+a,'<u2',v)
pv=None; dead=0; hit=0; kid=0; last=None; kn=None
for f in range(N):
    r=ram(); e.step(['B'] if (f//6)%2 else []); r=ram(); h=rd(r,0x14CA)
    ace=[a for a in range(0x600,0x1A00,2) if rd(r,a) in(0xD9EA,0xDA0B,0xDA2D) and rd(r,a+2) in(0x8282,0x8283)]
    if ace and not hit: hit=f; print(f,'エースの枠 %X'%ace[0],[ (o,rd(r,ace[0]+o)) for o in range(0,0x40,2) if rd(r,ace[0]+o)==5500])
    poke(0x14D4,256)   # 自機の耐久
    if f>=K and not dead:
        q=[a for a in range(0x600,0x1A00,2) if rd(r,a)==5500]
        if q: poke(q[0],0xFFFF); dead=1; print(f,'エースを倒す','%X'%q[0])
    if f%200==0: print('   ',f,'場面',rd(r,0x19D0),'7A/7C/7E',rd(r,0x7A),rd(r,0x7C),rd(r,0x7E),'自機の処理 %04X'%h)
    k=[a for a in range(0x600,0x1A00,2) if rd(r,a) in(0xDC25,) and rd(r,a+2) in(0x8282,0x8283)]
    if h!=pv: print(f,'自機の処理 %04X'%h,'カメラ',rd(r,0x19CC),rd(r,0x19CE),'自機',sg(rd(r,0x14EC)),sg(rd(r,0x14F0)),'縦の速さ',round((sg(rd(r,0x14E8))*65536+rd(r,0x14E6))/65536,2),'7A/7C/7E',rd(r,0x7A),rd(r,0x7C),rd(r,0x7E)); pv=h
    if h in(0x8CD2,0x8CEC) or k:
        t=(rd(r,k[0]+4) if k else None); v=(sg(rd(r,0x14E8))*65536+rd(r,0x14E6))/65536
        if t!=kn or f%8==0: print('  ',f,'床の行 %s'%(t and hex(t)),'世界の縦',rd(r,0x19CE)+sg(rd(r,0x14F0)),'横',rd(r,0x19CC)+sg(rd(r,0x14EC)),'縦の速さ',round(v,2)); kn=t
