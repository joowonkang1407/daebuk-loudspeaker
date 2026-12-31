"""곡별 유튜브 후보를 찾고, 다른 사이트에서 재생할 수 있는지 확인해 candidates.json 으로 남긴다."""
import json,re,sys,concurrent.futures as cf,urllib.request,urllib.parse,urllib.error
import yt_dlp
sys.path.insert(0,'tools')
from songs_src import S
only=set(sys.argv[1:])
UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36','Accept-Language':'ko-KR,ko;q=0.9','Referer':'https://joowonkang1407.github.io/'}
def get(u):
    try:
        with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=20) as r: return r.status,r.read().decode('utf8','ignore')
    except urllib.error.HTTPError as e: return e.code,''
    except Exception as e: return 0,str(e)
def embed(v):
    st,_=get('https://www.youtube.com/oembed?format=json&url='+urllib.parse.quote('https://www.youtube.com/watch?v='+v))
    s2,h=get(f'https://www.youtube.com/embed/{v}')
    m=re.search(r'previewPlayabilityStatus\\?":\s*\{\\?"status\\?":\\?"(\w+)',h); return [st,m.group(1) if m else None]
def one(s):
    key,title,artist,tags,q=s
    try:
        with yt_dlp.YoutubeDL({'quiet':True,'extract_flat':True,'skip_download':True,'no_warnings':True}) as y:
            r=y.extract_info('ytsearch7:'+q,download=False)
        out=[dict(id=e['id'],t=e.get('title'),ch=e.get('channel') or e.get('uploader'),d=e.get('duration'),v=e.get('view_count'),ok=embed(e['id'])) for e in r['entries'] if e and (e.get('duration') or 0)>40]
    except Exception as ex: out=[{'err':str(ex)[:200]}]
    return key,out
todo=[s for s in S if not only or s[0] in only]
with cf.ThreadPoolExecutor(6) as ex: res=dict(ex.map(one,todo))
try: old=json.load(open('tools/candidates.json'))
except Exception: old={}
old.update(res)
json.dump(old,open('tools/candidates.json','w'),ensure_ascii=False,indent=0)
print(len(res),'곡', sum(1 for r in res.values() if r and 'id' in r[0]))
