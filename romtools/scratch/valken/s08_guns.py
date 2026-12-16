import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
def w(r,a): return struct.unpack_from('<H',r,a)[0]
prev=set(); hs={}
for f in range(int(sys.argv[2])):
    e.step([]); r=e.ram()[0x7e0000]
    cur=set()
    for s in range(64):
        b=0x06BE+s*0x3A; h=w(r,b)
        if h: hs[h]=hs.get(h,0)+1
        if h==0xA535: cur.add(s)
    new=cur-prev
    if new: print(f, 'new A535', sorted(new), [(w(r,0x06BE+s*0x3A+0x22), w(r,0x06BE+s*0x3A+0x26)) for s in sorted(new)])
    prev=cur
print(sorted(hs.items(), key=lambda x:-x[1])[:15])
