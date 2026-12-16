import warnings; warnings.filterwarnings('ignore')
import stable_retro as retro, numpy as np, sys
from PIL import Image
em=retro.RetroEmulator('/home/claude/rom/leynos2/Assault Suit Leynos 2 (Japan).cue')
print('loaded', flush=True)
for i in range(int(sys.argv[1])):
    em.step()
    if i%300==299:
        s=em.get_screen(); print(i, s.shape, int(s.mean()), flush=True); Image.fromarray(s).save('/tmp/sat_%04d.png'%i)
