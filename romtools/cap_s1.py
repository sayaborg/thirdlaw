from inject import *
import sys
st=sys.argv[1]; n=int(sys.argv[2])
e.load(open(st,'rb').read())
for f in range(n):
    keys=['RIGHT']
    if (f//40)%3==0: keys.append('B')
    if (f//90)%2==0: keys.append('Y')
    r=R()
    if r[0x3ce]!=64: keys=['B'] if f%8<4 else []
    w16(0x14d4,232); e.step(keys)
    if f%1500==0: r=R(); print(f,'cam',rd16(r,0x1bc),rd16(r,0x1be),'場面',r[0x19d0])
