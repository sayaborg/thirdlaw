import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc08_play.bin','rb').read())
def w(r,a): return struct.unpack_from('<H',r,a)[0]
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',v>>8)
mode=sys.argv[1]
for f in range(3): e.step([])
r=e.ram()[0x7e0000]
c=[b-0x26 for b in range(0x26,0x2000) if w(r,b)==w(r,0x1C96) and b!=0x1C96]; print('cand',[hex(b) for b in c])
if mode=='fail': W(0x020A,5)
else: W(0x007A,1)
b=c[0]
for f in range(800):
    e.step([]); r=e.ram()[0x7e0000]
    if (f>500 and f%8==0) or w(r,0x01FE): print(f,w(r,0x020A),'y',struct.unpack_from('<h',r,b+0x26)[0],'v',struct.unpack_from('<i',r,b+0x1C)[0]/65536,'cam',w(r,0x19CE), w(r,0x01FE))
    if w(r,0x01FE): break
