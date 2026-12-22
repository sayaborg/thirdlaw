# レイノス：全部の状態を進めて、物の処理ごとの 箱の番号（＋$10）・箱の表 $BDA4 の行・耐久（＋$14 の見た最大）を集める（検証 339 章）
# 使い方：python3 romtools/scratch/verify/lyboxrun.py 割る数 余り [フレーム]
import sys,glob,os,collections; sys.path.insert(0,'romtools')
from leynos_watch import emu,mem,w16,SLOTS,group,sb
n,r=int(sys.argv[1]),int(sys.argv[2]); F=int(sys.argv[3]) if len(sys.argv)>3 else 240
out=collections.defaultdict(lambda:[collections.Counter(),-999,set()])
for i,p in enumerate(sorted(glob.glob('assets/original/romdata/states/leynos/*.bin'))):
    if i%n!=r: continue
    e=emu(); e.load(open(p,'rb').read())
    for t in range(F):
        e.step(['RIGHT'] if t%60<20 else [])
        if t%8: continue
        m=mem(e)
        for a in SLOTS:
            h=w16(m,a)
            if not h: continue
            q=out[(h,group(a))]; q[0][m[a+0x10]]+=1; hp=sb(m[a+0x14]); q[1]=max(q[1],hp); q[2].add(os.path.basename(p)[:-4])
for (h,s),(b,hp,st) in sorted(out.items()): print('%04X %s 箱 %s 耐久最大 %d 状態 %d %s'%(h,s,{int(k):v for k,v in b.items()},hp,len(st),sorted(st)[:2]))
