import sys,collections
d=collections.defaultdict(list)
for l in sys.stdin:
    p=l.split()
    if len(p)<3 or not p[0].isdigit() or p[1]!='弾': continue
    f=int(p[0]); o=p[p.index('撃った物')+1]; rec=p[2]; d[(o,rec)].append(f)
for k,v in sorted(d.items()):
    runs=[]; s=v[0]; prev=v[0]; n=1
    for x in v[1:]:
        if x-prev>40: runs.append((s,prev,n)); s=x; n=0
        n+=1; prev=x
    runs.append((s,prev,n)); print(k, len(v), runs[:16])
