import sys, collections
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st,N,stopx=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read())
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
B=lambda n:0x06018824+n*120
P=lambda n:(e.peek16(B(n)+0x20)/16,e.peek16(B(n)+0x22)/16)
prev={}; shots=[]; first={}; tr={}; states=collections.defaultdict(list)
for t in range(N):
  e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
  talk=e.peek16(0x06018A58); x=L(0x060189FC)//16
  e.step(((['A'] if t%20<10 else ['B']) if talk>=256 else [])+(['RIGHT'] if x<stopx else []))
  en=[(n,P(n),'%X'%L(B(n)+4)) for n in range(81,113) if L(B(n)+40) and e.peek16(B(n)+0x1C)>0]
  for n,p,k in en:
    s=L(B(n))
    if prev.get(n)!=s: states[n].append((t,'%X'%s)); prev[n]=s
  for n in range(113,250):
    s=L(B(n)); h=L(B(n)+40); key=(s,h)
    if h and 0x060390EC<=s<0x06039300 and s not in (0x06039100,0x06039150) and prev.get(n)!=key:
      p=P(n); near=min(en,key=lambda q:(q[1][0]-p[0])**2+(q[1][1]-p[1])**2) if en else None
      shots.append((t,'%X'%s,near[0] if near else None,near[2] if near else None)); tr[n]=[(t,p)]
    elif h and n in tr and len(tr[n])<10: tr[n].append((t,P(n)))
    prev[n]=key
print('x',x)
c=collections.Counter((s[1],s[3]) for s in shots); print(c)
byk=collections.defaultdict(list)
for s in shots: byk[s[2]].append(s[0])
for n,v in byk.items(): print('enemy',n,'times',v[:20])
vs=[]
for n,v in tr.items():
  if len(v)>=8: (t0,p0),(t1,p1)=v[1],v[7]; vs.append((round((p1[0]-p0[0])/(t1-t0),1),round((p1[1]-p0[1])/(t1-t0),1)))
print('速さ',vs[:15])
for n,v in states.items(): print('st',n,v[:12])
