exec(open('/tmp/l2f.py').read().split("for i in range(30)")[0])
for i in range(30): e.step([])
r=HI(e); prevpos={n:(v[2],v[3]) for n,v in objs(r).items()}
fast={}
for f in range(100):
    e.step(['B']); r=HI(e); o=objs(r)
    for n,v in o.items():
        p=prevpos.get(n)
        if p and (abs(v[2]-p[0])>2.5 or abs(v[3]-p[1])>2.5) and n>0: fast.setdefault((n,v[0]),[]).append((f,round(v[2]-p[0],2),round(v[3]-p[1],2),v[2],v[3]))
        prevpos[n]=(v[2],v[3])
for k,l in list(fast.items())[:12]: print(k, len(l), l[:3])
print('ammo words?', [hex(W(r,0x06000000+i)) for i in range(0)])
print('player', [round(x,1) for x in (S16(W(r,B+0x20))/16, S16(W(r,B+0x22))/16)])
for k,l in sorted(fast.items(), key=lambda kv: kv[1][0][0])[:12]: print(k[0], 'f', l[0][0], '-', l[-1][0], 'x', l[0][3], '->', l[-1][3], 'v', l[1][1] if len(l)>1 else '')
