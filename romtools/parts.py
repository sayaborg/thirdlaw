from emu import *; from snesgfx import *
from PIL import ImageDraw
e=Emu('v'); st0=open('st_v2.bin','rb').read()
def grab(script,every):
    e.load(st0); e.run(2); out=[];k=0
    for keys,n in script:
        for _ in range(n):
            e.step(keys); k+=1
            if k%every==0:
                P=parse2(e.save()); obs=[o for o in obj_list(P,3) if o['pal'] in (0,1,2,3) and o['y']<224]
                out.append((k,P,obs))
    return out
def part(P,o):
    return render2(P,3,0x4000,0,sel=lambda q:q['i']==o['i'])
if __name__=='__main__':
    fr=grab([((),4),(('LEFT',),96)],8)
    for k,P,obs in fr[:4]: print(k,[(o['i'],o['x'],o['y'],hex(o['name']),o['pal'],o['size'],o['hf'],o['pri']) for o in obs])
    # sheet: each row a frame, each column one OAM part cropped 40x40 at its position
    S=Image.new('RGB',(6*40*4,len(fr)*40*4),(34,38,52))
    for r,(k,P,obs) in enumerate(fr):
        for c,o in enumerate(obs[:6]):
            img=part(P,o); pad=np.zeros((224+80,256+80,4),np.uint8); pad[40:264,40:296]=img
            y0=((o['y']+1)&0xff); cr=Image.fromarray(pad[y0+40-4:y0+40+36,o['x']+40-4:o['x']+40+36]).resize((160,160),Image.NEAREST)
            S.paste(cr,(c*160,r*160),cr)
    S.save('parts_walk.png')
