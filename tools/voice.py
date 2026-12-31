"""한국어 아나운서 음성 합성(Supertonic 3, sherpa-onnx)과 확성기 음향 처리."""
import os,re,shutil,subprocess,tempfile,numpy as np,soundfile as sf
def _ff():
    if shutil.which('ffmpeg'): return 'ffmpeg'
    import imageio_ffmpeg; return imageio_ffmpeg.get_ffmpeg_exe()
FF=_ff()
D=os.environ.get('TTS_DIR','/home/claude/tts/st3')
F,M=2,7   # 여자·남자 아나운서
_t=None
def tts():
    global _t
    if _t is None:
        import sherpa_onnx as so
        _t=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(
            duration_predictor=f'{D}/duration_predictor.int8.onnx',text_encoder=f'{D}/text_encoder.int8.onnx',vector_estimator=f'{D}/vector_estimator.int8.onnx',
            vocoder=f'{D}/vocoder.int8.onnx',tts_json=f'{D}/tts.json',unicode_indexer=f'{D}/unicode_indexer.bin',voice_style=f'{D}/voice.bin'),num_threads=os.cpu_count() or 2)))
    return _t
def say(text,sid=F,speed=0.92,steps=10):
    import sherpa_onnx as so
    g=so.GenerationConfig(); g.sid=sid; g.speed=speed; g.num_steps=steps; g.extra={'lang':'ko'}
    a=tts().generate(text,g); x=np.array(a.samples,np.float32)
    nz=np.where(np.abs(x)>0.01)[0]
    return x[max(0,nz[0]-1500):nz[-1]+3500] if len(nz) else x
def speak(parts,default=F,marks=None):
    """parts: 문자열, (문자열, 목소리[, 표시]), 또는 쉬는 시간(초). marks 사전에는 표시별 시작 시각(초)이 담긴다"""
    out=[]; n=0
    for p in parts:
        if isinstance(p,(int,float)): x=np.zeros(int(44100*p),np.float32)
        else:
            t,s,m=(p if isinstance(p,tuple) and len(p)==3 else (*p,None) if isinstance(p,tuple) else (p,default,None))
            if m is not None and marks is not None: marks.setdefault(m,[]).append(round(n/44100+.1,1))
            x=np.concatenate([say(t,s),np.zeros(int(44100*.45),np.float32)])
        out.append(x); n+=len(x)
    return np.concatenate(out)
HORN=("highpass=f=210,lowpass=f=5200,equalizer=f=1600:t=q:w=1.0:g=4,equalizer=f=2900:t=q:w=1.4:g=3,"
      "acompressor=threshold=-20dB:ratio=3:attack=8:release=160:makeup=3,"
      "aecho=0.90:0.6:270|480:0.13|0.07,loudnorm=I=-15:TP=-1.2:LRA=7")
# 뉴스와 날씨는 또렷하게 들리도록 메아리를 줄인다
CLEAR=('highpass=f=170,lowpass=f=6800,equalizer=f=1700:t=q:w=1.0:g=3,equalizer=f=3000:t=q:w=1.4:g=3,'
       'acompressor=threshold=-20dB:ratio=3:attack=8:release=160:makeup=3,aecho=0.94:0.6:290:0.07,loudnorm=I=-15:TP=-1.2:LRA=7')
def save(x,path,horn=True,tail=1.0,af=None):
    """mp3로 저장하고 길이(초)를 돌려준다. horn=True면 확성기 음색과 메아리를 입힌다."""
    os.makedirs(os.path.dirname(path) or '.',exist_ok=True)
    x=np.concatenate([np.zeros(4410,np.float32),x,np.zeros(int(44100*tail),np.float32)])
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name,x,44100)
        fl=af or (HORN if horn else 'loudnorm=I=-15:TP=-1.2:LRA=9')
        subprocess.run([FF,'-v','error','-y','-i',f.name,'-af',fl,'-ar','32000','-ac','1','-b:a','64k',path],check=True)
    return dur(path)
def dur(path): return round(float(sf.info(path).duration),2)

# ── 숫자·기호·한자 약어를 소리 나는 대로 바꾸기
DG='영일이삼사오육칠팔구'
def sino(n):
    n=int(n)
    if n==0: return '영'
    r='';
    for v,u in ((10**12,'조'),(10**8,'억'),(10**4,'만'),(1,'')):
        q=(n//v)%10000 if v<10**12 else n//v
        if not q: continue
        s=''
        for w,k in ((1000,'천'),(100,'백'),(10,'십'),(1,'')):
            d=q//w%10
            if d: s+=('' if d==1 and w>1 else DG[d])+k
        if u=='만' and s=='일' and n<20000: s=''
        r+=s+u+(' ' if u else '')
    return r.strip()
NT=['','하나','둘','셋','넷','다섯','여섯','일곱','여덟','아홉']; NS=['','한','두','세','네','다섯','여섯','일곱','여덟','아홉']
TN=['','열','스물','서른','마흔','쉰','예순','일흔','여든','아흔']
def native(n):
    n=int(n)
    if n<=0 or n>99: return sino(n)
    if n==20: return '스무'
    return TN[n//10]+NS[n%10]
NAT='명 개 시간 시 살 마리 곳 번째 건 채 척 잔 달 가지 차례 대 배 골 팀  쌍 그루 발'.split()
HJ=dict(zip(list('美中日北南韓英獨佛露印與野檢警軍靑故前現對反新女男李尹朴金文安車株銀黨死重輕'),
 '미국 중국 일본 북한 남한 한국 영국 독일 프랑스 러시아 인도 여당 야당 검찰 경찰 군 청와대 고 전 현 대 반 신 여성 남성 이 윤 박 김 문 안 차 주식 은행 당 사망 중 경'.split()))
LT=dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ','에이 비 시 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 아르 에스 티 유 브이 더블유 엑스 와이 제트'.split()))
WORD={'vs':'대','VS':'대','km':'킬로미터','kg':'킬로그램','cm':'센티미터','mm':'밀리미터','%p':'퍼센트포인트','%':'퍼센트','℃':'도','㎞':'킬로미터','㎏':'킬로그램','㎝':'센티미터','㎜':'밀리미터','㎡':'제곱미터','&':' 앤 ','+':' 플러스 ','↑':' 상승','↓':' 하락','→':'에서 ','＋':' 플러스 '}
def norm(t):
    t=re.sub(r'\[[^\]]*\]|【[^】]*】|<[^>]*>','',t)
    t=re.sub(r'\((종합|상보|2보|3보|속보|1보|영상|사진|전문)[^)]*\)','',t)
    t=re.sub(r'\(([^)]*)\)','',t)
    t=re.sub(r'[“”‘’"\'「」『』《》〈〉]','',t); t=re.sub(r'…+|\.{2,}|·{2,}',', ',t); t=t.replace('·',', ').replace('ㆍ',', ')
    for a,b in HJ.items(): t=re.sub(a+r'(?=[가-힣])(?![은는이가과와을를의에도측군]([^가-힣]|$)|에서|측|군)',b+' ',t); t=t.replace(a,b)
    t=re.sub(r'[\u4e00-\u9fff]','',t)
    t=re.sub(r'(\d),(?=\d{3})',r'\1',t)
    for a,b in WORD.items(): t=t.replace(a,b) if not a.isalpha() else re.sub(rf'(?<![A-Za-z]){a}(?![A-Za-z])',b,t)
    t=re.sub(r'(?<!\d)6월','유월',t); t=re.sub(r'(?<!\d)10월','시월',t)
    t=re.sub(r'(?<!\d)-(?=\d)','마이너스 ',t)
    t=re.sub(r'(?<!\d)(\d{1,2})-(\d{1,2})(?!\d)',lambda m:sino(m[1])+' 대 '+sino(m[2]),t)
    t=re.sub(r'(\d+)\s*[~∼-]\s*(?=\d)',r'\1에서 ',t)
    t=re.sub(r'(\d+):(\d+)',lambda m:sino(m[1])+' 대 '+sino(m[2]),t)
    t=re.sub(r'(\d+)\.(\d+)',lambda m:sino(m[1])+' 점 '+''.join(DG[int(d)] for d in m[2]),t)
    t=re.sub(r'(?<!\d)([1-9]\d?)(여?)\s?('+'|'.join(NAT)+r')(?!월|[0-9])',lambda m:m[0] if m[3]=='대' and int(m[1])%10==0 else native(m[1])+m[2]+' '+m[3],t)
    t=re.sub(r'\d+',lambda m:sino(m[0]) if len(m[0])<16 else m[0],t)
    t=re.sub(r'[A-Z]{1,6}(?![a-z])',lambda m:''.join(LT[c] for c in m[0]),t)
    t=re.sub(r'\s*,\s*(,\s*)*',', ',t); t=re.sub(r'\s+',' ',t).strip(' ,.')
    return t
