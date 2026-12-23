"""ヴァルケン：背景の音が消せない場面の効果音を録る（試作 467）。同じ状態から 2 回進め、片方にだけ音を頼み、録った 2 つの差を取る（ほかの音は同じに鳴るので消える）。
  python3 -W ignore romtools/valken_se_diff.py 状態ファイル 出力フォルダ 番号[:f] …   番号の頭の q は 2 つ目の行列（valken_se.py と同じ）
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, wave; sys.path[:0] = [__import__('os').path.dirname(__import__('os').path.abspath(__file__))]
from emu import Emu
import numpy as np
S = open(sys.argv[1], 'rb').read(); e = Emu('v'); M = e.data.memory
def rec(v, n):
    e.load(S); out = []
    for f in range(20 + n):
        M.assign(0x7E0124, '|u1', 1); M.assign(0x7E14D4, '|u1', 255)
        if f == 20 and v:
            Q = v[0] == 'q'; W, A, Z = (0x12B, 0x12F, 0x13F) if Q else (0x100, 0x104, 0x114); r = e.ram()[0x7E0000]; x = (r[W] | r[W + 1] << 8) + 1; x = A if x == Z else x
            M.assign(0x7E0000 + x, '|u1', int(v.lstrip('q'), 16)); M.assign(0x7E0000 + W, '|u1', x & 255); M.assign(0x7E0001 + W, '|u1', x >> 8)
        e.step([]); out.append(e.em.get_audio().astype(int))
    return np.concatenate(out[20:])
for a in sys.argv[3:]:
    v, _, n = a.partition(':'); n = int(n or 180); p, q = rec(v, n), rec('', n); k = min(len(p), len(q)); d = np.clip(p[:k] - q[:k], -32768, 32767).astype('<i2')
    w = wave.open('%s/se%s.wav' % (sys.argv[2], v), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(int(e.em.get_audio_rate())); w.writeframes(d.tobytes()); w.close()
    r = int(e.em.get_audio_rate()) // 2; print(v, '0.5 秒ごとの大きさ', [int(np.sqrt((d[i:i + r].astype(float) ** 2).mean())) for i in range(0, k, r)])
