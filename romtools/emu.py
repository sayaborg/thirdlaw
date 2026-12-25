import os
import warnings; warnings.filterwarnings('ignore')
import stable_retro as retro, numpy as np
from PIL import Image
GEN=["B","A","MODE","START","UP","DOWN","LEFT","RIGHT","C","Y","X","Z"]
SNES=["B","Y","SELECT","START","UP","DOWN","LEFT","RIGHT","A","X","L","R"]
ROM = {
    'l': os.environ.get('LEYNOS_ROM', '/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md'),
    'v': os.environ.get('VALKEN_ROM', '/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc'),
}
class Emu:
    def __init__(s,which):
        s.which=which; s.em=retro.RetroEmulator(ROM[which]); s.btn=GEN if which=='l' else SNES
        s.data=retro.data.GameData(); s.em.configure_data(s.data); s.f=0
    def step(s,keys=()):
        m=np.zeros(len(s.btn),np.uint8)
        for k in keys: m[s.btn.index(k)]=1
        s.em.set_button_mask(m,0); s.em.step(); s.data.update_ram(); s.f+=1
    def run(s,n,keys=()):
        for _ in range(n): s.step(keys)
    def tap(s,key,hold=4,wait=20): s.run(hold,[key]); s.run(wait)
    def img(s): return Image.fromarray(s.em.get_screen())
    def shot(s,name): s.img().save(name)
    def ram(s):
        b=s.data.memory.blocks; return {k:bytes(b[k]) for k in b}
    def save(s): return s.em.get_state()
    def load(s,st): s.em.set_state(st)
def sheet(imgs,cols,name,scale=1):
    w,h=imgs[0].size; rows=(len(imgs)+cols-1)//cols
    S=Image.new('RGB',(w*cols,h*rows))
    for i,im in enumerate(imgs): S.paste(im,((i%cols)*w,(i//cols)*h))
    if scale!=1: S=S.resize((int(S.width*scale),int(S.height*scale)),Image.NEAREST)
    S.save(name)
