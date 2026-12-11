import sys; sys.path.insert(0,'.')
from emu import *
e=Emu('v'); e.load(open('../assets/original/romdata/states/'+sys.argv[1],'rb').read())
def w(r,a): return int(r[a])|int(r[a+1])<<8
seen={}
for f in range(int(sys.argv[2])):
    e.step(['Y'] if f%2 else [])
    if f%300==0: rr=e.ram()[0x7e0000]; print('  f',f,'clock',w(rr,0x19C2),'scene',w(rr,0x19D0),'cam',w(rr,0x19CC),w(rr,0x19CE))
    r=e.ram()[0x7e0000]
    for b in range(0x14CA,0x1E00,0x3A):
        h=w(r,b)
        if 0xC600<=h<=0xC800:
            k=(b,h)
            if k not in seen:
                seen[k]=f; print(f,'clock',w(r,0x19C2),'slot',hex(b),'h',hex(h),'x',w(r,b+0x22),'y',w(r,b+0x26),'$12',w(r,b+0x12),'hp',w(r,b+0x0A),'cam',w(r,0x19CC),w(r,0x19CE),'me',w(r,0x14EC),w(r,0x14F0))
