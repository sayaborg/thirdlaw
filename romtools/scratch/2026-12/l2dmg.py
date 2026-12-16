import sys, collections
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st,N=sys.argv[1],int(sys.argv[2]); stopx=int(sys.argv[3]) if len(sys.argv)>3 else 99999
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read())
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
B=lambda n:0x06018824+n*120
P=lambda n:(e.peek16(B(n)+0x20)/16,e.peek16(B(n)+0x22)/16)
born={}; prevhp=e.peek16(0x060189A8); res=collections.defaultdict(list); prev={}
for t in range(N):
  talk=e.peek16(0x06018A58); x=L(0x060189FC)//16
  e.step(((['A'] if t%20<10 else ['B']) if talk>=256 else [])+(['RIGHT'] if x<stopx else []))
  if e.peek16(0x060189A8) < 200: e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); prevhp=700
  gone=[]
  for n in range(113,250):
    s=L(B(n)); h=L(B(n)+40); key=(s,h)
    if h and 0x060390EC<=s<0x06039400 and s not in (0x06039100,0x06039150):
      if prev.get(n)!=key: born[n]=(t,s,P(n))
      else: born[n]=born[n][:2]+(born[n][2],) ; born[n]=(born[n][0],born[n][1],born[n][2],P(n))
    elif n in born:
      b=born.pop(n); gone.append(b)
    prev[n]=key
  hp=e.peek16(0x060189A8)
  if hp<prevhp:
    d=prevhp-hp
    pl=P(3)
    near=[g for g in gone if len(g)>3 and abs(g[3][0]-pl[0])<40 and abs(g[3][1]-pl[1])<50]
    if len(near)==1:
      g=near[0]; res['%X'%g[1]].append((d, t-g[0]))
  prevhp=hp
for k,v in res.items():
  print(k, len(v), sorted(v, key=lambda a:a[1])[:30])
