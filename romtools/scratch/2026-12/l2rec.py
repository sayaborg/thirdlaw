import sys, numpy as np, wave
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st=sys.argv[1]; out=sys.argv[2]
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(int(sys.argv[4]) if len(sys.argv)>4 else 30)
e.rec=True; e.aud=[]
for i in range(int(sys.argv[3]) if len(sys.argv)>3 else 600):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([])
a=np.concatenate(e.aud) if e.aud else np.zeros(2,np.int16)
w=wave.open(out,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(a.tobytes()); w.close(); print(st, len(a)//2/44100, 's rms', int(a.astype(float).std()))
