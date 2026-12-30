"""結末と、始まり（題字とデモ）を、原作の画面と音のまま動画にする（4 作品で 1 つ。設計の見直し 112・試作 612）。リポジトリの根で動かす。
  python3 -W ignore romtools/movies.py 名前     （名前：下の表 FILMS。assets/original/movie/名前.mp4 に書く）
最後の面の状態から、成功の印を書いて結末へ進める。始め（画面に絵が出た f）から、終わりまでを撮る。得点の画面は入れない。
始まりは、電源を入れてボタンを押さずに待つと流れる物。機械の題字のあとから、デモの終わりまで。
撮った動画は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, gzip, struct, subprocess, wave, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
ST = 'assets/original/romdata/states/'

class Retro:   # スーパーファミコン・メガドライブ
    def __init__(s, which, st=None): from emu import Emu; s.e = Emu(which); st and s.e.load(open(ST + st, 'rb').read()); s.fps = 59.9227 if which == 'l' else 60.0988
    def step(s, keys=()): s.e.step(list(keys)); s.au = s.e.em.get_audio().copy(); s.rate = int(s.e.em.get_audio_rate())
    def pic(s): return np.asarray(s.e.em.get_screen())
class Saturn:
    def __init__(s, st=None): from saturn_emu import Sat; s.e = Sat(); s.e.run(2); st and s.e.load(gzip.open(ST + st).read()); s.e.run(1); s.fps = 59.88; s.rate = 44100; s.e.rec = True
    def step(s, keys=()): s.e.aud.clear(); s.e.step(list(keys)); s.au = np.concatenate(s.e.aud).reshape(-1, 2) if s.e.aud else np.zeros((0, 2), np.int16)
    def pic(s): return s.e.frame[:, :, [2, 1, 0]]
dark = lambda m: not m.pic()[:, :, 1].any()   # 緑の成分で見る（レイノス2 の読みこみ中の赤い文字は、暗いのうち）
def show(m):   # 暗くなって、次に絵が出るまで
    while not dark(m): m.step()
    while dark(m): m.step()

def valken(both):   # 最後の敵の部品と芯を壊す。成功の印 $19DC・$19DE で 2 通りに分かれる
    m = Retro('v', 'st_sc17_fight.bin'); u = lambda a: struct.unpack_from('<H', m.e.ram()[0x7E0000], a)[0]; W = lambda a, v: m.e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
    def run(n):
        for _ in range(n): W(0x14D4, 400); m.step()
    run(60)
    for p in (0x15EC, 0x1660, 0x16D4): W(p + 10, -1); run(150)
    W(0x84, 2); run(2); W(0x19DC, both); W(0x19DE, both); W(0x169A + 0x2C, -1); W(0x169A + 10, -1); run(280); show(m); return m
def leynos():   # 8c の成功の旗 $B750。得点の画面は START で送る
    m = Retro('l', 'leynos/st_scene8c.bin')
    for f in range(906):
        if f == 35: m.e.data.memory.assign(0xFF0000 + 0xB750, '>u2', 1)
        m.step(['START'] if f >= 900 else [])
    show(m); return m
def leynos2():   # 任務 7 の終わりの印 $0602F9D0。終わりの会話は A で送る
    m = Saturn('leynos2/l2_begin_m7.st.gz'); e = m.e
    for f in range(1421):
        a = 0x06018824 + 360 + 0x1C; e.poke8(a, 2); e.poke8(a + 1, 188)   # 自機の耐久 700
        if f == 60: e.poke8(0x0602F9D0, 1)
        m.step(['A'] if f % 12 < 4 else [])
    show(m); return m
def hazard():   # 原作に残るデバッグ画面（romtools/gunhazard.py）の SCENE（9 行下）で、7 つ右の ENDING を選ぶ。会話は A を押していなくても進む
    from gunhazard import Game
    m = Retro.__new__(Retro); m.e = Game().e; m.fps = 60.0988
    for key, n in (('DOWN', 9), ('RIGHT', 7), ('START', 1)):
        for _ in range(n): m.e.tap(key, 4, 6)
    show(m); show(m); return m
def boot(m, f, n):   # 電源を入れて f f 待ち、そのあと n 回目に絵が出る所から
    for _ in range(f): m.step()
    for _ in range(n): show(m)
    return m
#  名前：[作り方, 終わりの決まり]。['dark', n]：n f より後に初めて真っ暗になる所、['len', n]：n f で切る（レイノスとガンハザードは最後の絵のまま、いつまでも終わらない）
FILMS = {'v_open': [lambda: boot(Retro('v'), 0, 1), ['dark', 7500]], 'l_open': [lambda: boot(Retro('l'), 0, 2), ['dark', 5300]], 'l2_open': [lambda: boot(Saturn(), 950, 1), ['dark', 3900]], 'g_open': [lambda: boot(Retro('g'), 0, 2), ['dark', 11300]],
  'v_normal': [lambda: valken(0), ['dark', 10000]], 'v_both': [lambda: valken(1), ['dark', 10000]], 'l_end': [leynos, ['len', 9000]], 'l2_end': [leynos2, ['dark', 0]], 'g_end': [hazard, ['len', 56700]]}

def main(name):
    make, (how, after) = FILMS[name]; m = make(); h, w = m.pic().shape[:2]; z = 1 if h > 300 else 2; tmp = tempfile.mkdtemp(); vid, snd = tmp + '/v.mp4', tmp + '/a.wav'; out = 'assets/original/movie/%s.mp4' % name
    ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (w, h), '-r', str(m.fps), '-i', '-', '-vf', 'scale=%d:%d:flags=neighbor' % (w * z // 2 * 2, h * z // 2 * 2), '-c:v', 'libx264', '-preset', 'slow', '-crf', '24' if z > 1 else '30', '-pix_fmt', 'yuv420p', vid], stdin=subprocess.PIPE)
    au, n = [], 0
    while not (n > after and (how == 'len' or dark(m))):
        a = np.ascontiguousarray(m.pic()); assert a.shape[:2] == (h, w), (n, a.shape); ff.stdin.write(a.tobytes()); m.step(); au.append(m.au); n += 1
        if how == 'dark' and n > 26000: raise SystemExit('終わりが見つからない')
    ff.stdin.close(); ff.wait(); au = np.concatenate(au).astype(np.int16)
    with wave.open(snd, 'wb') as q: q.setnchannels(2); q.setsampwidth(2); q.setframerate(m.rate); q.writeframes(au.tobytes())
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', vid, '-i', snd, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out]); print(out, n, 'f', '音', round(len(au) / m.rate, 1), '秒・画', round(n / m.fps, 1), '秒', os.path.getsize(out), 'バイト')
main(sys.argv[1])
