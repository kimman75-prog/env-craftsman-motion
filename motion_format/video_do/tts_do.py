# -*- coding: utf-8 -*-
"""용존산소 영상용 — 코랩에서 실행: CosyVoice2 합성 + 판정(판서 v3 colab_tts.py 와 같은 코드·같은 기준 녹음). 줄(L001…)마다 wav + 낱말 시각.
준비(코랩): /content/CosyVoice(공식 코드+모델) · /content/job/{engine_all.json, ref_clean.wav, colab_tts.py}
실행: cd /content/job && python colab_tts.py [키 …]   → /content/job/out/qNN/audio/NN.wav · words.json → 문항마다 /content/job/tts_qNN.zip"""
import os, sys, re, json, difflib, zipfile, torch, torchaudio, whisper
sys.path.insert(0, '/content/CosyVoice'); sys.path.insert(0, '/content/CosyVoice/third_party/Matcha-TTS')
os.chdir('/content/CosyVoice')
from cosyvoice.cli.cosyvoice import AutoModel
from cosyvoice.utils.common import set_all_random_seed

JOB = '/content/job'
tts = AutoModel(model_dir='pretrained_models/CosyVoice2-0.5B')
asr = whisper.load_model('medium', device='cuda' if torch.cuda.is_available() else 'cpu')
REF = JOB + '/ref_clean.wav'
REF_TEXT = '그럼 얘는 자신은 환원되면서 상대방을 산화시키는 산화제가 되겠죠. 정확하게 알아야 문제를 풀 수가 있겠죠.'
SPEED, TAKES = 1.15, 12
# 다시 만들기: 시드가 고정이라 같은 키를 다시 돌리면 똑같은 소리가 나온다 → SEED_BASE 를 바꾸고, 한 글자 오독도 걸러지게 MINSIM 을 올린다
SEED_BASE = int(os.environ.get('SEED_BASE', '3000')); MINSIM = float(os.environ.get('MINSIM', '0.95'))
SR = tts.sample_rate
FILLERS = ['요거', '요게', '요렇게', '요것', '이거', '그래서', '사실', '그러니까', '근데', '음', '어', '아', '자', '네', '뭐', '좀', '그럼', '얘는']
HINT = '음, 어, 요거, 요게, 그래서, 사실, 자, 네. '
ENG = json.load(open(JOB + '/engine_do.json', encoding='utf-8'))   # [[id, 엔진 글, 기대 글], …]
only = set(sys.argv[1:])


def clean(s): return re.sub(r'[^가-힣0-9]', '', s)
def words(s): return re.findall(r'[가-힣0-9]+', s)


def voiced(w):
    hop = SR // 100; a = w[0]; n = a.shape[0] // hop
    return (a[:n * hop].reshape(n, hop).pow(2).mean(1).sqrt() > 10 ** (-35 / 20)).tolist()


def judge(w, want):
    torchaudio.save('/content/_t.wav', w, SR)
    r = asr.transcribe('/content/_t.wav', language='ko', initial_prompt=HINT, temperature=0, word_timestamps=True)
    heard = r['text'].strip(); ws = [x for s in r['segments'] for x in s.get('words', [])]
    probs = []
    extra = [x for x in words(heard) if any(x.startswith(f) and len(x) <= len(f) + 1 for f in FILLERS) and x not in words(want)]
    if extra: probs.append('군말:' + ','.join(extra))
    if ws:
        s0 = max(0.0, ws[0]['start'] - 0.08)
        w = w[:, int(s0 * SR):min(w.shape[1], int((ws[-1]['end'] + 0.15) * SR))]
        v = voiced(w); cov = [False] * len(v)
        for x in ws:
            for i in range(max(0, int((x['start'] - s0 - 0.06) * 100)), min(len(v), int((x['end'] - s0 + 0.06) * 100))): cov[i] = True
        run = br = 0
        for i in range(len(v)):
            run = run + 1 if (v[i] and not cov[i]) else 0; br = max(br, run)
        if br >= 15: probs.append('낱말 밖 소리 %.2f초' % (br / 100))
        for x in ws:
            if x['end'] - x['start'] > 0.16 * (len(clean(x['word'])) or 1) + 0.45: probs.append('늘어짐:' + x['word'].strip())
    else:
        probs.append('받아쓰기 없음')
    return difflib.SequenceMatcher(None, clean(want), clean(heard)).ratio(), w, heard, probs



WORDS, REPORT = {}, []
OUT = JOB + '/out/audio'; os.makedirs(OUT, exist_ok=True)
for key, text, want in ENG:
    if only and key not in only: continue
    p = '%s/%s.wav' % (OUT, key)
    if os.path.exists(p) and not only: continue          # 이어 하기
    best = None
    for take in range(TAKES):
        set_all_random_seed(SEED_BASE + 71 * take + int(key[1:]))
        w = torch.cat([j['tts_speech'] for j in tts.inference_zero_shot(text, REF_TEXT, REF, stream=False, speed=SPEED, text_frontend=False)], dim=1)
        sc, w, heard, probs = judge(w, want)
        score = sc - 0.25 * len(probs)
        print(key, take, round(score, 3), '%.1f초' % (w.shape[1] / SR), heard[:60], ' '.join(probs)[:70], flush=True)
        if best is None or score > best[0]: best = (score, w, heard, probs, take + 1, sc)
        if sc >= MINSIM and not probs: break
    _, w, heard, probs, tries, sc = best
    torchaudio.save(p, w, SR)
    WORDS[key] = {'text': want, 'heard': heard, 'score': round(sc, 3), 'tries': tries, 'problems': probs, 'sec': round(w.shape[1] / SR, 3)}
    REPORT.append('%s %.3f %s %s' % (key, sc, ' '.join(probs) or '깨끗', heard))
    print('  →', REPORT[-1], flush=True)
    json.dump(WORDS, open(OUT + '/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(JOB + '/out/report.txt', 'w', encoding='utf-8').write(chr(10).join(REPORT))
with zipfile.ZipFile(JOB + '/tts_do.zip', 'w') as z:
    for f in sorted(os.listdir(OUT)): z.write(OUT + '/' + f, 'audio/' + f)
    z.write(JOB + '/out/report.txt', 'report.txt')
print('끝 —', len(REPORT), '줄', flush=True)
