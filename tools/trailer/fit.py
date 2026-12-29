# 짧은 말은 모델이 너무 빨리 읽는다. 여러 속도로 만들어 1초에 6.8글자에 가장 가까운 것을 고른다
# 목소리는 SID=5 처럼 고른다 (0~4 여자, 5~9 남자). 6 이 아니면 rv_s5f1.wav 처럼 이름 앞에 붙는다
import sherpa_onnx as so, soundfile as sf, numpy as np, sys, json, re, os
SID=int(os.environ.get('SID',6)); P='' if SID==6 else f's{SID}'
m=sys.argv[1].rstrip('/')+'/'; keys=sys.argv[2].split(',')
t=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=m+'duration_predictor.onnx',text_encoder=m+'text_encoder.onnx',vector_estimator=m+'vector_estimator.onnx',vocoder=m+'vocoder.onnx',tts_json=m+'tts.json',unicode_indexer=m+'unicode_indexer.bin',voice_style=m+'voice.bin'),num_threads=1)))
L=json.load(open('say.json'))
for k in keys:
    s,_,kid=L[k]; n=len(re.findall('[가-힣]',s)); best=None
    for sp in (.68,.84,1.0,1.18):
        g=so.GenerationConfig(); g.sid=SID; g.num_steps=16; g.speed=sp; g.extra={'lang':'ko'}; r=t.generate(s,g); x=np.array(r.samples); sr=r.sample_rate; raw=len(x)
        e=np.sqrt(np.convolve(x*x,np.ones(441)/441,'same')); on=np.where(e>.012)[0]; a,b=on[0],on[-1]; d=(b-a)/sr/(kid or 1)
        y=x[max(0,a-300):b+2200]
        if kid: y=np.interp(np.arange(0,len(y)-1,kid),np.arange(len(y)),y)
        c=(abs(np.log(n/d/7.2)),sp,round(d,2),round(a/sr,2),round((raw-b)/sr,2))
        if best is None or c<best: best=c; sf.write(f'rv_{P}{k}.wav',y/np.abs(y).max()*.92,sr)
    L[k][1]=best[1]; print(P+k,s,'글자',n,best,flush=True); json.dump({k:best[1]},open(f'fit_{P}{k}.json','w'))
