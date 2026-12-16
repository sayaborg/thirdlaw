"""レイノス2：ゲームの拍（物の処理を 1 回回すこと）を数える（検証 51）。
物 0 の数え r10+15（$0601880F）が 1 拍ごとに 1 増える。重い所では 2 f に 1 拍に落ちる（処理落ち）。
実測を f で数えたときは、この拍に直してからプログラムの値と比べる。
  python3 romtools/l2_ticks.py 状態ファイル名 … [--f=600]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat, SAVE
TICK = 0x0601880F
def ticks(s, n):
    """n f 進めて、その間の拍の数を返す。"""
    p = s.peek8(TICK); t = 0
    for _ in range(n):
        s.step(); v = s.peek8(TICK); t += (v - p) & 255; p = v
    return t
if __name__ == '__main__':
    n = next((int(a[4:]) for a in sys.argv if a.startswith('--f=')), 600)
    s = Sat()
    for st in (a for a in sys.argv[1:] if not a.startswith('--')):
        s.load(open(os.path.join(SAVE.decode(), st), 'rb').read())
        print(st, ticks(s, n), '拍 /', n, 'f')
