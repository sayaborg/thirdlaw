# ヴァルケン：全部つまるます（下 4 ビット 8〜F）は「どの面へ押し出すか」を番号で持つ。面の反対側が空いているますを場面ごとに数える（検証 325 章。プ：飛び先の表 $82:8602）
#  8 上（$874B。0x10 が無い時はいつも上）／9 上か右／A 右／B 下か右／C 下（$8723。0x10 が無い時はいつも下）／D 下か左／E 左／F 上か左。98・9C は前の f の縦で上か下を選ぶ
import numpy as np, glob
Z = {0x88: ('下が空き', 1, 0), 0x8C: ('上が空き', -1, 0), 0x8A: ('左が空き', 0, -1), 0x8E: ('右が空き', 0, 1)}
for p in sorted(glob.glob('assets/original/romdata/scenes/*attr.npy')):
    a = np.load(p).astype(int); o = {}
    for v, (n, dr, dc) in Z.items():
        k = 0
        for r, c in zip(*np.where((a & 0x9F) == v)):
            if 0 <= r + dr < a.shape[0] and 0 <= c + dc < a.shape[1] and a[r + dr, c + dc] < 0x80: k += 1
        o['%02X %s' % (v, n)] = '%d／%d' % (k, int(((a & 0x9F) == v).sum()))
    print('場面', int(p[-11:-9], 16), a.shape, o)
