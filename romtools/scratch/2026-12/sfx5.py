import sys, wave, os; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
import numpy as np
e=Emu('v'); e.load(open('/home/claude/work/vcap/st_sc09_idle.bin','rb').read())
def clear():
    m=e.data.memory
    for s in list(range(0x1286,0x14CA,0x3A))+list(range(0x1578,0x17BC,0x3A)): m.assign(0x7E0000+s,'|u1',0); m.assign(0x7E0000+s+1,'|u1',0)
for i in range(30): clear(); e.step([]); e.em.get_audio()
base=e.save(); rate=int(e.em.get_audio_rate())
N=int(sys.argv[1]) if len(sys.argv)>1 else 150
def rec(n):
    e.load(base); buf=[]
    for i in range(N):
        clear()
        if i==0 and n:
            r=e.ram()[0x7e0000]; p=int(r[0x100])|int(r[0x101])<<8; x=p+1
            if x==0x114: x=0x104
            m=e.data.memory; m.assign(0x7E0000+x,'|u1',n); m.assign(0x7E0100,'|u1',x&255); m.assign(0x7E0101,'|u1',x>>8)
        e.step([]); buf.append(e.em.get_audio().copy())
    return np.concatenate(buf).astype(float)
a0=rec(0)
def diff(a):
    best=None
    for lag in range(-40,41):
        x=a[max(0,lag):]; y=a0[max(0,-lag):]; L=min(len(x),len(y))-10; d=x[:L]-y[:L]; s=float(np.sqrt((d[:rate//2]**2).mean()))
        if best is None or s<best[0]: best=(s,lag,d)
    return best
s,lag,d=diff(rec(0)); print('same', round(s,1), lag)
os.makedirs('/home/claude/work/sfx',exist_ok=True); found={}
for n in range(1,128):
    s,lag,d=diff(rec(n)); tail=float(np.sqrt((d**2).mean()))
    if tail>20:
        env=np.abs(d).max(1); idx=np.where(env>300)[0]; end=min(len(d), idx[-1]+rate//10) if len(idx) else len(d); dd=np.clip(d[:end],-32768,32767).astype(np.int16)
        w=wave.open('/home/claude/work/sfx/v_se%02x.wav'%n,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(dd.tobytes()); w.close()
        found[hex(n)]=(round(end/rate,2), int(tail), int(np.abs(d[:rate//4]).mean()))
print(len(found), found)
