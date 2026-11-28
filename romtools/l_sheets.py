from emu import *; from mdgfx import *
from PIL import ImageDraw
e=Emu('l'); st0=open('st_l3.bin','rb').read()
def frames(script,every):
    e.load(st0); e.run(2); out=[];k=0
    for keys,n in script:
        for _ in range(n):
            e.step(keys); k+=1
            if k%every==0:
                P=parse(e.save()); sp=[s for s in sprites(P,True) if s['w']==3 and s['h']==4]
                out.append((k,render(P,True),sp))
    return out
def sheet2(name,fr,cols,box=72,scale=3):
    rows=(len(fr)+cols-1)//cols; S=Image.new('RGB',(cols*box*scale,rows*(box*scale+12)),(34,38,52)); d=ImageDraw.Draw(S)
    for i,(k,img,sp) in enumerate(fr):
        cx,cy=(sp[0]['x']+12,sp[0]['y']+16) if sp else (160,112)
        pad=np.zeros((224+2*box,320+2*box,4),np.uint8); pad[box:box+224,box:box+320]=img
        c=Image.fromarray(pad[cy+box-box//2:cy+box+box//2, cx+box-box//2:cx+box+box//2]).resize((box*scale,box*scale),Image.NEAREST)
        x0=(i%cols)*box*scale; y0=(i//cols)*(box*scale+12); S.paste(c,(x0,y0),c); d.text((x0+3,y0+box*scale),f'f{k}',fill=(200,205,215))
    S.save('out/'+name)
sheet2('leynos_walk.png',frames([(('RIGHT',),64)],4),8)
sheet2('leynos_jump_fire.png',frames([(('B',),24),((),24),(('C',),16)],4),8)
