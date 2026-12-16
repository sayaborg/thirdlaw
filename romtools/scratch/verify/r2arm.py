import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); s16=lambda v:v-65536 if v>=32768 else v
prev={}; d=collections.Counter(); states=collections.Counter(); seen=set()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step(sys.argv[3].split(',') if len(sys.argv)>3 else [])
    for n in range(0,113):
        a=OT+120*n
        if not (0x060A4A84<=L(a)<0x060A5600 or L(a+4)==0x060A4B30): continue
        seen.add(n); v=s16(e.peek16(a+0x14)); st=L(a); states[st]+=1
        if n in prev and prev[n][1]==st: d[(hex(st),v-prev[n][0])]+=1
        prev[n]=(v,st)
print('objs',sorted(seen)); print('states',[(hex(k),c) for k,c in states.most_common(6)])
print([(k,c) for k,c in d.most_common(15)])
