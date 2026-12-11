exec(open('/tmp/l2f.py').read().split("for i in range(30)")[0])
from PIL import Image
for i in range(30): e.step([])
st=e.save(); ims=[]
for k in ('B','A','Y','X','L2','R2'):
    e.load(st)
    for f in range(20): e.step([k])
    ims.append(e.img())
S=Image.new('RGB',(352*3,240*2))
for i,im in enumerate(ims): S.paste(im.convert('RGB').resize((352,240)),((i%3)*352,(i//3)*240))
S.save('/tmp/l2btn.png')
