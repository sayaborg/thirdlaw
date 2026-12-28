"""ガンハザード：状態から面を通す台本（ghsankt.py・ghosten.py）の共通の部分。会話の頁を取って送り、曲を頼んだ時の状態を残し、出た物と弾を書く"""
import sys; import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
import numpy as np
from PIL import Image
from gunhazard import WRAM, Game
from gunhazard_map import cam
SUIT = 0xE00; PAPER = [0, 38, 23]   # 自機の枠と、会話の窓の地の色
u = lambda w, a: int(w[a]) | int(w[a + 1]) << 8
two = lambda w, a: (u(w, a) ^ 0x8000) - 0x8000
four = lambda w, a: two(w, a + 2) + u(w, a) / 65536


class Play:
    """name：残すファイルの名前の頭（/tmp/<name>_….st）"""
    def __init__(s, state, name):
        s.name, s.g = name, Game(); s.e = s.g.e; s.e.load(open(state, 'rb').read()); s.e.step([]); s.pages, s.last, s.still, s.saved, s.old, s.shots, s.f = [], None, 0, set(), {}, set(), 0

    def w(s): return s.e.ram()[WRAM]

    def put(s, a, v): s.e.data.memory.assign(0x7E0000 + a, '<u2', v)

    def talk(s):
        """会話の窓が出ているか。字が出そろったら頁を取り、送る釦を返す"""
        im = np.array(s.e.img())[:224, :256, :3]; q = im[168:]; r = q[3:50, 60:230].astype(int)
        if (np.abs(np.median(r.reshape(-1, 3), 0) - PAPER) > 8).any(): s.still = 0; return None
        text = q[8:50, 45:222].max(2) > 200; s.still = s.still + 1 if s.last is not None and (text != s.last).sum() < 6 else 0; s.last = text
        if s.still == 10 and text.sum() > 30 and not (s.pages and (s.pages[-1][1] != text).sum() < 6): s.pages.append((q.copy(), text.copy()))
        return ['A'] if s.still >= 12 and s.still % 8 < 2 else []

    def save(s, name):
        if name not in s.saved: s.saved.add(name); open(f'/tmp/{s.name}_{name}.st', 'wb').write(s.e.save())

    def step(s, keys):
        """1 f 進める。曲を頼んだ時の状態も残す（gunhazard_song.py が録る）"""
        s.e.step(keys); s.f += 1; w = s.w()
        if w[0x1F00] == 0x10 and w[0x1F01]: s.save('%02X' % w[0x1F01])

    def key(s, k, on, off):
        """釦 k を on f 押し、off f 離す。離す間の会話は送る"""
        for f in range(on + off): s.step([k] if f < on else (s.talk() or []))

    def watch(s, kinds):
        """出た物を書く。kinds：耐久 → 初めて出た時に状態を残す名前。返す [(枠, 横, 縦, 耐久)]"""
        w = s.w(); c = cam(w); out = []; mx = two(w, SUIT + 0x16) + c[0]
        for a in range(0xE80, 0x1240, 0x40):
            on, hp, x, y = u(w, a), two(w, a + 0x24), two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1]
            if on and hp > 0:
                if s.old.get(a) != hp and not s.old.get(a): print(f'  {s.f} 枠 {a:04X} 横 {x} 縦 {y} 耐久 {hp}（自機 {mx}）'); s.save(kinds.get(hp, f'hp{hp}'))
                out.append((a, x, y, hp))
            s.old[a] = hp if on and hp > 0 else 0
        now = {a for a in range(0xBC0, 0xE00, 0x40) if u(w, a)}
        for a in now - s.shots: print(f'  {s.f} 弾 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 速さ {four(w, a + 0xC):.2f} {four(w, a + 0x10):.2f} 威力 {two(w, a + 0x24)}')
        s.shots = now; return out

    def guard(s):
        if two(s.w(), SUIT + 0x24) < 900: s.put(SUIT + 0x24, 7000)

    def sheet(s):
        """会話の頁を並べる：/tmp/<name>_talk.png（見る用）・.npy（顔を取る用）"""
        W = Image.new('RGB', (1024, 56 * -(-len(s.pages) // 4)))
        for i, p in enumerate(s.pages): W.paste(Image.fromarray(p[0]), (256 * (i % 4), 56 * (i // 4)))
        np.save(f'/tmp/{s.name}_talk.npy', np.stack([p[0] for p in s.pages])); W.resize((1536, W.height * 3 // 2)).save(f'/tmp/{s.name}_talk.png'); print(len(s.pages), '頁')
