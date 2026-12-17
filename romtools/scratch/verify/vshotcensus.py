# 敵の弾の枠 $1286〜$14CA に新しく出た物を全部数え、出た f にいちばん近い敵（枠 $1578〜$17BC）の組 ＋2A を持ち主とみなして並べる（検証 134）。
#  自機は無敵で動かない。 python3 vshotcensus.py [f数] [状態…]（状態を省くと st_*.bin 全部）
import sys, struct, os, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
fx=lambda r,o,a: sg(rd(r,o+a+2))+rd(r,o+a)/65536
N=int(sys.argv[1]) if len(sys.argv)>1 else 900
sts=sys.argv[2:] or sorted(x for x in os.listdir(D) if x.startswith('st_'))
e=Emu('v')
for st in sts:
    try: e.load(open(D+st,'rb').read())
    except Exception: continue
    old={}; agg=collections.defaultdict(list)
    for f in range(N):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([])
        r=e.ram()[0x7e0000]
        cur={o:rd(r,o) for o in range(0x1286,0x14CA,0x3A) if rd(r,o)}
        for o,h in cur.items():
            if old.get(o)==h: continue
            if o in old and old[o]: continue          # 同じ物が処理を変えただけ
            bx,by=sg(rd(r,o+0x22)),sg(rd(r,o+0x26))
            en=[(abs(sg(rd(r,b+0x22))-bx)+abs(sg(rd(r,b+0x26))-by),b) for b in range(0x1578,0x17BC,0x3A) if rd(r,b)]
            own=('組%04X/%04X'%(rd(r,min(en)[1]+0x2A),rd(r,min(en)[1])),min(en)[0]) if en else ('-',0)
            agg[(own[0],'%04X'%h)].append((f,round(fx(r,o,0x18),3),round(fx(r,o,0x1C),3),own[1],rd(r,o+0x0A)))
        old=cur
    for k,v in sorted(agg.items()):
        fs=[a[0] for a in v]; gaps=sorted(collections.Counter(b-a for a,b in zip(fs,fs[1:])).items(),key=lambda t:-t[1])[:4]
        print(st,k[0],'弾',k[1],'数',len(v),'間',gaps,'速さ例',sorted(set((a[1],a[2]) for a in v))[:3],'離れ',max(a[3] for a in v),'傷',v[0][4])
    sys.stdout.flush()
