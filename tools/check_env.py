"""解析の環境の確かめ：3 作品を、リポジトリの状態ファイルから実機で 60 フレーム動かす。tools/setup_env.sh が終わりに呼ぶ。
画面が真っ黒か、状態を読めなければ失敗で終わる。"""
import os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(root, 'romtools'))
import numpy as np
from emu import Emu
from saturn_emu import Sat
states = os.path.join(root, 'assets', 'original', 'romdata', 'states')
def read(p):
    with open(p, 'rb') as f: return f.read()
def check(name, em, state):
    em.load(read(state)); em.run(60)
    shades = len(np.unique(np.asarray(em.img()).reshape(-1, 3), axis=0))   # 画面にある色の数
    if shades < 8: sys.exit('%s：画面が出ない（色 %d）' % (name, shades))
    print('%s：動く（画面の色 %d）' % (name, shades))
def one(which):
    if which == 'v': check('ヴァルケン', Emu('v'), os.path.join(states, 'st_s2_inside.bin'))
    if which == 'l': check('レイノス', Emu('l'), os.path.join(states, 'leynos', 'st_stage4_play.bin'))
    if which == 'l2': check('レイノス2', Sat(), '/home/claude/rom/saturn_save/l2_m1_play.st')
if len(sys.argv) > 1: one(sys.argv[1])
else:   # stable-retro は 1 つのプロセスで 1 つの本体しか動かせないので、作品ごとに分ける
    import subprocess
    bad = [w for w in ('v', 'l', 'l2') if subprocess.run([sys.executable, os.path.abspath(__file__), w], stderr=subprocess.DEVNULL if w != 'l2' else None).returncode]
    sys.exit('動かない：' + ' '.join(bad) if bad else 0)
