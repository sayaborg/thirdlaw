"""レイノス2 任務 4 の補給部隊（物 13〜18）が、いつどこに出るか：状態 l2_run_m4_1500 から右へ進み、枠の処理（＋4）と横の位置（中心から px）、画面の中心（$0602F954。1/16 px、1024 px 引く）を、出た f と 100 f ごとに書く。使い方：python3 l2m4join.py [f]"""
import sys, gzip, glob; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(gzip.open(glob.glob('assets/original/romdata/states/**/l2_run_m4_1500.st.gz', recursive=True)[0]).read()); e.run(2)
L = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); on = {}
for f in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1500):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step(['RIGHT'] + ['B'] * (f % 60 < 40)); now = {}; C = L(0x0602F954) / 16 - 1024
    for k in range(13, 19):
        b = 0x06018824 + 120 * k
        if L(b + 4): now[k] = '%08X %.1f' % (L(b + 4), C + e.peek16(b + 32) / 16 - 1024)
    if set(now) != set(on) or f % 100 == 0: print(f, '中心 %.1f' % C, now)
    on = now
