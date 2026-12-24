# ヴァルケン：場面 14・15 の始めに壁から噴き出す炎（$82:D938 が 4 f ごとに出す物。処理 $9DA8）が出た f・時計・地図の横と縦・長さ（検証 605 章、試作 640 の照らし）
# 使い方：python3 romtools/scratch/verify/vwallfire.py st_sc14_s14 260 ／ st_sc15_s15 200
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%sys.argv[1],'rb').read()); live={}
SL=[*range(0x854,0x14CA,0x3A),*range(0x1578,0x2058,0x3A)]
for f in range(int(sys.argv[2])):
    e.step([]); m=bytes(e.ram()[0x7E0000][:0x2100]); W=lambda a:struct.unpack_from('<H',m,a)[0]; S=lambda a:struct.unpack_from('<h',m,a)[0]
    for t in SL:
        ok=W(t)==0x9DA8 
        if ok and t not in live: live[t]=[f,W(0x19C2),S(t+0x22)+S(0x19CC),S(t+0x26)+S(0x19CE),S(t+0x18)/256+0*S(t+0x1a),S(t+0x1a),W(t+6),S(t+0x1c)]
        if not ok and t in live: q=live.pop(t); print('出',q,'長さ',f-q[0],'消',S(t+0x22)+S(0x19CC),S(t+0x26)+S(0x19CE))
