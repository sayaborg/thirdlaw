import wave, numpy as np, glob, json
from scipy.signal import resample_poly, fftconvolve
res={}
for p in sorted(glob.glob('/home/claude/work/bgm_raw/sc*.wav'))+sorted(glob.glob('/home/claude/work/bgm_raw/ly/l_*.wav')):
    w=wave.open(p); r=w.getframerate(); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2).astype(float)
    d=resample_poly(a.mean(1),1,4); R=r/4; best=None
    for t0s in (20,30,40):
        t0=int(t0s*R); L=int(8*R); seg=d[t0:t0+L]; seg=(seg-seg.mean())/(seg.std()+1e-9)
        x=d[t0+int(15*R):]; c=fftconvolve(x,seg[::-1],mode='valid'); cs=np.cumsum(np.r_[0,x**2]); cm=np.cumsum(np.r_[0,x]); var=(cs[L:]-cs[:-L])-(cm[L:]-cm[:-L])**2/L
        cn=c/np.sqrt(np.maximum(var,1e-9)*L); k=int(np.argmax(cn)); lag=(k+int(15*R))/R
        if best is None or cn[k]>best[0]: best=(float(cn[k]),t0s,lag)
    name=p.split('/')[-1][:-4]; res[name]=dict(corr=round(best[0],3),start=best[1],lag=round(best[2],4)); print(name,res[name])
json.dump(res,open('/home/claude/work/bgm_raw/loops.json','w'),indent=1)
