# レイノス2：撃たれる箱が重なったまま、いっしょに動く 2 つの物（親と、親を覆う物）を全部の状態から拾う（検証 535 章）。使い方：python3 l2overlap.py f数 割る数 余り
import sys,glob,os,re,collections; sys.path[:0]=['romtools','tools']
from saturn_emu import Sat; from l2kinds import NAME
F,n,r=map(int,sys.argv[1:4]); e=Sat(); e.run(2); OT=0x06018824; s=lambda v:v-65536 if v>32767 else v; L=lambda a:e.peek16(a)<<16|e.peek16(a+2)
C=collections.defaultdict(lambda:[0,collections.Counter(),set(),set()])
P=sorted(sum([glob.glob('/home/claude/rom/saturn_save/'+g) for g in('l2_run_m*.st','l2_m[1-7]_*.st','l2_boss*.st','l2_duel_*.st','l2_go_*.st')],[]))
for i,p in enumerate(P):
    if i%n!=r: continue
    q=os.path.basename(p); M=int(re.search(r'_m(\d)',q).group(1)); e.load(open(p,'rb').read()); e.run(1)
    for f in range(F):
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,188); e.step([])
        if f%6: continue
        O=[]
        for k in range(81,113):
            b=OT+120*k; h=L(b+4); bx=L(b+76)
            if not 0x06030000<=h<0x060B0000 or not 0x06020000<=bx<0x060B0000: continue
            a=bx; R=[]; fl=e.peek8(b+14)&1; x,y=s(e.peek16(b+0x20))/16,s(e.peek16(b+0x22))/16
            while e.peek16(a)!=0xFFFF and len(R)<8:
                cx,hw,cy,hh=[s(e.peek16(a+2*j))/16 for j in range(4)]; cx=-cx if fl else cx; R.append((x+cx-hw,x+cx+hw,y+cy-hh,y+cy+hh)); a+=8
            O.append((NAME.get((M,'%X'%h),'%X'%h),R,s(e.peek16(b+0x1C)),e.peek16(b+0x1E),x,y))
        for j,A in enumerate(O):
            for D in O[j+1:]:
                if any(u[0]<v[1] and v[0]<u[1] and u[2]<v[3] and v[2]<u[3] for u in A[1] for v in D[1]):
                    c=C[(M,A[0],D[0])]; c[0]+=1; c[1][(round(D[4]-A[4]),round(D[5]-A[5]))]+=1; c[2].add((A[2],A[3],D[2],D[3])); c[3].add(q[3:-3])
for k,c in sorted(C.items()):
    if c[0]>=4: print('任務',*k,'重なり',c[0],'差',c[1].most_common(3),'耐久・装甲',sorted(c[2])[:2],sorted(c[3])[:3])
