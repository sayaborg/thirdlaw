import sys
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m1.st','rb').read())
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
B=lambda n:0x06018824+n*120
seen={}; out=[]
for t in range(2700):
  e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
  talk=e.peek16(0x06018A58)
  ks=(['A'] if t%20<10 else ['B']) if talk else (['RIGHT'] if t<2208 else [])
  e.step(ks)
  if t>=2200:
    for n in range(6,81):
      h=L(B(n)+40); s=L(B(n))
      if h==0x0603551A and s==0x06039100:
        p=(e.peek16(B(n)+0x20)/16,e.peek16(B(n)+0x22)/16)
        seen.setdefault(n,[]).append((t,p))
      elif n in seen and seen[n]: out.append((n,seen.pop(n)))
for n,v in list(seen.items())+out:
  if len(v)>3:
    (t0,p0),(t1,p1)=v[0],v[min(10,len(v)-1)]
    print(n,'t',t0,'frames',len(v),'v',round((p1[0]-p0[0])/(t1-t0),2),round((p1[1]-p0[1])/(t1-t0),2))
pl=(e.peek16(B(3)+0x20)/16,e.peek16(B(3)+0x22)/16); print('player',pl)
