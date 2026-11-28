from emu import *; from snesgfx import *; from exp import pos_v
from PIL import ImageDraw
e=Emu('v'); st0=open('st_v2.bin','rb').read()
def frames(script,every):
    e.load(st0); e.run(2); out=[];k=0
    for keys,n in script:
        for _ in range(n):
            e.step(keys); k+=1
            if k%every==0:
                P=parse2(e.save()); obs=[o for o in obj_list(P,3) if o['pal'] in (0,1) and o['y']<224 and o['i']<8]
                img=render2(P,3,0x4000,0,sel=lambda o:o['pal'] in (0,1,2,3))
                out.append((k,img,obs,pos_v(e)))
    return out
def sheet2(name,fr,cols,box=72,scale=3,title=''):
    rows=(len(fr)+cols-1)//cols; S=Image.new('RGB',(cols*box*scale,rows*(box*scale+12)),(34,38,52)); d=ImageDraw.Draw(S)
    for i,(k,img,obs,p) in enumerate(fr):
        if obs: cx=int(np.mean([o['x'] for o in obs]))+8; cy=int(np.mean([o['y'] for o in obs]))+8
        else: cx,cy=128,112
        pad=np.zeros((224+2*box,256+2*box,4),np.uint8); pad[box:box+224,box:box+256]=img
        c=Image.fromarray(pad[cy+box-box//2:cy+box+box//2, cx+box-box//2:cx+box+box//2]).resize((box*scale,box*scale),Image.NEAREST)
        x0=(i%cols)*box*scale; y0=(i//cols)*(box*scale+12); S.paste(c,(x0,y0),c)
        d.text((x0+3,y0+box*scale),f'f{k} x{p[0]} y{p[1]}',fill=(200,205,215))
    S.save('out/'+name)
sheet2('valken_walk.png',frames([(('LEFT',),96)],4),8)
sheet2('valken_jump.png',frames([(('B',),12),((),52)],4),8)
sheet2('valken_dash.png',frames([(('A','LEFT'),48),((),48)],4),8)
sheet2('valken_hover_fire.png',frames([(('B','Y'),40),(('Y','UP'),24)],4),8)
