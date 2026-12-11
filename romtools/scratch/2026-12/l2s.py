exec(open('/tmp/l2f.py').read().split("for i in range(30)")[0])
from PIL import Image
for i in range(30): e.step([])
st=e.save(); ims=[]
for k in ('L','R','Y','SELECT'):
    e.load(st); e.run(6,[k]) if hasattr(e,'run') else None
    for f in range(6): e.step([k])
    for f in range(20): e.step([])
    for f in range(30): e.step(['B'])
    ims.append(e.img())
S=Image.new('RGB',(352*2,240*2))
for i,im in enumerate(ims): S.paste(im.convert('RGB').resize((352,240)),((i%2)*352,(i//2)*240))
S.save('/tmp/l2sw.png')
