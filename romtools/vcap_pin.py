"""ヴァルケン：物の位置を毎フレーム画面の中 (128, 120) に書き戻して、その物の絵を集める（解析 63）。capture.py・inject.py と、作業のフォルダ（st_v_end_c.bin などのある所）が要る。
  PYTHONPATH=romtools:. python3 vcap_pin.py 状態ファイル 枠(16進) フレーム数"""
import sys, pickle, os
pass
import capture
from inject import e, R, rd16, w16
e.load(open(sys.argv[1],'rb').read()); slot=int(sys.argv[2],16); capture.EVERY=1
for f in range(int(sys.argv[3])):
    w16(slot+0x22,128); w16(slot+0x26,120)
    e.step([]); capture.tick()
    if f==20: e.shot('/tmp/cappin.png')
print({('%d/%s'%k):len(v) for k,v in capture.STORE.items()}, capture.SLOTLAB.get(slot))
pickle.dump(dict(capture.STORE),open('cap/pin_'+sys.argv[2]+'.pkl','wb'))
