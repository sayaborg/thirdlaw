import sys,time; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image
e=Sat(); t=time.time(); e.run(1500); print('fps %.0f'%(1500/(time.time()-t)))
shots=[]
for k in range(4):
    e.run(6,['START']); e.run(294); shots.append(e.img().resize((330,240)))
st=e.save(); print('state bytes',len(st)); e.run(60); e.load(st); e.run(1); print('load ok')
o=Image.new('RGB',(330*4,240))
for i,s in enumerate(shots): o.paste(s,(330*i,0))
o.save('/tmp/sat_title.png'); open('/home/claude/rom/saturn_save/l2_after_start.st','wb').write(st)
