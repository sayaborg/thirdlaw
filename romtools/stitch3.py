from emu import *; from bg import *
e=Emu('v'); e.load(open('st_v2.bin','rb').read()); mem=e.data.memory
WW,WH=2200,1100; world=np.zeros((WH,WW,4),np.uint8); par=[]; bg2=None
def cap():
    global bg2
    st=e.save(); img,pri,r,mode,cg=bgmap(st,0,4); h,v=r['h'],r['v']
    if v>WH-224: return
    H,W=img.shape[:2]; ys=(np.arange(224)+v)%H; xs=(np.arange(256)+h)%W; win=img[np.ix_(ys,xs)]
    dst=world[v:v+224,h:h+256]; m=win[...,3]>0; dst[m]=win[m]
    R,_=regs(blocks(st)['PPU']); par.append((h,v,R[1]['h'],R[1]['v']))
    if bg2 is None: bg2=bgmap(st,1,4)[0]; Image.fromarray(bg2).save('stage1_bg2.png'); print('backdrop color',rgb555(cg[0]))
script=[(('LEFT',),200),(('B',),70),((),80),(('B','RIGHT'),60),((),80),(('RIGHT',),50),(('B',),40),((),60)]
k=0
for keys,n in script:
    for _ in range(n):
        mem.assign(0x7e14f0,'|u1',159); mem.assign(0x7e1954,'|u1',159); e.step(keys); k+=1
        if k%6==0: cap()
ys,xs=np.where(world[...,3]>0); print('extent x',xs.min(),xs.max(),'y',ys.min(),ys.max()); print(par[::12])
x0,y0=int(xs.min()),int(ys.min()); crop=world[y0:ys.max()+1,x0:xs.max()+1]; Image.fromarray(crop).save('stage1_bg1.png')
import json; json.dump(dict(x0=x0,y0=y0,par=par),open('stage1.json','w'))
bg=Image.new('RGB',(crop.shape[1],crop.shape[0]),(60,30,80)); im=Image.fromarray(crop); bg.paste(im,(0,0),im); bg.save('stage1_view.png'); print(bg.size)
