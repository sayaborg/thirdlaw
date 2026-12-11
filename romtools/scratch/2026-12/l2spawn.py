import sys,struct,json,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image
st=sys.argv[1]; tag=sys.argv[2]; N=int(sys.argv[3]); mode=sys.argv[4] if len(sys.argv)>4 else 'r'
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
H=0x100000; cur={}; ims=[]; ground={}
def ram(): return np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes()
def w(r,a): return struct.unpack('>H',r[H+a:H+a+2])[0]
f=open('/tmp/l2s/%s.log'%tag,'w')
lastx=None; stuck=0; best=-1; jump=0
for t in range(N):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    keys=[]
    if mode!='s': keys.append('LEFT' if mode=='l' else 'RIGHT')
    if t%8<4: keys.append('B')
    if jump>0:
        jump-=1
        if jump>62 or (jump<56 and jump%20>3): keys.append('A')
    e.step(keys)
    if t%2==0:
        r=ram(); px=w(r,0x189FE); py=w(r,0x18A02); stt=w(r,0x1897C)
        if t%30==0:
            if lastx is not None and abs(px-lastx)<32: stuck+=1
            else: stuck=0
            lastx=px
            if stuck>=3 and jump==0: jump=90
        if stt in (0,2,4,5): ground[px//256]=py//16
        for i in range(257):
            a=0x18824+i*120; p,sb=struct.unpack('>II',r[H+a:H+a+8])
            if 0x060A0000<=sb<0x060B0000:
                if cur.get(i,(0,))[0]!=sb:
                    ox=w(r,a+0x20); oy=w(r,a+0x22)
                    rec=dict(ev='new',t=t,i=i,sub='%X'%sb,scr='%X'%p,px=px//16,py=py//16,wx=(px+ox-0x4000)//16,wy=(py+oy-0x4000)//16,raw=r[H+a:H+a+120].hex())
                    f.write(json.dumps(rec)+'\n'); cur[i]=(sb,t)
            elif i in cur:
                f.write(json.dumps(dict(ev='end',t=t,i=i,sub='%X'%cur[i][0],life=t-cur[i][1]))+'\n'); del cur[i]
        if t%120==0: f.write('#%d %d %d st%d m%s grav%d\n'%(t,px//16,py//16,stt,r[H+0x60654:H+0x6065C].hex(),w(r,0x2532C))); f.flush()
    if t%300==150: ims.append(e.img().resize((330,240)))
    if t%1500==1499: open('/home/claude/rom/saturn_save/l2_run_%s_%d.st'%(tag,t+1),'wb').write(e.save())
f.write('G'+json.dumps(sorted(ground.items()))+'\n'); f.close()
c=6; o=Image.new('RGB',(330*c,240*((len(ims)+c-1)//c))); [o.paste(s,(330*(i%c),240*(i//c))) for i,s in enumerate(ims)]; o.save('/tmp/l2s/%s.png'%tag)
print('done')
