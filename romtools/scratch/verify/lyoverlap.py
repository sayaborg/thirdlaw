# レイノス：撃たれる箱が重なったまま、いっしょに動く 2 つの物（親と、親を覆う物）を全部の状態から拾う（検証 535 章）。使い方：python3 lyoverlap.py 割る数 余り [f 300]
import sys,glob,os,struct,collections; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,s16,D
import emu as EM
n,r=int(sys.argv[1]),int(sys.argv[2]); F=int(sys.argv[3]) if len(sys.argv)>3 else 300
rom=open(EM.ROM['l'],'rb').read(); row=lambda i:struct.unpack('>4h',rom[0xBDA4+8*int(i):0xBDA4+8*int(i)+8]); e=emu(); C=collections.defaultdict(lambda:[0,collections.Counter(),set(),set()]); X=None
for i,p in enumerate(sorted(glob.glob(D+'*.bin'))):
    if i%n!=r: continue
    e.load(open(p,'rb').read())
    for f in range(F):
        e.data.memory.assign(0xFF0000+0xB044,'|u1',100); e.step(['RIGHT'] if f%60<20 else [])
        if f%4: continue
        m=mem(e); O=[]
        for a in range(0xB3A0,0xB559,0x2C):
            h=int(w16(m,a)); b=int(m[a+0x10])
            if not h or not b or b>31: continue
            B=row(b); x,y=s16(w16(m,a+0xC)),s16(w16(m,a+8))
            O.append((h,x+B[0],x+B[0]+B[1],y+B[2],y+B[2]+B[3],m[a+0x14],x,y))
        for j,A in enumerate(O):
            for Q in O[j+1:]:
                if A[1]<Q[2] and Q[1]<A[2] and A[3]<Q[4] and Q[3]<A[4]:
                    c=C[('%04X'%A[0],'%04X'%Q[0])]; c[0]+=1; c[1][(Q[6]-A[6],Q[7]-A[7])]+=1; c[2].add((A[5],Q[5])); c[3].add(os.path.basename(p)[3:-4])
for k,c in sorted(C.items()):
    if c[0]>=8: print(k,'重なり',c[0],'差',c[1].most_common(3),'耐久',sorted(c[2])[:3],sorted(c[3])[:3])
