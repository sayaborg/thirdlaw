import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open(sys.argv[1] if len(sys.argv) > 1 else 'm1.st','rb').read()
out=[]
combos=[['Y'],['L'],['R'],['L2'],['R2'],['SELECT'],['X'],['B','Y'],['B','L2'],['B','R2'],['B','DOWN'],['Y','DOWN'],['L2','R2'],['B','X']]
for c in combos:
    e.load(st); e.run(10)
    for k in range(4): e.run(8,c); e.run(30)
    out.append(e.img().crop((140,10,260,42)))
from PIL import Image, ImageDraw
W=Image.new('RGB',(240,32*len(out)))
for i,im in enumerate(out): W.paste(im,(0,32*i)); ImageDraw.Draw(W).text((125,32*i+10),'+'.join(combos[i]),fill=(255,255,0))
W.resize((480,64*len(out))).save('hud3.png')
