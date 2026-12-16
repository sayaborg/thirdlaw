import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open(sys.argv[1] if len(sys.argv) > 1 else 'm1.st','rb').read()
def s16(v): return v-65536 if v>=32768 else v
def pos(s):
    b=0x06018824+s*120; return (e.peek16(b+4)<<16|e.peek16(b+6), s16(e.peek16(b+0x20)), s16(e.peek16(b+0x22)))
for face in ([], ['LEFT']):
  e.load(st); e.run(10)
  if face: e.run(20,face)
  e.run(6,['Y']); e.run(34)
  pre={s for s in range(128) if pos(s)[0]==0x06021AF0}
  e.step(['Y']); e.step(['Y']); A={s:pos(s) for s in range(128) if pos(s)[0]==0x06021AF0 and s not in pre}
  e.step(['Y']); B={s:pos(s) for s in A}
  e.step([]); C={s:pos(s) for s in A}
  vs=sorted(((C[s][1]-B[s][1])/16,(C[s][2]-B[s][2])/16) for s in A)
  print(face,'pellets',len(A),'v',vs)
  life={s:0 for s in A}
  for k in range(40):
    e.step([])
    for s in A:
        if pos(s)[0]==0x06021AF0: life[s]+=1
  print('life',sorted(life.values()))
