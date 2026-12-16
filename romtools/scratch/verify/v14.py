import sys, struct, collections, math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
H=int(sys.argv[3],16); prev={}; births=[]; tr={}
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([]); r=e.ram()[0x7e0000]
    for b in range(0x1286,0x1900,0x3A):
        h=rd(r,b)
        if h==H:
            if prev.get(b)!=H: births.append(f); tr[b]=[]
            tr[b].append((s16(rd(r,b+0x22))+r[b+0x21]/256, s16(rd(r,b+0x26))+r[b+0x25]/256, rd(r,b+0x0A)))
        prev[b]=h
print('births',births[:20]); print('gaps',[b-a for a,b in zip(births,births[1:])][:20])
for b,t in list(tr.items())[:4]:
    if len(t)>20: print('speed', round(math.hypot(t[20][0]-t[4][0],t[20][1]-t[4][1])/16,3), 'dmg', t[0][2])
