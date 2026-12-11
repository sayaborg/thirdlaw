import wave, numpy as np, glob, json
from scipy.signal import resample_poly, fftconvolve
def load(p):
    w=wave.open(p); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2).astype(float); return a, w.getframerate()
res={}
for p in sorted(glob.glob('/home/claude/thirdlaw/assets/original/sound/valken/raw/sc*.wav')):
    a,r=load(p); m=a.mean(1); d=resample_poly(m,1,4); R=r/4   # 8 kHz
    t0=int(25*R); L=int(8*R); seg=d[t0:t0+L]; seg=(seg-seg.mean())/(seg.std()+1e-9)
    best=(0,0)
    x=d[t0+int(15*R):]; c=fftconvolve(x, seg[::-1], mode='valid')
    # 正規化
    cs=np.cumsum(np.r_[0,x**2]); en=np.sqrt(cs[L:]-cs[:-L]+1e-9); cn=c/(en*np.sqrt(L))
    k=int(np.argmax(cn)); lag=(k+int(15*R))/R
    res[p.split('/')[-1]]=dict(lag=round(lag,3), corr=round(float(cn[k]),3), rms=int(a.std()))
    print(p.split('/')[-1], res[p.split('/')[-1]])
json.dump(res,open('/tmp/loops.json','w'))
