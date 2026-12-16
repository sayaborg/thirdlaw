import wave, numpy as np, glob
from scipy.signal import resample_poly, fftconvolve
def load(p):
    w=wave.open(p); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2).astype(float); return resample_poly(a.mean(1),1,8)  # 4 kHz
fs=sorted(glob.glob('/home/claude/thirdlaw/assets/original/sound/valken/raw/sc*.wav')); D={f.split('/')[-1][2:4]:load(f) for f in fs}; R=4005
ks=sorted(D)
for i,a in enumerate(ks):
    seg=D[a][40*R:48*R]; seg=(seg-seg.mean())/(seg.std()+1e-9); L=len(seg)
    out=[]
    for b in ks:
        if b==a: continue
        x=D[b]; c=fftconvolve(x,seg[::-1],mode='valid'); cs=np.cumsum(np.r_[0,x**2]); en=np.sqrt(cs[L:]-cs[:-L]+1e-9); cn=c/(en*np.sqrt(L))
        m=float(cn.max())
        if m>0.6: out.append((b,round(m,2)))
    print(a, out)
