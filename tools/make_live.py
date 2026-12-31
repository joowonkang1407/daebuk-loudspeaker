"""다가오는 보도광장(뉴스)과 날씨 전망대 음성을 만든다. 사용법: python tools/make_live.py <배포 폴더>"""
import sys,os,re,json,time,html,urllib.request,datetime as dt,xml.etree.ElementTree as ET
from collections import Counter
from email.utils import parsedate_to_datetime
sys.path.insert(0,'tools')
from voice import *
PUB=sys.argv[1]; AUD=PUB+'/audio/live/'; LIVE=PUB+'/data/live.json'
os.makedirs(AUD,exist_ok=True); os.makedirs(PUB+'/data',exist_ok=True)
KST=dt.timezone(dt.timedelta(hours=9)); NOW=int(time.time())
HOURS=[0,3,6,9,12,15,17,21]; WD='월화수목금토일'
def get(u,n=2):
    for i in range(n):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (compatible; daebuk-loudspeaker-sim/1.0; +https://github.com/joowonkang1407/daebuk-loudspeaker)'}),timeout=25) as r: return r.read()
        except Exception as e: err=e; time.sleep(2)
    print('  받지 못함',u[:80],err); return None
def hour_txt(h): return {0:'자정',3:'새벽 세 시',6:'아침 여섯 시',9:'오전 아홉 시',12:'낮 열두 시',15:'오후 세 시',17:'오후 다섯 시',21:'밤 아홉 시'}[h]
def date_txt(d): return norm(f'{d.month}월 {d.day}일')+f' {WD[d.weekday()]}요일'

# ── 뉴스 ─────────────────────────────────────────────
FEEDS=[('연합뉴스','https://www.yna.co.kr/rss/news.xml'),('에스비에스','https://news.sbs.co.kr/news/headlineRssFeed.do?plink=RSSREADER'),('경향신문','https://www.khan.co.kr/rss/rssdata/total_news.xml'),('동아일보','https://rss.donga.com/total.xml')]
SHOW={'에스비에스':'SBS'}
SKIP=re.compile(r'부고|\[인사|인사\]|포토|화보|운세|로또|칼럼|사설|기고|인터뷰|르포|게시판|오늘의|주요 ?일정|헤드라인|다시보기|\[영상|만평|기자수첩|별세|모친상|부친상|\[알림|이벤트|할인|광고|브리핑\]|\?$|속보치|신간|책마을|날씨|^\S+$|뭐길래|뭐기에|알고 ?보니|이유는|정체는?$|는데요|왜[ ,”\"]|무슨 일|결국[ …]|충격|경악|깜짝|헐값|추천|꿀팁|시청률|열애|파격')
HARD=re.compile(r'성폭|성추행|성범죄|강간|음란|성착취|불법촬영|몰카|자살|극단적|살해|살인|시신|토막|마약|학대|흉기|성매매|나체')
def words(t):
    t=re.sub(r'\[[^\]]*\]|\([^)]*\)','',t); w=re.findall(r'[가-힣A-Za-z0-9]{2,}',t)
    return {re.sub(r'(에서|으로|에게|까지|부터|은|는|이|가|을|를|의|에|도|와|과|로)$','',x) if len(x)>2 else x for x in w}
def news_items():
    L=[]
    for src,u in FEEDS:
        b=get(u)
        if not b: continue
        try: root=ET.fromstring(b)
        except Exception as e: print('  해석 실패',src,e); continue
        n=0
        for it in root.iter('item'):
            t=html.unescape((it.findtext('title') or '')).strip(); t=re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',t))
            try: ts=parsedate_to_datetime(it.findtext('pubDate')).timestamp()
            except Exception: ts=NOW
            if not 10<=len(t)<=70 or SKIP.search(t) or HARD.search(t) or NOW-ts>14*3600: continue
            L.append(dict(src=src,t=t,u=(it.findtext('link') or '').strip(),ts=ts,w=words(t),r=n)); n+=1
        print('  ',src,n,'건')
    # 여러 언론사가 함께 다룬 일을 큰 소식으로 본다
    G=[]
    for a in sorted(L,key=lambda x:-x['ts']):
        for g in G:
            if any(len(a['w']&b['w'])>=3 or len(a['w']&b['w'])/max(1,min(len(a['w']),len(b['w'])))>=.5 for b in g): g.append(a); break
        else: G.append([a])
    def score(g):
        return len({x['src'] for x in g})*3+min(4,len(g))*.8+max((2.5-x['r']*.12 for x in g if x['src']=='에스비에스'),default=0)-(NOW-max(x['ts'] for x in g))/3600*.18
    G.sort(key=score,reverse=True); out=[]; per=Counter()
    for g in G:
        c=sorted(g,key=lambda x:(per[x['src']],x['t'].count('…')+x['t'].count('"')/2,-x['ts']))[0]
        if per[c['src']]>=3: continue
        per[c['src']]+=1; out.append(c)
        if len(out)==8: break
    return out
ORD=['첫 번째','두 번째','세 번째','네 번째','다섯 번째','여섯 번째','일곱 번째','여덟 번째']
def make_news(T):
    it=news_items()
    if len(it)<3: return None
    d=dt.datetime.fromtimestamp(T,KST)
    P=[f'보도광장입니다. {date_txt(d)} {hour_txt(d.hour)}, 주요 소식을 전해 드립니다.',.3]
    for i,x in enumerate(it):
        x['s']=norm(x['t']); P+=[(f'{ORD[i]} 소식입니다. {x["s"]}. {x["src"]} 보도입니다.',F,i),.35]
    P+=['주요 소식을 다시 한번 전해 드리겠습니다.',.3]
    for i,x in enumerate(it): P+=[(x['s']+'.',M,i),.25]
    P+=['지금까지 보도광장이었습니다.']
    mk={}; w=speak(P,F,mk)
    return w,[dict(t=x['t'],s=SHOW.get(x['src'],x['src']),u=x['u'],a=mk.get(i,[])) for i,x in enumerate(it)]

# ── 날씨 ─────────────────────────────────────────────
NK=[('평양',39.02,125.75),('개성',37.97,126.55),('해주',38.04,125.71),('사리원',38.51,125.76),('원산',39.15,127.44),('함흥',39.92,127.54),('청진',41.80,129.78),('신의주',40.10,124.40),('강계',40.97,126.60),('혜산',41.40,128.18)]
SK=[('서울',37.57,126.98,'1100000000'),('파주',37.76,126.78,'4148000000'),('철원',38.15,127.31,'5178000000'),('고성',38.38,128.47,'5182000000')]
def calm(v):
    """확률이 낮은 비·눈 표시는 흐림으로 바꿔 예보가 과장되지 않게 한다"""
    if v['c']>=51 and v['pop']<30 and v['mm']<1: v['c']=3
    return v
def sky(c):
    if c==0: return '맑'
    if c==1: return '대체로 맑'
    if c==2: return '구름이 조금 끼'
    if c==3: return '흐리'
    if c in(45,48): return '안개가 끼'
    if 51<=c<=57: return '이슬비가 내리'
    if c in(66,67): return '진눈깨비가 내리'
    if 61<=c<=65 or 80<=c<=82: return '비가 내리'
    if 71<=c<=77 or c in(85,86): return '눈이 내리'
    return '천둥과 번개를 동반한 비가 내리' if c>=95 else '흐리'
def deg(x):
    x=round(x); return ('영하 ' if x<0 else '')+sino(abs(x))+' 도'
def meteo():
    P=NK+[s[:3] for s in SK]
    u=('https://api.open-meteo.com/v1/forecast?latitude='+','.join(str(p[1]) for p in P)+'&longitude='+','.join(str(p[2]) for p in P)+
       '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max&timezone=Asia%2FSeoul&forecast_days=4&wind_speed_unit=ms')
    b=get(u,3)
    if not b: return None
    R={}
    for p,j in zip(P,json.loads(b)):
        q=j['daily']; R[p[0]]={t:dict(c=q['weather_code'][i],hi=q['temperature_2m_max'][i],lo=q['temperature_2m_min'][i],pop=q['precipitation_probability_max'][i] or 0,mm=q['precipitation_sum'][i] or 0,w=q['wind_speed_10m_max'][i] or 0) for i,t in enumerate(q['time']) if q['temperature_2m_max'][i] is not None and q['weather_code'][i] is not None}
    return R
def kma(zone):
    """기상청 동네예보(남측 지역)"""
    b=get('https://www.weather.go.kr/w/rss/dfs/hr1-forecast.do?zone='+zone)
    if not b: return {}
    try: root=ET.fromstring(b)
    except Exception: return {}
    tm=root.findtext('.//tm')
    if not tm: return {}
    d0=dt.datetime.strptime(tm[:8],'%Y%m%d').date(); D={}
    for x in root.iter('data'):
        g=lambda k:float(x.findtext(k) or -999)
        k=(d0+dt.timedelta(days=int(g('day')))).isoformat(); r=D.setdefault(k,dict(wf=[],lo=[],hi=[],pop=[],t=[],mm=0))
        if g('tmn')>-90: r['lo'].append(g('tmn'))
        if g('tmx')>-90: r['hi'].append(g('tmx'))
        r['t'].append(g('temp')); r['pop'].append(max(0,g('pop')))
        if g('pcp')>0: r['mm']+=g('pcp')
        if 6<=g('hour')<=21: r['wf'].append((x.findtext('wfKor') or '').strip())
    out={}
    for k,r in D.items():
        if not r['lo'] or not r['hi'] or not r['wf']: continue
        wet=[w for w in r['wf'] if re.search('비|눈|소나기',w)]
        w=Counter(wet).most_common(1)[0][0] if len(wet)>=2 else Counter(r['wf']).most_common(1)[0][0]
        c=67 if '비/눈' in w or '눈/비' in w else 71 if '눈' in w else 61 if '비' in w or '소나기' in w else 0 if w=='맑음' else 2 if '구름 조금' in w else 3
        out[k]=dict(c=c,hi=r['hi'][0],lo=r['lo'][0],pop=max(r['pop']),mm=r['mm'],w=0,kma=1,many='구름' in w and '많' in w)
    return out
def make_weather(T):
    R=meteo()
    if not R: return None
    srcs={'Open-Meteo'}
    for n,_,_,z in SK:
        k=kma(z)
        for day,v in k.items():
            v['w']=R[n].get(day,{}).get('w',0); R[n][day]=v
        if k: srcs.add('기상청')
        print('  ',n,'기상청' if k else 'Open-Meteo')
    for n in R:
        for day in R[n]: calm(R[n][day])
    d=dt.datetime.fromtimestamp(T,KST); late=d.hour>=15; A=(d+dt.timedelta(days=1 if late else 0)); B=A+dt.timedelta(days=1); a,b=A.date().isoformat(),B.date().isoformat()
    na,nb=('내일','모레') if late else ('오늘','내일')
    def st(v,end): return ('구름이 많' if v.get('many') else sky(v['c']))+('겠습니다' if end else '겠고')
    def full(n,v,day=True): 
        s=f'{n}, {st(v,False)}, 아침 기온 {deg(v["lo"])}, 낮 기온 {deg(v["hi"])}입니다.'
        if v['pop']>=40: s+=f' 비나 눈이 올 확률은 {sino(round(v["pop"]/10)*10)} 퍼센트입니다.' if v['hi']<6 else f' 비 올 확률은 {sino(round(v["pop"]/10)*10)} 퍼센트입니다.'
        return s
    P=[f'날씨 전망대입니다. {date_txt(d)} {hour_txt(d.hour)} 예보입니다.',.3,(f'{na}, {date_txt(A)} 북한 지역 날씨입니다.',M),.2]; L=[]
    for n,*_ in NK:
        v=R[n].get(a); 
        if not v: continue
        P+=[(full(n,v),M,n),.1]; L.append(dict(p=n,s=st(v,True),lo=round(v['lo']),hi=round(v['hi']),pop=round(v['pop'])))
    P+=[.2,('이어서 휴전선 부근과 서울 날씨입니다.',M),.2]
    for n in('파주','철원','고성','서울'):
        v=R[n].get(a)
        if not v: continue
        P+=[(full(n,v),M,n),.1]; L.append(dict(p=n,s=st(v,True),lo=round(v['lo']),hi=round(v['hi']),pop=round(v['pop']),k=v.get('kma',0)))
    W=[R[n][a] for n in R if a in R[n]]; tip=[]
    if min(v['lo'] for v in W)<=-12: tip.append('강추위가 예상됩니다. 동상에 걸리지 않도록 옷을 따뜻하게 입으시기 바랍니다.')
    if max(v['hi'] for v in W)>=33: tip.append('무더위가 예상됩니다. 한낮에는 야외 활동을 줄이고 물을 자주 드시기 바랍니다.')
    if max(v['mm'] for v in W)>=50: tip.append('많은 비가 예상되는 곳이 있습니다. 강이나 하천 주변에서는 안전에 주의하시기 바랍니다.')
    if max(v['w'] for v in W)>=13: tip.append('바람이 강하게 부는 곳이 있겠습니다. 시설물 관리에 주의하시기 바랍니다.')
    P+=[.2]+[(t,M) for t in tip]
    v=R['평양'].get(b); w=R['함흥'].get(b)
    if v and w: P+=[.2,(f'{nb} 평양은 {st(v,False)}, 기온은 {deg(v["lo"])}에서 {deg(v["hi"])}, 함흥은 {st(w,False)}, {deg(w["lo"])}에서 {deg(w["hi"])}가 되겠습니다.',M)]
    P+=[.2,'지금까지 날씨 전망대였습니다.']
    mk={}; wav=speak(P,M,mk)
    for x in L: x['a']=mk.get(x['p'],[])
    return wav,dict(day=f'{A.month}월 {A.day}일',list=L,tip=tip,src=sorted(srcs))

# ── 실행 ─────────────────────────────────────────────
try: J=json.load(open(LIVE))
except Exception: J={'news':[],'weather':[]}
day0=dt.datetime.fromtimestamp(NOW,KST).replace(hour=0,minute=0,second=0,microsecond=0)
slots=[int((day0+dt.timedelta(days=k,hours=h)).timestamp()) for k in(0,1) for h in HOURS]
made=0
for T in slots:
    for kind,off,fn in(('news',0,make_news),('weather',900,make_weather)):
        at=T+off
        if not 15*60<at-NOW<=4*3600+1800: continue
        have=[e for e in J[kind] if e['at']==at]
        if have and not os.environ.get('FORCE') and NOW-max(e['gen'] for e in have)<50*60: continue
        print(kind,dt.datetime.fromtimestamp(at,KST).strftime('%m-%d %H:%M'),'만드는 중',flush=True)
        try: r=fn(T)
        except Exception as e:
            import traceback; traceback.print_exc(); r=None
        if not r: print('  만들지 못함'); continue
        gen=int(time.time())
        if at-gen<12*60: print('  너무 늦어 건너뜀'); continue
        f=f'{kind[0]}{dt.datetime.fromtimestamp(at,KST):%Y%m%d%H}-{gen%100000}.mp3'; d_=save(r[0],AUD+f,af=CLEAR)
        J[kind]=[e for e in J[kind] if e['at']!=at]+[dict(at=at,gen=gen,d=d_,src='audio/live/'+f,lines=r[1])]; made+=1; print('  ',d_,'초')
for k in('news','weather'): J[k]=sorted([e for e in J[k] if e['at']>NOW-10*3600],key=lambda e:e['at'])
keep={e['src'].split('/')[-1] for k in('news','weather') for e in J[k]}
for f in os.listdir(AUD):
    if f not in keep: os.remove(AUD+f)
import hashlib
h=hashlib.sha1()
for f in('data/songs.json','data/clips.json','engine.js','app.js','style.css'): h.update(open(f'{PUB}/{f}','rb').read())
J['ver']=h.hexdigest()[:10]; ix=open(PUB+'/index.html').read()
ix=re.sub(r'(style\.css|app\.js)(\?v=\w+)?"',lambda m:f'{m[1]}?v={J["ver"]}"',ix); open(PUB+'/index.html','w').write(ix)
J['rev']=int(time.time()); json.dump(J,open(LIVE,'w'),ensure_ascii=False,separators=(',',':'))
print('새로 만든 음성',made,'개, 보관',len(keep),'개')
