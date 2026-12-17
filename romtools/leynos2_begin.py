"""レイノス2：任務 N（1〜7）を実機で始め、配置の表が主記憶に入った瞬間の主記憶（2 MB）と状態を書き出す。
  python3 romtools/leynos2_begin.py <任務 1〜7> <出力のフォルダ>   → ram0_m<N>.bin（主記憶。16 ビットごとの入れかえを直したもの）と l2_begin_m<N>.st
  rampre_m<N>.bin：その 1 f 前の主記憶。表の読みこみ $0602F9D4 と組の処理の前なので、記録の種類が −4（出しずみ）に書きかわっていない（検証 71 章）。
やり方（解析 11）：$0605DE10 に（任務−1）、$0605DB5D に（任務）を毎フレーム書きつづけながら、決定ボタンで説明と設定の画面を送る。
配置の表の今の組の番地（$0602F95C）が下の主記憶（$002xxxxx）を指したら、そこで書き出す。状態ファイルの置き場（下の SAVE）は各自の環境に合わせる。"""
import sys, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
def main(D, outdir):
    e = Sat(); e.run(2); e.load(open(SAVE + 'l2_main_loaded.st', 'rb').read()); e.run(1); got = [None]; pre = [None]
    def run(n, keys=()):
        for i in range(n):
            e.poke8(0x0605DE10, D - 1); e.poke8(0x0605DB5D, D)
            if got[0] is None: pre[0] = np.frombuffer(e.ram(), dtype='<u2').astype('>u2').tobytes()   # 1 拍前の主記憶（組を処理する前）
            e.step(keys)
            if got[0] is None:
                p = (e.peek16(0x0602F95C) << 16) | e.peek16(0x0602F95E)
                if 0x00200000 <= p < 0x00300000:
                    r = np.frombuffer(e.ram(), dtype='<u2').astype('>u2').tobytes(); o = p & 0xFFFFF
                    if r[o + 8:o + 24] != b'\0' * 16 or r[o + 4:o + 8] != b'\0' * 4:
                        got[0] = p; open('%s/ram0_m%d.bin' % (outdir, D), 'wb').write(r); open('%s/rampre_m%d.bin' % (outdir, D), 'wb').write(pre[0]); open('%s/l2_begin_m%d.st' % (outdir, D), 'wb').write(e.save()); print('任務 %d：表の番地 %X' % (D, p))
    run(300)
    for k in range(13): run(6, ['B']); run(110)
    for k in range(4): run(6, ['B']); run(150)
    for k in range(5): run(4, ['DOWN']); run(14)
    run(6, ['B']); run(300)
    for j in range(10):
        if got[0]: break
        run(6, ['B']); run(100)
if __name__ == '__main__': main(int(sys.argv[1]), sys.argv[2])
