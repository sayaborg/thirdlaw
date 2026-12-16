import sys
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st,N,lo,hi=sys.argv[1],int(sys.argv[2]),int(sys.argv[3],16),int(sys.argv[4],16)
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read())
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
B=lambda n:0x06018824+n*120
prev={}; shots={}; log=[]; stop=None
for t in range(N):
  e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
  talk=e.peek16(0x06018A58)
  mine=[n for n in range(81,113) if L(B(n)+40) and lo<=L(B(n))<hi and abs(e.peek16(B(n)+0x20)-e.peek16(B(3)+0x20))<200*16]
  if stop is None and mine: stop=t; print('seen t',t,'x',L(0x060189FC)//16, flush=True)
  ks=[]
  if talk: ks=['A'] if t%20<10 else ['B']
  elif stop is None: ks=['RIGHT']
  e.step(ks)
  for n in range(81,113):
    s=L(B(n)); h=L(B(n)+40)
    if lo<=s<hi and h and prev.get(n)!=s: log.append((t,n,'%X'%s,int((e.peek16(B(n)+0x20)-e.peek16(B(3)+0x20))/16),int((e.peek16(B(n)+0x22)-e.peek16(B(3)+0x22))/16))); prev[n]=s
  for n in range(6,81):
    s=L(B(n)); h=L(B(n)+40); k=(h,s)
    if h in (0x0603551A,0x0603523C) and shots.get(n)!=k and s: log.append((t,n,"SHOT %X %X"%(h,s),int((e.peek16(B(n)+0x20)-e.peek16(B(3)+0x20))/16)))
    shots[n]=k
import collections
print(collections.Counter(x[2] for x in log))
open('/tmp/rec_log.txt','w').write('\n'.join(map(str,log)))
