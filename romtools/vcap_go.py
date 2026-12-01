# 場面 4〜17 の絵を集める。作業用のフォルダ（状態ファイル st_*.bin、scenes/kinds.json、cap/ がある所）で: PYTHONPATH=romtools python3 romtools/vcap_go.py 名前 フレーム数 idle,right,jump 状態ファイル…
import sys, runpy, pickle, traceback
name=sys.argv[1]
import capture
sys.argv=['vcap_drv.py']+sys.argv[2:]
try: runpy.run_path(__import__('os').path.join(__import__('os').path.dirname(__file__),'vcap_drv.py'),run_name='__main__')
except Exception: traceback.print_exc()
pickle.dump(capture.STORE,open('cap/%s.pkl'%name,'wb')); print({('%d/%s'%k):len(v) for k,v in capture.STORE.items()})
