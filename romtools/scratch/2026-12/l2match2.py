import numpy as np, wave
from scipy.signal import resample_poly, fftconvolve
def mono(a): return resample_poly(a.reshape(-1,2).astype(float).mean(1),1,11)
T={n:mono(np.fromfile('/home/claude/rom/leynos2/Assault Suit Leynos 2 (Japan) (Track %02d).bin'%n,np.int16)) for n in range(2,15)}
pre={}
for n,t in T.items(): pre[n]=(np.cumsum(np.r_[0,t**2]),np.cumsum(np.r_[0,t]))
for m in (2,4,5,6):
    import os; p='/home/claude/work/bgm_raw/l2m%d.wav'%m; p=p if os.path.exists(p) else '/tmp/l2m%d.wav'%m; w=wave.open(p); x=mono(np.frombuffer(w.readframes(w.getnframes()),np.int16)); best=[]
    for st in range(0,len(x)-12000,40000):
        seg=x[st:st+12000]; 
        if seg.std()<50: continue
        seg=(seg-seg.mean())/seg.std(); L=len(seg)
        for n,t in T.items():
            c=fftconvolve(t,seg[::-1],mode='valid'); cs,cm=pre[n]; var=(cs[L:]-cs[:-L])-(cm[L:]-cm[:-L])**2/L
            cn=c/np.sqrt(np.maximum(var,1e-9)*L); k=int(np.argmax(cn)); best.append((round(float(cn[k]),2),n,round(st/4009,1),round(k/4009,1)))
    best.sort(reverse=True); print('任務',m,best[:3])
