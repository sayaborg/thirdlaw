import sys,collections,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
EP={0x06020ADE,0x06021AF0,0x06034EC8,0x06034F18,0x06035380,0x06036528,0x06036C04,0x06036E8C,0x06036F34,0x06036F58}
OT=0x06018824
for st in sys.argv[2:]:
    e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
    c=collections.Counter()
    for f in range(int(sys.argv[1])):
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['B'] if f%20<10 else [])
        if f%5: continue
        b=bytearray(e.ram()[0x100000:0x100000+0x40000]); b[0::2],b[1::2]=b[1::2],b[0::2]
        for k in range(0,300):
            h=struct.unpack_from('>I',b,OT+120*k+4-0x06000000)[0]
            if h in EP: c[('%08X'%h, '%08X'%struct.unpack_from('>I',b,OT+120*k-0x06000000)[0], k//50*50)]+=1
    print(st, sorted(c.items())[:30],flush=True)
