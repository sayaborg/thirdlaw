import sys,glob,os,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image
e=Sat(); e.run(2)
files={os.path.basename(f):open(f,'rb').read() for f in sorted(glob.glob('/home/claude/work/l2/disc/DIR01/*.BIN'))}
H=0x100000
ims=[]
for m in range(2,8):
    e.load(open('/home/claude/rom/saturn_save/l2_try_m%d.st'%m,'rb').read()); e.run(1)
    r=np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes()
    print('M%d'%m, 'A0000:',r[H+0xA0000:H+0xA0010].hex(), 'state',r[H+0x60654:H+0x6065C].hex())
    for n,d in files.items():
        k=min(len(d),0x8000); same=sum(1 for i in range(0,k,16) if d[i:i+16]==r[H+0xA0000+i:H+0xA0010+i])
        if same*16/k>0.5: print('   match %s %.2f'%(n,same*16/k))
    cnt={}
    for i in range(257):
        o=r[H+0x18824+i*120:H+0x18824+(i+1)*120]
        h=int.from_bytes(o[:4],'big')
        if h: cnt.setdefault(h,[]).append(i)
    print('  ', {('%08X'%h):len(v) for h,v in sorted(cnt.items())})
    open('/tmp/l2ram_m%d.bin'%m,'wb').write(r)
    ims.append(e.img().resize((330,240)))
o=Image.new('RGB',(990,480)); [o.paste(s,(330*(i%3),240*(i//3))) for i,s in enumerate(ims)]; o.save('/tmp/l2w.png')
