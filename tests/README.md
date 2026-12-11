# 테스트

| 명령 | 무엇을 보나 | 필요한 것 |
|---|---|---|
| `node tests/snapshot.mjs` | `index.html` 순서대로 `data/*.js`를 읽은 결과(전역값 전체, 키 순서, 함수 원문, 수학 생성기 출력)가 기준과 같은지 | Node 18+ |
| `node tests/smoke.mjs` | 앱을 실제 브라우저로 열어 JS 오류 0, 고정 문제 전부 배틀 화면에 그려짐, 배틀 6판 진행 | Node 18+, Playwright(Chromium) |

- 파일을 옮기거나 나누는 정리 작업은 두 테스트가 모두 통과해야 합니다.
- 문제를 고치거나 더하면 스냅샷이 당연히 달라집니다. 바뀐 것이 의도한 것인지 확인한 뒤 `node tests/snapshot.mjs --update`로 기준을 새로 저장하고 함께 커밋합니다.

## 추가 (2026-12-11)
| 명령 | 무엇을 보나 | 필요한 것 |
|---|---|---|
| `node tests/names.mjs` | `js/` 파일마다, 그 파일 안에서 찾을 수 없는 이름이 허용 목록(`js-globals-allowlist.json`)에 있는지 | `tests` 폴더에서 `npm i` 한 번 |
| `node tests/smoke.mjs --coverage` | 스모크와 같고, `js/` 함수 가운데 실제로 실행된 수를 보여 줌(못 돈 함수는 `tests/.coverage-missed.txt`) | Playwright |

- 스모크는 화면 이동, 각 화면의 버튼(지우기·불러오기 제외), 필드, 배틀(정답·오답·이로치·포획 실패·도망), 숫자판·한글 조립·한자 따라 쓰기, 도감 진화, 파트너, 저장 내보내기와 새로고침 뒤 다시 읽기까지 눌러 봅니다.
- 한 번에: `cd tests && npm test`
