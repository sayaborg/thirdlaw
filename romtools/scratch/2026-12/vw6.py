exec(open('/tmp/vw3.py').read().split("st=e.save()")[0])
st=e.save()
for L in (1,2):
  e.load(st); e.run(2)
  for i in range(5): w16(0x66+2*i,L)
  for _ in range(2): e.run(6,['X']); e.run(20)
  for i in range(5): w16(0x66+2*i,L)
  e.run(5,['UP']); 
  tr={}
  for f in range(150):
    e.step(['Y'] if f<3 else []); r=R()
    for a in range(0x112a,0x1286,0x3a):
      h=rd(r,a)
      if h in (0x976a,0x9806,0x97bd): tr.setdefault(a,[]).append((f,hex(h),rd(r,a+0x22),rd(r,a+0x26),sp(r,a,0x18),sp(r,a,0x1c),rd(r,a+0x28)))
  for a,l in tr.items(): print('L',L,hex(a), len(l), l[::8][:12])
  r=R(); print(' enemies', [(hex(rd(r,a)), rd(r,a+0x22), rd(r,a+0x26)) for a in range(0x1578,0x1578+0x3a*12,0x3a) if rd(r,a)][:6])
