import sys, os
sys.path.insert(0,'/home/claude/thirdlaw/romtools'); sys.path.insert(0,'.')
from inject import e, R, rd16, inject, w16
tpl=int(sys.argv[2],16); st=sys.argv[1]; x,y=int(sys.argv[3]),int(sys.argv[4]); ex={0x12:1}
for kv in (sys.argv[5] if len(sys.argv)>5 else '').split(','):
    if kv: k,v=kv.split('='); ex[int(k,16)]=int(v,16)
e.load(open(st,'rb').read()); e.run(2); r=R()
slot=[s for s in range(0x1578,0x1800,0x3a) if rd16(r,s)==0][0]
inject(slot,tpl,x,y,ex)
for f in range(40):
    w16(slot+0x22,x); w16(slot+0x26,y); w16(slot+0x0A,300); e.step([])
    if f in (10,25,39) or os.environ.get("ALL"): im=e.img(); im.resize((im.width*2,im.height*2),0).save('/tmp/inj_%s_%d.png'%(sys.argv[2],f))
print('handler %04X'%rd16(R(),slot))
