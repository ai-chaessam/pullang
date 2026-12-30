# 릴스 7 더빙: 한 줄을 여러 속도와 적는 법으로 만들고, 받아쓰기가 가장 정확하고 길이가 맞는 것을 고른다
# python voice.py <목소리 모델> <받아쓰기 모델> <저장할 폴더> 키,키   (sherpa-onnx, soundfile 필요)
import sherpa_onnx as so,soundfile as sf,numpy as np,sys,re,json,unicodedata,difflib
M,A,O=[p.rstrip('/')+'/' for p in sys.argv[1:4]]; KEYS=sys.argv[4].split(',')
KID=(2,1.26) # 아이 목소리: 여자 목소리를 조금 높인다
L={ # 키: (읽힐 말, 알맞은 길이(초), 적는 법들, 아이?)
 'h1':('쉬는시간종쳤는데',1.12,['쉬는 시간 종 쳤는데,','쉬는 시간, 종 쳤는데.','쉬는 시간 종, 쳤는데?','쉬는 시간 종 쳤는데'],0),
 'h2':('아무도안나가요',.88,['아무도 안 나가요.','아무도, 안 나가요.'],0),
 'h3':('얘들아뭐해',.74,['얘들아, 뭐 해?','얘들아! 뭐 해?'],0),
 'h4':('수학푸는중이었어요',1.15,['수학 푸는 중이었어요!','수학 푸는 중이었어요.'],1),
 'h5':('맞히면부스터',.86,['맞히면 부스터!','맞히면, 부스터!','마치면 부스터!'],0),
 'h6':('꼴찌도역전',.86,['꼴찌도 역전!','꼴찌도, 역전!','꼴찌도 역전합니다!'],0),
 'h7':('국어는문어잡고',1.05,['국어는 문어 잡고,','국어는, 문어 잡고.','국어는 문어 잡고!'],0),
 'h8':('과학은눈싸움하고',1.08,['과학은 눈싸움하고,','과학은 눈싸움하고!'],0),
 'h9':('영어는친구꿀꺽',1.05,['영어는 친구 꿀꺽!','영어는, 친구 꿀꺽!','영어는 친구 꿀꺽.'],0),
 'h10':('안전교육은달나라에서',1.18,['안전교육은 달나라에서!','안전 교육은 달나라에서.'],0),
 'h11':('쌤은퀴즈고르고',.95,['쌤은 퀴즈 고르고,','쌤은, 퀴즈 고르고.','쌤은 퀴즈 고르고!'],0),
 'h12':('맵고르고',.66,['맵 고르고,','맵 고르고!'],0),
 'h13':('큐알띄우면끝',.92,['큐알 띄우면 끝!','큐알 띄우면, 끝!','큐알, 띄우면 끝!','큐알 띄우면 끝.'],0),
 'h14':('설치도가입도없고',1.05,['설치도 가입도 없고,','설치도, 가입도 없고.'],0),
 'h15':('전과목전부무료',1.15,['전 과목, 전부 무료!','전 과목 전부, 무료!','전 과목, 전부 다 무료!'],0),
 'h16':('쌤한판만더요',.95,['쌤, 한 판만 더요!','쌤! 한 판만 더요!'],1),
 'h17':('팔로우하고댓글에풀랑말랑남기시면링크보내드려요',3.1,['팔로우하고, 댓글에 풀랑말랑 남기시면, 링크 보내 드려요!','팔로우하고 댓글에 풀랑말랑, 남기시면 링크 보내 드려요!'],0)}
t=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=M+'duration_predictor.onnx',text_encoder=M+'text_encoder.onnx',vector_estimator=M+'vector_estimator.onnx',vocoder=M+'vocoder.onnx',tts_json=M+'tts.json',unicode_indexer=M+'unicode_indexer.bin',voice_style=M+'voice.bin'),num_threads=1)))
r=so.OfflineRecognizer.from_sense_voice(model=A+'model.int8.onnx',tokens=A+'tokens.txt',language='ko',use_itn=False,num_threads=1)
jm=lambda s:unicodedata.normalize('NFD',re.sub('[^가-힣]','',s.replace('QR','큐알').replace('쌤','샘')))
def hear(x,sr):
    n=int(len(x)*16000/sr); y=np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x).astype(np.float32); y=np.concatenate([np.zeros(4000,np.float32),y,np.zeros(6000,np.float32)]); s=r.create_stream(); s.accept_waveform(16000,y); r.decode_stream(s); return s.result.text
for k in KEYS:
    want,dur,texts,kid=L[k]; sid,up=KID if kid else (5,1); C=[]
    for s in texts:
        for sp in ((.72,.84,.95) if kid else (.84,.95,1.06,1.18)):
            g=so.GenerationConfig(); g.sid=sid; g.num_steps=16; g.speed=sp; g.extra={'lang':'ko'}; q=t.generate(s,g); x=np.array(q.samples); sr=q.sample_rate
            e=np.sqrt(np.convolve(x*x,np.ones(441)/441,'same')); on=np.where(e>.012)[0]; y=x[max(0,on[0]-300):on[-1]+2200]
            if up!=1: y=np.interp(np.arange(0,len(y)-1,up),np.arange(len(y)),y)
            d=len(y)/sr-.05; h=hear(y,sr); m=1-difflib.SequenceMatcher(None,jm(want),jm(h)).ratio(); C.append((round(m*3+max(0,np.log(d/dur))*2.2+max(0,np.log(dur/d))*.8,3),round(m,3),round(d,2),sp,s,h,y))
    C.sort(key=lambda c:c[0]); c=C[0]; sf.write(f'{O}rv_{k}.wav',c[6]/np.abs(c[6]).max()*.92,sr); print(k,c[:6],'| 다음',C[1][:4],flush=True)
