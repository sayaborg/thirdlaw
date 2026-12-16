import sys; sys.path.insert(0,'.')
from emu import *
e=Emu('v'); e.load(open('../assets/original/romdata/states/'+sys.argv[1],'rb').read())
def w(r,a): return int(r[a])|int(r[a+1])<<8
def sw(v): return v-65536 if v>32767 else v
prev={}; lastsc=None
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7e14d4,'|u1',255)
    k=['A'] if f%20<2 else []
    if f>2300: k=k+['DOWN']+(['B'] if f%8<4 else [])
    e.step(k)
    r=e.ram()[0x7e0000]; clk=w(r,0x19C2); sc=w(r,0x19D0)
    if sc!=lastsc:
        print(f,'scene',sc,'clk',clk); lastsc=sc; open('/tmp/st_sc%d.bin'%sc,'wb').write(e.save())
    cur={b:w(r,b) for b in list(range(0x1578,0x17BC,0x3A))+list(range(0x1286,0x14CA,0x3A))}
    for b,h in cur.items():
        if h and prev.get(b)!=h and (sc!=5 or h!=0xa550):
            print(f,'clk',clk,'sc',sc,hex(b),hex(h),'pos',sw(w(r,b+0x22)),sw(w(r,b+0x26)),'hp',w(r,b+0x0A),'cam',w(r,0x19CC),w(r,0x19CE),'me',w(r,0x14EC),w(r,0x14F0))
    prev=cur
