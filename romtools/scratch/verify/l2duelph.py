"""検証 228：試合の相手（物体 112）の段ごとの長さを、入った時の絵の並び（r11＋32 ＝ 物体 ＋40）と入る前の縦の速さとともに数える（実）。
  python3 l2duelph.py f数 状態 段…（段は下 4 桁の 16 進。一時停止を START で解き、自機は 90 f ごとに左右へ、耐久は毎 f 戻す）"""
import sys, os, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
OT = 0x06018824
e = Sat(); e.run(2)
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v & 0x8000 else v
e.load(open(SAVE + sys.argv[2], 'rb').read()); e.run(1)
while e.peek16(0x06018A58) & 0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
want = {int(x, 16) for x in sys.argv[3:]} or None   # 段を書かなければ全部（検証 230）
b = OT + 120 * int(os.environ.get('OBJ', '112'));   # 検証 231：環境変数 OBJ で物の番号を選ぶ
ps = None; t = 0; res = collections.defaultdict(collections.Counter); pvy = 0; info = None
for f in range(int(sys.argv[1])):
    e.poke8(OT + 120 * 3 + 0x1C, 700 >> 8); e.poke8(OT + 120 * 3 + 0x1D, 700 & 255)
    e.step(['RIGHT'] if os.environ.get('RIGHT') and f < int(os.environ['RIGHT']) else (['A'] if f % 20 < 3 else []) if os.environ.get('RIGHT') else ['LEFT'] if (f // 90) % 2 else ['RIGHT'])   # 検証 232：RIGHT＝n なら n f 右へ歩いてから立ち、20 f ごとに A（会話を送る）
    s = L(b) & 0xFFFF
    if s != ps:
        if (want is None or ps in want) and info: res[('%04X' % ps, '%08X' % info[0], '重い' if info[1] >= 96 else '')][t] += 1
        t = 0; info = (L(b + 40), pvy)
    t += 1; ps = s; pvy = s16(e.peek16(b + 18))
for k, v in sorted(res.items()): print(k, sorted(v.items()))
