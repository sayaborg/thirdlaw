# 主記憶 $0600〜$1A00 の物を印（＋2 の語：下位＝処理のバンク、上位＝表のバンク）ごとに数え、$8283 以外の印の物の処理の番地を状態ファイル全部で一覧にする（検証 136）。
#  自機は無敵で動かない。 python3 vmarks.py [f数]
import sys, struct, os, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
N=int(sys.argv[1]) if len(sys.argv)>1 else 300
e=Emu('v'); seen=collections.defaultdict(set); addr=collections.defaultdict(set)
for st in sorted(x for x in os.listdir(D) if x.startswith('st_')):
    try: e.load(open(D+st,'rb').read())
    except Exception: continue
    for f in range(N):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([])
        if f%30: continue
        r=e.ram()[0x7e0000]
        for o in range(0x600,0x1A00,2):
            m=rd(r,o+2); h=rd(r,o)
            if 0x80<=(m&255)<=0x8F and 0x80<=(m>>8)<=0x8F and m!=0x8283 and h>=0x8000:
                seen[(m,h)].add(st.replace('st_','').replace('.bin','')); addr[(m,h)].add(o)
for (m,h),s in sorted(seen.items()):
    print('印 %04X 処理 $%02X:%04X'%(m,m&255,h),'枠',' '.join('%04X'%a for a in sorted(addr[(m,h)])[:4]),'状態',len(s),' '.join(sorted(s)[:6]))
