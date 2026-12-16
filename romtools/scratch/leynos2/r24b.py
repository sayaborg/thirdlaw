"""倒した量の 1/4 の上乗せ（coverage R24）の印（自機の r11＋0 のビット 2 ＝ 値 4）：どのボタンで切りかわるか。python3 r24b.py l2_play_m5_3000.st
$0602D676 が、設定 $060FB7F4 のボタンが押された瞬間（gbr＋68）に、印を反転する（xor #4）。ボタンを 1 つずつ 10 フレーム押して離し、印を見る。（レイノス2 解析 56。状態は /home/claude/rom/saturn_save/）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
print('設定の語 $060FB7F0〜F6',['%04X'%e.peek16(0x060FB7F0+i) for i in (0,2,4,6)])
bit=lambda: (e.peek16(0x06018994)>>8)&4
for k in ['B','Y','A','X','L','R','UP','DOWN','LEFT','RIGHT','L2','R2','B','B']:
    b0=bit()
    for f in range(10): e.poke8(0x060189A8,2); e.step([k])
    for f in range(10): e.step([])
    print(k,'印',b0,'→',bit())
