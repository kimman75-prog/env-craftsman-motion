# -*- coding: utf-8 -*-
"""구간 프레임 + 줄별 음성 → 최종 mp4 · srt · ass · TTS 대본 · 유튜브 챕터.
사용: python assemble.py --seg <프레임 폴더> --audio <wav 폴더(words.json 포함)> --bgm <mp3> --out <출력 폴더> [--stills] [--no-encode]
 - 소리가 시간표의 기준: 구간 안에서 줄을 차례로 놓고, 화면은 그 단계 길이에 맞춰 0.67~1.6배로 늘이고 줄인다(모자라면 마지막 장면을 잡아 둠).
 - BGM 은 인트로·준비 구간에서만(구간 2 끝에서 서서히 줄여 끈다). 효과음 없음."""
import argparse, json, math, os, re, subprocess, sys, wave
from pathlib import Path
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFilter

FPS = 30
SR = 24000
LEAD, GAP, TAILPAD = 0.35, 0.50, 0.9      # 구간 첫 줄 앞 · 줄 사이 · 구간 끝 여유(초)
MAXSLOW, MAXFAST = 1.5, 1.6               # 화면을 늘이는 한계 · 줄이는 한계
FF = os.environ.get('FFMPEG', 'ffmpeg')
FONT = os.environ.get('SUBFONT', 'NanumGothic')
SECDEF = [  # (구간번호, 캡처 이름, 구간 종류) — 보고서 캡처는 8·9·10 으로 나눈다
    ('1', 'intro'), ('2', 'home'), ('3', 'sampling'), ('4', 'reagent'), ('5', 'oral'), ('6', 'sulfuric'), ('7', 'titration'),
    ('8', 'report'), ('9', 'report'), ('10', 'report'), ('11', 'tablet'), ('12', 'end')]
SPLIT_END = 0.62       # 보고서 끝 구간에서 9(훑기)가 차지하는 비율 — 나머지는 10(a=4.60 카드)
FOOT = {'clean': 34, 'ui': 150}   # 자막 아래 여백(px): 순수 캡처 / 실습 화면(아래 띠 위)


def load_json(p): return json.load(open(p, encoding='utf-8'))


def step_ranges(tl, wanted):
    """타임라인 steps 로 {단계: (시작, 끝)} — wanted(자막 앵커가 있는 단계)에 속하지 않는 단계는 앞 단계에 붙인다."""
    st = tl['steps']; n = tl['frames']; items = []
    for i, (f, k) in enumerate(st):
        items.append([k, f, st[i + 1][0] if i + 1 < len(st) else n])
    out = {}; cur = None
    for k, a, b in items:
        if k in wanted:
            out[k] = [a, b]; cur = k
        elif cur is not None:
            out[cur][1] = b
        else:
            pending = (a, b)
            out.setdefault('__pre', [a, b])
    # 첫 앵커 단계 앞쪽 프레임(제목 등)은 첫 앵커에 붙인다
    if '__pre' in out and out:
        pre = out.pop('__pre'); first = min(out.values(), key=lambda r: r[0]) if out else None
        if first and pre[0] < first[0]: first[0] = pre[0]
    return {k: tuple(v) for k, v in out.items()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--seg', required=True); ap.add_argument('--audio', required=True); ap.add_argument('--bgm', default='')
    ap.add_argument('--out', required=True); ap.add_argument('--narr', default=str(Path(__file__).with_name('narration.json')))
    ap.add_argument('--stills', action='store_true'); ap.add_argument('--no-encode', action='store_true')
    a = ap.parse_args()
    seg, aud, out = Path(a.seg), Path(a.audio), Path(a.out); out.mkdir(parents=True, exist_ok=True)
    N = load_json(a.narr); lines = N['lines']; SEC = N['sec']
    words = load_json(aud / 'words.json')
    for L in lines:
        L['dur'] = words[L['id']]['sec']
    TL = {}
    for _, nm in SECDEF:
        p = seg / nm / 'timeline.json'
        if nm not in TL and p.exists(): TL[nm] = load_json(p)

    # ── 1. 구간별 조각 계획
    plan = []          # 조각: {sec, lines:[L…], seg, f0, f1, clean}
    for sec, nm in SECDEF:
        ls = [L for L in lines if L['sec'] == sec]
        if not ls: continue
        tl = TL[nm]; n = tl['frames']
        if nm == 'report':
            e = tl['end_frame']
            if sec == '8':
                rng = step_ranges({'steps': [s for s in tl['steps'] if s[1] != 'end'] + [[e, 'end']], 'frames': e}, {x['anchor'].split(':')[1] for x in ls})
                # 보고서 단계: 앞(제목)~end 직전
                groups = rng
                _plan_steps(plan, sec, nm, ls, groups, tl)
                continue
            mid = e + int((n - e) * SPLIT_END)
            plan.append({'sec': sec, 'lines': ls, 'seg': nm, 'f0': e if sec == '9' else mid, 'f1': mid if sec == '9' else n, 'tl': tl, 'key': sec})
            continue
        anchors = [x['anchor'] for x in ls]
        if all(':' in x and x.split(':')[0] in ('sampling', 'reagent', 'oral', 'sulfuric', 'titration') for x in anchors):
            wanted = {x.split(':')[1] for x in anchors}
            rng = step_ranges(tl, wanted)
            _plan_steps(plan, sec, nm, ls, rng, tl)
        else:
            plan.append({'sec': sec, 'lines': ls, 'seg': nm, 'f0': 0, 'f1': n, 'tl': tl, 'key': sec})

    # ── 2. 시간표(소리 기준)
    t = 0.0; clips = []; subs = []; chapters = []; tts_lines = []; frames_out = []   # frames_out: (seg, frame idx)
    cur_sec = None
    for pc in plan:
        if pc['sec'] != cur_sec:
            cur_sec = pc['sec']; chapters.append((t, cur_sec))
        G = LEAD + sum(L['dur'] + GAP for L in pc['lines']) - GAP + TAILPAD
        C = (pc['f1'] - pc['f0']) / FPS
        F = max(G, C / MAXFAST)
        rate = min(MAXFAST, max(1 / MAXSLOW, C / F)); play = C / rate
        nf = int(round(F * FPS)); npl = int(round(play * FPS))
        for j in range(nf):
            k = min(j, npl - 1) * rate
            frames_out.append((pc['seg'], pc['f0'] + min(pc['f1'] - pc['f0'] - 1, int(k))))
        ts = t + LEAD
        for L in pc['lines']:
            clips.append((ts, L)); subs.append((ts, ts + L['dur'] + .25, L, pc['seg']))
            ts += L['dur'] + GAP
        pc['t0'], pc['t1'], pc['F'] = t, t + F, F
        t += nf / FPS
    total = t
    print('구간 조각', len(plan), '총 길이 %.1f초 (%d:%02d)' % (total, total // 60, total % 60), flush=True)

    # ── 3. 소리: 줄 놓기 + BGM(1·2 구간)
    nar = np.zeros(int((total + 1) * SR), dtype=np.float32)
    for ts, L in clips:
        w, sr = sf.read(str(aud / (L['id'] + '.wav')), dtype='float32')
        if w.ndim > 1: w = w.mean(1)
        if sr != SR:
            idx = np.linspace(0, len(w) - 1, int(len(w) * SR / sr)); w = np.interp(idx, np.arange(len(w)), w).astype(np.float32)
        i0 = int(ts * SR); nar[i0:i0 + len(w)] += w[:len(nar) - i0]
    sf.write(str(out / 'narration.wav'), nar, SR)
    sec2_end = max(pc['t1'] for pc in plan if pc['sec'] == '2')
    bgm_end = sec2_end

    # ── 4. 자막(ass/srt), 대본, 챕터
    def tfmt(s, ms=True):
        h, m = int(s // 3600), int(s % 3600 // 60); sec = s % 60
        return '%02d:%02d:%06.3f' % (h, m, sec) if ms else '%d:%02d' % (int(s // 60), int(s % 60))
    def srt_t(s): return tfmt(s).replace('.', ',')
    def ass_t(s): return '%d:%02d:%05.2f' % (int(s // 3600), int(s % 3600 // 60), s % 60)
    clean_secs = {nm for nm in TL if TL[nm].get('clean')}
    KEY = '{\\c&H4AD2FF&}'; BASE = '{\\c&HFFFFFF&}'
    def ass_text(sub):
        return re.sub(r'\[\[(.+?)\]\]', lambda m: KEY + m.group(1) + BASE, sub)
    ass = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1920', 'PlayResY: 1080', 'WrapStyle: 2', '',
           '[V4+ Styles]', 'Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',
           'Style: Clean,%s,58,&HFFFFFF&,&HFFFFFF&,&H38241E1E&,&H00000000&,-1,0,0,0,100,100,0,0,3,16,0,2,60,60,%d,1' % (FONT, FOOT['clean']),
           'Style: Ui,%s,58,&HFFFFFF&,&HFFFFFF&,&H38241E1E&,&H00000000&,-1,0,0,0,100,100,0,0,3,16,0,2,60,60,%d,1' % (FONT, FOOT['ui']), '',
           '[Events]', 'Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
    srt = []
    for i, (s0, s1, L, nm) in enumerate(subs):
        style = 'Clean' if TL[nm].get('clean') else 'Ui'
        ass.append('Dialogue: 0,%s,%s,%s,,0,0,0,,%s' % (ass_t(s0), ass_t(s1), style, ass_text(L['sub'])))
        srt.append('%d\n%s --> %s\n%s\n' % (i + 1, srt_t(s0), srt_t(s1), L['plain']))
    (out / 'subs.ass').write_text('\n'.join(ass), encoding='utf-8')
    (out / 'subtitles.srt').write_text('\n'.join(srt), encoding='utf-8')
    tl_lines = ['# 환경기능사 실기연습 · 용존산소 — TTS 대본 (각 줄: [시작 / 읽을 수 있는 길이] 읽는 글)', '# 숫자·단위는 소리 나는 대로 적었음. 읽을 수 있는 길이 = 다음 줄 시작까지의 여유.', '']
    for k, (ts, L) in enumerate(clips):
        nxt = clips[k + 1][0] if k + 1 < len(clips) else min(total, ts + L['dur'] + 1.5)
        tl_lines.append('[%s / %.1f초] %s' % (tfmt(ts), nxt - ts - 0.1, L['read']))
    (out / 'tts_script.txt').write_text('\n'.join(tl_lines), encoding='utf-8')
    ch = ['00:00 ' + SEC['1']]
    for tt, sc in chapters[1:]:
        ch.append('%s %s' % (tfmt(tt, False) if tt < 3600 else tfmt(tt, False), SEC[sc]))
    (out / 'youtube_chapters.txt').write_text('\n'.join(ch), encoding='utf-8')
    json.dump({'total': total, 'plan': [{k: (v if k != 'lines' and k != 'tl' else None) for k, v in pc.items() if k not in ('tl',)} | {'ids': [L['id'] for L in pc['lines']]} for pc in plan]},
              open(out / 'plan.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1, default=str)

    if a.stills:
        make_stills(out, seg, plan, TL)
    if a.no_encode: return

    # ── 5. 프레임 목록(태블릿 구간은 1920×1080 으로 얹기) → 인코딩
    tabdir = out / '_tab'
    if 'tablet' in TL and any(s == 'tablet' for s, _ in frames_out):
        tabdir.mkdir(exist_ok=True)
        used = sorted({f for s, f in frames_out if s == 'tablet'})
        bg = Image.new('RGB', (1920, 1080), (238, 240, 251)); d = ImageDraw.Draw(bg)
        sh = Image.new('RGBA', (1920, 1080), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((552, 40, 1368, 1060), 34, fill=(61, 66, 128, 90)); bg.paste(sh.filter(ImageFilter.GaussianBlur(18)), (0, 0), sh.filter(ImageFilter.GaussianBlur(18)))
        d.rounded_rectangle((540, 18, 1380, 1062), 40, fill=(34, 36, 74))
        for f in used:
            im = Image.open(seg / 'tablet' / ('f%06d.jpg' % f)).convert('RGB'); c = bg.copy(); c.paste(im, (555, 0)); c.save(tabdir / ('f%06d.jpg' % f), quality=90)
    lst = out / 'frames.txt'
    with open(lst, 'w', encoding='utf-8') as fh:
        for s, f in frames_out:
            p = (tabdir if s == 'tablet' else seg / s) / ('f%06d.jpg' % f)
            fh.write("file '%s'\nduration %.5f\n" % (str(p).replace('\\', '/'), 1 / FPS))
        fh.write("file '%s'\n" % str(p).replace('\\', '/'))
    # 오디오 믹스(BGM 은 2 구간 끝까지, 끝 2.2초 페이드)
    mix = out / 'audio_mix.wav'
    if a.bgm and os.path.exists(a.bgm):
        subprocess.run([FF, '-y', '-loglevel', 'error', '-i', str(out / 'narration.wav'), '-ss', '8', '-t', '%.2f' % (bgm_end + .5), '-i', a.bgm,
                        '-filter_complex', '[1:a]aformat=sample_rates=24000:channel_layouts=mono,volume=0.22,afade=t=in:d=1.5,afade=t=out:st=%.2f:d=2.2[b];[0:a][b]amix=inputs=2:duration=first:normalize=0[m]' % max(0, bgm_end - 2.2),
                        '-map', '[m]', str(mix)], check=True)
    else:
        mix = out / 'narration.wav'
    cmd = [FF, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lst), '-i', str(mix),
           '-vf', "fps=30,format=yuv420p,subtitles=subs.ass",
           '-c:v', 'libx264', '-preset', os.environ.get('X264_PRESET', 'veryfast'), '-crf', '20', '-r', '30', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', str(out / '환경기능사_용존산소_실기연습.mp4')]
    print('인코딩…', flush=True); subprocess.run(cmd, check=True, cwd=str(out))
    print('완료', out)


def _plan_steps(plan, sec, nm, ls, rng, tl):
    """같은 앵커 단계 줄을 묶어 조각으로: 단계 프레임 범위(rng)와 줄 묶음."""
    order = []
    for L in ls:
        k = L['anchor'].split(':')[1]
        if k not in order: order.append(k)
    for k in order:
        if k not in rng: raise SystemExit('캡처에 단계 없음: %s %s (있는 단계: %s)' % (nm, k, list(rng)))
        a, b = rng[k]
        plan.append({'sec': sec, 'lines': [L for L in ls if L['anchor'].split(':')[1] == k], 'seg': nm, 'f0': a, 'f1': max(b, a + 1), 'tl': tl, 'key': sec + k})


def make_stills(out, seg, plan, TL):
    """구간마다 한 장씩: 조각 중간 프레임 + 그 조각 첫 줄 자막을 입혀 stills/ 에 저장(전체 인코딩 전 점검용)."""
    sd = out / 'stills'; sd.mkdir(exist_ok=True)
    for i, pc in enumerate(plan):
        mid = pc['f0'] + (pc['f1'] - pc['f0']) // 2
        src = seg / pc['seg'] / ('f%06d.jpg' % mid)
        if pc['seg'] == 'tablet': src = seg / 'tablet' / ('f%06d.jpg' % mid)
        L = pc['lines'][0]
        style = 'Clean' if TL[pc['seg']].get('clean') else 'Ui'
        ass = (out / 'subs.ass').read_text(encoding='utf-8').split('[Events]')[0] + '[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\nDialogue: 0,0:00:00.00,0:00:09.00,%s,,0,0,0,,%s\n' % (style, re.sub(r'\[\[(.+?)\]\]', lambda m: '{\\c&H4AD2FF&}' + m.group(1) + '{\\c&HFFFFFF&}', L['sub']))
        ap = sd / ('s%02d.ass' % i); ap.write_text(ass, encoding='utf-8')
        subprocess.run([FF, '-y', '-loglevel', 'error', '-i', str(src), '-vf', 'subtitles=%s' % ap.name, '-frames:v', '1', 'still_%02d_sec%s_%s.png' % (i, pc['sec'], pc['key'])], check=False, cwd=str(sd))


if __name__ == '__main__':
    main()
