"""ガンハザード：ニューヨークからサンクトリヒへ行き、面 2-1（連邦政府軍本部）を最後まで通す：ghsankt.py（2 分ほど。先に ghhub.py）
出た物の種類・所・耐久・曲・段と、敵の撃った弾の出た所・速さを書き、会話の頁を /tmp/ghsankt_talk.png、状態を /tmp/ghsankt_*.st に残す（gunhazard_stage.py sankt が絵を取る）。
デバッグ画面から始めた 2-1 は、会話と奇襲の済んだ後の形（味方の兵だけ）になる。敵は耐久を 4 に減らして早く倒す。"""
import sys; import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
import numpy as np
from PIL import Image
from gunhazard import WRAM, Game
from gunhazard_map import cam
SUIT = 0xE00
PAPER = [0, 38, 23]   # 会話の窓の地の色
g = Game(); e = g.e; e.load(open('/tmp/ghhub.st', 'rb').read()); e.step([]); pages = []; last = None; still = 0; saved = set()
u = lambda w, a: int(w[a]) | int(w[a + 1]) << 8
two = lambda w, a: (u(w, a) ^ 0x8000) - 0x8000
four = lambda w, a: two(w, a + 2) + u(w, a) / 65536


def talk():
    """会話の窓が出ているか。字が出そろったら頁を取り、送る釦を返す"""
    global last, still
    im = np.array(e.img())[:224, :256, :3]; q = im[168:]; r = q[3:50, 60:230].astype(int)
    if (np.abs(np.median(r.reshape(-1, 3), 0) - PAPER) > 8).any(): still = 0; return None
    text = q[8:50, 45:222].max(2) > 200; still = still + 1 if last is not None and (text != last).sum() < 6 else 0; last = text
    if still == 10 and text.sum() > 30 and not (pages and (pages[-1][1] != text).sum() < 6): pages.append((q.copy(), text.copy()))
    return ['A'] if still >= 12 and still % 8 < 2 else []


def save(name):
    if name not in saved: saved.add(name); open(f'/tmp/ghsankt_{name}.st', 'wb').write(e.save())


def asked():
    """曲を頼んだ時の状態を残す（gunhazard_song.py が録る）"""
    w = e.ram()[WRAM]
    if w[0x1F00] == 0x10 and w[0x1F01]: save('%02X' % w[0x1F01])


def key(k, on, off):
    for f in range(on + off): e.step([k] if f < on else (talk() or [])); asked()


for k, off in (('RIGHT', 110), ('RIGHT', 110), ('A', 1500), ('A', 260), ('A', 120), ('DOWN', 40), ('A', 60)): key(k, 6, off)
key('START', 0, 900); print('地図の会話', len(pages), '頁'); save('in')
old, st, foes, shots, f = {}, None, [], set(), 0


while f < 6500 and cam(e.ram()[WRAM]) != (0, 0):
    w = e.ram()[WRAM]; c = cam(w); mx = two(w, SUIT + 0x16) + c[0]; s = (u(w, 0x1CE4), u(w, 0x1C0A) // 12, w[0x1EB9])
    if s != st: st = s; print(f'{f} 段 {s[0]}、残り {s[1]}、曲 {s[2]:02X}（画面 {c}、自機 {mx}）')
    asked()
    if s[0] == 6: save('won')
    foes = []
    for a in range(0xE80, 0x1240, 0x40):
        on, hp, x, y = u(w, a), two(w, a + 0x24), two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1]
        if on and hp > 0:
            if not old.get(a): print(f'  {f} 枠 {a:04X} 横 {x} 縦 {y} 耐久 {hp}（自機 {mx}）'); save({600: 'ally', 16: 'men', 72: 'raid'}.get(hp, 'etc'))
            if hp <= 72 and s[0] >= 5 and 0xF40 <= a < 0x1100: foes.append((abs(x - mx), a, x - mx, hp))
        old[a] = on and hp > 0
    now = {a for a in range(0xBC0, 0xE00, 0x40) if u(w, a)}
    for a in now - shots: print(f'  {f} 弾 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 速さ {four(w, a + 0xC):.2f} {four(w, a + 0x10):.2f} 威力 {two(w, a + 0x24)}')
    shots = now; k = talk()
    if two(w, SUIT + 0x24) < 900: e.data.memory.assign(0x7E0000 + SUIT + 0x24, '<u2', 7000)
    if s[0] >= 5 and (k is None or f > 3400):   # 奇襲：会話の間も、敵は待たない。初めの 500 f ほどは、倒さずに動きを見る
        k = []
        if foes and f > 3400:
            d, a, dx, hp = min(foes); e.data.memory.assign(0x7E0000 + a + 0x24, '<u2', min(hp, 4))
            k = (['RIGHT' if dx > 0 else 'LEFT'] if d > 60 or f % 30 < 4 else []) + ['Y'] * (f % 60 < 50) + ['B'] * (f % 150 < 20)
        k += ['A'] * (f % 40 < 3)
    elif k is None: k = ['RIGHT'] + ['B'] * (f % 130 < 40)
    e.step(k); f += 1
print(f, '面の終わり')
sheet = Image.new('RGB', (1024, 56 * -(-len(pages) // 4)))
for i, p in enumerate(pages): sheet.paste(Image.fromarray(p[0]), (256 * (i % 4), 56 * (i // 4)))
np.save('/tmp/ghsankt_talk.npy', np.stack([p[0] for p in pages])); sheet.resize((1536, sheet.height * 3 // 2)).save('/tmp/ghsankt_talk.png'); print(len(pages), '頁')
