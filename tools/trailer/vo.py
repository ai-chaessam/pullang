# 더빙 만들기: 컴퓨터 목소리(Supertonic 3, 열 번째로 들려준 목소리 sid 6, 사용자가 고름). python vo.py 모델폴더 1.15
# 말마다 길이와 쉬는 곳을 재어 준다. 화면의 누름(comp.html 의 PG)과 맞춘다. pip install sherpa-onnx soundfile
import sherpa_onnx as so, soundfile as sf, numpy as np, sys, json
m=sys.argv[1].rstrip('/')+'/'
c=so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=m+'duration_predictor.onnx',text_encoder=m+'text_encoder.onnx',vector_estimator=m+'vector_estimator.onnx',vocoder=m+'vocoder.onnx',tts_json=m+'tts.json',unicode_indexer=m+'unicode_indexer.bin',voice_style=m+'voice.bin'),num_threads=4))
t=so.OfflineTts(c)
L={'pick':'먼저 문제를 골라요. 학년을 누르고, 과목을 누르고, 단원을 고르면 끝!','lib':'다른 선생님이 만든 문제도 바로 쓸 수 있어요.','map':'다음은 맵이에요. 열두 가지 게임 가운데, 마음에 드는 걸 골라 보세요!','win':'문제를 맞히면, 게임도 더 유리해져요!','qr':'큐알만 띄우면, 로그인 없이 바로 들어와요.','rep':'우리 반을 만들면, 누가 어디서 막혔는지 리포트로 보여요.','redo':'틀린 문제는 모아서, 게임으로 한 번 더!'}
sp=float(sys.argv[2]); out={}
for k,s in L.items():
    g=so.GenerationConfig(); g.sid=6; g.num_steps=32; g.speed=sp; g.extra={'lang':'ko'}; r=t.generate(s,g); x=np.array(r.samples); sr=r.sample_rate; e=np.sqrt(np.convolve(x*x,np.ones(441)/441,'same')); on=np.where(e>.012)[0]; x=x[max(0,on[0]-400):on[-1]+2600]; e=e[max(0,on[0]-400):on[-1]+2600]
    q=e<.012; gaps=[]; i=0
    while i<len(q):
        if q[i]:
            j=i
            while j<len(q) and q[j]: j+=1
            if (j-i)/sr>.09 and j<len(q)-3000 and i>0: gaps.append((round(i/sr,2),round(j/sr,2)))
            i=j
        else: i+=1
    x=x/np.abs(x).max()*.92; sf.write(f'vo_{k}.wav',x,sr); out[k]=[round(len(x)/sr,2),gaps]; print(k,out[k])
