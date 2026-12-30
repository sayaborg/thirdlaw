"""ガンハザード 面 8-1（市長の館。最初の訪問）：館の奥で市長ホセと話し、襲ってきた機体を退けるまで
  /tmp/venv/bin/python romtools/scratch/verify/ghmanor.py start → デバッグ画面から始めた状態 /tmp/ghmanor_in.st
  /tmp/venv/bin/python romtools/scratch/verify/ghmanor.py go    → 終わりまで。段ごとの状態を /tmp/ghmanor_<段>.st、会話の頁を /tmp/ghmanor_talk.npy に残す
湧く敵は、画面の左端が 1280 より左の間だけ出る。館の奥で待っていても来ないので、段 7 になったら左へ戻る"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplant import songs, things
from ghplay import SUIT, Play, cam, two, u
from gunhazard import Game
FOE = 0xB506


def start(): g = Game(); g.start(3, '8-1'); open('/tmp/ghmanor_in.st', 'wb').write(g.at)


def go():
    p = Play('/tmp/ghmanor_in.st', 'ghmanor'); p.save = lambda *a: None; had = []; was = None; f = 0
    while (now := u(p.w(), 0x1CE4)) < 9:
        w = p.w(); c = cam(w); me = two(w, SUIT + 0x16); songs(w, p.e, had); foes = [a for a in range(0xE80, 0x1240, 0x40) if u(w, a) and u(w, a + 0x30) == FOE]
        if now != was: print(f, '段', now, c, '自機', me + c[0], things(w)[:260], '残りの点', u(w, 0x1C0A), flush=True); open(f'/tmp/ghmanor_{now}.st', 'wb').write(p.e.save()); was = now
        t = p.talk(); hit = foes and f % 200 > 120; near = min((two(w, a + 0x16) - me for a in foes), key=abs, default=0); p.guard(); p.put(0x7555, 45)
        for a in foes if hit else []: p.put(a + 0x24, 1)   # 1 発で倒れるようにして、出方だけを見る
        p.step(t if t is not None else (['RIGHT' if near > 0 else 'LEFT'] if f % 24 < 3 else []) + (['Y'] if f % 6 < 3 else []) if hit else ['RIGHT'] if now < 5 and me + c[0] < 1712 else ['LEFT'] if now == 7 and me + c[0] > 1100 else []); f += 1
    p.sheet()


if __name__ == '__main__': {'start': start, 'go': go}[sys.argv[1]]()
