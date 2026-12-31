# 영상판 「볼록한 책」

`raised_books.mp4` (1920×1080, 30fps, 90초). 전체를 three.js 3D로 만들었습니다. 한국어 내레이션과 음악이 있고, 켜고 끌 수 있는 자막이 들어 있습니다(`narration.srt`와 같음).

| 시작 | 장면 | 지표 |
|---|---|---|
| 0:00 | 책 80,056권이 날아와 숫자가 됨 | 80,056종, 하루 219종 |
| 0:07 | 한국 지도 위에 쌓이는 층 (한 층 1,000종) | 서울 55,601종(69.5%), 경기 19.0%, 파주 8,372종 |
| 0:20 | 종이 탑 | 1,928만 쪽, 약 966m |
| 0:28 | 분야 도시 (건물 = 분야, 창문 = 5종) | 분야별 종수, 6.6%, 전기·통신·전자공학 0종 |
| 0:45 | 밤의 한국 지도 | 지역별 대체자료 비율: 서울·경기 7.3%, 나머지 1.3% |
| 0:50 | 책 검사대 | 다섯 권이 2022년 대체자료 목록에 있는지 |
| 0:57 | 쏟아지는 구슬 (구슬 = 1건) | 대체자료 원본의 발행년, 2022년 책은 27.2% |
| 1:05 | 세 기둥 | 전자 85.2%, 녹음 11.6%, 점자 3.2% |
| 1:12 | 공 | 제작 기관 30곳, 국립장애인도서관 46.4% |
| 1:18 | 종이에서 솟는 제목과 점자 | 출처 |

## 계산할 때 정한 것

- 종이 탑: 쪽수가 적힌 66,587종을 한 부씩, 한 장(2쪽)을 0.1mm로 쳤습니다. 3,000쪽을 넘는 8종은 오기로 보고 뺐습니다. 롯데월드타워 555m, 63빌딩 249m는 공개된 높이입니다.
- 지역은 발행지코드, 파주는 발행지역 기준입니다.
- 창문은 5종 단위로 반올림해, 대체자료가 1~2종뿐인 분야도 어둡게 보입니다. 6.6%는 창문이 아니라 원래 값으로 계산했습니다.
- 책 표지는 직접 그린 것으로 실제 표지와 다릅니다. 지도의 독도는 원본에 없어 추가했고 실제보다 큽니다.

## 다시 만들기

`bash raised_books/film/build.sh` (Node와 Playwright, Python과 numpy, ffmpeg 필요)

- `data.py` → `data.json`: 지표 / `src/`: 장면 / `render.js`: 프레임 저장 / `music.py`: 음악 합성
- `narration.py` → `narration.flac`, `narration.srt`: 대본을 음성으로 만듦. 대본이나 목소리를 바꿀 때만 다시 돌리면 됩니다(모델 받는 곳은 파일 첫머리)

## 사용한 것

- 지도: [@svg-maps/south-korea](https://github.com/VictorCazanave/svg-maps), Victor Cazanave, CC BY 4.0
- 글꼴: IBM Plex Sans KR (OFL 1.1), three.js, opentype.js (MIT)
- 내레이션: [Supertonic 3](https://github.com/supertone-inc/supertonic) AI 음성. 모델은 Open RAIL-M 라이선스로 알려져 있으며, AI 음성임을 밝히는 조건이 있어 영상 끝에 적었습니다
- 연출 참고: [threejs-skills](https://github.com/CloudAI-X/threejs-skills), [animation-principles](https://github.com/dylantarre/animation-principles)
