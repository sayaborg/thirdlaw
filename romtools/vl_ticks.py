"""ヴァルケン（SFC）・レイノス（MD）：ゲームの拍（主の処理が 1 回りしたこと）を数える（検証 55）。
  ヴァルケン：$7E00DA。割りこみ $00:87DE が、主の仕事の 1 回りが終わった印 $046A を見た時だけ 1 足す（$00D4 などは毎 f 足す）。
  レイノス：$FF804C。主の 1 回りの終わり（$82A2）で 1 足し、$8868 で縦の帰線（$805C が 0 になる）を待つ。
重い場面では 1 拍が 2 f 以上になる（処理落ち）。f で測った値は拍に直してからプログラムの値と比べる。レイノス2 は l2_ticks.py。
  python3 romtools/vl_ticks.py v|l 状態ファイル … [--f=600]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
ADDR = {'v': 0x00DA, 'l': 0x804C}   # 主記憶（いちばん大きいかたまり）の中の位置。どちらも 16 ビットの下のバイトから
def counter(e):
    r = e.ram(); k = max(r, key=lambda k: len(r[k])); b = r[k]; a = ADDR[e.which]; return b[a] | b[a + 1] << 8
def ticks(e, n):
    """n f 進めて、その間の拍の数を返す（数えが飛んだ f は数えない）。"""
    p = counter(e); t = 0
    for _ in range(n):
        e.step(); v = counter(e); t += 1 if (v - p) & 0xFFFF == 1 else 0; p = v
    return t
if __name__ == '__main__':
    which = sys.argv[1]; n = next((int(a[4:]) for a in sys.argv if a.startswith('--f=')), 600)
    e = Emu(which)
    for st in (a for a in sys.argv[2:] if not a.startswith('--')):
        e.load(open(st, 'rb').read()); e.step()
        print(os.path.basename(st), ticks(e, n), '拍 /', n, 'f')
