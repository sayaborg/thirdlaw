exec(open('/tmp/vw.py').read().split("for i in range(5)")[0])
def sp(r,a,o): v=rd(r,a+o)|(rd(r,a+o+2)<<16); v=v-(1<<32) if v&0x80000000 else v; return round(v/65536,3)
st=e.save()
for k in range(5):
    e.load(st); e.run(2)
    for i in range(5): w16(0x66+2*i,1)
    for _ in range(k): e.run(6,['X']); e.run(20)
    r=R(); print('== weapon', rd(r,0x1f0), 'lvl', rd(r,0x1ec), 'cnt', rd(r,0x1ee))
    prev={}; births=[]; info={}
    for f in range(180):
        e.step(['Y']); r=R()
        for a in range(0x112a,0x1286,0x3a):
            h=rd(r,a)
            if h and prev.get(a)!=h: births.append(f); info.setdefault(hex(h),[]).append((f,'art',hex(rd(r,a+6)),'pow',rd(r,a+0xa),'v',sp(r,a,0x18),sp(r,a,0x1c),'p',rd(r,a+0x22),rd(r,a+0x26)))
            prev[a]=h if h else 0
    print('  births', births[:30])
    for h,l in info.items(): print('  handler', h, len(l), l[:3])
