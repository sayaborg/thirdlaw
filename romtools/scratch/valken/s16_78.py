"""場面 16 の種類 78：弾の出どころと間合い。python3 s16_78.py st_sc16_play.bin 400 50
（解析 83。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
R=lambda: e.ram()[0x7e0000]
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
prev=set(); N=int(sys.argv[2])
for f in range(N):
    W(0x14D4,256); e.step([]); r=R()
    en={b:(s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),rd(r,b+0x38),rd(r,b+0x2E)) for b in range(0x1578,0x17BC,0x3A) if rd(r,b)==0xF924}
    sh={b for b in range(0x1286,0x14CA,0x3A) if rd(r,b)==0xA550}
    px=s16(rd(r,0x14EC))
    for b in sh-prev:
        x,y=s16(rd(r,b+0x22)),s16(rd(r,b+0x26))
        src=min(en.items(), key=lambda kv: abs(kv[1][0]-x)+abs(kv[1][1]-y)) if en else None
        print(f,'弾',hex(b),x,y,'v %.3f %.3f'%(s16(rd(r,b+0x1A))+rd(r,b+0x18)/65536, s16(rd(r,b+0x1E))+rd(r,b+0x1C)/65536),'元',hex(src[0]) if src else None, src[1] if src else None,'dx',(px-src[1][0]) if src else None)
    prev=sh
    if f%int(sys.argv[3])==0: print(f,'敵',{hex(b):v for b,v in en.items()},'自機',px,s16(rd(r,0x14F0)))
