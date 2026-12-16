"""レイノス2：地面の高さを実機で測る（地形の当たりのデータの持ち方が未読なので、その代わり）。
自機の位置（$060189FC 横、$06018A00 縦。32 ビット、1/16 px）を書きかえて少しずつ右へ運び、そのたびに上から落として、止まった高さを記録する。
カメラが付いてこられるように、状態を読み直さずに続けて運ぶ（遠くへ一度に置くと、当たりが働かない所があった）。
  python3 romtools/leynos2_terrain.py <状態ファイル> <始めの x> <終わりの x> <刻み> <始めの y> <出力 json>
分かるのは「上から落ちて最初に止まる面」だけ。ひさし・ほら穴・すり抜けの足場の下は分からない。重力 0 の任務（5〜7）では使えない。"""
import sys, json
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from saturn_emu import Sat
def main(st, x0, x1, step, y0, outp, up=140):
    e = Sat(); e.run(2); e.load(open(st, 'rb').read()); e.run(1)
    def p16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
    def p32(a, v): p16(a, (v >> 16) & 0xFFFF); p16(a + 2, v & 0xFFFF)
    def gy(): return ((e.peek16(0x06018A00) << 16) | e.peek16(0x06018A02)) // 16
    out = []; prev = y0
    for x in range(x0, x1, step):
        for tries in range(6):
            top = prev - up - tries * 220
            if top < 16: top = 16
            p32(0x060189FC, x * 16); p32(0x06018A00, top * 16); p16(0x0601899C, 0); p16(0x0601899E, 0)
            last = None; same = 0; y = top
            for t in range(500):
                p32(0x060189FC, x * 16); p16(0x0601899C, 0); p16(0x060189A8, 700)
                e.step(['B'] if t % 16 < 3 else [])
                y = gy()
                same = same + 1 if y == last else 0; last = y
                if same >= 10 and y != top: break
            if y - prev < 260 or top <= 16: break      # 大きく落ちたときは「岩の中から落ちた」と見て、もっと上からやり直す
        out.append([x, y, tries]); prev = y
        if len(out) % 25 == 0: print(out[-25:], flush=True)
    json.dump(out, open(outp, 'w')); print('done')
if __name__ == '__main__':
    a = sys.argv; main(a[1], int(a[2]), int(a[3]), int(a[4]), int(a[5]), a[6])
