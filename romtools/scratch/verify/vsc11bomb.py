# 場面 11 の飛ぶボスが落とす物（ひな形 $83:BB0D、処理 $82:CFE9→D00B、敵の弾の枠）の出かたと動き（検証 121）。
# 自機は無敵。near を付けると、毎 f 自機の横をボスの横に合わせる（落とす条件「横の差 32 未満」を満たすため）。
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
fx=lambda r,o,a: sg(rd(r,o+a+2))+rd(r,o+a)/65536
e=Emu('v'); e.load(open(D+(sys.argv[2] if len(sys.argv)>2 else 'st_sc11_play.bin'),'rb').read())
near='near' in sys.argv; seen={}; tr=None
for f in range(int(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1].isdigit() else 1500):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r=e.ram()[0x7e0000]
    boss=[o for o in range(0x1578,0x17BC,0x3A) if rd(r,o) in (0xCE58,0xCF01,0xCF50,0xCF7F)]
    if near and boss: e.data.memory.assign(0x7E14EC,'<u2',rd(r,boss[0]+0x22))
    e.step(['A'] if f%20==0 else [])
    r=e.ram()[0x7e0000]
    for o in range(0x1286,0x14CA,0x3A):
        h=rd(r,o)
        if h in (0xCFE9,0xD00B):
            key=(o,seen.get(o,(None,))[0])
            if o not in seen or seen[o][1]!=f-1:
                bx=(sg(rd(r,boss[0]+0x22)),sg(rd(r,boss[0]+0x26))) if boss else None
                print(f,'new',hex(o),'x,y',sg(rd(r,o+0x22)),sg(rd(r,o+0x26)),'v %.3f %.3f'%(fx(r,o,0x18),fx(r,o,0x1C)),'hp',sg(rd(r,o+10)),'boss',bx,'me',sg(rd(r,0x14EC)),rd(r,0x14F0))
                if tr is None: tr=o
            seen[o]=(h,f)
            if o==tr: print('  tr',f,'%04X'%h,'cam',rd(r,0x19CE),'hp',sg(rd(r,o+10)),sg(rd(r,o+0x22)),sg(rd(r,o+0x26)),'v %.4f %.4f'%(fx(r,o,0x18),fx(r,o,0x1C)))
        elif o==tr and o in seen and seen[o][1]==f-1:
            print('  tr gone',f,'%04X'%h, sg(rd(r,o+0x22)),sg(rd(r,o+0x26))); tr=-1
