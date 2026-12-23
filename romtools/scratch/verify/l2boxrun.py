# レイノス2：全部の状態の物から、処理ごとの撃たれる箱（物の ＋76 が指す表。1 行＝中心の横・横の半幅・中心の縦・縦の半幅、1/16 px、−1 で終わり）・耐久・装甲を集める（検証 339 章）
# 使い方：python3 romtools/scratch/verify/l2boxrun.py 割る数 余り [フレーム]
import sys,glob,os,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
n,r=int(sys.argv[1]),int(sys.argv[2]); F=int(sys.argv[3]) if len(sys.argv)>3 else 60
e=Sat(); e.run(2); OT=0x06018824
s16=lambda v:v-65536 if v>32767 else v
u32=lambda p:e.peek16(p)<<16|e.peek16(p+2)
def rows(p):
    if not 0x06000000<=p<0x06100000: return ()
    o=[]
    for i in range(20):   # 〔訂正 536：前は 6 行で打ち切っていて、QZ と任務 6 の艦の 8 行を取りこぼした〕
        v=[s16(e.peek16(p+8*i+2*k)) for k in range(4)]
        if v[0]==-1: break
        o.append(tuple(x/16 for x in v))
    return tuple(o)
out={}
for i,p in enumerate(sorted(glob.glob('/home/claude/rom/saturn_save/*.st'))):
    if i%n!=r: continue
    try: e.load(open(p,'rb').read())
    except Exception: continue
    e.run(1)
    for t in range(3):
        for k in range(int(os.environ.get("K0","0")),int(os.environ.get("K1","96"))):   # 物の枠。R11 の部品などは 96 より後ろ（K0=96 K1=168。検証 341）
            a=OT+120*k; h=u32(a+4)
            if not 0x06000000<=h<0x06100000: continue
            bp=u32(a+76); q=out.setdefault((h,bp),[rows(bp),set(),set(),set()]); q[1].add(s16(e.peek16(a+0x1C))); q[2].add(e.peek16(a+0x1E)); q[3].add(os.path.basename(p)[:-3])
        e.run(F//3)
for (h,b),q in sorted(out.items()): print('%08X\t%08X\t%s\t%d\t%s\t%s'%(h,b,list(q[0]),max(q[1]),sorted(q[2])[:4],sorted(q[3])[:2]))
