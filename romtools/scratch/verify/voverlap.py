# ヴァルケン：撃たれる箱が重なったまま、いっしょに動く 2 つの物（親と、親を覆う物）を全部の状態から拾う（検証 535 章）。使い方：python3 voverlap.py 割る数 余り [f 200]
import sys,glob,os,collections; sys.path[:0]=['romtools']
from emu import Emu
n,r=int(sys.argv[1]),int(sys.argv[2]); F=int(sys.argv[3]) if len(sys.argv)>3 else 200
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read(); e=Emu('v'); SL=range(0x1578,0x17F7,0x3A); C=collections.defaultdict(lambda:[0,collections.Counter(),set(),set()])
for i,p in enumerate(sorted(glob.glob('assets/original/romdata/states/st_*.bin'))):
    if i%n!=r: continue
    try: e.load(open(p,'rb').read())
    except Exception: continue
    for f in range(F):
        e.data.memory.assign(0x7E0000+0x14D4,'<u2',256); e.step(['Y'] if f%9==0 else []); 
        if f%4: continue
        m=bytes(e.ram()[0x7E0000]); w=lambda a:m[a]|m[a+1]<<8; s=lambda a:(w(a)^0x8000)-0x8000; O=[]
        for a in SL:
            if w(a)<0x8000: continue
            b=w(a+8)
            if b>=0x8000: q=0x18000+b-0x8000; B=[int.from_bytes(rom[q+k:q+k+2],'little',signed=True) for k in (0,2,4,6)]
            elif b: B=[s(b+k) for k in (0,2,4,6)]
            else: continue
            if B[1]<=0 or B[3]<=0: continue
            x,y=s(a+0x22),s(a+0x26); O.append((a,w(a),x+B[0],x+B[0]+B[1],y+B[2],y+B[2]+B[3],s(a+10),x,y))
        for j,A in enumerate(O):
            for D in O[j+1:]:
                if A[2]<D[3] and D[2]<A[3] and A[4]<D[5] and D[4]<A[5]:
                    c=C[(w(0x19D0),'%04X'%A[1],'%04X'%D[1])]; c[0]+=1; c[1][(D[7]-A[7],D[8]-A[8])]+=1; c[2].add((A[6],D[6])); c[3].add(os.path.basename(p)[3:-4])
for k,c in sorted(C.items()):
    if c[0]>=8: print('場面',k[0],k[1],'と',k[2],'重なり',c[0],'差（多い順）',c[1].most_common(3),'耐久',sorted(c[2])[:3],sorted(c[3])[:2])
