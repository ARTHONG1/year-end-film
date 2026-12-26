# 연말 필름

**열기: https://arthong1.github.io/year-end-film/**

학기말에 교실에서 상영할 수 있도록 **햇살초등학교 5학년 3반**을 가상의 예시로 넣었습니다. **사진 추가**로 학급 사진을 넣고 제목의 학교 이름과 반, 편지의 글과 서명, 마지막 인사를 바꿔 보세요. 첫 사진은 제목에, 마지막 사진은 엔딩에 들어갑니다.

첫 화면에서 테마를 누르면 실제 3D 도입 장면이 바뀝니다. **가로로 만들기** 또는 **세로로 만들기**를 고른 뒤 **예시 영상 보기**로 먼저 재생하거나 **내 사진으로 만들기**로 편집을 시작합니다. 편집 중에도 테마를 바꿀 수 있습니다. 사진, 글, 직접 넣은 음악은 그대로 두고 아홉 장면의 연출과 기본 음악·효과음이 바뀝니다.

| 테마 | 연출 | 바로 열기 |
|---|---|---|
| 필름 카메라 | 필름과 암실, 달력과 새해 불꽃 | [가로](https://arthong1.github.io/year-end-film/wide/#film) · [세로](https://arthong1.github.io/year-end-film/tall/#film) |
| 칠판 | 분필로 그리는 교실의 추억 | [가로](https://arthong1.github.io/year-end-film/wide/#chalk) · [세로](https://arthong1.github.io/year-end-film/tall/#chalk) |
| 팝업북 | 책장을 따라 펼쳐지는 종이 무대 | [가로](https://arthong1.github.io/year-end-film/wide/#popup) · [세로](https://arthong1.github.io/year-end-film/tall/#popup) |
| 밤기차 | 눈 내리는 차창, 역 표지판과 새해 일출 | [가로](https://arthong1.github.io/year-end-film/wide/#train) · [세로](https://arthong1.github.io/year-end-film/tall/#train) |
| 우주여행 | 사진과 별을 따라가는 우주 비행 | [가로](https://arthong1.github.io/year-end-film/wide/#space) · [세로](https://arthong1.github.io/year-end-film/tall/#space) |

| | 화면 | 길이 | 저장 |
|---|---|---|---|
| [가로](https://arthong1.github.io/year-end-film/wide/) | 1920×1080, 컴퓨터와 TV | 1분 7.5초 | MP4, PPT, HTML |
| [세로](https://arthong1.github.io/year-end-film/tall/) | 1080×1920, 휴대폰과 쇼츠 | 55초 | MP4, HTML |

- 이름, 날짜, 편지, 사진 밑 글을 바꿀 수 있습니다. 달력과 불꽃의 연도는 날짜를 따라갑니다.
- 장면, 예시 그림, 글자, 소리를 모두 코드로 만듭니다. 사진·글꼴·소리 파일이 들어 있지 않습니다. 기본 그림 12장은 `src/album.js`에서 그리며, 예전 작업의 그림도 원래 ID로 읽습니다.
- 새 연주곡은 필름 카메라 〈햇살 한 컷〉, 칠판 〈쉬는 시간〉, 팝업북 〈종이비행기〉, 밤기차 〈소풍 가는 아침〉, 우주여행 〈별빛 운동장〉입니다. `src/themes/recess.js`에서 영상 60프레임을 6박(144 BPM)으로 나눠 연주합니다. 직접 음악을 넣으면 테마 효과음만 남습니다.
- 사진은 여러 장을 고르거나 폴더째 넣을 수 있습니다. 폴더는 하위 폴더까지 찾아 이름순으로 넣고, 모두 60장까지 들어갑니다.
- 사진과 음악은 브라우저 안에서만 처리합니다. 서버로 보내지 않습니다.
- WebGL 2가 필요합니다. PC의 최신 크롬을 권합니다. 첫 화면에서는 한 장면만 만들며 재생 버튼으로 움직임을 멈추거나 다시 시작할 수 있습니다. 동작 줄이기 설정을 따르고, 탭을 떠나면 그리기를 멈춥니다.
- 미리보기는 같은 장면의 연출을 보여주는 용도입니다. 밤기차와 우주여행의 첫 화면은 승차권과 사진 대신 배경을 강조합니다. 실제 영상은 **예시 영상 보기**로 확인하세요.

## 휴대폰에서 저장하기

- 사진과 음악을 다 읽고 나면 저장 버튼이 다시 켜집니다. 휴대폰에서는 메모리 부담을 줄이기 위해 720p를 기본으로 제안합니다. 화질 메뉴에서 1080p를 선택할 수 있습니다. 저장 중에는 화면을 켜고 이 탭을 열어 두세요.
- **MP4 저장**을 누르면 화면 가운데에 준비 단계, 만든 프레임 수, 진행률, 경과 시간과 예상 남은 시간이 표시됩니다. 영상이 만들어질 때까지 화면을 켜 두고 다른 앱으로 이동하지 마세요.
- 휴대폰에서 **영상이 준비됐어요**가 나오면 **MP4 다운로드**를 한 번 더 누르세요. 100%는 파일 생성 완료를 뜻합니다. 기기로 받는 상태는 브라우저의 다운로드 목록에서 확인하세요. 지원 기기에서는 **공유 · 파일에 저장** 또는 **새 탭에서 영상 열기**로도 받을 수 있습니다. 앱 내 브라우저가 다운로드를 제한할 수 있어 처음부터 Safari나 Chrome으로 열기를 권장합니다.
- PC에서 저장 위치를 고르면 파일을 쓰는 진행률과 크기를 확인합니다. 저장 창이 없는 PC는 자동 다운로드를 요청합니다. 차단되거나 취소해도 편집기 아래에서 같은 파일을 다시 받을 수 있습니다. 새 파일로 교체하거나 창을 닫기 전에 기기에서 파일을 확인한 뒤 **파일 확인했어요**를 누르세요.
- 기본 인코더가 없는 경우 지원 기기에서는 영상과 소리를 실시간으로 MP4 녹화합니다. 이 호환 모드는 기기에 따라 프레임 수가 달라집니다. 카메라·마이크를 사용하지 않습니다.
- MP4를 지원하지 않는 브라우저라면 **HTML 저장**으로 작업을 보관하고 PC의 최신 Chrome에서 파일을 열어 MP4로 만드세요. HTML에는 넣은 학급 사진과 음악이 포함되므로 공유 대상을 확인하세요.

## 고치기

```
npm install
npm run build
```

`src/`를 고치고 빌드하면 아래 파일이 새로 만들어집니다.

- `index.html`: 테마와 가로·세로를 고르는 첫 화면
- `wide/index.html`과 `연말필름.html`: 가로판(같은 파일)
- `tall/index.html`과 `연말필름_세로.html`: 세로판(같은 파일)
- `licenses.txt`

두 판은 소스를 함께 쓰고, 빌드할 때 `TALL` 값으로 갈라집니다. 테마별 장면, 미리보기, 음악은 `src/themes/`에 있습니다. 필름 카메라 장면은 가로가 `src/scenes.js`, 세로가 `src/scenes-tall.js`이고 밤하늘·눈·불꽃은 `src/sky.js`에 있습니다. 검사 도구는 기본으로 가로판을 보고, `FILE=연말필름_세로.html`을 붙이면 세로판을 봅니다.

## 확인하기

- `node tools/class-check.mjs`: 빌드와 로컬 서버 실행 후 학급 예시·편지·기존 작업 복원 확인.
- `THEME=chalk node tools/audio-check.mjs`: 배경음악·효과음 전체를 렌더링하고 음량과 피크 확인. `TALL=1`로 세로판 확인.

`npm run dev`로 로컬 서버를 켜고 http://127.0.0.1:5183/ 에서 확인합니다. 아래 자동 검사는 `tools/pw.mjs`에 지정된 Playwright와 Chrome이 있는 개발 환경에서 실행합니다.

- `node tools/mobile-save.mjs`: 터치·회전·파일 읽기 지연·공유 취소·재다운로드·저장 중단·HTML 대체 저장. Chrome 터치 에뮬레이션이며 공유 시트와 화면 잠금은 모의 검사입니다.
- `node tools/save-check.mjs`: 모바일 설정에서 5개 테마 × 2개 비율의 전체 길이 MP4와 HTML, 가로 PPTX를 실제로 저장합니다. FFmpeg·ffprobe로 모든 프레임과 음성을 디코딩하고 Python 3으로 슬라이드를 검사하며 HTML을 다시 엽니다. `TOUCH=0 SIZE=1080 FORMATS=mp4 node tools/save-check.mjs`로 PC 1080p를 검사합니다. 두 도구 모두 `BASE=https://arthong1.github.io/year-end-film/`로 공개본을 지정할 수 있습니다.
- `node tools/direct-check.mjs`: 합성 클릭을 막고 실제 링크로 받은 MP4와 다시 받은 파일의 바이트·재생을 확인합니다. `PC=1`(PC), `LIVE=1`(WebCodecs 없음), `DIR=tall`, `LONG=1`(전체 길이), `ENGINE=webkit` 및 `EXECUTABLE`(설치된 엔진 경로)을 선택할 수 있습니다.
- `node tools/choose-check.mjs`: 첫 화면, 기기 크기별 배치, 키보드, 주소 이동
- `node tools/scene-check.mjs`: 두 화면 비율의 장면 및 사진 선택 위치
- `node tools/theme-check.mjs intro leak`: 테마 전환, 재생, 반복 전환 시 그래픽 자원 검사
- `node tools/theme-check.mjs files`: 720p MP4와 가로판 PPTX 저장 검사. 세로판은 `FILE=연말필름_세로.html node tools/theme-check.mjs files`로 검사합니다.

[졸업 필름](https://github.com/ARTHONG1/graduation-film)에서 갈라져 나왔지만 서로 독립된 프로젝트입니다. 한쪽을 고쳐도 다른 쪽은 바뀌지 않습니다.

사용한 라이브러리의 라이선스는 [licenses.txt](licenses.txt)에 있습니다.
