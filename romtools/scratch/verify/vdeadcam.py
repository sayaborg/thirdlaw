# ヴァルケン：勝手に進む画面・追う画面で、やられたあとカメラ（$19CC・$19CE）が進むか（検証 566 章）。使い方：python3 vdeadcam.py 状態…
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v')
for st in sys.argv[1:]:
    for kill in (0,1):
        try: e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read())
        except Exception: print(st,'無い'); break
        o=[]; f0=None; n=0
        for f in range(900):
            m=bytes(e.ram()[0x7E0000]); W=lambda a:struct.unpack_from('<H',m,a)[0]; c=W(0x19C2)
            if f0 is None: e.data.memory.assign(0x7E14D4,'<u2',256)
            if f>=60 and f0 is None and c!=c0: 
                if kill: e.data.memory.assign(0x7E14D4,'<u2',0)
                f0=f
            c0=c; e.step(['A'] if f0 is None and f%40<2 else ['RIGHT'] if f0 is None or not kill else [])
            if f0 is not None and (f-f0)%16==0: m=bytes(e.ram()[0x7E0000]); o.append('%d:%d,%d 自機%d,%d %04X'%(f-f0,W(0x19CC),W(0x19CE),W(0x14EC),W(0x14F0),W(0x14CA)))
            if f0 is not None and f-f0>112: break
        print(st,'倒す' if kill else '倒さない',*o,flush=True)
