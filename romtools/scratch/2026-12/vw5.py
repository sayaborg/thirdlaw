exec(open('/tmp/vw3.py').read().split("st=e.save()")[0])
st=e.save()
for k in (0,2,3,4):
  for L in (1,2,3):
    e.load(st); e.run(2)
    for i in range(5): w16(0x66+2*i,L)
    for _ in range(k): e.run(6,['X']); e.run(20)
    for i in range(5): w16(0x66+2*i,L)
    e.run(30)
    prev={}; births=[]; first={}
    for f in range(240):
        e.step(['Y'] if (k!=3 or f%30<3) else []); r=R()
        for a in range(0x112a,0x1286,0x3a):
            h=rd(r,a)
            if h and prev.get(a)!=h:
                births.append(f); first.setdefault(hex(h),(hex(rd(r,a+6)),rd(r,a+0xa),sp(r,a,0x18),sp(r,a,0x1c)))
            prev[a]=h
    gaps=[b-a for a,b in zip(births,births[1:])]
    print('w',k,'L',L,'n',len(births),'gaps',gaps[:24],first)
