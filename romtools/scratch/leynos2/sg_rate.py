import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open(sys.argv[1] if len(sys.argv) > 1 else 'm1.st','rb').read()
def tab():
    return {s for s in range(128) if (e.peek16(0x06018824+s*120+4)<<16|e.peek16(0x06018824+s*120+6))==0x06021AF0}
for mode in ('hold','tap'):
  e.load(st); e.run(10); e.run(6,['Y']); e.run(34)
  prev=tab(); shots=[]
  for k in range(400):
    e.step(['Y'] if mode=='hold' or k%4<2 else [])
    t=tab(); new=t-prev
    if len(new)>=8: shots.append(k)
    prev=t
  print(mode, shots, [b-a for a,b in zip(shots,shots[1:])])
