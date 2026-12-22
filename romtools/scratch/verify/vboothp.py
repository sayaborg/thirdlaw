# ヴァルケン：電源を入れてからステージ1 の始めまで進め、自機の耐久が何から始まり、いつ減るかを見る（検証 363 章）。使い方：python3 romtools/scratch/verify/vboothp.py [フレーム]
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
N=int(sys.argv[1]) if len(sys.argv)>1 else 9000
e=Emu('v'); e.em.reset() if hasattr(e.em,'reset') else None
W=lambda a:struct.unpack_from('<H',e.ram()[0x7E0000],a)[0]
last=None; t0=None
for f in range(N):
    e.step(['START'] if f%60<3 and not W(0x14CA) else (['A'] if f%20<8 and W(0x14CA) else []))
    now=(W(0x19D0),W(0x14D4),W(0x01FA))
    if now!=last: print('f',f,'場面 %d 耐久 %d 残り %d'%now,'処理 %04X'%W(0x14CA),'時計',W(0x19C2),'位置',W(0x14EC)+W(0x19CC),W(0x14F0)+W(0x19CE))
    last=now
