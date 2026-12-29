"""ガンハザード：ボスの行動の段ごとの時間と移動量、いた所、撃った数を測る：ghboss.py 状態 定義 [枠 [自機の画面の横]]
ghboss.py /tmp/ghelene_hp216.st AF8A F80（面 2-7 の隊長機。枠 F40 は奇襲の機体）、ghboss.py /tmp/ghvent_fight.st C40E - 78（面 2-5 の戦車）、ghboss.py /tmp/gharc_duel.st BB33 F40 150（面 1-2 のアーク。状態は、耐久 40 の戦いが始まる所まで右へ歩いて残す）。どちらの体も減らないようにして 4000 f 待つ。
状態は ghelene.py・ghvent.py が残す。開発版は node ghboss.js"""
import bisect, pathlib, re, statistics, sys
from ghplay import Play, two, u
text = (pathlib.Path(__file__).resolve().parents[3] / 'assets/original/gunhazardbrain.js').read_text(); text = text[text.find('scripts: {'):]
LABELS = sorted({int(x, 16) for x in re.findall(r'"([0-9A-F]{4})": \[\["[a-z]', text)})   # 段の始まる番地
state, kind, slot, me = (sys.argv[1:] + ['-', '-'])[:4]; p = Play(state, 'ghboss'); w = p.w(); is_boss = lambda w, a: u(w, a) and '%04X' % u(w, a + 0x30) == kind
slot = int(slot, 16) if slot != '-' else max((a for a in range(0xE80, 0x1340, 0x40) if is_boss(w, a)), key=lambda a: two(w, a + 0x24))
steps, xs, hold, seen, shots = {}, [], None, set(), 0
for f in range(4300):
    w = p.w()
    if me != '-' and abs(d := int(me) - two(w, 0xE16)) > 3: p.put(0xE16, (two(w, 0xE16) + max(-4, min(4, d))) & 0xFFFF)
    p.put(0xE24, max(two(w, 0xE24), 7000)); p.step(p.talk() or []); w = p.w()
    if f < 300: continue   # 始めは、まだ出ていないことがある
    if is_boss(w, slot) and 0 < u(w, slot + 0x24) < 0x8000:
        p.put(slot + 0x24, max(two(w, slot + 0x24), 200)); at, x = '%04X' % LABELS[max(0, bisect.bisect_right(LABELS, u(w, slot + 0x3A)) - 1)], two(w, slot + 0x16); xs.append(x)
        if hold is None or hold[0] != at:
            if hold and hold[3]: steps.setdefault(hold[0], []).append((f - hold[1], x - hold[2]))
            hold = (at, f, x, hold is not None)
    now = {a for a in range(0xBC0, 0xE00, 0x40) if u(w, a)}; shots += len(now - seen); seen = now
q = sorted(xs); print('画面の横', q[0], q[-1], '四分位', [q[len(q) * i // 4] for i in (1, 2, 3)], '弾 1000 f あたり %.1f' % (1000 * shots / len(xs)))
for k, v in sorted(steps.items()): print(k, len(v), '回', statistics.median(a for a, _ in v), 'f', statistics.median(b for _, b in v), 'px')
