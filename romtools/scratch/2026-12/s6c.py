import sys; sys.path.insert(0,'.')
from emu import *
e=Emu('v'); e.load(open('../assets/original/romdata/states/st_s6_start.bin','rb').read())
def w(r,a): return int(r[a])|int(r[a+1])<<8
def sw(v): return v-65536 if v>32767 else v
for f in range(4560):
    e.data.memory.assign(0x7e14d4,'|u1',255)
    k=['A'] if f%20<2 else []
    if f%240<60: k=k+['Y']
    e.step(k)
    if f>=4410:
        r=e.ram()[0x7e0000]
        b=0x1286; h=w(r,b); en=0x15b2
        print(f,'clk',w(r,0x19C2),hex(h),sw(w(r,b+0x22)),sw(w(r,b+0x26)),'v',sw(w(r,b+0x1A)),sw(w(r,b+0x1E)),'| en',hex(w(r,en)),sw(w(r,en+0x22)),sw(w(r,en+0x26)),'v',sw(w(r,en+0x1A)),sw(w(r,en+0x1E)),'me',w(r,0x14EC),w(r,0x14F0))
