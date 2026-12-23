import numpy as np, json, sys
from emu import *
from blk import *
from maprender import render
from PIL import Image
e=Emu('v')
def rd(r,a): return r[a]|(r[a+1]<<8)
def extract(stbytes):
    e.load(stbytes); e.run(2); st=e.save(); r=e.ram()[0x7e0000]; ram=np.frombuffer(r,np.uint8)
    W=rd(r,0x1a50); H=(rd(r,0x1a4e)+224)//16
    if W==0 or W*H>50176: return None
    N=W*H; lo=ram[0x12b92:0x12b92+N].astype(int); bits=np.unpackbits(ram[0x11312:0x11312+(N+7)//8])[:N].astype(int)
    raw=(lo|(bits<<8)).reshape(H,W); attr=ram[0x11112:0x11312].astype(int)[raw]
    img=render(st,raw)   # ブロックの絵の表は $7F0112 + 8×番号（blk.py の blocktable）
    return dict(W=W,H=H,raw=raw,attr=attr,img=img,scene=int(r[0x19d0]),cam=(rd(r,0x1bc),rd(r,0x1be)),player=(rd(r,0x14ec),rd(r,0x14f0)))
if __name__=='__main__':
    info={}
    files=[(0,'st_v2.bin')]+[(s,f'st_sc{s:02x}_23.bin') for s in range(1,0x12)]
    for sc,f in files:
        x=extract(open(f,'rb').read())
        if x is None: print(hex(sc),'no map'); continue
        im=Image.fromarray(x['img']); bg=Image.new('RGB',im.size,(40,24,56)); bg.paste(im,(0,0),im); bg.save(f'scenes/scene_{sc:02x}.png')
        np.save(f'scenes/scene_{sc:02x}_raw.npy',x['raw']); np.save(f'scenes/scene_{sc:02x}_attr.npy',x['attr'])
        # 当たりを重ねた絵
        a=np.array(bg).astype(float)*0.6; A=np.kron(x['attr'],np.ones((16,16),int))
        a[(A!=0)&(A!=0x82)]=a[(A!=0)&(A!=0x82)]*0.6+np.array([0,255,90])*0.4; a[A==0x82]=a[A==0x82]*0.4+np.array([255,230,0])*0.6
        Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f'scenes/scene_{sc:02x}_col.png')
        from collections import Counter
        info[sc]=dict(W=x['W'],H=x['H'],px=[x['W']*16,x['H']*16],cam=x['cam'],player=x['player'],attrs={hex(k):v for k,v in Counter(x['attr'].flatten().tolist()).most_common(40)})
        print(hex(sc),x['W'],x['H'],'cam',x['cam'],'nonblank',int((x['raw']!=0).mean()*100),'%','solid',int((x['attr']!=0).mean()*100),'%',flush=True)
    json.dump(info,open('scenes/info.json','w'),indent=1)
