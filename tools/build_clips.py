"""고정 안내 방송(개시·종료·곡 소개·코너)과 효과음을 만들어 site/audio 와 site/data/clips.json 에 남긴다."""
import json,sys,os,subprocess,numpy as np
sys.path.insert(0,'tools')
from voice import *
OUT='site/audio/'; man={}
SR=44100
only=sys.argv[1:]
if only and os.path.exists('site/data/clips.json'): man=json.load(open('site/data/clips.json'))
def add(key,title,x,**k):
    if only and not any(key.startswith(o) for o in only): return
    x=x() if callable(x) else x
    man[key]=dict(d=save(x,OUT+key+'.mp3',**k),t=title); print(key,man[key]['d'],flush=True)
def tone(f,d,a=.5,dec=0):
    t=np.arange(int(SR*d))/SR; e=np.exp(-t*dec) if dec else np.minimum(1,np.minimum(t,t[::-1])*200)
    return (a*np.sin(2*np.pi*f*t)*e).astype(np.float32)
def bell(n=5,gap=2.4):                       # 큰 종: 비조화 배음 합성
    d=6.0; t=np.arange(int(SR*d))/SR; b=np.zeros_like(t); f0=196
    for r,a,k in ((.5,.5,.45),(1,.9,.7),(1.19,.55,.9),(1.5,.4,1.2),(2,.6,1.4),(2.52,.3,2.2),(3.01,.25,2.8),(4.1,.16,4),(5.43,.1,6)): b+=a*np.sin(2*np.pi*f0*r*t+r)*np.exp(-k*t)
    b*=np.minimum(1,t*400); b=b/np.abs(b).max()*.8
    x=np.zeros(int(SR*(gap*(n-1)+d)))
    for i in range(n): p=int(i*gap*SR); x[p:p+len(b)]+=b
    return (x/np.abs(x).max()*.8).astype(np.float32)
def chime(notes,step=.42,d=2.2):
    x=np.zeros(int(SR*(step*len(notes)+d)),np.float32)
    for i,f in enumerate(notes):
        n=tone(f,d,.4,2.2)+tone(f*2,d,.14,3.5)+tone(f*3,d,.05,6); p=int(i*step*SR); x[p:p+len(n)]+=n
    return x/np.abs(x).max()*.7
S=json.load(open('site/data/songs.json'))
# ── 신호음
add('sibo','시보',np.concatenate([tone(440,.12),np.zeros(int(SR*.88))]*3+[np.zeros(1),tone(880,1.0)]).astype(np.float32),tail=.2,af='volume=0.55')
add('bell','종소리',lambda:bell(5),af='highpass=f=70,loudnorm=I=-17:TP=-1.5')
add('chime','신호음',lambda:chime([523.25,659.25,783.99,1046.5]),af='loudnorm=I=-19:TP=-2')
# ── 개시·종료·안내
HI='북한 동포 여러분, 그리고 인민군 장병 여러분, 안녕하십니까.'
ID='여기는 대한민국에서 보내 드리는 대북 확성기 방송입니다.'
add('open','개시 안내',lambda:speak([HI,.3,ID,.3,'지금부터 오늘의 방송을 시작하겠습니다.',.3,'새 소식과 정확한 날씨, 그리고 계절에 어울리는 노래를 들려 드리겠습니다. 편안한 마음으로 함께해 주시기 바랍니다.']))
add('open2','개시 안내',lambda:speak([HI,.3,ID,.3,'저녁 방송을 시작하겠습니다.',.2,'잠시 뒤 다섯 시에 보도광장, 이어서 날씨 전망대를 전해 드립니다.']))
add('close','종료 안내',lambda:speak([HI.replace('안녕하십니까.','고맙습니다.'),.3,'확성기 방송은 밤 열 시에 마치고, 내일 아침 여섯 시에 다시 시작합니다.',.2,'이후에는 라디오 심야 방송이 이어집니다. 편안한 밤 보내십시오.']))
for i,t in enumerate([[HI,.2,ID],[ID,.2,'잠시 쉬어 가는 시간, 노래와 함께하고 계십니다.'],['듣고 계신 방송은 대한민국에서 보내 드리는 대북 확성기 방송입니다.'],['북한 동포 여러분, 오늘 하루도 건강하시기 바랍니다.',.2,ID]]): add(f'id{i+1}','안내 방송',lambda t=t:speak(t))
# ── 명절·기념일 인사
G=dict(newyear='새해 첫날이 밝았습니다. 북한 동포 여러분, 새해 복 많이 받으십시오.',yearend='한 해가 저물어 갑니다. 올 한 해 정말 수고 많으셨습니다.',seollal='민족의 큰 명절, 설날입니다. 북한 동포 여러분, 새해 복 많이 받으십시오.',
 chuseok='풍성한 한가위입니다. 북한 동포 여러분, 가족과 함께 넉넉한 추석 보내십시오.',daeboreum='오늘은 정월대보름입니다. 둥근 보름달을 보며 한 해의 건강과 풍요를 빌어 보시기 바랍니다.',dano='오늘은 음력 오월 오일, 단옷날입니다. 더위를 이겨 내고 건강한 여름 맞으시기 바랍니다.',
 samil='오늘은 삼일절입니다. 남과 북이 함께 외쳤던 독립 만세의 뜻을 되새깁니다.',children='오늘은 오월 오일, 어린이날입니다. 모든 어린이가 밝고 건강하게 자라기를 바랍니다.',memorial='오늘은 현충일입니다. 나라를 위해 희생하신 분들의 뜻을 기립니다.',
 liberation='오늘은 광복절입니다. 온 겨레가 함께 기뻐했던 그날을 기억합니다.',foundation='오늘은 개천절입니다. 우리 겨레의 첫 나라가 열린 날을 함께 기념합니다.',hangeul='오늘은 시월 구일, 한글날입니다. 남과 북이 함께 쓰는 우리 글자를 기립니다.',christmas='즐거운 성탄절입니다. 북한 동포 여러분의 가정에 평화가 가득하기를 바랍니다.')
for k,t in G.items(): add('hi_'+k,'명절 인사' if k in('newyear','seollal','chuseok','daeboreum','dano') else '기념일 인사',lambda t=t:speak([t]))
# ── 코너 제목
add('c_music','코너 안내',lambda:speak([(('함께 떠나는 음악여행. 지금부터 계절에 어울리는 노래를 들려 드리겠습니다.'),M)]))
add('c_halla','코너 안내',lambda:speak([(('한라에서 백두까지. 이천십팔년 봄, 평양에서 울려 퍼진 노래들을 다시 들려 드립니다.'),M)]))
add('c_maeil','코너 안내',lambda:speak([('매일 그대와. 오늘도 좋은 노래로 함께하겠습니다.')]))
add('c_rest','코너 안내',lambda:speak([('마음의 쉼표. 하루의 피로를 내려놓고, 노래 한 곡 들어 보시겠습니다.')]))
add('c_folk','코너 안내',lambda:speak([('우리 소리 한마당. 남과 북이 함께 불러 온 우리 민요를 들려 드립니다.')]))
# ── 서울말과 평양말
W=[('도시락','곽밥','소풍 갈 때 싸 가는'),('아이스크림','얼음보숭이','더운 여름날 시원하게 먹는'),('주스','과일단물','과일로 만든 달콤한 음료를 가리키는'),('달걀','닭알','아침 밥상에 자주 오르는'),('채소','남새','밭에서 키우는'),
('화장실','위생실','건물마다 있는'),('볼펜','원주필','글씨를 쓸 때 쓰는'),('노크','손기척','문 앞에서 손으로 똑똑 두드리는'),('도넛','가락지빵','가운데 구멍이 뚫린 빵,'),('산책로','거님길','천천히 걷기 좋은 길,'),
('괜찮다','일없다','상대방을 안심시킬 때 하는 말,'),('오징어','낙지','동해에서 많이 잡히는'),('단짝 친구','딱친구','서로 뜻이 맞아 늘 붙어 다니는'),('휴대전화','손전화','누구나 손에 들고 다니는')]
def jong(w): return (ord(w[-1])-0xAC00)%28
for i,(s,p,d) in enumerate(W):
    ul='을' if jong(s) else '를'; ra='이라고' if jong(p) else '라고'
    add(f'word{i+1:02d}',f'서울말과 평양말: {s} · {p}',lambda s=s,p=p,d=d,ul=ul,ra=ra:speak([('서울말과 평양말.',M),.3,f'{d} {s}{ul} 평양말로는 무엇이라고 할까요?',.5,(f'평양에서는 {s}{ul} {p}{ra} 합니다.',M),.2,f'서울에서는 {s}, 평양에서는 {p}.',.2,('표현은 달라도 뜻은 하나로 통합니다.',M)]))
# ── 곡 소개
for i,s in enumerate(S):
    if s['k'] in('aegukga','frontier'): continue
    a,t=s['a'],s['t']; e='입니다'
    who={'국악':'우리 민요','민요':'우리 민요','경기민요':'경기민요','동요':'동요','국경일 노래':'','가곡':'가곡'}.get(a,a+'의')
    if s['k'].endswith('_live'): txt=f'{who} {t}. 무대에서 부른 실황으로 들려 드립니다.'
    else: txt=[f'들으실 곡은 {who} {t}{e}.',f'이어지는 노래, {who} {t}{e}.',f'{who} {t}, 들려 드리겠습니다.'][i%3]
    add('s_'+s['k'],f'곡 소개: {s["a"]} - {s["t"]}',lambda txt=txt,i=i:speak([(re.sub(r'\s+',' ',txt).strip(),M if i%4==3 else F)]),tail=.7)
# ── 첨부 음원 (뒤쪽 무음을 잘라 내고 소리 크기만 맞춘다)
src='tools/src/attached.m4a'
if os.path.exists(src) and (not only or 'attached' in only):
    subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-af','atrim=0:5.98,asetpts=PTS-STARTPTS,afade=t=out:st=5.85:d=0.12,loudnorm=I=-14:TP=-1:LRA=9,adelay=400,apad=pad_dur=0.6','-ar','44100','-ac','1','-b:a','112k',OUT+'attached.mp3'],check=True)
    man['attached']=dict(d=dur(OUT+'attached.mp3'),t='대한민국은 세계 10위권의 경제 대국입니다'); print('attached',man['attached']['d'])
json.dump(man,open('site/data/clips.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(man),'개',round(sum(os.path.getsize(OUT+f) for f in os.listdir(OUT))/1e6,1),'MB')
