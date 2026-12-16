import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from emu import Emu
import numpy as np, wave
e=Emu('v'); e.load(open('/home/claude/work/vcap/st_sc15_s15.bin','rb').read())
for i in range(1200): e.step([]); e.em.get_audio()
base=e.save(); rate=int(e.em.get_audio_rate()); out={}
for n in range(1,128):
    e.load(base); e.data.memory.assign(0x7E19D8,'|u1',n); e.data.memory.assign(0x7E19D9,'|u1',0)
    buf=[]
    for i in range(150): e.step([]); buf.append(e.em.get_audio().copy())
    a=np.concatenate(buf); rms=float(np.sqrt((a.astype(float)**2).mean()))
    if rms>30:
        # 音の終わりで切る
        env=np.abs(a.astype(float)).max(1); idx=np.where(env>200)[0]; end=min(len(a), idx[-1]+rate//10) if len(idx) else len(a); a=a[:end]
        w=wave.open('/home/claude/work/sfx/v_se%02x.wav'%n,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a.astype(np.int16).tobytes()); w.close()
        out[n]=(round(len(a)/rate,2), int(rms))
print(len(out), out)
