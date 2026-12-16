import sys; sys.path.insert(0,'.')
from emu import *
e=Emu('v'); e.load(open('../assets/original/romdata/states/'+sys.argv[1],'rb').read())
def w(r,a): return int(r[a])|int(r[a+1])<<8
def sw(v): return v-65536 if v>32767 else v
for f in range(int(sys.argv[2])):
    e.step(['A'] if f%20<2 else [])
    r=e.ram()[0x7e0000]
    if f%int(sys.argv[3])==0:
        out=[]
        for b in range(0x1578,0x1E00,0x3A):
            h=w(r,b)
            if 0xD330<=h<=0xD3C1: out.append((hex(b),hex(h),sw(w(r,b+0x22)),sw(w(r,b+0x26)),'t',sw(w(r,b+0x36)),sw(w(r,b+0x38)),'v',sw(w(r,b+0x1A)),sw(w(r,b+0x1E)),'$12',w(r,b+0x12),'$34',sw(w(r,b+0x34)),'hp',w(r,b+0x0A)))
        print(f,'clk',w(r,0x19C2),'cam',w(r,0x19CC),w(r,0x19CE),'g',w(r,0x1958),'me',w(r,0x14EC),w(r,0x14F0),'hp',w(r,0x14D4))
        for o in out: print('   ',o)
