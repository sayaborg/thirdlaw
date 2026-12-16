import sys, collections
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st,N,lo,hi=sys.argv[1],int(sys.argv[2]),int(sys.argv[3],16),int(sys.argv[4],16)
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read())
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
B=lambda n:0x06018824+n*120
P=lambda n:(e.peek16(B(n)+0x20)/16,e.peek16(B(n)+0x22)/16)
prev={}; tl=collections.defaultdict(list); tr={}
for t in range(N):
  e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
  talk=e.peek16(0x06018A58)
  e.step((['A'] if t%20<10 else ['B']) if talk>=256 else ['RIGHT'])
  en=[(n,P(n)) for n in range(81,113) if L(B(n)+40) and e.peek16(B(n)+0x1C)>0 and lo<=L(B(n))<hi]
  for n,p in en:
    s=L(B(n))
    if n not in tl: tl[n].append((t,'T%d@%d,%d'%(e.peekL8(0) if False else (e.peek16(B(n)-36)>>8), p[0], p[1])))
    if prev.get(n)!=s: tl[n].append((t,'%X'%(s&0xFFFF))); prev[n]=s
  for n in range(113,250):
    s=L(B(n)); h=L(B(n)+40); key=(s,h)
    if h and 0x060390EC<=s<0x06039400 and s not in (0x06039100,0x06039150) and prev.get(n)!=key and en:
      p=P(n); q=min(en,key=lambda q:(q[1][0]-p[0])**2+(q[1][1]-p[1])**2)
      if (q[1][0]-p[0])**2+(q[1][1]-p[1])**2 < 60**2: tl[q[0]].append((t,'S%X'%(s&0xFFFF))); tr[n]=[(t,p)]
    elif h and n in tr and len(tr[n])<10: tr[n].append((t,P(n)))
    prev[n]=key
import json; json.dump({str(k):v for k,v in tl.items()}, open("/tmp/tl.json","w"))
for n,v in tl.items(): print(n, v[:40])
vs=[]
for n,v in tr.items():
  if len(v)>=8: (t0,p0),(t1,p1)=v[1],v[7]; vs.append((round((p1[0]-p0[0])/(t1-t0),1),round((p1[1]-p0[1])/(t1-t0),1)))
print('速さ',vs[:20])
