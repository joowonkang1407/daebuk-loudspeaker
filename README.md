# 대북 확성기 시뮬레이터

언제 어느 기기에서 켜도 같은 순간에 같은 소리가 나오는 라디오 방식의 시뮬레이터입니다.
https://joowonkang1407.github.io/daebuk-loudspeaker/

국방부·국군심리전단과 관계없이 만든 시뮬레이터이며, 실제 군 방송을 중계하지 않습니다.

## 구조
- `site/engine.js` 편성 엔진. 날짜와 방송 자료만으로 초 단위 편성표를 계산하므로 모든 기기의 결과가 같습니다.
- `site/app.js` 수신기. 표준 시각에 맞춰 안내 음성과 유튜브 노래를 재생합니다.
- `tools/make_live.py` 뉴스(하루 8회)와 날씨 음성을 만듭니다. GitHub Actions가 매시 23분에 실행합니다.
- `tools/build_songs.py` 노래 목록, `tools/build_clips.py` 고정 안내 음성.
- `test/schedule.js` 하루 편성 규칙 점검, `site/check.html` 영상 재생 점검.

## 노래를 바꾸려면
`tools/songs_src.py`와 `tools/build_songs.py`를 고친 뒤 두 스크립트를 차례로 실행합니다.
영상이 외부 재생을 허용하는지 `check.html`에서 확인해 주세요.

음성 합성: Supertonic 3 (sherpa-onnx). 날씨: 기상청 동네예보, Open-Meteo.
