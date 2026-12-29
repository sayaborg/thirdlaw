"""ガンハザード：迷路の敵の、行動の段ごとの時間と移動量を測る：ghmaze.py 2-6b /tmp/ghdura_room.st "2184,904 1288,536"（開発版での面の名・始める状態・敵の置き場の横と縦）
敵の置き場ごとに、自機を 70 px 左へ置いて 1800 f 待つ。結果は /tmp/ghmaze_<面>.json（at 自機の立った所、D 敵の定義と段 → [時間 f, 横に動いた px] の並び）。続けて node ghmaze.js 2-6b で、開発版と並べる。
状態は ghhorn.py・ghdura.py・ghvent.py が残す（2-6a は ghdura_in、2-6b は ghdura_room、2-5a は ghvent_yard、2-5b は ghvent_room、2-3b は ghhorn_room）"""
import bisect, contextlib, io, json, pathlib, re, sys
from ghhorn import Walk
from ghplay import Play, cam, two, u
text = (pathlib.Path(__file__).resolve().parents[3] / 'assets/original/gunhazardbrain.js').read_text(); text = text[text.find('scripts: {'):]
LABELS = sorted({int(x, 16) for x in re.findall(r'"([0-9A-F]{4})": \[\["[a-z]', text)})   # 段の始まる番地
stage, state, places = sys.argv[1:4]; p = Play(state, 'ghmaze'); steps, at = {}, []
for X, Y in (map(int, q.split(',')) for q in places.split()):
    p.e.load(open(state, 'rb').read()); p.e.step([]); p.last, p.still = None, 0; s = Walk(p, False); cy, cx = s.cell(X - 70, Y); old = {}
    with contextlib.redirect_stdout(io.StringIO()): s.go(cx * 8 + 4, cy * 8 + 4)
    for f in range(1800):
        p.guard(); p.step(p.talk() or []); w = p.w(); left = cam(w)[0]
        for a in range(0xE80, 0x1280, 0x40):
            foe = '%04X' % u(w, a + 0x30)
            if not (u(w, a) and 0 < u(w, a + 0x24) < 0x8000 and foe != 'D502'): old.pop(a, None); continue   # D502 は敵でない
            x, step, h = left + two(w, a + 0x16), '%04X' % LABELS[max(0, bisect.bisect_right(LABELS, u(w, a + 0x3A)) - 1)], old.get(a)
            if h is None or h[0] != foe: old[a] = [foe, step, x, f, 0]
            elif h[1] != step:
                if h[4]: steps.setdefault(f'{foe} {h[1]}', []).append((f - h[3], abs(x - h[2])))
                old[a] = [foe, step, x, f, 1]   # 見え始めた時に途中だった段は数えない
    at.append(s.me()); print(X, Y, '自機', s.me(), flush=True)
json.dump({'at': at, 'steps': steps}, open(f'/tmp/ghmaze_{stage}.json', 'w'))
