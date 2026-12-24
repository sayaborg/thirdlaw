# *_proto.js を今の版で回し直し、残した出力と並べる（検証 622 章）。先に、各道具の出力を フォルダ/名前.txt に作っておく。使い方：python3 rerun_compare.py フォルダ [見ない章（round622 など）]
import re, glob, os, sys
D = sys.argv[1]
M='docs/handoff/measure/verify-20261216/'; L={}
for f in glob.glob(M + 'round*/*_proto.txt'):
    r, b = f.split('/')[-2], os.path.basename(f)[:-4]
    if r not in sys.argv[2:] and os.path.exists('romtools/scratch/verify/' + b + '.js') and 'process.argv' not in open('romtools/scratch/verify/' + b + '.js').read(): L.setdefault(b, []).append(r)
num=re.compile(r'-?\d+\.?\d*'); same=[];out=[]
for b,rs in sorted(L.items()):
    f=D + '/%s.txt' % b
    if not os.path.exists(f): continue
    r=max(rs,key=lambda q:int(q[5:])); a=open(M+r+'/'+b+'.txt').read().strip().splitlines(); c=open(f).read().strip().splitlines()
    if a==c: same.append(b); continue
    if len(a)!=len(c): out.append((9,b,r,'行の数 %d→%d'%(len(a),len(c)))); 
    d=0;t=0
    for x,y in zip(a,c):
        if num.sub('#',x)!=num.sub('#',y): d+=1; continue
    out.append((d/max(1,len(a)),b,r,'文の違う行 %d/%d、数の違う行 %d'%(d,len(a),sum(x!=y for x,y in zip(a,c)))))
print('同じ',len(same)); [print(*o) for o in sorted(out,key=lambda o:-o[0])]

