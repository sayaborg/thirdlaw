exec(open('/tmp/vw3.py').read().split("st=e.save()")[0])
st=e.save()
e.load(st); e.run(2)
for i in range(5): w16(0x66+2*i,1)
e.run(6,['X']); e.run(20)
r=R(); print('weapon', rd(r,0x1f0))
prev={}
for f in range(400):
    keys=['Y'] if (f<120 or 200<=f<205 or 240<=f<245 or 300<=f<390) else []
    e.step(keys); r=R()
    for a in range(0x112a,0x1286,0x3a):
        h=rd(r,a)
        if h and prev.get(a)!=h: print(f, 'Y' if keys else '-', hex(a), hex(h), 'art', hex(rd(r,a+6)), 'pow', rd(r,a+0xa), 'v', sp(r,a,0x18), sp(r,a,0x1c), 'p', rd(r,a+0x22), rd(r,a+0x26), '+12', rd(r,a+0x12))
        prev[a]=h
    if f%40==0: print(' f',f,'5C',rd(r,0x5c),'5E',rd(r,0x5e),'198E',rd(r,0x198e),'1990',rd(r,0x1990),'198C',rd(r,0x198c))
