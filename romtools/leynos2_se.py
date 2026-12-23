"""レイノス2：効果音を番号で 1 つずつ録る（検証 401 章の頼み方）。音の口の枠 $06004DB4＋4×口に [番号, 1] を書くと、次の f に鳴る。
同じ状態から「書いた走らせ方」と「書かない走らせ方」を録って差を取る（エミュレータは同じに動くので、曲やほかの音は消えて、その音だけが残る）。
CD の曲は差に残るので、音の部分（トラック 2〜14）を 0 にしたディスクの写し leynos2_quiet を使う（リポジトリの外。解析 24）。
  python3 romtools/leynos2_se.py 状態ファイル 出力フォルダ 番号（16 進）…
  番号の頭が ~ の音は、原作が毎 f 頼む音（噴射など）：録る間ずっと毎 f 書く。
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
import numpy as np
PRE = 60   # 状態を読んでから書くまでの f（始めの着地の音などが済むまで。任務 3 の始めはそのあと 600 f 以上、ほかの音が出ない）
SLOT, TAB = 0x06004DB4, 0x06005344
st, out, nums = open(sys.argv[1], 'rb').read(), sys.argv[2], [(int(v.strip('~'), 16), v[0] == '~') for v in sys.argv[3:]]
e = Sat(disc='/home/claude/rom/leynos2_quiet/Assault Suit Leynos 2 (Japan).cue'); e.run(2)
def rec(n, frames=240, hold=False):
    e.load(st); e.run(PRE); e.aud = []; e.rec = True
    if n is not None:
        c = e.peek8(TAB + 4 * n + 1); c = 7 if c > 7 else c   # 口：表の 2 つ目。負なら空いた口（4〜7）
        for t in range(frames if hold else 1):
            for i, v in enumerate((0, n, 0, 1)): e.poke8(SLOT + 4 * c + i, v)
            if hold: e.run(1)
    if not hold: e.run(frames)
    e.rec = False
    return np.concatenate(e.aud).reshape(-1, 2).astype(np.int32)
rec(None); base = rec(None)   # 1 回目は状態を読む前の音が残る
for n, hold in nums:
    a = rec(n, hold=hold); k = min(len(a), len(base)); d = np.clip(a[:k] - base[:k], -32768, 32767).astype(np.int16)
    print('%02x' % n, int(np.sqrt((d.astype(float) ** 2).mean())), int(np.abs(d).max()), flush=True)
    with wave.open('%s/l2_se%02x.wav' % (out, n), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(d.tobytes())
