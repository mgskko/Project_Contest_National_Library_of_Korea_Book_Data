"""대본을 한국어 AI 음성(Supertonic 3)으로 읽어 narration.flac과 자막 narration.srt를 만든다.

사용법: python narration.py <음성모델 폴더> <음성인식모델 폴더> [목소리 번호]   (sherpa-onnx, numpy 필요)
모델은 https://github.com/k2-fsa/sherpa-onnx/releases 의 tts-models, asr-models에서 받는다.
같은 문장을 여러 번 읽혀 받아쓰기가 대본에 가장 가까운 것을 고른다.
"""
import difflib
import re
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
import sherpa_onnx as so

HERE = Path(__file__).resolve().parent
DUR = 90
VOICE = int(sys.argv[3]) if len(sys.argv) > 3 else 0  # 0~4 여성, 5~9 남성
# (시작 초, 늦어도 끝나야 하는 초, 읽을 말, 자막)
LINES = [
    (0.6, 6.7, "이천이십이 년 한 해, 한국에서 나온 책은 팔만 오십육 종입니다.", "2022년 한 해, 한국에서 나온 책은 80,056종입니다."),
    (7.4, 9.8, "어디에서 나왔을까요?", "어디에서 나왔을까요?"),
    (10.3, 14.0, "서울에서만 오만 오천육백 종이 넘고,", "서울에서만 5만 5,600종이 넘고,"),
    (14.3, 17.4, "열에 아홉 가까이가 서울과 경기에서 나왔습니다.", "열에 아홉 가까이가 서울과 경기에서 나왔습니다."),
    (17.6, 20.1, "파주 한 도시가 열 권 중 한 권꼴이고요.", "파주 한 도시가 열 권 중 한 권꼴이고요."),
    (20.5, 24.7, "이 책들의 쪽수를 모두 더해 종이로 쌓으면,", "이 책들의 쪽수를 모두 더해 종이로 쌓으면,"),
    (25.0, 28.2, "롯데월드타워의 일 점 칠 배 높이입니다.", "롯데월드타워의 1.7배 높이입니다."),
    (28.6, 33.4, "분야마다 건물을 한 채씩 세워, 책의 도시를 만들었습니다.", "분야마다 건물을 한 채씩 세워, 책의 도시를 만들었습니다."),
    (34.1, 36.7, "그런데, 눈으로 읽을 수 없다면?", "그런데, 눈으로 읽을 수 없다면?"),
    (36.9, 41.9, "점자나 녹음, 전자자료로도 만든 책은, 육 점 육 퍼센트뿐입니다.", "점자나 녹음, 전자자료로도 만든 책은 6.6%뿐입니다."),
    (42.4, 45.1, "전기, 통신, 전자공학은 하나도 없습니다.", "전기·통신·전자공학은 하나도 없습니다."),
    (45.4, 50.1, "서울과 경기 책은 칠 점 삼 퍼센트, 다른 지역은 일 점 삼 퍼센트.", "서울과 경기 책은 7.3%, 다른 지역은 1.3%."),
    (50.4, 53.0, "다섯 권을 골라 직접 찾아봤습니다.", "다섯 권을 골라 직접 찾아봤습니다."),
    (55.6, 57.1, "세 권은 없었습니다.", "세 권은 없었습니다."),
    (57.5, 61.8, "이천이십이 년에 만든 대체자료 중, 같은 해에 나온 책은", "2022년에 만든 대체자료 중, 같은 해에 나온 책은"),
    (62.1, 64.9, "네 권 중 한 권 정도입니다.", "네 권 중 한 권 정도입니다."),
    (65.5, 68.4, "형태는 전자자료가 대부분이고,", "형태는 전자자료가 대부분이고,"),
    (69.1, 71.9, "점자는 삼 퍼센트 남짓입니다.", "점자는 3% 남짓입니다."),
    (72.4, 78.1, "만드는 곳은 서른 곳. 절반 가까이를 국립장애인도서관이 만듭니다.", "만드는 곳은 서른 곳. 절반 가까이를 국립장애인도서관이 만듭니다."),
    (80.6, 84.6, "모두가 같은 해에, 같은 책을 읽을 수 있도록.", "모두가 같은 해에, 같은 책을 읽을 수 있도록."),
    (85.2, 87.0, "볼록한 책.", "볼록한 책."),
]


def tts(d):
    p = lambda n: f"{d}/{n}"
    m = so.OfflineTtsSupertonicModelConfig(p("duration_predictor.int8.onnx"), p("text_encoder.int8.onnx"), p("vector_estimator.int8.onnx"),
                                           p("vocoder.int8.onnx"), p("tts.json"), p("unicode_indexer.bin"), p("voice.bin"))
    return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=m, num_threads=2)))


def asr(d):
    return so.OfflineRecognizer.from_sense_voice(model=f"{d}/model.int8.onnx", tokens=f"{d}/tokens.txt", language="ko", use_itn=False, num_threads=2)


def read(engine, text, sid, speed=1.05):
    g = so.GenerationConfig()
    g.sid, g.speed, g.num_steps, g.extra = sid, speed, 12, {"lang": "ko"}
    a = engine.generate(text, g)
    x = np.asarray(a.samples, np.float32)
    loud = np.flatnonzero(np.abs(x) > .012 * max(1e-6, np.abs(x).max()) + .004)  # 앞뒤 빈 소리를 자른다
    pad = int(.04 * a.sample_rate)
    return x[max(0, loud[0] - pad): loud[-1] + 3 * pad], a.sample_rate


def heard(rec, x, sr):
    s = rec.create_stream()
    s.accept_waveform(sr, np.concatenate([np.zeros(sr // 3, np.float32), x, np.zeros(sr // 3, np.float32)]))
    rec.decode_stream(s)
    return re.sub(r"<\|.*?\|>", "", s.result.text)


def match(a, b):
    n = lambda s: re.sub(r"[^가-힣0-9a-z]", "", s.lower())
    return difflib.SequenceMatcher(None, n(a), n(b)).ratio()


def main():
    engine, rec = tts(sys.argv[1]), asr(sys.argv[2])
    sr = engine.sample_rate
    out, srt = np.zeros(sr * DUR, np.float32), []
    stamp = lambda t: f"00:{int(t // 60):02d}:{int(t % 60):02d},{int(round(t % 1 * 1000)) % 1000:03d}"
    for i, (a, z, text, sub) in enumerate(LINES, 1):
        best = None
        for k in range(6):
            x, _ = read(engine, text, VOICE, 1.0 + .05 * (k % 3))
            h = heard(rec, x, sr)
            late = max(0, a + len(x) / sr - z)
            score = max(match(text, h), match(sub, h)) - late  # 받아쓰기는 숫자를 아라비아 숫자로 적기도 한다
            if best is None or score > best[0] + 1e-6:
                best = (score, x, h, late)
        _, x, h, late = best
        if late > .02:  # 그래도 길면 조금 빠르게 다시 읽는다
            x, _ = read(engine, text, VOICE, 1.1 * len(x) / sr / (z - a))
            h = heard(rec, x, sr)
        x = x / np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) * .13
        k = int(a * sr)
        out[k:k + len(x)] += x[: len(out) - k]
        end = a + len(x) / sr
        srt.append(f"{i}\n{stamp(a)} --> {stamp(end)}\n{sub}\n")
        print(f"{a:5.1f}-{end:5.1f} (한도 {z}) {max(match(text, h), match(sub, h)):.2f} | {text} | {h}")
    out = np.tanh(out * 1.1)
    with wave.open(str(HERE / "narration.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((out * 32000).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(HERE / "narration.wav"), str(HERE / "narration.flac")], check=True)
    (HERE / "narration.wav").unlink()
    (HERE / "narration.srt").write_text("\n".join(srt), encoding="utf-8")


if __name__ == "__main__":
    main()
