import sys
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st,N,stopx=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
lo,hi=int(sys.argv[4],16),int(sys.argv[5],16)
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read())
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
B=lambda n:0x06018824+n*120
rel=lambda n:(int((e.peek16(B(n)+0x20)-e.peek16(B(3)+0x20))/16),int((e.peek16(B(n)+0x22)-e.peek16(B(3)+0x22))/16))
prev={}; log=[]; tr={}
for t in range(N):
  e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
  talk=e.peek16(0x06018A58)
  x=L(0x060189FC)//16
  e.step((['A'] if t%20<10 else ['B']) if talk>1 else ((['RIGHT'] if x<stopx else [])+(['B'] if t%6<3 and x<stopx else [])))
  for n in range(81,113):
    s=L(B(n))
    if L(B(n)+40) and lo<=s<hi and prev.get(n)!=s: log.append((t,n,'%X'%s)+rel(n)); prev[n]=s
  for n in range(113,250):
    s=L(B(n)); h=L(B(n)+40); k=(s,h)
    if h and 0x060390EC<=s<0x06039300 and prev.get(n)!=k: log.append((t,n,'SHOT %X'%s)+rel(n)); tr[n]=[(t,rel(n))]
    elif h and n in tr and len(tr[n])<12: tr[n].append((t,rel(n)))
    prev[n]=k
open('/tmp/rec2.txt','w').write('\n'.join(map(str,log)))
import collections
print(collections.Counter(x[2] for x in log))
vs=[]
for n,v in tr.items():
  if len(v)>=8: (t0,p0),(t1,p1)=v[1],v[7]; vs.append(((p1[0]-p0[0])/(t1-t0),(p1[1]-p0[1])/(t1-t0)))
print('速さ', [(round(a,1),round(b,1)) for a,b in vs[:12]])
