exec(open('/tmp/l2f.py').read().split("for i in range(30)")[0])
for i in range(30): e.step([])
tr={33:[],34:[],35:[],36:[]}
for f in range(80):
    e.step(['B']); r=HI(e)
    for n in tr: b=B+n*120; tr[n].append((L(r,b)!=0, round(S16(W(r,b+0x20))/16,1), hex(L(r,b+4)), W(r,b+0x1c)))
for n,l in tr.items(): print(n, [ (i,x[1]) for i,x in enumerate(l) if i<40])
