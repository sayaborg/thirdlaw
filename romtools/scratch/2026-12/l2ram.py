import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()); e.run(30)
R=lambda: np.frombuffer(e.ram(),np.uint8).copy()
a=R()
for nm,v in (('BE',a.view('>u2')),('LE',a.view('<u2'))):
    idx=np.where(v==700)[0]; print(nm,'700 at',[hex(i*2) for i in idx[:20]],len(idx))
# 右へ歩く：32 ビット（両方の並び）で、毎フレーム増え続ける所
snaps=[]
for i in range(40): e.step(['RIGHT']); snaps.append(R())
for nm,dt in (('BE','>i4'),('LE','<i4')):
    S=np.stack([s.view(dt) for s in snaps[8:]]).astype(np.int64); d=np.diff(S,axis=0)
    ok=np.where((d>0).all(0)&(d<0x80000).all(0))[0]
    print(nm,'rising',len(ok),[(hex(i*4),int(S[0,i]),int(d[:,i].min()),int(d[:,i].max())) for i in ok[:24]])
e.img().save('/tmp/l2walk.png'); open('/home/claude/rom/saturn_save/l2_m1_walk.st','wb').write(e.save())
