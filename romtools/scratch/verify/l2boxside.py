# レイノス2：左右が同じでない撃たれる箱を持つ物について、向きの印（＋14 のビット 0）と、自機のいる側・進む向きを数える（検証 534 章）。
# 箱の表は印 0 の時の並び。印 0 で右を向く物は表のまま「右向き」、左を向く物は「左向き」の箱になる。使い方：python3 l2boxside.py f数 割る数 余り
import sys,glob,os,collections; sys.path[:0]=['romtools','tools']
from saturn_emu import Sat; from l2kinds import NAME
F,n,r=map(int,sys.argv[1:4]); e=Sat(); e.run(2); OT=0x06018824; s=lambda v:v-65536 if v>32767 else v; L=lambda a:e.peek16(a)<<16|e.peek16(a+2)
C=collections.defaultdict(collections.Counter)
P=[p for p in sorted(glob.glob('/home/claude/rom/saturn_save/l2_run_m*.st')+glob.glob('/home/claude/rom/saturn_save/l2_m[1-7]_*.st')+glob.glob('/home/claude/rom/saturn_save/l2_boss*.st'))]
for i,p in enumerate(P):
    if i%n!=r: continue
    q=os.path.basename(p); M=int(q[q.index('m')+1]) if 'boss' not in q else int(q[9]); M=int(__import__('re').search(r'_m(\d)',q).group(1)); e.load(open(p,'rb').read()); e.run(1)
    for f in range(F):
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,188); e.step([])
        if f%5: continue
        px=s(e.peek16(OT+360+0x20))
        for k in range(81,113):
            b=OT+120*k; h=L(b+4)
            if not 0x060A0000<=h<0x060B0000: continue
            bx=L(b+76)
            if not 0x06020000<=bx<0x060B0000: continue
            rows=[]; a=bx
            while e.peek16(a)!=0xFFFF and len(rows)<8: rows.append((s(e.peek16(a))//16,e.peek16(a+2)//16)); a+=8
            if not any(c for c,_ in rows): continue
            fl=e.peek8(b+14)&1; dx=px-s(e.peek16(b+0x20)); v=s(e.peek16(b+16))
            C[(M,NAME.get((M,'%X'%h),'%X'%h),str(rows),e.peek8(b+50)&1)][('印%d'%fl,'自機右' if dx>0 else '自機左','右へ' if v>0 else '左へ' if v<0 else '止')]+=1
for k,v in sorted(C.items()): print(k,dict(v),flush=True)
