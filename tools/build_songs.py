"""후보 중에서 고른 영상으로 site/data/songs.json 을 만든다. 첫 번째가 기본, 나머지는 예비 영상."""
import json,sys
sys.path.insert(0,'tools')
from songs_src import S
c=json.load(open('tools/candidates.json'))
PICK={k:v.split() for k,v in dict(
oreumak='X-3Wl2eBLSQ HwC3KGJKZIg',eolgul='rdf-9ugjyyQ pNKs8PcP934',pungpung='YHUSLFkUjrE cynDpn8iQjk',miro='LCbv476BgaQ edgeLYKd9gA',huhoe='Z-OC0cTOvUY',
beodeunamu='xGcNmFQ0Eb8 IqnHt-dVclA',chongmajeun='cPi0N7x-KhQ uSdlduWm4HM',itjimarayo='YGXFS0cMZtU J0I1js6lDSE',raguyo='WA6LcemmCzY Efw6x5EvuJ0',myeongtae='RGKpdce2mz4 -HLKALqGXNo',
nabi='ykKkbcurR34 TGQR63oqFIM',i1178='c-ejH7_g29o sysxOIVrXJM',hanggu='FzmMRb6SbFY',redflavor='WyiIGEHQP8o',badboy='J_CFBjAyPWE JIq5JWu4BaA',
jege='9eBeHuSLHYI Hvl-rRP21BY',algosip='zjwbNcxhQsU RE2IX3s88Ds',gangsan='KrQvqITCJGM 5DScL0Atx0I',chatjip='NbnlzcgiSIM h-zJCGUbZoc',kkum='ekWoC_MgMtM 0jUR_UyF27g',
danbal='43nmgwdMu54 lY-59TL8kxg',yeohaeng='eGC5_DHWPh8 99gaqvCDWIg',chinguyeo='kOBoQe-aJuc qk_dZxCa46A',sowon='1RmAhRN2_t4',
springday='xEeFrLSkMm8',dynamite='gdZLi9oWNZg BV2FdDmGiW0',butter='WMweEpGlu_U ilqQJrbXghQ',travel4='xRbPAVnqtcs mDamCuUyaNQ',olle='TTZvrQbRQtU LIs6iSm9-Xo',baekse='5DkZ_EsMTGU d-MI-I8xHSs',
maeum='he2C4lx63M0 oI7kHcH92qg',apink='fidWxvVosZM rMS_KNA9txU',gfriend='YYHyAIFG3iI bjRMhQpOYAM',bangbang='2ips2mM7Zqw uxqjsXjSKPk',
cherry='tXV7dfvSefo uEsT7K_X7Pw',notcherry='ouR4nn1G9r4',bombombom='k3-BDy55tq4',naman='AsXxuIdpkWM b-PlUO9Ft8A',whatspring='cIGgSI1uhKI',kkotsongi='yzlv2yX7lzQ tHkMjexi2_Q',
gohyangbom='-Jsxfh_a-wY x3_953Ky74U',bomnal='sq_bgLSm40I CIhGbkR7HO8',namchon='POSxlm_rs98 kQTLw1uYfT8',ioi='xrtIvoVxPKo n_QcYtFIW4E',bombi='jYNqF3pa1Jw GGSZdNAA1S0',kkotbat='CDAGPkyEgiI UwFjBdv_Q1U',
insummer='_HsRbUaVw5c 04rpINAP2Zs',haebyeon='cq5SsjeoWXA GuKqGf74XF0',badawangja='fgvphH7z1qw 2rqAdWXmerc',jeju='-qoQZ98kMW0 aruxSQu8rOY',naengmyeon='0zGDQ9r36p4 aZc5plMlCOQ',bingsu='l3ikD_C1Khg SWcZJ7_wn3U',
yeosu='K2MFPTekyMM zekDc_07xSo',dolphin='oaRTMjLdiDw H_ubfa-IebY',rain='afxLaQiLu-o V2wLc90MDI8',summerdream='vUOXl5bgK7I QOiyorM0qkI',sleepless='llY4UtFtrgM xLmv-gp5ZQ4',gayo='VU3MlmwqpDc DMtUCmez2VE',
october='fMmgz5RS0RE 4WQwW6FrDGc',morning='ZDoH5dQ58ps V2Mzp7ewg9M',postoffice='mhooCdRgMGk I0U6qYAfvnY',gaeul='k86b7E8ZVZ0 PZ-RcadYDv4',meotjin='w4XQji28p6M eCeuIuoS5pA',gwanghwamun='DDPKCyvDljA wJmFkK7MBI0',
umbrella='x5EC1TVrr3g pdJJzgBp86s',autumnlove='tvV4FwF-aAQ E7vgjQEQUZw',cosmos='wGT15EJKlnY UO1k9jnkD5o',nagyeop='HeXBmDBBi5k qACxgqGmgxY',hyangsu='32Tnq3xqHgI GYZbRNVOhHI',vibe='K4gAZmebYzI bVaKSJX2uW0',
snowflower='AqwyuF0Rp8k isUdfdszLXs',goblin='6rS7OUGXUik BPea_T3ruxE',winterrain='o2EIyccJ1dM __UPUWerPP4',snowzion='uUt4lwddk8U lYrdIj-BnM8',whitewinter='aROtaEiIQHY OEh9piY0rhQ',hoesang='5HGm4FBTGmc 8sZ-W-bVVoA',
firstsnow='h0b4nw7NDhA mHe3amVvtVo',snowman='gPNu9OIj4Zo 5U_rbLPhY9U',huinnun='FVY_GHHwpKo LQ0WkGdOEDY',winterchild='EAUBvMLTtco EJFXNpb6p3I',andong='-kpve_FSzc4 5MS-GpklkHs',cheotnun='gE4NnpDqr88 ADHIFTFESQY',
winterstory='qeraRr1ubvo puRQyA3UPXs',winterbada='BXC3iiK1r9c dSzwdgTWdW0',dec32='l_2pu6P7MB4 RnBGzPTA47Q',
ijen='QrqYvbdAYcE HaNBWxk6xik',saehae='QoLGyujSc2k yDCfuQLPhyY',goose='e-WOXDNRef0 12tDRqDAbBQ',candle='IJRo4GJqTfE h_DnVzMrkkg',haengjin='cG1RKge8Sg8 ByFPlUo2q84',beautiful='We9VjWLckpc G_QIqKxSUZs',
kkachi='ctmsSXY2zs8 5EN4dZUAlhk',gohyangyeok='tYp6k1BwEQ8 WAxmKU8o4hA',meonameon='-vRiU9DQP84 NNdaF4snjUM',bonnae='Td6Au02Pt5o D9HqIwLfPzo',bumo='9P9OuEBFzn4 ghl7iQyBmX8',arirang='hKFxLkcqEpI',
holo='cyd5XIuBpSo RD7Y3zTll_Q',poongnyeon='OXRLW90YHDE 1oFeU4u-CIo',baennorae='3_Wj4QEOAJE MNDrn2beY0Q',daltaryeong='h46aMxExtvE qnbD_rY_maI',ganggang='XU2idvvzMu8',kwaejina='UVBIs2CpDJc g8jTxi8qw08',
dal='LgSHJXVOnfA eQn2739rdqY',geune='qUboq298HGE mMGW8fj5lsw',gunbam='P79BCJ6YUug eWzHeEM2x5U',
samil='BWVrdnqeZJs TlEW2Ra_r_k',daehani='p4nY65XpDDY 5pJdsSY-fEc',eorini='kLEFTfgMomc PRiZ__14s8c',bimok='wE4wpdOSIgk ew0G09K1Ix4',gwangbok='6s9uFSyIkB0 UKrWCyLuQRk',gaecheon='o5nSPuvdPrk LNnzI7kZCGg',hangeul='vPoLF8uxjc8 lbDSKXogbXI',
merry='w14rSMl35ro 670vjwvmcts',xmasnikka='JkRKxxLiDNI',musthave='qWqKrwpw2kY _RFdjrKyGqY',chukbok='bvFrznbrJzU PKhM2Ma2Pic',silent='zvZ3jmFlQvg',
frontier='xazWsDsYkf4 UOp7yuJIkDQ',aegukga='RYdiUbuerbE sQV9CfkDeHI').items()}
# 실제 브라우저에서 외부 재생이 막힌 것으로 확인된 영상 (자동 생성 음원)
BLOCK=set('''cynDpn8iQjk LCbv476BgaQ 5DScL0Atx0I h-zJCGUbZoc ekWoC_MgMtM 99gaqvCDWIg kOBoQe-aJuc TTZvrQbRQtU he2C4lx63M0 fidWxvVosZM -Jsxfh_a-wY jYNqF3pa1Jw CDAGPkyEgiI _HsRbUaVw5c cq5SsjeoWXA fgvphH7z1qw
l3ikD_C1Khg vUOXl5bgK7I llY4UtFtrgM VU3MlmwqpDc fMmgz5RS0RE ZDoH5dQ58ps k86b7E8ZVZ0 w4XQji28p6M DDPKCyvDljA x5EC1TVrr3g wGT15EJKlnY K4gAZmebYzI AqwyuF0Rp8k aROtaEiIQHY h0b4nw7NDhA EAUBvMLTtco -kpve_FSzc4
gE4NnpDqr88 BXC3iiK1r9c l_2pu6P7MB4 QrqYvbdAYcE IJRo4GJqTfE cG1RKge8Sg8 We9VjWLckpc 5EN4dZUAlhk tYp6k1BwEQ8 WAxmKU8o4hA -vRiU9DQP84 NNdaF4snjUM Td6Au02Pt5o D9HqIwLfPzo 9P9OuEBFzn4 MNDrn2beY0Q w14rSMl35ro qWqKrwpw2kY UOp7yuJIkDQ XUzpX41c9Uo'''.split())
PICK['olle']=['HLziUdLfxHc','LIs6iSm9-Xo']; PICK['gohyangyeok']=['IcoRhvm1xbM','Qm5Lw2I3pI0']; PICK['meonameon']=['U-i94B6JA2Y','TkrHOCRFnp0']; PICK['bonnae']=['KHqjqDZfEAE','N1IGwjciWyU']; PICK['gohyangbom']=['x3_953Ky74U','n-bbKl2LsPk']
PICK.update(miro=['edgeLYKd9gA','BVWzd661qu0'],bumo=['ghl7iQyBmX8','gceayCOHkfU'],xmasnikka=['JkRKxxLiDNI','7rl5ivVxgCs'],bingsu=['SWcZJ7_wn3U','atgg7HI_x_M'],badawangja=['2rqAdWXmerc','ehrbOi8b4c4'],maeum=['Ry2Grm4p70o','oI7kHcH92qg'],arirang=['hKFxLkcqEpI','ngXHTQVKEic'])
import re
def spare(k,have):
    """예비 영상 하나를 후보에서 고른다"""
    d0=have[0][1] if have else None; r=[]
    for e in c[k]:
        if e['id'] in BLOCK or e['id'] in [h[0] for h in have] or e['ok']!=[200,'OK'] or 'Topic' in (e['ch'] or ''): continue
        if re.search(r'커버|[Cc]over|노래방|직캠|반주|Karaoke|MR|재해석|합동|메들리|모음|연속|배우기|뉴스',e['t'] or ''): continue
        if not 60<=e['d']<=420 or d0 and abs(e['d']-d0)>45: continue
        t=next(x[1] for x in S if x[0]==k); core=re.sub(r'[^가-힣A-Za-z0-9]','',t)[:4]
        if core not in re.sub(r'[^가-힣A-Za-z0-9]','',e['t'] or ''): continue
        r.append((e['v'] or 0,e['id']))
    return max(r)[1] if r else None
# 후보 검색에서 함께 나온 다른 곡·다른 무대
EXTRA=[("miryang","밀양아리랑","국악","folk chuseok seollal dano","arirang","igwkrY24068"),
("jindo","진도아리랑","국악","folk chuseok seollal daeboreum","arirang","60HYk8hNZk4"),
("goblin_live","첫눈처럼 너에게 가겠다","에일리","winter","goblin","BPea_T3ruxE"),
("dec32_live","12월 32일","별","winter yearend newyear","dec32","TCxHuSZumb8"),
("candle_live","촛불 하나","지오디","newyear yearend","candle","VrbEPUXD_BY"),
("snowman_live","눈사람","정승환","winter","snowman","7V8JI93Lov4"),
("chatjip_live","그 겨울의 찻집","조용필","pyongyang winter","chatjip","5NkSI5K3GJQ"),
("winterchild_live","겨울아이","이종용","winter","winterchild","h4-lxUC2dH0"),
("cheotnun_live","첫눈이 온다구요","이정석","winter","cheotnun","FYbwOWgCwDY"),
("christmastime","크리스마스 타임","젤리피쉬 가수들","christmas","xmasnikka","izxHZTA4NFg"),
("propose","겨울고백","성시경·박효신·서인국·빅스","winter christmas","xmasnikka","jwS_UbJ2Geg"),
("morning_live","가을 아침","아이유","autumn","morning","QT9XfbtVAbE"),
("vibe_live","가을 타나 봐","바이브","autumn","vibe","KdcNXwGRHGk"),
("yeosu_live","여수 밤바다","장범준","summer","yeosu","CaLGszSWIK8"),
("cherry_live","벚꽃 엔딩","장범준","spring","cherry","tbJX9f2MYPs"),
("kkotsongi_live","꽃송이가","장범준","spring","kkotsongi","5gE6b3P7mDI"),
("naman_live","나만, 봄","볼빨간사춘기","spring","naman","EDPev1OvlVY")]
FIX={'daltaryeong':('달타령','김부자'),'geune':('그네','소프라노 황수미'),'bimok':('비목','바리톤 고성현'),'gunbam':('군밤타령','송소희'),
 'sowon':('다시 만납시다, 우리의 소원','평양공연 출연진'),'aegukga':('애국가','케이비에스 교향악단'),'ganggang':('강강술래','국립남도국악원')}
ADD={'arirang':'newyear folk','holo':'newyear','gangsan':'newyear','kkum':'newyear','miryang':'newyear','poongnyeon':'folk','baennorae':'folk','gunbam':'folk','kwaejina':'folk','ganggang':'folk','daltaryeong':'folk'}
def find(k,i):
    for e in c[k]+[e for r in c.values() for e in r]:
        if e['id']==i: assert e['ok']==[200,'OK'],(k,i,e['ok']); return e
    raise SystemExit(f'{k} {i} 없음')
out=[]; new=[]
rows=[(k,t,a,g,k,PICK[k]) for k,t,a,g,q in S]+[(k,t,a,g,src,[i]) for k,t,a,g,src,i in EXTRA]
for k,t,a,g,src,ids in rows:
    if k in FIX: t,a=FIX[k]
    ids=[i for i in ids if i not in BLOCK]; es=[find(src,i) for i in ids]
    if len(es)<2 and k==src:
        x=spare(k,[[e['id'],e['d']] for e in es])
        if x: es.append(find(k,x)); new.append((k,x,es[-1]['ch'],es[-1]['t'][:40],[int(e['d']) for e in es]))
    assert es,k
    out.append(dict(k=k,t=t,a=a,g=(g+' '+ADD.get(k,'')).split(),v=[[e['id'],int(e['d'])] for e in es],ch=es[0]['ch']))
json.dump(out,open('site/data/songs.json','w'),ensure_ascii=False,separators=(',',':'))
from collections import Counter
print(len(out),Counter(x for s in out for x in s['g']))
for n in new: print('예비',*n)
