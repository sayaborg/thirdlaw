import numpy as np, wave
from scipy.signal import resample_poly, fftconvolve
def mono(a): return resample_poly(a.reshape(-1,2).astype(float).mean(1),1,11)  # ~4 kHz
T={}
for n in range(2,15):
    a=np.fromfile('/home/claude/rom/leynos2/Assault Suit Leynos 2 (Japan) (Track %02d).bin'%n,np.int16); T[n]=mono(a)
for m in range(1,8):
    w=wave.open('/tmp/l2m%d.wav'%m); a=np.frombuffer(w.readframes(w.getnframes()),np.int16); x=mono(a)
    seg=x[len(x)//4:len(x)//4+4*4000]; seg=(seg-seg.mean())/(seg.std()+1e-9); L=len(seg); res=[]
    for n,t in T.items():
        if len(t)<L: continue
        c=fftconvolve(t,seg[::-1],mode='valid'); cs=np.cumsum(np.r_[0,t**2]); cm=np.cumsum(np.r_[0,t]); var=(cs[L:]-cs[:-L])-(cm[L:]-cm[:-L])**2/L
        cn=c/np.sqrt(np.maximum(var,1e-9)*L); k=int(np.argmax(cn)); res.append((round(float(cn[k]),2),n,round(k/4009,1)))
    res.sort(reverse=True); print('任務',m,res[:3])
