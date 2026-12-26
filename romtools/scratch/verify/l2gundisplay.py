"""レイノス2 の MG-100。押し始めを 1 とし、消費・弾の登録・描画命令・表示を区別する。

同じ保存状態から B の有無だけを変える。初弾の絵が収まる矩形内で最初に画素が違う
時刻を数える。エミュレーターが出力する画像までの測定で、実機の表示遅延は含まない。
"""
import numpy as np

from l2gunpose import W, e, level, parse, cmds, SHOT


def measure(name):
    W.load('l2_' + name + '.st')
    e.run(2)
    W.setslot(2, 11)
    W.fix_launch_offset()
    W.fix_launch_spread()
    for _ in range(56):
        level([])
    state = e.save()
    quiet = []
    for _ in range(8):
        level([])
        quiet.append(np.asarray(e.img().convert('RGB')).copy())
    e.load(state)
    ammo = W.slot(2)[4]
    spent = registered = issued = region = None
    first_x = left = None
    for f, ref in enumerate(quiet, start=1):
        level(['B'] if f <= 2 else [])
        if spent is None and W.slot(2)[4] < ammo:
            spent = f
        if registered is None:
            for n, (proc, _, x, _) in W.objs().items():
                if 33 <= n <= 80 and proc == SHOT:
                    registered = f
                    first_x = x - W.s16(e.peek16(0x060189AC)) / 16
                    break
        if issued is None:
            for cmd in cmds(parse(e.save())[0]):
                if cmd['src'] == 0xE5E0 and (cmd['w'], cmd['h']) == (8, 2):
                    issued = f
                    # 有効画面 320×224 は出力画像の中央。水平弾の左上と右下を使う。
                    dy, dx = (ref.shape[0] - 224) // 2, (ref.shape[1] - 320) // 2
                    (x, y), (u, v) = cmd['xy'][0], cmd['xy'][2]
                    if not (0 <= x < u <= 320 and 0 <= y < v <= 224):
                        raise RuntimeError(f'{name} の初弾が画面内にない')
                    left = x
                    region = np.s_[y + dy:v + dy, x + dx:u + dx]
                    break
        if region is not None and not np.array_equal(ref[region], np.asarray(e.img().convert('RGB'))[region]):
            return spent, registered, issued, f, first_x, left
    raise RuntimeError(f'{name} で初弾を確認できない')


if __name__ == '__main__':
    print('保存状態 消費 登録 描画命令 初弾の領域に画素差 登録時の横位置(自機基準) 初回描画の左端(画面px)')
    for stage in ('m1_play', 'go_m7'):
        row = measure(stage)
        print(stage, *row)
        # 登録時の移動量が違う面でも初回の表示位置は一致する。
        assert row[2:4] == (3, 5) and row[-1] == 215, row
