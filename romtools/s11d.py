import os; os.environ['SCENE']='11'
from shoot import *
import json
ims=[]; e.load(open('st_sc11_play.bin','rb').read())
r=R(); print('自機',P(r),'時計',rd16(r,0x19c2))
for o in sorted(json.load(open('scenes/objects.json'))['11'],key=lambda x:x[1]):
    print(' 砲台',o[1],o[2]); shoot_at(o[1],o[2],n=4000,freeze=1200)
    ims.append(e.img().convert('RGB'))
    if R()[0x19d0]!=11: break
survey(2500,'全部撃ったあと',ims,'s11shot',every=500)
r=R(); print('残り',[desc(r,s) for s in slots(r)])
open('st_sc11_guns_shot.bin','wb').write(e.save())
sheet(ims,'/tmp/s11d.png',cols=9,scale=0.5)
