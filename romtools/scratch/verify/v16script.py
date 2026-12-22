# ヴァルケン場面 16 の勝手に進む画面の台本（$19B2 が指すバンク $83 の行：[地図の横, 処理, 値, 値]）を並べ、道の終わり（$84:9127 の行）の画面の横を出す（試作 350）。リポジトリの一番上で python3 romtools/scratch/verify/v16script.py
import sys,struct;sys.path.insert(0,'romtools')
from emu import Emu
d=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
e=Emu('v');e.load(open('assets/original/romdata/states/st_sc16_play.bin','rb').read());e.step([]);r=e.ram()[0x7e0000]
rd=lambda a:struct.unpack_from('<H',r,a)[0]
print({hex(a):hex(rd(a)) for a in (0x19A0,0x19AA,0x19AC,0x19AE,0x19B0,0x19B2,0x19CC,0x19CA)})
p=rd(0x19B2)
for q in range(0x8721,0x8761,8):
    a,b,c,f=struct.unpack_from('<HHhh',d,0x18000+q-0x8000); print(hex(q),a,'$84:%X'%b,c,f)
bc=rd(0x1BC);cam=rd(0x19CC);print('bc',bc,'be',rd(0x1BE),'cam',cam,'decel at cam',cam+(4104-bc)+2048*3+(5228-4104))
