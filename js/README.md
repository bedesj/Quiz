# js 폴더 구성

`index.html`이 아래 순서대로 읽습니다. 순서를 바꾸면 안 됩니다(`core.js`가 먼저 공용 상자를 만들고, `main.js`가 마지막에 시작합니다).

| 파일 | 맡는 일 |
|---|---|
| `audio.js` | 효과음, 문제 읽어 주기(TTS) |
| `bgm.js` | 배경 음악: 화면·지역별 곡(`audio/bgm/`) 바꾸기, 반복, 음성 나올 때 음량 낮춤 |
| `core.js` | 설정값, 공용 상태(`state`, `battle`, `field` 등), 단원·티어 맞추기, 문제 색인, 날짜·조사 같은 작은 도구 |
| `save.js` | 저장·불러오기·백업(localStorage, IndexedDB) |
| `learning.js` | 풀이 기록, 간격 복습, 오늘의 루틴 |
| `images.js` | 포켓몬 그림 찾기·캐시·대체 그림 |
| `partner_forms.js` | 배틀 파트너, 메가진화 같은 특수 폼 |
| `dex.js` | 진화 계통, 전국도감 화면·모달, 3D 보기 |
| `screens.js` | 화면 전환(`showScreen`), 상단 바, 시작 화면, 성취도 화면 |
| `level_screen.js` | 학습 수준 정하기 화면 |
| `field.js` | 지역 고르기, 필드 |
| `battle.js` | 배틀 진행, 문제 고르기, 포획·도망 |
| `visual_aids.js` | 분수·도형·그래프·도형 이동 그림 |
| `inputs.js` | 숫자판, 한글 조립, 한자 따라 쓰기 |
| `events.js` | 버튼과 기능 연결(`bindEvents`) |
| `pwa_offline.js` | 앱 설치, 오프라인 그림 팩 |
| `main.js` | 시작(`init`), 시험용 기능 `window.PokeQuizGame` |

## 파일끼리 주고받는 방법

- 파일마다 `(function () { ... })();`로 감싸여 있고, 공용 상자 `window.PokeQuizInternal`(파일 안에서는 `G`)로 이어집니다.
- 맨 위 "다른 파일에서 만든 값": `var state = G.state;`처럼 공용 상태를 같은 이름으로 받습니다. 이 값들은 새로 대입하지 않고 안의 내용만 바꿉니다.
- "다른 파일의 함수 부르기": `function showScreen() { return G.showScreen.apply(this, arguments); }` 같은 연결 함수입니다. 실제 함수는 만든 파일 맨 끝 "다른 파일에서 쓰는 이름"에서 `G.showScreen = showScreen;`으로 넣습니다.
- 여러 파일이 새로 대입하는 값 6개(`fetchBridgeFailures`, `imageReqSeq`, `modelViewerCallbacks`, `deferredInstallPrompt`, `swRegistrationState`, `activeHanjaGradeTab`)는 `G.이름`으로 직접 씁니다.
- 다른 파일의 함수를 새로 쓰기 시작하면 위 두 곳에 한 줄씩 더해야 합니다. 빠뜨리면 `node tests/names.mjs`가 알려 줍니다.
