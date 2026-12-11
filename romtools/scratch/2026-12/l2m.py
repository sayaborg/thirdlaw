exec(open('/tmp/l2f.py').read().split("for i in range(30)")[0])
for i in range(30): e.step([])
r=HI(e); base={n:L(r,B+n*120) for n in range(250)}; basep={n:(W(r,B+n*120+0x20),W(r,B+n*120+0x22)) for n in range(250)}
tr={}
for f in range(240):
    e.step(['X'] if f<120 else []); r=HI(e)
    for n in range(1,113):
        b=B+n*120; p=(W(r,b+0x20),W(r,b+0x22))
        if p!=basep[n] and L(r,b): tr.setdefault(n,[]).append((f,round(S16(p[0])/16,1),round(S16(p[1])/16,1)))
        basep[n]=p
for n,l in tr.items():
    if len(l)>3: print(n, len(l), l[::12])
