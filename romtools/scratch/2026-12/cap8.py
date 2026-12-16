import sys, pickle
sys.path.insert(0,'/home/claude/thirdlaw/romtools'); sys.path.insert(0,'.')
import capture
from inject import e, R, rd16
e.load(open(sys.argv[1],'rb').read()); capture.EVERY=1
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7e14d4,'|u1',255); e.step(['A'] if f%20<2 else []); capture.tick()
print({('%d/%s'%k):len(v) for k,v in capture.STORE.items()})
pickle.dump(dict(capture.STORE), open('cap/sc8.pkl','wb'))
