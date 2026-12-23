"""ヴァルケン場面 6：母艦から出る味方 2 機の、出る・右へ動き始める・消える時計と所（試作 521）。使い方：python3 -W ignore romtools/scratch/verify/v6mates.py"""
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_s6_start.bin','rb').read()); L={}
for f in range(2600):
    m=bytes(e.ram()[0x7E0000]); W=lambda a:struct.unpack_from('<h',m,a)[0]; c=W(0x19C2); e.data.memory.assign(0x7E14D4,'<u2',250)
    if m[0x19D0]==6:
        for a in range(0x600,0x1A00,2):
            if W(a+2)&0xffff==0x8283 and W(a)&0xffff in(0x99AB,0x99DC): L.setdefault(a,[]).append((c,hex(W(a)&0xffff),W(a+0x10),W(a+0x22),W(a+0x26),W(0x7A),W(0x7C),W(0x19CC),round(struct.unpack_from('<i',m,a+0x18)[0]/65536,2)))
        if c>1480 and L: break
    e.step(['A'] if f%16<3 and W(0x1B7A) else [])
for a,q in L.items():
    k=next(i for i,x in enumerate(q) if x[1]=='0x99dc'); print(hex(a),q[0],q[k-1],q[k],q[k+20],q[-1])
