import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); print('loaded',flush=True)
for k in range(6):
    e.run(300); im=e.img(); print(e.f, im.size if im else None, int(e.frame.mean()) if e.frame is not None else None, 'ram', len(e.ram()), flush=True)
    if im: im.save('/tmp/sat_%04d.png'%e.f)
print(sorted(set(e.asked))[:40])
