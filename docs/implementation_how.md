# 구현 기록 — 무엇을, 어느 파일에, 어떤 구조와 흐름으로 만들었나

- [implementation_plan.md](implementation_plan.md)는 "무엇을 만들 것인가"(계획)다. 이 문서는 "실제로 어떻게 만들었는가"(기록)다.
- 단계(M)를 끝낼 때마다 해당 절을 채운다. 계획과 다르게 만든 곳은 **계획과 다른 점**에 따로 적는다.
- 최종 보고서의 "Design choices and why"와 "What worked, what did not"은 이 문서에서 옮겨 쓴다.

## 작성 지침 (2026-11-30부터, §4 M1-A 이후 모든 단계)

코드를 추가하거나 고친 단계의 절에는 개요(무엇을, 왜)에 더해 **함수별 구현**을 적는다.

1. **함수마다** 다음을 적는다.
   - 역할: 한두 문장. 무엇을 받아 무엇을 돌려주는지, 언제 불리는지.
   - **코드 원문:** 손으로 옮기지 않고 그 단계를 끝낸 **커밋에서 뽑아** 싣는다. 파일 경로, 커밋 해시, 행 번호를 함께 적는다.
   - **변수 설명 표:** 인자, 반환값, 함수 안에서 쓰는 주요 지역 변수, 함수가 읽거나 바꾸는 모듈·객체 상태. 단위(ms, m, m/s)를 적는다.
   - 필요하면 "왜 이렇게 했나": 다른 방법 대신 이것을 고른 이유, 계획과 다른 점.
2. 짧은 상수 묶음, 한 줄짜리 도우미 함수는 묶어서 한 번에 적어도 된다.
3. 검사 코드(자체 검사, 시뮬레이터)도 같은 방식으로 적는다.
4. **원문은 그 단계의 커밋 기준이다.** 나중 단계에서 함수가 바뀌면 앞 절을 고치지 않고, 바뀐 단계의 절에 새 원문을 싣는다. 그래서 각 절이 그 시점의 코드를 그대로 보여 준다.
5. 원문을 뽑을 때는 함수 시작 행에서 중괄호가 닫히는 행까지를 싣는다(일부만 싣는 경우 행 범위를 명시).

| 단계 | 상태 | 커밋 |
|---|---|---|
| 뼈대 | 완료 (2026-11-20) | f4a3b55 |
| M0 앱 정리 | 완료 (2026-11-20) | 738c440 |
| M1-A 과제 A (PC) | 완료 (2026-11-20) | 79f7e18 |
| M1-B 과제 B (PC) | 1차 완료, 나머지는 M3·과제 A 완성 뒤 (2026-11-30) | 85edc71, 433273c |
| M2 지연 버퍼 | 완료 (2026-11-30) | 20ee480, 조정 97d08e2 |
| M3 Quest 이식 | 완료: A–D 구현(11-30), 헤드셋 첫 확인과 수정(12-02, 7.8–7.9), 컨트롤러 확인(12-03, §9.4) | 2b548fd, e554696, 1c31dbe–83c6fa3 |
| M4 기록·제어 | 완료(2026-12-03, §8): 기록, 움직임 시작 검출, 블록 순서·잠금·평점, 지연 검증. 헤드셋 리허설 완료(12-03, §9.4), 다시 보기 검사 고침(§9.7) | 95ca4eb … e8508b2, 852c310 |
| M5 파일럿 | 1차 완료(2026-12-03, 본인 1명, 8블록, §9.4–9.5). 판정 7항목 걸림(이동 막대 난이도, 과제 B의 RT 기준). 두 가지 손봄(12-06, §9.8: 호출 시각 무작위화, 낙하 간격 1.2 s). 재파일럿(12-06, §9.9): 과제 A 0 ms 78%로 개선, 과제 B는 색 판정 동점 6 cm·회전 0.5로 고침, B 재확인(§9.10: 0 ms 8/8, 100 ms 4/8, 예측 출발 60%) | bfe2879 … 2dd27d1, 1bef3e1 … 930f69c, 76e8185, 1358271 |
| M6 본 실험·분석 | 분석 스크립트(2026-12-03, §9.1). 본 실험 3명(P2 = 실험자, 12-19)과 본 실험 분석 `study.py`(75 ms, Wilson 구간, 곡선 모양, 놓친 시행 포함 RT, §9.11) | 69d9ba3, 21b15ca |
| M7 등속 예측 (선택) | 아직 | |
| M8 부스·영상 | 영상 조립(§9.2)·부스 모드(§9.3), Quest 녹화와 1분 영상 한국어판(§9.6), 포스터(git 밖) 완료(2026-12-03). 부스 모드 Quest 동작 확인(12-06, 사용자). 화면 공유, 부스 리허설은 아직 | 1cd45fd, 247a295, 8c6b47e |

---

## 1. 현재 전체 그림 (M1-A 시점)

### 1.1 파일 지도

```
app/
  serve.py            서버: 정적 파일 + 제어값 중계(/api/params) + 소스 변경 감지    [HW4 serve.py 기반]
  index.html          헤드셋 페이지: 스크립트 로드 순서가 곧 모듈 의존 순서          [HW4 index.html 기반]
  control.html        노트북 제어 페이지: params.js의 표로 UI를 자동 생성            [HW4 control.html 기반]
  js/params.js        실험 파라미터 표 (DEFAULTS, SLIDERS, TOGGLES, CHOICES)        [형식: HW4 params.js]
  js/main.js          진입점: 렌더러, 시계, 과제 등록, 프레임 루프, UI, 원격 제어    [HW4 main.js 기반]
  js/trials.js        씨앗 난수 (mulberry32), uniform, randInt, shuffle              새로 씀 (M1-A)
  js/input.js         원래 손 입력 (PC: 마우스) → raw 샘플                           새로 씀 (M1-A)
  js/hand.js          raw → shown → 그립 사건, 손 표시                              새로 씀 (M1-A)
  js/sticks.js        과제 A: 규칙(SticksSequence) + 화면(CatchTasks.sticks) + 봇     새로 씀 (M1-A)
  js/selftest.js      자체 검사 19개 (브라우저 v 키, node)                           새로 씀 (M1-A)
  js/delay.js, logger.js, tricatch.js   빈 파일 (M2, M4, M1-B)
  js/libs/            three.js r128, VRButton (MIT)
  tests/sim_sticks.js node에서 실제 과제 코드를 화면 없이 돌리는 시뮬레이터           새로 씀 (M1-A)
analysis/             빈 파일 (M4–M6)
```

### 1.2 모듈 사이의 관계

모든 JS 파일은 ES 모듈이 아니라 **일반 스크립트**다. HW4와 같은 방식이고, Quest 브라우저에서도 빌드 없이 돌아간다. 각 파일은 `window`에 이름 하나만 올린다.

| 전역 이름 | 파일 | 쓰는 쪽 |
|---|---|---|
| `DEFAULTS`, `SLIDERS`, `TOGGLES`, `CHOICES`, `RESERVED_KEYS`, `keyLabel` | params.js | main.js, control.html |
| `CatchTrials` | trials.js | sticks.js, selftest.js |
| `CatchInput` | input.js | hand.js, main.js |
| `CatchHand` | hand.js | main.js |
| `SticksSequence`, `SticksRules`, `SticksFallDist` | sticks.js | sticks.js(과제), selftest.js, tests |
| `CatchTasks.sticks` | sticks.js | main.js |
| `runSelfTest` | selftest.js | main.js |

로드 순서(`index.html`): `three.min.js` → `VRButton.js` → `params.js` → `input.js` → `delay.js` → `hand.js` → `trials.js` → `logger.js` → `sticks.js` → `tricatch.js` → `selftest.js` → `main.js`.
- 과제 파일은 `main.js`보다 먼저 로드되어 `CatchTasks`에 자신을 등록해 둔다. `main.js`는 등록된 것만 초기화한다.
- 이 순서 덕분에 빈 파일이 있어도 페이지가 깨지지 않는다.

### 1.3 한 프레임의 흐름

`renderer.setAnimationLoop(frame)`이 매 프레임 `frame(t, xrFrame)`을 부른다.

```
frame(t, xrFrame)                                   [main.js]
 ├ tFrame 결정: xrFrame.predictedDisplayTime 있으면 그것, 없으면 t        (clock.source 기록)
 ├ PC: 마우스 오른쪽 드래그 값으로 카메라 회전
 ├ ctx.hand = CatchHand.update(ctx, tFrame, xrFrame)                     [hand.js]
 │   ├ raw = ctx.handOverride ? 봇(tFrame) : CatchInput.sample(...)        [input.js / sticks.js 봇]
 │   ├ speed = raw 위치 변화로 구한 속도 (지수 평활 α=0.5)
 │   ├ shown = raw                         ← M2에서 지연 버퍼 조회로 바뀌는 한 줄
 │   ├ 그립 히스테리시스(누름 ≥ 0.6, 뗌 ≤ 0.3) → 누르는 순간 events에 {t, p, tRaw} 추가
 │   └ 손 공 표시 (뗌: 하늘색, 쥠: 주황·작게)
 ├ CatchTasks[현재 과제].update(ctx, tFrame, xrFrame)                     [sticks.js]
 │   └ (과제 A) 월드 → 막대 좌표 변환 → SticksSequence.step() → 메시 위치·색, 안내판
 └ renderer.render(scene, camera)
```

---

## 2. 뼈대 (M0 이전)

- **목표:** 계획서 §1의 폴더 구성을 실제 파일로 만든다. 기존 파일은 이식하고, 새 파일은 0바이트로 둔다.
- **한 일:**
  - `reuse/web/`에서 `serve.py`, `index.html`, `control.html`, `js/main.js`, `js/params.js`, `js/libs/*` 3개를 `app/`으로 그대로 복사했다. 원본과 같은지 `cmp`로 확인했다.
  - 새 파일 19개를 빈 파일로 만들었다. `js/` 8개, `audio/` 4개, `analysis/` 6개다.
  - `.gitignore`에 `data/`(참가자 기록)를, `.gitattributes`에 `*.ogg binary`를 넣었다.
- **이유:** 각 파일의 출처를 커밋 단위로 남기기 위해서다. "복사한 그대로"와 "고친 것"이 서로 다른 커밋에 있으면, 나중에 `git diff f4a3b55 738c440 -- app/js/main.js`로 HW4 기반 코드에서 무엇을 바꿨는지 정확히 볼 수 있다.

---

## 3. M0 — 앱에서 foveation 걷어 내기

### 3.1 목표와 완료 기준
- 이식한 파일에서 이전 주제(foveation)의 흔적을 빼고, 실험 앱의 공통 골격을 넣는다.
- 완료 기준: PC 브라우저에서 빈 장면이 뜨고, 제어 페이지와 값이 오간다.

### 3.2 파일별 변경

#### `app/serve.py` (HW4 기반)
| 뺀 것 | 이유 |
|---|---|
| `/config.json`, `/outputs/` 경로 변환(`translate_path`), `inside()` | foveation 결과 이미지·설정 공유용이었다. 실험 값은 `params.js` 한 곳에만 둔다 |
| `POST/GET /api/pose`, `_post_pose`, `POSES`, `MAX_POSE_BYTES` | 머리 포즈 녹화용이었다. 기록은 M4의 `/api/session`, `/api/trial`, `/api/frames`로 새로 만든다 |
| `source_rev()`의 config.json 감시 | 감시 대상을 웹 소스(`.js .html .frag .vert`)만으로 줄였다 |

남긴 것과 그 동작은 다음과 같다.
- `GET /api/params[?viewer=1]` → `{ver, params, rev, viewerAge}`
  - `ver`: 값이 바뀔 때마다 1씩 오르는 번호
  - `rev`: 소스 파일 최신 수정 시각
  - `viewerAge`: 헤드셋 페이지가 마지막으로 물어본 뒤 지난 초. 제어 페이지의 "headset connected" 표시에 쓴다.
- `POST /api/params` → 본문 중 **숫자 값만** `state.params`에 합친다. 문자열은 버린다. 그래서 과제 종류처럼 선택지도 숫자로 표현한다.

#### `app/index.html`
- foveation 스크립트 5개(`shaders/*.js`, `realtime.js`, `viewer.js`)를 뺐다.
- 새 모듈을 §1.2 순서대로 넣었다.
- 제목을 "Catch Latency Viewer"로 바꿨다.

#### `app/control.html`
- 제목과 도움말을 바꿨다. 도움말에는 "Block running 중에는 새로고침하지 않는다"는 설명을 넣었다.
- **단축키가 없는 슬라이더를 허용**했다(`keys`가 `null`이면 `<kbd>`를 그리지 않고 키 처리도 건너뜀). 값이 19개라 모두에 단축키를 주면 키가 모자라고 외우기도 어렵다.

#### `app/js/params.js` (HW4 형식, 내용 새로 씀)
- 계획서 §3.7의 19개 값이다.
- 표 네 개(`DEFAULTS`, `SLIDERS`, `TOGGLES`, `CHOICES`)의 형식은 HW4 그대로다. `main.js`와 `control.html`이 이 표를 읽어 UI를 자동으로 만든다.
- 단축키:

| 값 | 키 |
|---|---|
| 지연 | `]` / `[` (25 ms 단위, 2026-11-23부터) |
| 블록 평점 | `.` / `,` |
| 블록 진행 | `b` |
| 예측 | `e` |
| 부스 | `o` |
| 과제 | `1` / `2` |

- `RESERVED_KEYS = ['v','p']`는 페이지가 직접 쓰는 키다(v 자체 검사, p 패널). 검사에서 충돌을 확인한다.

#### `app/js/main.js` (HW4 기반)
| 뺀 것 | 넣은 것 |
|---|---|
| config.json 읽기와 foveation 값 덮어쓰기 | — |
| `FoveaModes`(realtime/results) 모드 구조 | **`CatchTasks` 과제 등록 구조**: `P.task` 0 → `sticks`, 1 → `tricatch` |
| 결과 재생(`P.play`, `frame`) | — |
| 머리 포즈 녹화(`recordFrame`, `finishRecording`) | — |
| realtime 자체 검사 대기 코드 | `?selftest=1`이면 시작 직후 자체 검사 실행 |
| — | **프레임 시각 선택**(`clock`): `predictedDisplayTime` 우선 |
| — | **주사율 요청**: 세션 시작 때 90 Hz를 지원하면 `updateTargetFrameRate(90)` |
| — | **실험 잠금**: 소스가 바뀌어도 `P.running`이면 새로고침을 미룸 |
| localStorage 키 `fovea-params` | `catch-params`. 불러온 값 중 `DEFAULTS`에 없는 키는 버림(옛 버전 값 정리) |

### 3.3 시작 흐름 (`main.js`)
1. **P 만들기:** `DEFAULTS` → localStorage `catch-params` 덮어쓰기 → `DEFAULTS`에 없는 키 삭제 → `P.running = 0`(새로고침 뒤 블록을 이어 가지 않음) → URL 값 덮어쓰기.
   - URL 값이 하나라도 있으면 서버와 연결하지 않는다. 서버 값이 URL 값을 덮어쓰지 않게 하기 위해서다(HW4와 같은 규칙).
2. **렌더러:** `local-floor` 기준 공간, VR 버튼, 배경 남색 `0x141a2a`(과제 B의 회색 팔 끝이 묻히지 않게, 계획 §5.2).
3. **PC 카메라:** 높이 1.6 m. 대체 장면(격자, 주황 공)은 등록된 과제가 없을 때만 보인다.
4. **시계:** `sessionstart` 때 주사율을 요청하고 기록한다.
5. **과제 초기화:** 등록된 과제마다 `init(ctx)`를 부른다. 실패하면 그 과제만 등록을 지운다.
6. **UI:** 표 세 개로 슬라이더·체크박스·라디오를 만들고, `setters[key]`에 값 설정 함수를 모은다.
7. **원격 제어:** `poll()`이 100 ms마다 `GET /api/params?viewer=1`을 보낸다.
   - 서버 `ver`가 0이면 내 값을 올린다(`push`). 서버가 더 새것이면 받아서 `setters[k](v, true)`를 부른다. 두 번째 인자 `true`는 받은 값을 다시 올리지 않게 막는다.
   - `rev`가 바뀌면 `P.running`이 0일 때만 `location.reload()`를 한다. 1이면 "sources changed: reload after this block"만 띄운다. `remote.rev`를 갱신하지 않으므로 블록이 끝나는 순간의 다음 poll에서 새로고침된다.
8. `renderer.setAnimationLoop(frame)`.

### 3.4 과제 인터페이스 (M0에서 정한 약속)
```
CatchTasks.<name> = {
  init(ctx)                    한 번, 시작 때
  setActive(on)                과제가 켜지거나 꺼질 때
  update(ctx, tFrame, xrFrame) 매 프레임, 그리기 전 (tFrame: ms)
  status()                     (선택) 정보 패널 한 줄
}
ctx = { THREE, renderer, scene, camera, P, clock, hand, handPlane }
```
- 과제는 자기 물체를 `ctx.scene`에 직접 넣고, `setActive`로 보이기와 숨기기를 정한다.
- `ctx.hand`와 `ctx.handPlane`은 M1-A에서 추가했다(§4).

### 3.5 검증
| 검사 | 방법 | 결과 |
|---|---|---|
| JS 문법 | `node --check` (js 10개 + control.html 안의 스크립트) | 통과 |
| 파라미터 일관성 | 스크래치 스크립트로 `params.js`를 읽어 20항목 검사(조작 UI 유무, 기본값 범위, 키 중복·예약 충돌, 지연 단계 도달 가능) | 20 / 20 |
| 서버 | 8765 포트로 띄워 curl: 페이지 200, 제거한 경로 404, 문자열 값은 버려짐 | 통과 |
| 화면 | 헤드리스 Edge: 빈 장면, 서버 연결, 콘솔 오류 없음, 제어 페이지 "headset connected" | 통과 |

### 3.6 남은 것
- 실험 잠금(새로고침 미루기)은 헤드리스로 재현하기 어려워 **사용자 손 확인이 필요하다.**
- 주사율 요청과 `predictedDisplayTime` 지원 여부는 Quest에서 확인한다(M3).

---

## 4. M1-A — 과제 A 다중 낙하 스틱 (PC)

### 4.1 목표와 범위
- PC 브라우저에서 막대 6개가 차례로 떨어지고, 마우스 손으로 잡고, 결과가 나온다.
- **넣지 않은 것:**
  - 지연(M2): 지금은 `shown = raw`
  - Quest 입력(M3): 헤드셋에서는 손이 `valid=false`라 보이지 않는다
  - 기록 파일(M4): 지금은 콘솔 출력만
  - 블록·연습·라틴 방격(M4): 지금은 시퀀스를 끝없이 반복한다

### 4.2 층 구조

```
 입력 층        input.js      마우스 광선 ∩ 막대 평면 → raw {t, valid, p(월드), grip}
                (봇)          sticks.js botSample()  → raw (같은 형식)
     ↓
 손 층          hand.js       raw → shown(지연 자리) → 그립 사건 {t, p(월드), tRaw}, 속도, 손 공 표시
     ↓  ctx.hand
 과제 층        sticks.js     CatchTasks.sticks : 좌표 변환, 보정, 시퀀스 반복, 그리기, 안내판
     ↓  막대 좌표의 손 {p, speed, events}
 규칙 층        sticks.js     SticksSequence     : 상태 기계, 낙하, 판정, 결과  (three.js 없음)
```

- **규칙 층을 three.js와 떼어 놓은 이유:** 각본대로 움직이는 가짜 손으로 규칙을 자동 검사하기 위해서다. 브라우저 없이 node에서도 돌아간다. 실험의 핵심 값(반응 시간, 성공 여부)이 화면 코드와 섞이지 않는다.
- **손 층이 과제와 따로 있는 이유:** M2에서 지연을 넣을 때 `hand.js`의 한 줄(`shown = raw`)만 바꾸면 과제 A·B 모두에 똑같이 적용된다. 판정은 늘 `shown`(화면에 보이는 손)과 그 그립 사건으로 하고, "가만히 있기"는 늘 `raw`의 속도로 한다. 이 분리가 계획 §3.3의 "판정은 보이는 손, 원래 손은 기록용"을 코드 구조로 옮긴 것이다.

### 4.3 `app/js/trials.js`
- `mulberry32(seed)`: 32비트 씨앗 난수. 같은 씨앗이면 같은 순서가 나온다(계획 §3.4의 재현성).
- `uniform(rng, lo, hi)`, `randInt(rng, n)`, `shuffle(rng, arr)`(Fisher–Yates, 원본을 바꾸지 않음).
- 지금 과제 화면은 씨앗을 `Date.now()`로 쓴다. M4에서 `참가자 × 1000 + 블록`으로 바꾼다.

### 4.4 `app/js/input.js` — PC 손
- `init(ctx)`: 캔버스에 `pointermove`(화면 좌표 → NDC), `pointerleave`, `pointerdown`/`pointerup`(왼쪽 버튼 = 그립)를 단다.
- `sample(ctx, tFrame)`:
  - 카메라에서 마우스 방향으로 광선(`Raycaster.setFromCamera`)을 쏘고, 과제가 정한 평면 `ctx.handPlane`(점 + 법선)과의 교점을 손 위치로 한다.
  - 평면이 없거나 마우스가 캔버스 밖이면 `valid=false`다.
- **헤드셋 세션 중에는 `valid=false`를 돌려준다.** M3에서 `gripSpace` 포즈와 `buttons[1]`로 채운다.
- 마우스 손은 늘 막대 평면 위에 있으므로, PC에서는 앞뒤(z) 오차가 0이다. 헤드셋과 다른 점이라 PC 결과를 실험 데이터로 쓰지 않는다.

### 4.5 `app/js/hand.js` — 보이는 손과 그립 사건
- `init(ctx)`: 반지름 2 cm 반투명 공(손 표시)을 장면에 넣는다.
- `update(ctx, tFrame, xrFrame)`의 순서:
  1. `raw`를 얻는다. `ctx.handOverride`가 있으면(봇) 그것을, 없으면 `CatchInput.sample`을 쓴다.
  2. `speed`: 직전 유효 raw와의 거리 ÷ 시간, 지수 평활(α = 0.5).
  3. `shown = raw`. **M2에서 지연 버퍼 조회로 바뀌는 자리다.**
  4. 그립 사건: `pressed`가 거짓이고 `shown.grip ≥ 0.6`이면 누름으로 바꾸고 `events`에 `{t: tFrame, p: shown.p, tRaw: shown.t}`를 넣는다. `≤ 0.3`이면 뗌. 이벤트는 누르는 순간에만 생긴다.
  5. 손 공의 위치와 색(뗌 하늘색 / 쥠 주황, 0.75배)을 정한다.
- 반환값 `{raw, shown, pressed, speed, events}`는 `main.js`가 `ctx.hand`에 넣는다.

### 4.6 `app/js/sticks.js` — 규칙 층 `SticksSequence`

#### 상수 `RULES`
| 이름 | 값 | 뜻 |
|---|---|---|
| `n` | 6 | 막대 수 (2026-11-20 결정) |
| `radius` | 0.015 m | 막대 반지름 |
| `tolH` | 0.02 m | 반지름 바깥 허용 → 판정 반경 3.5 cm (파일럿) |
| `ringR` | 0.04 m | 시작 고리 반지름 |
| `holdMs`, `stillV` | 500 ms, 0.05 m/s | "가만히"의 기준 |
| `foreMs` | 1000–3000 ms | 무작위 대기 |
| `intervalExtraMs` | 400 ms | 낙하 간격 = U(`stickInterval`, `stickInterval` + 0.4 s) |
| `bottomBelowHand` | 0.03 m | 손 점이 막대 아래 끝보다 3 cm 위 |
| `attemptWindowMs` | 1000 ms | 낙하 후 1 s 안의 그립은 그 막대의 시도로 칠 수 있음 |

#### 좌표
- 막대 좌표는 x가 참가자의 오른쪽, y가 위(절대 높이), z가 참가자 쪽이다. 막대는 z = 0 평면에 매달린다.
- 막대 i의 x = (i − 2.5) · gap, 아래 끝(정지) y0 = handY − 0.03.

#### 막대 하나의 상태
```
{ i, x, y0, yBottom, status: 'hanging'|'falling'|'caught'|'missed', order, dropAt,
  tGrab, tGrabRaw, handDist, dropDist, attempt: {t, tRaw, h} | null, carry }
```

#### 상태 기계
```
HOME ──(손이 고리 4 cm 안 + 속도 < 0.05 m/s 가 500 ms)──▶ FOREPERIOD (끝 시각 = 지금 + U(1,3) s)
FOREPERIOD ──(손이 고리 6 cm 밖)──▶ HOME
FOREPERIOD ──(끝 시각 도달)──▶ start(): 첫 막대 dropAt = 지금, 나머지 5개 섞어서 간격 누적 ──▶ ACTIVE
ACTIVE ──(모든 막대가 caught, 또는 missed이면서 낙하 후 1 s 지남)──▶ DONE
```
- FOREPERIOD에서 "벗어남" 기준을 1.5배(6 cm)로 둔 것은 떨림 때문에 HOME으로 되돌아가지 않게 하기 위해서다.
- 같은 `step`에서 FOREPERIOD → `start()` → ACTIVE 처리까지 이어진다. 그래서 첫 막대는 정확히 대기가 끝난 프레임에 떨어지기 시작한다.

#### `step(t, hand)`의 ACTIVE 처리 순서와 이유
1. **낙하:** `dropAt ≤ t`인 매달린 막대를 falling으로 바꾼다. falling·missed 막대의 `yBottom = y0 − ½·g·gScale·(t − dropAt)²`.
2. **그립 판정:** 이번 프레임의 그립 사건마다 `grab(ev)`를 부른다.
3. **놓침 판정:** falling 막대 중 위 끝 `yBottom + len`이 `min(handY, 손 y)`보다 내려갔거나, 바닥에 닿은 것을 missed로 바꾼다.
4. **끝 판정.**

그립을 놓침보다 먼저 보는 이유: 막대 위 끝이 손을 지나가는 바로 그 프레임에 쥐었다면 잡은 것으로 쳐야 하기 때문이다. 놓침 기준에 `min(handY, 손 y)`를 쓰는 이유는 둘이다. 손을 내려 막대를 쫓아가면 그만큼 기회를 더 주고, 손을 들어 올렸다고 일찍 놓침이 되지는 않게 한다.

#### `grab(ev)` 판정 순서 (사건 하나)
1. **잡음 후보:** falling이고, 손 높이가 막대 안(아래 끝~위 끝)이며, 수평 거리 h ≤ 3.5 cm인 막대 중 가장 가까운 것.
2. **시도 기록:** 낙하 후 1 s 안이고 아직 잡히지 않았으며 시도 기록이 없는 막대 중, 수평 거리 ≤ 7 cm인 모든 막대에 이 사건을 "시도"로 적는다.
   - **반응 시간 `rt`는 이 시도 시각으로 정의한다.** 잡든 못 잡든 기록된다(계획 §4.5 주의).
3. 잡음 후보가 있으면 **caught**. 잡힌 순간의 손과의 상대 위치 `carry`를 저장해, 그 뒤 손을 따라다니게 그린다.
4. 매달린 막대를 쥐었으면 **헛잡기(hanging)**. 막대는 그대로 둔다.
5. 방금 지나간 막대 근처였으면(2에서 시도로 적힘) **늦은 잡기(late)**. 헛잡기로 세지 않는다.
6. 그 외는 **헛잡기(empty)**.

#### 결과
- `results()`: 낙하 순서대로 막대별 `{stick, order, tDrop, tGrabDelayed, tGrabRaw, rt, caught, dropDist, handDist}`. 계획 §4.5의 필드 이름을 따른다.
- `summary()`: `{caught, n, firstRt, firstCaught, movingMeanRt, wrong, late}`.

### 4.7 `app/js/sticks.js` — 과제 층 `CatchTasks.sticks`

#### `init(ctx)`가 만드는 장면 그래프
```
root (Group, 과제가 꺼지면 숨김)
 ├ HemisphereLight, DirectionalLight      (대체 장면의 조명은 과제가 켜지면 같이 숨으므로 따로 둠)
 ├ GridHelper 20 m                         바닥 격자 (깊이 단서, 계획 §4.1)
 └ frame (Group)                           막대 좌표계. place()가 위치·방향을 정함
     ├ back   1.0 × 1.4 m 어두운 판 (z = −0.12)  대비를 일정하게
     ├ ring   초록 고리 (Torus, 반지름 4 cm)
     ├ board  안내판 (캔버스 1024×192 → 0.56 × 0.105 m 평면)
     └ 막대 6개 (Cylinder, build(len)이 만듦)
```

#### `place(ctx)`: 참가자 앞에 막대 놓기
- 머리(헤드셋이면 `renderer.xr.getCamera()`, PC면 카메라)의 월드 위치와 수평 시선 방향 d를 구한다.
- `frame.position` = 머리 수평 위치 + d · 거리, y = 0. 거리는 헤드셋 0.40 m, PC 0.95 m다.
- `frame.rotation.y = atan2(−d.x, −d.z)`. 그러면 frame의 −z가 d를 향하고, +z가 참가자 쪽이 된다.
- `ctx.handPlane`을 frame 원점과 frame의 +z 방향 법선으로 정한다. PC 마우스 손이 이 평면 위를 움직인다.

#### 단계
| 단계 | 하는 일 |
|---|---|
| `CALIBRATE` | 막대를 기본 높이에 세우고 "손을 가슴 앞 편한 높이에 두고 그립"을 띄운다. 첫 그립 사건의 높이를 0.8–1.6 m로 잘라 `handY`로 정하고, 다시 `place()` 한 뒤 첫 시퀀스를 만든다 |
| `RUN` | 시퀀스를 끝없이 반복한다(M4에서 블록 단위로 바뀜) |

#### `update(ctx, t)`의 흐름 (RUN)
1. 지난 시퀀스가 DONE이면 안내판 표시 시간(1.8 s)이 끝났을 때 `newSequence()`를 한다. 그 전이면 그리기만 한다.
2. `newSequence()`: `P.stickLen`이 바뀌었으면 막대를 다시 만들고(`build`), 현재 P의 `stickLen`, `stickGap`, `stickInterval`, `gScale`과 `handY`로 `SticksSequence`를 만든다. **값은 시퀀스 시작 때만 읽는다.** 시퀀스 도중 슬라이더를 움직여도 그 시퀀스는 바뀌지 않는다.
3. 손 위치와 그립 사건을 월드 → 막대 좌표로 바꿔(`frame.worldToLocal`) `seq.step()`에 넘긴다.
4. DONE이 된 프레임에는 다음을 한다.
   - 안내판에 "6개 중 N개 잡음 · 헛잡기 M / 첫 막대 X ms(놓침) · 이동 평균 Y ms"를 띄운다.
   - 콘솔에 요약과 막대별 표(`console.table`)를 찍는다.
5. `draw()`: 고리(HOME 밝은 초록, FOREPERIOD 어두운 초록), 막대 위치와 색(대기 밝은 회색, 놓침 빨강), 잡은 막대(초록, 0.5 s 동안 손을 따라다닌 뒤 사라짐).
- 안내판은 글이 바뀔 때만 캔버스를 다시 그린다(`text()`가 직전 글과 비교). 매 프레임 텍스처를 올리지 않기 위해서다.

#### 봇 `?bot=ms` (`botSample`)
- `init`에서 URL에 `bot`이 있으면 `ctx.handOverride`를 단다. 그러면 `hand.js`가 마우스 대신 봇의 raw를 쓰므로, 그립 사건 검출과 손 표시는 실제 손과 같은 경로를 탄다.
- 봇의 동작:
  - CALIBRATE: 40프레임마다 3프레임 쥔다.
  - HOME·FOREPERIOD: 고리에 손을 둔다.
  - ACTIVE: 막대마다 `dropAt + ms`에 그 막대 위치로 순간 이동해 30 ms 동안 쥔다.
- 쓰임: 화면 없이 흐름 검사, 데모, 나중에 1분 영상.

### 4.8 `app/js/main.js`의 M1-A 변경
- `ctx`에 `hand`, `handPlane`을 추가했다. 과제 초기화 전에 `CatchInput.init`과 `CatchHand.init`을 부른다.
- 프레임마다 과제 `update` 직전에 `ctx.hand = CatchHand.update(...)`를 부른다.
- PC 시점은 **오른쪽 버튼으로 드래그**하도록 바꾸고, 우클릭 메뉴를 막았다. 왼쪽 버튼이 그립이 되었기 때문이다.
- PC 시작 시선을 15° 아래(`pitch −0.26`)로 바꿨다.

### 4.9 검증

#### 자체 검사 `app/js/selftest.js` (19개, 브라우저 `v` / `node app/js/selftest.js`)
- `runScripted({reactMs, offsetX, len, seed, extra})`는 90 Hz로 시간을 진행한다.
  - HOME에서는 고리에 손을 둔다.
  - 막대가 떨어질 때마다 `dropAt + reactMs`에 그 막대(또는 offsetX만큼 옆)로 가서 그립 사건을 낸다.

| 절 | 확인 내용 |
|---|---|
| 4.3 | 40 cm 막대가 √(2L/g) = 286 ms에 제 길이만큼 떨어짐, gScale 0.5면 거리 절반 |
| 4.2 | 고리 막대가 첫째, 6개가 한 번씩, 간격 800–1200 ms |
| 4.4·4.5 | 200 ms 손: 6/6, rt = 200 ms(1프레임 안), dropDist = ½g·rt² |
| 4.5 | 350 ms 손 + 40 cm: 0/6, 그래도 rt ≈ 350 ms 기록, 6번 모두 "늦은 잡기"(헛잡기 0) |
| 4.5 | 350 ms 손 + 80 cm: 6/6 (막대를 늘리면 잡힌다는 계획 §4.5의 근거) |
| 4.4 | 막대 옆 3 cm는 잡힘, 5 cm는 안 잡힘 |
| 4.4 | 매달린 막대 쥐기 → hanging 헛잡기, 빈손 → empty 헛잡기 |
| 4.2 | 움직이는 손(0.2 m/s)은 시작 안 함, 가만히 ~500 ms 뒤 시작, 대기 중 고리 이탈 → HOME |

#### 시뮬레이터 `app/tests/sim_sticks.js`
- three.js를 node에 올리고, 캔버스·`document`는 빈 껍데기로 대신한다.
- 실제 `params.js`, `trials.js`, `hand.js`, `sticks.js`를 `vm.runInThisContext`로 브라우저처럼 전역에 올린다.
- 72 Hz로 20 s를 돌리며 상태가 바뀔 때마다 찍는다.
- 결과:
  - `node app/tests/sim_sticks.js 200`: 시퀀스마다 6/6, rt 약 205–208 ms. 200 ms보다 큰 것은 72 Hz 프레임 단위(13.9 ms)로 잘리기 때문이다.
  - `350`: 0/6, rt 약 356–361 ms, late 6, wrong 0.

#### 화면 구도
- 스크래치 스크립트로 PC 카메라(높이 1.6 m, 15° 아래, 1000×700)에 장면의 주요 점을 투영했다.
- 막대 양 끝, 고리, 안내판, 손 높이 1.0–1.4 m, 40 cm 떨어진 막대가 모두 화면 안(−1…1)이었다. 70 cm 떨어지면 화면 밖으로 나가는데, 그때는 이미 놓침 판정이 끝난 뒤다.

### 4.10 만들면서 바꾼 것 (계획과 다른 점)
| 무엇 | 처음 | 바꾼 것 | 이유 |
|---|---|---|---|
| PC에서 막대까지 거리 | 헤드셋과 같은 0.40 m | PC만 0.95 m (`DESKTOP_DIST`) | 고리와 떨어지는 막대가 화면 밖으로 나갔다. 헤드셋에서는 계획대로 0.40 m |
| 늦은 잡기 | 빈손 헛잡기로 셈 | 따로 `late`로 셈 | 350 ms 봇에서 헛잡기 6이 나왔다. 지나간 막대를 향한 늦은 시도는 순서 오류도 빈손도 아니다 |
| PC 시점 조작 | 왼쪽 드래그 (HW4) | 오른쪽 드래그 | 왼쪽 버튼이 그립이 되었다 |
| 중력 배율 `gScale` 기본값 | 1.0 | 0.9 (2026-11-20) | 사용자 요청: 낙하 속도를 10% 늦춤. 같은 시각의 속도 v = g·t가 10% 줄고, 40 cm 막대가 손을 지나는 시간은 274 → 289 ms. 과제 B에도 같이 적용된다(두 과제 공통 값). 보고서에 "중력 0.9배"로 밝힌다 |
| 막대별 결과 필드 | 계획 §4.5 `travel`(이동 거리) 포함 | `travel` 없음 | 원래 손 경로가 있어야 구할 수 있다. 프레임 기록(M4)에서 계산한다 |

### 4.11 남은 한계와 다음 단계에서 바뀌는 곳
- **헤드셋에서 손이 안 보인다.** M3에서 `input.js`에 XR 경로를 넣는다.
- **지연이 없다.** M2에서 `hand.js`의 `shown = raw`를 `delayLine.at(tFrame − P.delayMs)`로 바꾸고, 버튼도 같은 버퍼에서 꺼낸다.
- **기록이 콘솔뿐이다.** M4에서 `results()`를 `logger.js`로 서버에 보낸다. 필드 이름은 이미 계획 §7.2와 맞춰 두었다.
- **블록이 없다.** M4에서 `trials.js`가 블록(연습 3 + 본 8시퀀스, 블록 끝 평점)과 라틴 방격 순서를 맡는다. 그때 `P.running`과 연결한다.
- **PC 마우스 손의 앞뒤 오차는 0이다.** PC 결과는 흐름 확인용이고 데이터로 쓰지 않는다.
- **헤드리스 Edge가 작업 도중 출력을 내지 않게 되었다.** 그래서 떨어지는 장면은 사람 눈으로 아직 보지 않았다. node 시뮬레이터가 주 검사 수단이다.

### 4.12 함수별 구현 (코드 원문은 커밋 79f7e18 기준)

> 맨 위 "작성 지침"에 따라 M1-A에서 쓴 함수를 하나씩 적는다. `hand.js`와 `sticks.js`의 봇은 M2에서 바뀌었으므로, 여기 원문은 **M1-A 당시**의 것이다. 바뀐 원문은 §6.7에 있다.

#### 4.12.1 `app/js/trials.js` — 씨앗 난수

**`mulberry32(seed)`** — 32비트 정수 씨앗 하나로 0 이상 1 미만의 난수를 차례로 내는 함수를 만들어 돌려준다. 같은 씨앗이면 늘 같은 순서가 나오므로, 참가자·블록마다 씨앗을 정해 두면 막대 순서와 대기 시간을 나중에 그대로 재현할 수 있다(계획 §3.4).

원문: `app/js/trials.js` (커밋 79f7e18, 6–15행)

```js
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `seed` | 인자 | 씨앗. `>>> 0`으로 부호 없는 32비트 정수로 바꾼다 |
| `a` | 닫힌 상태 | 생성기의 내부 상태. 부를 때마다 상수 0x6D2B79F5를 더해 나아간다 |
| `t` | 지역 | 비트를 섞는 임시값(xor, 곱셈, 시프트) |
| 반환 | 함수 | 부를 때마다 [0, 1) 실수를 돌려주는 `rng()` |

**`uniform`, `randInt`, `shuffle`** — `rng`를 받아 쓰는 도우미 세 개.

원문: `app/js/trials.js` (커밋 79f7e18, 16–23행)

```js
const uniform = (rng, lo, hi) => lo + (hi - lo) * rng();
const randInt = (rng, n) => Math.min(n - 1, Math.floor(rng() * n));
function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = randInt(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

```

| 이름 | 뜻 |
|---|---|
| `uniform(rng, lo, hi)` | [lo, hi) 균등 난수. 대기 시간 U(1, 3) s, 낙하 간격에 씀 |
| `randInt(rng, n)` | 0…n−1 정수. `Math.min(n − 1, …)`은 혹시 `rng()`가 1을 내도 범위를 넘지 않게 하는 안전장치 |
| `shuffle(rng, arr)` | Fisher–Yates 섞기. 원본을 바꾸지 않고 복사본(`a`)을 섞어 돌려준다. 뒤에서부터 `i`번째와 0…i 중 무작위 `j`번째를 맞바꾼다 |

#### 4.12.2 `app/js/input.js` — PC 마우스 손

**`init(ctx)`** — 캔버스에 마우스 이벤트를 달아, 마우스 위치(NDC)와 왼쪽 버튼 상태를 모듈 변수 `mouse`에 계속 적어 둔다.

원문: `app/js/input.js` (커밋 79f7e18, 11–24행)

```js
function init(ctx) {
  const { THREE, renderer } = ctx;
  ray = new THREE.Raycaster();
  plane = new THREE.Plane();
  hit = new THREE.Vector3();
  const el = renderer.domElement;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    mouse.ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  el.addEventListener('pointerleave', () => { mouse.ndc = null; });
  el.addEventListener('pointerdown', e => { if (e.button === 0) mouse.down = 1; });
  window.addEventListener('pointerup', e => { if (e.button === 0) mouse.down = 0; });
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `mouse.ndc` | 모듈 상태 | 마우스 위치를 −1…1 정규 좌표(NDC)로 바꾼 `Vector2`. 캔버스를 벗어나면 `null` |
| `mouse.down` | 모듈 상태 | 왼쪽 버튼(0번)을 누르고 있으면 1. 오른쪽 버튼은 시점 회전용이라 무시 |
| `ray`, `plane`, `hit` | 모듈 상태 | 매 프레임 새로 만들지 않으려고 한 번만 만든 three.js 객체 |
| `r` | 지역 | 캔버스의 화면 위치와 크기. 화면 좌표 → NDC 변환에 씀(y는 위가 +라 부호를 뒤집음) |

**`sample(ctx, tFrame, xrFrame)`** — 이번 프레임의 원래 손 표본(raw)을 만든다. 카메라에서 마우스 방향으로 쏜 광선이 과제가 정한 평면(`ctx.handPlane`)과 만나는 점이 손 위치다.

원문: `app/js/input.js` (커밋 79f7e18, 27–37행)

```js
function sample(ctx, tFrame, xrFrame) {
  if (ctx.renderer.xr.isPresenting) {
    return { t: tFrame, valid: false, p: null, grip: 0, source: 'xr (M3)' };
  }
  const hp = ctx.handPlane;
  if (!mouse.ndc || !hp) return { t: tFrame, valid: false, p: null, grip: mouse.down, source: 'mouse' };
  ray.setFromCamera(mouse.ndc, ctx.camera);
  plane.setFromNormalAndCoplanarPoint(hp.normal, hp.point);
  const ok = ray.ray.intersectPlane(plane, hit);
  return { t: tFrame, valid: !!ok, p: ok ? [hit.x, hit.y, hit.z] : null, grip: mouse.down, source: 'mouse' };
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `ctx.renderer.xr.isPresenting` | 입력 | 헤드셋 세션 중이면 참. M1-A에서는 이때 `valid: false`를 돌려준다(M3에서 채움) |
| `ctx.handPlane` | 입력 | `{point, normal}`. 과제(`sticks.js`의 `place`)가 막대 평면으로 정해 준다 |
| `ok` | 지역 | 광선이 평면과 만났는가(평면과 나란하면 `null`) |
| 반환 | 객체 | `{t, valid, p: [x, y, z] 월드 좌표, grip: 0/1, source: 'mouse'}` |

#### 4.12.3 `app/js/hand.js` — 손 표시와 그립 사건 (M1-A 당시)

**`init(ctx)`** — 반지름 2 cm 반투명 공(손 표시)을 만들어 장면에 넣는다.

원문: `app/js/hand.js` (커밋 79f7e18, 12–18행)

```js
function init(ctx) {
  const { THREE, scene } = ctx;
  mesh = new THREE.Mesh(new THREE.SphereGeometry(0.02, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.85, roughness: 0.5 }));
  mesh.visible = false;
  scene.add(mesh);
}
```

**`update(ctx, tFrame, xrFrame)`** — 매 프레임 raw를 받아 속도를 구하고, 그립을 누르는 순간을 사건으로 만들고, 손 공을 옮긴다. M1-A에서는 `shown = raw`(지연 없음)였다.

원문: `app/js/hand.js` (커밋 79f7e18, 20–50행)

```js
function update(ctx, tFrame, xrFrame) {
  // ctx.handOverride(tFrame): a scripted hand (index.html?bot=ms, js/sticks.js) replaces the raw input;
  // everything after this line (grip edges, drawing) is the same as for a real hand.
  const raw = ctx.handOverride ? ctx.handOverride(tFrame)
    : root.CatchInput ? root.CatchInput.sample(ctx, tFrame, xrFrame) : { t: tFrame, valid: false, p: null, grip: 0 };

  // raw speed, for "hold still" (plan §3.4); from raw samples so the delay never affects it
  if (raw.valid && lastRaw && lastRaw.valid && raw.t > lastRaw.t) {
    const d = Math.hypot(raw.p[0] - lastRaw.p[0], raw.p[1] - lastRaw.p[1], raw.p[2] - lastRaw.p[2]);
    speed = SPEED_ALPHA * (d / ((raw.t - lastRaw.t) / 1000)) + (1 - SPEED_ALPHA) * speed;
  }
  if (raw.valid) lastRaw = raw;

  const shown = raw;                 // M2: shown = delayLine.at(tFrame - P.delayMs)

  const events = [];
  if (!pressed && shown.grip >= PRESS) {
    pressed = true;
    if (shown.valid) events.push({ t: tFrame, p: shown.p.slice(), tRaw: shown.t });
  } else if (pressed && shown.grip <= RELEASE) {
    pressed = false;
  }

  mesh.visible = !!shown.valid;
  if (shown.valid) {
    mesh.position.set(shown.p[0], shown.p[1], shown.p[2]);
    mesh.material.color.setHex(pressed ? 0xffb347 : 0x7fd4ff);
    mesh.scale.setScalar(pressed ? 0.75 : 1);
  }
  return { raw, shown, pressed, speed, events };
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `PRESS`, `RELEASE` | 상수 | 그립 히스테리시스. 0.6 이상이면 누름, 0.3 이하면 뗌. 사이 값에서는 상태를 유지해 떨림을 막는다 |
| `SPEED_ALPHA` | 상수 | 속도 지수 평활 계수 0.5 |
| `raw` | 지역 | 이번 프레임 원래 손. 봇이 있으면(`ctx.handOverride`) 봇의 값 |
| `lastRaw`, `speed` | 모듈 상태 | 직전 유효 raw와 평활한 속도(m/s). "가만히" 판정에 씀 |
| `d` | 지역 | 직전 raw와의 거리(m). `d / Δt(s)`가 순간 속도 |
| `shown` | 지역 | 화면과 판정에 쓰는 손. M1-A에서는 `raw`와 같음 |
| `pressed` | 모듈 상태 | 지금 그립을 쥐고 있다고 보는가 |
| `events` | 지역/반환 | 이번 프레임에 생긴 그립 사건 `{t, p, tRaw}`의 배열. 누르는 순간에만 하나 생긴다 |
| 반환 | 객체 | `{raw, shown, pressed, speed, events}` → `main.js`가 `ctx.hand`에 넣음 |

#### 4.12.4 `app/js/sticks.js` — 규칙 층 (`SticksSequence`)

**상수와 낙하 거리 함수.**

원문: `app/js/sticks.js` (커밋 79f7e18, 13–28행)

```js
const G = 9.81;
const fallDist = (dtMs, gScale) => (dtMs > 0 ? 0.5 * G * gScale * (dtMs / 1000) ** 2 : 0);

// ------------------------------------------------------------------ rules
const RULES = {
  n: 6,               // sticks (decided 2026-11-20)
  radius: 0.015,      // m
  tolH: 0.02,         // m, catch tolerance beyond the radius (pilot) -> 3.5 cm
  ringR: 0.04,        // m, home ring
  holdMs: 500,        // hold still this long in the ring
  stillV: 0.05,       // m/s
  foreMs: [1000, 3000],
  intervalExtraMs: 400,   // drop gap = U(stickInterval, stickInterval + 0.4 s)
  bottomBelowHand: 0.03,  // m, the hand point sits 3 cm above the stick's lower end
  attemptWindowMs: 1000,  // a grab up to 1 s after a drop can still be this stick's attempt
};
```

| 이름 | 뜻 |
|---|---|
| `G` | 중력 가속도 9.81 m/s² |
| `fallDist(dtMs, gScale)` | 낙하 시작 뒤 `dtMs` ms 동안 떨어진 거리(m) = ½·g·gScale·t². 아직 떨어지기 전(dtMs ≤ 0)이면 0 |
| `RULES` | 계획 §4의 고정 값. 값의 뜻은 §4.6 표 참고 |

**`constructor(cfg)`** — 시퀀스 하나(막대 6개)를 준비한다. 첫 막대를 무작위로 고르고, 막대마다 상태 객체를 만들고, 시작 고리를 첫 막대 아래에 둔다.

원문: `app/js/sticks.js` (커밋 79f7e18, 32–51행)

```js
constructor(cfg) {
  this.cfg = Object.assign({}, RULES, cfg);
  const c = this.cfg, T = root.CatchTrials;
  this.first = T.randInt(c.rng, c.n);
  this.sticks = [];
  for (let i = 0; i < c.n; i++) {
    this.sticks.push({
      i, x: (i - (c.n - 1) / 2) * c.gap, y0: c.handY - c.bottomBelowHand, // y0 = lower end at rest
      status: 'hanging', order: null, dropAt: null, yBottom: c.handY - c.bottomBelowHand,
      tGrab: null, tGrabRaw: null, rt: null, handDist: null, dropDist: null, attempt: null,
    });
  }
  this.ring = [this.sticks[this.first].x, c.handY, 0];
  this.state = 'HOME';
  this.stillSince = null;
  this.foreEnd = null;
  this.wrongGrabs = [];   // {t, kind: 'hanging' | 'empty', stick}
  this.lateGrabs = 0;     // grabs just after a stick went past (counted as that stick's attempt)
  this.tStart = null;
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `cfg` | 인자 | `{len, gap, intervalMs, gScale, handY, rng}`에 `RULES`를 합친 것 |
| `this.first` | 상태 | 손을 올려 둔, 맨 먼저 떨어질 막대 번호 |
| `this.sticks[i]` | 상태 | 막대 하나: `x`(가로 위치), `y0`(정지 때 아래 끝 높이), `yBottom`(지금 아래 끝), `status`, `order`(몇 번째로 떨어졌나), `dropAt`(낙하 시각), `attempt`(잡기 시도 `{t, tRaw, h}`), `tGrab`·`tGrabRaw`·`handDist`·`dropDist`(잡았을 때), `carry`(잡힌 뒤 손과의 상대 위치) |
| `this.ring` | 상태 | 시작 고리 위치 `[첫 막대 x, handY, 0]` |
| `this.state` | 상태 | `'HOME'` → `'FOREPERIOD'` → `'ACTIVE'` → `'DONE'` |
| `this.stillSince`, `this.foreEnd` | 상태 | 가만히 있기 시작한 시각, 무작위 대기가 끝나는 시각 |
| `this.wrongGrabs`, `this.lateGrabs` | 상태 | 헛잡기 목록 `{t, kind, stick}`, 늦은 잡기 수 |

**`inRing(p, scale)`** — 손 점 `p`가 고리 반경(×`scale`) 안에 있는가.

원문: `app/js/sticks.js` (커밋 79f7e18, 53–55행)

```js
inRing(p, scale = 1) {
  return !!p && Math.hypot(p[0] - this.ring[0], p[1] - this.ring[1], p[2] - this.ring[2]) <= this.cfg.ringR * scale;
}
```

**`step(t, hand)`** — 매 프레임 상태 기계를 한 칸 진행한다. 처리 순서(대기 → 낙하 → 그립 → 놓침 → 끝)의 이유는 §4.6 참고.

원문: `app/js/sticks.js` (커밋 79f7e18, 58–93행)

```js
step(t, hand) {
  const c = this.cfg, T = root.CatchTrials;
  if (this.state === 'HOME') {
    if (this.inRing(hand.p) && hand.speed < c.stillV) {
      if (this.stillSince === null) this.stillSince = t;
      if (t - this.stillSince >= c.holdMs) {
        this.state = 'FOREPERIOD';
        this.foreEnd = t + T.uniform(c.rng, c.foreMs[0], c.foreMs[1]);
      }
    } else this.stillSince = null;
    return;
  }
  if (this.state === 'FOREPERIOD') {
    if (!this.inRing(hand.p, 1.5)) { this.state = 'HOME'; this.stillSince = null; return; }
    if (t >= this.foreEnd) this.start(t);
    else return;
  }
  if (this.state !== 'ACTIVE') return;

  // drops and positions
  for (const s of this.sticks) {
    if (s.status === 'hanging' && s.dropAt !== null && t >= s.dropAt) s.status = 'falling';
    if (s.status === 'falling' || s.status === 'missed') s.yBottom = s.y0 - fallDist(t - s.dropAt, c.gScale);
  }
  // grabs
  for (const ev of hand.events) this.grab(ev);
  // misses: the top passed the hand (or the floor was reached)
  const handY = hand.p ? Math.min(c.handY, hand.p[1]) : c.handY;
  for (const s of this.sticks) {
    if (s.status !== 'falling') continue;
    if (s.yBottom + c.len < handY || s.yBottom <= 0) s.status = 'missed';
  }
  if (this.sticks.every(s => s.status === 'caught' || (s.status === 'missed' && t - s.dropAt > c.attemptWindowMs))) {
    this.state = 'DONE';
  }
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `t` | 인자 | 이번 프레임 시각(ms) |
| `hand` | 인자 | 막대 좌표로 바꾼 손 `{p, speed, events}`. `p`가 `null`이면 손이 안 보이는 것 |
| `c`, `T` | 지역 | `this.cfg`, `CatchTrials`를 줄여 쓴 것 |
| `handY` | 지역 | 놓침 기준 높이 = `min(보정 높이, 지금 손 높이)`. 손을 내려 쫓아가면 기회를 더 주고, 손을 들어도 일찍 놓침이 되지 않는다 |

**`start(t)`** — 대기가 끝난 순간 낙하 일정을 정한다. 첫 막대는 지금, 나머지 5개는 섞은 순서로 간격 U(intervalMs, intervalMs + 400)을 누적한 시각.

원문: `app/js/sticks.js` (커밋 79f7e18, 95–106행)

```js
start(t) {
  const c = this.cfg, T = root.CatchTrials;
  this.state = 'ACTIVE';
  this.tStart = t;
  const rest = T.shuffle(c.rng, this.sticks.map(s => s.i).filter(i => i !== this.first));
  let at = t, order = 0;
  for (const i of [this.first, ...rest]) {
    if (order > 0) at += T.uniform(c.rng, c.intervalMs, c.intervalMs + c.intervalExtraMs);
    this.sticks[i].dropAt = at;
    this.sticks[i].order = order++;
  }
}
```

| 이름 | 뜻 |
|---|---|
| `rest` | 첫 막대를 뺀 나머지 막대 번호를 섞은 배열 |
| `at`, `order` | 누적 낙하 시각, 몇 번째로 떨어지는지 |

**`grab(ev)`** — 그립 사건 하나를 판정한다. 판정 순서(잡음 → 시도 기록 → 매달린 막대 → 늦은 잡기 → 빈손)는 §4.6 참고.

원문: `app/js/sticks.js` (커밋 79f7e18, 108–141행)

```js
grab(ev) {
  const c = this.cfg, p = ev.p, tol = c.radius + c.tolH;
  const horiz = s => Math.hypot(p[0] - s.x, p[2]);
  const along = s => p[1] >= s.yBottom && p[1] <= s.yBottom + c.len;
  // 1. a falling stick within reach: caught (nearest one)
  let best = null;
  for (const s of this.sticks) {
    if (s.status !== 'falling' || !along(s)) continue;
    const h = horiz(s);
    if (h <= tol && (!best || h < best.h)) best = { s, h };
  }
  // attempts: the first grab near a dropped stick counts as its attempt (rt even when missed, plan §4.5)
  let attempted = false;
  for (const s of this.sticks) {
    if (s.dropAt === null || ev.t < s.dropAt || ev.t - s.dropAt > c.attemptWindowMs) continue;
    if (s.status === 'caught' || s.attempt) continue;
    if (horiz(s) <= 2 * tol) { s.attempt = { t: ev.t, tRaw: ev.tRaw, h: horiz(s) }; attempted = true; }
  }
  if (best) {
    const s = best.s;
    s.status = 'caught';
    s.tGrab = ev.t; s.tGrabRaw = ev.tRaw; s.handDist = best.h;
    s.dropDist = s.y0 - s.yBottom;
    s.attempt = { t: ev.t, tRaw: ev.tRaw, h: best.h };
    s.carry = [s.x - p[0], s.yBottom - p[1], -p[2]];   // offset from the hand, for drawing
    return 'caught';
  }
  // 2. a stick still hanging: wrong order
  const hanging = this.sticks.find(s => s.status === 'hanging' && along(s) && horiz(s) <= tol);
  // 3. too late for a stick that just went past: its attempt, not a wrong grab
  if (!hanging && attempted) { this.lateGrabs++; return 'late'; }
  this.wrongGrabs.push({ t: ev.t, kind: hanging ? 'hanging' : 'empty', stick: hanging ? hanging.i : null });
  return hanging ? 'hanging' : 'empty';
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `ev` | 인자 | 막대 좌표로 바꾼 그립 사건 `{t, p, tRaw}` |
| `tol` | 지역 | 판정 반경 = 막대 반지름 + 허용 오차 = 3.5 cm |
| `horiz(s)` | 지역 함수 | 손 점과 막대 축 사이의 수평 거리(x와 z만) |
| `along(s)` | 지역 함수 | 손 높이가 막대의 아래 끝과 위 끝 사이인가 |
| `best` | 지역 | 잡을 수 있는 falling 막대 중 가장 가까운 것 `{s, h}` |
| `attempted` | 지역 | 이 사건이 어떤 막대의 시도로 적혔는가(늦은 잡기 판정에 씀) |
| `hanging` | 지역 | 손이 닿은 아직 매달린 막대(있으면 순서 오류) |
| 반환 | 문자열 | `'caught'`, `'hanging'`, `'late'`, `'empty'` |

**`results()`, `summary()`** — 막대별 결과(낙하 순서대로)와 시퀀스 요약. 필드 이름은 계획 §7.2 기록 형식에 맞췄다.

원문: `app/js/sticks.js` (커밋 79f7e18, 144–151행)

```js
results() {
  return this.sticks.slice().sort((a, b) => a.order - b.order).map(s => ({
    stick: s.i, order: s.order, tDrop: s.dropAt,
    tGrabDelayed: s.attempt ? s.attempt.t : null, tGrabRaw: s.attempt ? s.attempt.tRaw : null,
    rt: s.attempt ? s.attempt.t - s.dropAt : null,
    caught: s.status === 'caught', dropDist: s.dropDist, handDist: s.attempt ? s.attempt.h : null,
  }));
}
```

원문: `app/js/sticks.js` (커밋 79f7e18, 153–160행)

```js
summary() {
  const r = this.results();
  const first = r.find(x => x.order === 0);
  const moving = r.filter(x => x.order > 0 && x.rt !== null).map(x => x.rt);
  const mean = a => (a.length ? a.reduce((u, v) => u + v, 0) / a.length : null);
  return { caught: r.filter(x => x.caught).length, n: r.length, firstRt: first.rt, firstCaught: first.caught,
    movingMeanRt: mean(moving), wrong: this.wrongGrabs.length, late: this.lateGrabs };
}
```

| 필드 | 뜻 |
|---|---|
| `rt` | 시도 시각 − 낙하 시각. 지금 용어로는 **잡기 시간**(계획 §6.1). 놓쳐도 시도가 있으면 기록 |
| `tGrabDelayed`, `tGrabRaw` | 시도의 지연 후·전 시각. M1-A에서는 지연이 없어 같다 |
| `caught`, `dropDist`, `handDist` | 잡았나, 잡을 때까지 떨어진 거리, 손과 막대 축의 수평 거리 |
| `firstRt`, `movingMeanRt` | 첫 막대의 잡기 시간, 이동 막대 잡기 시간의 평균 |
| `wrong`, `late` | 헛잡기 수, 늦은 잡기 수 |

#### 4.12.5 `app/js/sticks.js` — 과제 층 (`CatchTasks.sticks`)

**화면 쪽 상수와 과제 객체의 상태.** node(자체 검사)에서는 `window`가 없으므로 규칙만 올리고 여기서 멈춘다.

원문: `app/js/sticks.js` (커밋 79f7e18, 168–177행)

```js
if (typeof window === 'undefined') return;   // node (self-test): rules only
const DIST = 0.40;          // m, stick plane in front of the head (plan §4.1)
const DESKTOP_DIST = 0.95;  // m, on the PC: farther, so that the hand, ring and falling sticks fit the screen
const FEEDBACK_MS = 1800;
// index.html?bot=200 : a scripted hand that grabs each stick 200 ms after its drop (demo, headless check)
const BOT_MS = +(new URLSearchParams(location.search).get('bot') || 0);

const task = {
  root: null, frame: null, meshes: [], ring: null, board: null, boardCtx: null, boardTex: null,
  phase: 'CALIBRATE', handY: 1.2, seq: null, seqCount: 0, feedbackUntil: 0, last: null, rng: null, builtLen: null,
```

| 이름 | 뜻 |
|---|---|
| `DIST`, `DESKTOP_DIST` | 머리에서 막대 평면까지 거리: 헤드셋 0.40 m, PC 0.95 m(§4.10) |
| `FEEDBACK_MS` | 시퀀스가 끝난 뒤 결과판을 보여 주는 시간 1.8 s |
| `BOT_MS` | URL `?bot=` 값. 0이면 봇 없음 |
| `root`, `frame` | 과제 전체 그룹, 막대 좌표계 그룹 |
| `meshes`, `ring`, `board`, `back` | 막대 6개, 고리, 안내판, 뒤판 |
| `phase` | `'CALIBRATE'` 또는 `'RUN'` |
| `handY` | 보정한 손 높이(m) |
| `seq`, `seqCount`, `last` | 지금 시퀀스, 몇 번째 시퀀스인지, 직전 요약 |
| `feedbackUntil` | 결과판을 내릴 시각 |
| `builtLen` | 지금 만들어 둔 막대 길이(바뀌면 다시 만든다) |

**`init(ctx)`** — 조명, 바닥 격자, 막대 좌표계, 뒤판, 고리, 안내판(캔버스 텍스처)을 만들고, 봇이 켜져 있으면 `ctx.handOverride`를 단다.

원문: `app/js/sticks.js` (커밋 79f7e18, 179–215행)

```js
init(ctx) {
  const { THREE, scene } = ctx;
  this.THREE = THREE;
  this.root = new THREE.Group();
  this.root.visible = false;
  scene.add(this.root);
  this.root.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.9));
  const dl = new THREE.DirectionalLight(0xffffff, 0.7);
  dl.position.set(0.5, 3, 1.5);
  this.root.add(dl);
  this.root.add(new THREE.GridHelper(20, 40, 0x5a6b8c, 0x2c3550));   // floor: depth cue

  this.frame = new THREE.Group();          // stick frame, placed in front of the head
  this.root.add(this.frame);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.4),
    new THREE.MeshStandardMaterial({ color: 0x0b0f18, roughness: 1 }));
  back.position.z = -0.12;
  this.back = back;
  this.frame.add(back);

  this.ring = new THREE.Mesh(new THREE.TorusGeometry(RULES.ringR, 0.004, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0x5bd18b }));
  this.frame.add(this.ring);

  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 192;
  this.boardCtx = cv.getContext('2d');
  this.boardTex = new THREE.CanvasTexture(cv);
  this.board = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.105),
    new THREE.MeshBasicMaterial({ map: this.boardTex, transparent: true }));
  this.frame.add(this.board);
  this.rng = root.CatchTrials.mulberry32(Date.now() & 0xffffffff);
  if (BOT_MS > 0) {
    this.bot = { pressUntil: -1, done: new Set(), frames: 0 };
    ctx.handOverride = t => this.botSample(t);
  }
},
```

**`botSample(t)`** (M1-A 당시: 순간 이동 봇) — 봇의 raw 표본을 만든다. 보정 중엔 주기적으로 쥐고, 대기 중엔 고리에, 낙하 뒤 `BOT_MS`가 지나면 그 막대로 순간 이동해 30 ms 쥔다.

원문: `app/js/sticks.js` (커밋 79f7e18, 218–241행)

```js
botSample(t) {
  const b = this.bot, active = this.root.visible;
  b.frames++;
  let p = [0, this.handY, 0], grip = 0;
  if (!active) return { t, valid: false, p: null, grip: 0, source: 'bot' };
  if (this.phase === 'CALIBRATE') {
    grip = b.frames % 40 < 3 ? 1 : 0;
  } else if (this.seq) {
    const seq = this.seq;
    if (seq.state === 'HOME' || seq.state === 'FOREPERIOD') { p = seq.ring.slice(); b.done.clear(); b.p = null; }
    else {
      for (const s of seq.sticks) {
        if (s.dropAt !== null && !b.done.has(s.i) && t >= s.dropAt + BOT_MS) {
          b.done.add(s.i); b.p = [s.x, this.handY, 0]; b.pressUntil = t + 30;
        }
      }
      p = b.p || seq.ring.slice();
      grip = t < b.pressUntil ? 1 : 0;
    }
  }
  const v = new this.THREE.Vector3(p[0], p[1], p[2]);
  this.frame.localToWorld(v);
  return { t, valid: true, p: [v.x, v.y, v.z], grip, source: 'bot' };
},
```

| 이름 | 뜻 |
|---|---|
| `b.frames` | 봇이 불린 횟수. 보정 중 40프레임마다 3프레임 쥐는 데 씀 |
| `b.done` | 이미 처리한 막대 번호 집합 |
| `b.p`, `b.pressUntil` | 봇 손 위치(막대 좌표), 쥐고 있을 마지막 시각 |
| 반환 | 월드 좌표로 바꾼 raw `{t, valid, p, grip, source: 'bot'}` |

**`setActive(on)`** — 과제가 켜지거나 꺼질 때. 켜지면 보정부터 다시 한다.

원문: `app/js/sticks.js` (커밋 79f7e18, 243–246행)

```js
setActive(on) {
  this.root.visible = on;
  if (on) { this.phase = 'CALIBRATE'; this.seq = null; this.placed = false; }
},
```

**`place(ctx)`** — 머리 위치와 수평 시선 방향으로 막대 좌표계를 참가자 앞에 놓고, 마우스 손이 움직일 평면을 정한다.

원문: `app/js/sticks.js` (커밋 79f7e18, 249–264행)

```js
place(ctx) {
  const THREE = this.THREE;
  const cam = ctx.renderer.xr.isPresenting ? ctx.renderer.xr.getCamera(ctx.camera) : ctx.camera;
  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  cam.getWorldPosition(pos);
  cam.getWorldDirection(dir);
  dir.y = 0;
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
  dir.normalize();
  const d = ctx.renderer.xr.isPresenting ? DIST : DESKTOP_DIST;
  this.frame.position.set(pos.x + dir.x * d, 0, pos.z + dir.z * d);
  this.frame.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
  this.frame.updateMatrixWorld();
  const n = new THREE.Vector3(0, 0, 1).applyQuaternion(this.frame.quaternion);
  ctx.handPlane = { point: this.frame.position.clone(), normal: n };
},
```

| 이름 | 뜻 |
|---|---|
| `cam` | 헤드셋이면 `renderer.xr.getCamera()`, PC면 데스크톱 카메라 |
| `pos`, `dir` | 머리의 월드 위치, 시선 방향(y를 0으로 눌러 수평만 남김) |
| `d` | 거리(헤드셋 0.40 / PC 0.95 m) |
| `Math.atan2(−dir.x, −dir.z)` | frame의 −z 축이 시선 방향을 향하게 하는 y축 회전각. 그러면 frame의 +z가 참가자 쪽이 된다 |
| `n` | frame의 +z를 월드로 돌린 평면 법선 |

**`build(len)`** — 길이 `len`인 막대 6개를 (다시) 만든다. 이전 형상은 `dispose()`로 해제한다.

원문: `app/js/sticks.js` (커밋 79f7e18, 266–277행)

```js
build(len) {
  const THREE = this.THREE;
  for (const m of this.meshes) { this.frame.remove(m); m.geometry.dispose(); }
  this.meshes = [];
  for (let i = 0; i < RULES.n; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(RULES.radius, RULES.radius, len, 20),
      new THREE.MeshStandardMaterial({ color: 0xd8dce3, roughness: 0.45 }));
    this.frame.add(m);
    this.meshes.push(m);
  }
  this.builtLen = len;
},
```

**`say(lines)`, `text(lines)`** — 안내판 캔버스에 글을 그린다. `text`는 직전과 글이 같으면 다시 그리지 않는다(매 프레임 텍스처 업로드를 막음).

원문: `app/js/sticks.js` (커밋 79f7e18, 279–291행)

```js
say(lines) {
  const g = this.boardCtx, w = g.canvas.width, h = g.canvas.height;
  g.clearRect(0, 0, w, h);
  if (!lines.length) { this.boardTex.needsUpdate = true; return; }
  g.fillStyle = 'rgba(20,26,42,0.85)';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8eaee';
  g.font = '600 52px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach((s, k) => g.fillText(s, w / 2, h / 2 + (k - (lines.length - 1) / 2) * 66));
  this.boardTex.needsUpdate = true;
},
```

원문: `app/js/sticks.js` (커밋 79f7e18, 352–355행)

```js
text(lines) {
  const key = lines.join('\n');
  if (key !== this.lastText) { this.say(lines); this.lastText = key; }
},
```

**`newSequence(ctx)`** — 현재 P 값으로 새 시퀀스를 만든다. **값은 시퀀스 시작 때만 읽는다.**

원문: `app/js/sticks.js` (커밋 79f7e18, 293–302행)

```js
newSequence(ctx) {
  const P = ctx.P;
  if (this.builtLen !== P.stickLen) this.build(P.stickLen);
  this.seq = new SticksSequence({
    len: P.stickLen, gap: P.stickGap, intervalMs: P.stickInterval * 1000, gScale: P.gScale,
    handY: this.handY, rng: this.rng,
  });
  this.seqCount++;
  this.lastText = null;
},
```

**`toLocal(p)`** — 월드 좌표 점을 막대 좌표로 바꾼다.

원문: `app/js/sticks.js` (커밋 79f7e18, 304–308행)

```js
toLocal(p) {
  const v = new this.THREE.Vector3(p[0], p[1], p[2]);
  this.frame.worldToLocal(v);
  return [v.x, v.y, v.z];
},
```

**`update(ctx, t)`** — 과제의 매 프레임 처리: 처음 한 번 배치 → 보정 → (결과판 시간 처리) → 좌표 변환 → `seq.step()` → 결과·안내 → 그리기. 흐름은 §4.7 참고.

원문: `app/js/sticks.js` (커밋 79f7e18, 310–350행)

```js
update(ctx, t) {
  if (!this.placed) { this.place(ctx); this.placed = true; if (!this.builtLen) this.build(ctx.P.stickLen); }
  const hand = ctx.hand || { shown: { valid: false }, events: [], speed: 0 };
  const handLocal = hand.shown.valid ? this.toLocal(hand.shown.p) : null;

  if (this.phase === 'CALIBRATE') {
    this.layoutIdle(this.handY, ctx.P.stickGap);
    this.text(['손을 가슴 앞 편한 높이에 두고 그립', '(PC: 그 높이에서 클릭)']);
    if (hand.events.length && hand.shown.valid) {
      this.handY = Math.min(1.6, Math.max(0.8, hand.events[0].p[1]));
      this.place(ctx);
      this.phase = 'RUN';
      this.newSequence(ctx);
    }
    return;
  }

  if (this.seq.state === 'DONE') {
    if (t >= this.feedbackUntil) this.newSequence(ctx);
    else { this.draw(t, handLocal); return; }
  }

  const evs = hand.events.map(e => ({ t: e.t, tRaw: e.tRaw, p: this.toLocal(e.p) }));
  this.seq.step(t, { p: handLocal, speed: hand.speed, events: evs });

  if (this.seq.state === 'DONE') {
    const s = this.seq.summary();
    this.last = s;
    this.feedbackUntil = t + FEEDBACK_MS;
    const ms = v => (v === null ? '-' : `${Math.round(v)} ms`);
    this.text([`${s.n}개 중 ${s.caught}개 잡음${s.wrong ? ` · 헛잡기 ${s.wrong}` : ''}`,
      `첫 막대 ${ms(s.firstRt)}${s.firstCaught ? '' : '(놓침)'} · 이동 평균 ${ms(s.movingMeanRt)}`]);
    console.log(`[sticks] sequence ${this.seqCount}`, s);
    console.table(this.seq.results());
  } else if (this.seq.state === 'HOME') {
    this.text(['초록 고리에 손을 두고 가만히']);
  } else {
    this.text([]);
  }
  this.draw(t, handLocal);
},
```

| 이름 | 뜻 |
|---|---|
| `hand` | `ctx.hand`(없으면 빈 손) |
| `handLocal` | 막대 좌표로 바꾼 shown 손 위치 |
| `evs` | 막대 좌표로 바꾼 그립 사건들 |
| `s` | 끝난 시퀀스의 `summary()` |
| `ms(v)` | ms 값을 글로 바꾸는 도우미(없으면 "-") |

**`layoutIdle`, `placeBoard`, `draw`** — 보정 전 막대 배치, 안내판·뒤판 위치, 매 프레임 막대·고리 그리기.

원문: `app/js/sticks.js` (커밋 79f7e18, 357–362행)

```js
layoutIdle(handY, gap) {
  const len = this.builtLen || 0.4;
  this.meshes.forEach((m, i) => { m.visible = true; m.position.set((i - 2.5) * gap, handY - RULES.bottomBelowHand + len / 2, 0); });
  this.ring.visible = false;
  this.placeBoard(handY, len);
},
```

원문: `app/js/sticks.js` (커밋 79f7e18, 364–367행)

```js
placeBoard(handY, len) {
  this.board.position.set(0, handY - RULES.bottomBelowHand + len + 0.10, 0.01);
  this.back.position.y = handY + len / 2;
},
```

원문: `app/js/sticks.js` (커밋 79f7e18, 369–388행)

```js
draw(t, handLocal) {
  const seq = this.seq, len = seq.cfg.len;
  this.placeBoard(this.handY, len);
  this.ring.visible = seq.state === 'HOME' || seq.state === 'FOREPERIOD';
  this.ring.position.set(seq.ring[0], seq.ring[1], seq.ring[2]);
  this.ring.material.color.setHex(seq.state === 'FOREPERIOD' ? 0x2f8f57 : 0x5bd18b);
  seq.sticks.forEach((s, i) => {
    const m = this.meshes[i];
    if (s.status === 'caught') {
      const shown = t - s.tGrab < 500;
      m.visible = shown && !!handLocal;
      if (m.visible) m.position.set(handLocal[0] + s.carry[0], handLocal[1] + s.carry[1] + len / 2, handLocal[2] + s.carry[2]);
      m.material.color.setHex(0x5bd18b);
      return;
    }
    m.visible = s.yBottom + len > 0;
    m.position.set(s.x, s.yBottom + len / 2, 0);
    m.material.color.setHex(s.status === 'missed' ? 0xb85c5c : 0xd8dce3);
  });
},
```

| 이름 | 뜻 |
|---|---|
| `shown` (draw 안) | 잡힌 지 0.5 s 안이면 손을 따라 보여 줌 |
| `s.carry` | 잡힌 순간 손과 막대 아래 끝의 상대 위치. 그 뒤 손 위치 + carry로 그린다 |
| 색 | 대기 0xd8dce3(연회색), 놓침 0xb85c5c(빨강), 잡음 0x5bd18b(초록) |

**`status()`** — 정보 패널에 한 줄.

원문: `app/js/sticks.js` (커밋 79f7e18, 390–394행)

```js
status() {
  if (this.phase === 'CALIBRATE') return 'sticks: waiting for calibration (grip)';
  const s = this.last;
  return `sticks: sequence ${this.seqCount}${s ? `, last ${s.caught}/${s.n}` : ''}`;
},
```

#### 4.12.6 `app/js/main.js` — M1-A에서 바꾼 부분

**PC 시점: 오른쪽 드래그.**

원문: `app/js/main.js` (커밋 79f7e18, 55–60행)

```js
// Desktop view: drag with the RIGHT mouse button (the left button is the grip, js/input.js).
// Starts looking 15 degrees down, at the sticks in front of the chest (js/sticks.js DESKTOP_DIST).
const look = { yaw: 0, pitch: -0.26, drag: null };
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('pointerdown', e => { if (e.button === 2) look.drag = [e.clientX, e.clientY]; });
window.addEventListener('pointerup', e => { if (e.button === 2) look.drag = null; });
```

**공통 모듈 초기화.** 과제보다 먼저 입력과 손 모듈을 준비한다.

원문: `app/js/main.js` (커밋 79f7e18, 109–112행)

```js
const ctx = { THREE, renderer, scene, camera, P, clock, hand: null, handPlane: null };
// shared modules: raw input (input.js) and the shown hand with grip events (hand.js)
if (window.CatchInput) CatchInput.init(ctx);
if (window.CatchHand) CatchHand.init(ctx);
```

**`frame(t, xrFrame)`** — 매 프레임 진입점. 과제 `update` 직전에 `ctx.hand`를 새로 만든다.

원문: `app/js/main.js` (커밋 79f7e18, 132–154행)

```js
function frame(t, xrFrame) {
  let tFrame = t;
  if (xrFrame && typeof xrFrame.predictedDisplayTime === 'number') {
    tFrame = xrFrame.predictedDisplayTime;
    clock.source = 'XRFrame.predictedDisplayTime';
  } else if (xrFrame) {
    clock.source = 'animation loop time (no predictedDisplayTime)';
  }
  clock.dtMs = clock.lastFrameMs === null ? null : tFrame - clock.lastFrameMs;
  clock.lastFrameMs = tFrame;

  if (!renderer.xr.isPresenting) {
    camera.rotation.set(-look.pitch, -look.yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
  }

  if (window.CatchHand) ctx.hand = CatchHand.update(ctx, tFrame, xrFrame);
  const m = CatchTasks[activeName];
  if (m && m.update) m.update(ctx, tFrame, xrFrame);
  else ball.rotation.y = tFrame * 0.0005;

  renderer.render(scene, camera);
}
```

| 이름 | 뜻 |
|---|---|
| `tFrame` | 이번 프레임 시각. `predictedDisplayTime`이 있으면 그것, 없으면 루프 시각 `t` |
| `clock.dtMs` | 직전 프레임과의 간격(정보 패널 표시용) |
| `m` | 지금 켜진 과제 객체 |

#### 4.12.7 `app/js/selftest.js` — 각본 손

**`runScripted({...})`** — 규칙 층(`SticksSequence`)을 90 Hz로 돌리면서, 막대가 떨어질 때마다 `reactMs` 뒤에 그 막대(또는 `offsetX` 옆)로 가서 그립 사건을 내는 각본 손. 자체 검사 19개가 이것을 쓴다(검사 목록은 §4.9).

원문: `app/js/selftest.js` (커밋 79f7e18, 13–37행)

```js
function runScripted({ reactMs, offsetX = 0, len = 0.40, gap = 0.12, seed = 1, extra = null, maxMs = 30000 }) {
  const T = root.CatchTrials;
  const seq = new root.SticksSequence({ len, gap, intervalMs: 800, gScale: 1, handY: 1.2, rng: T.mulberry32(seed) });
  let p = seq.ring.slice();
  const pending = [];
  for (let t = 0; t < maxMs && seq.state !== 'DONE'; t += FRAME) {
    const events = [];
    if (seq.state === 'ACTIVE') {
      for (const s of seq.sticks) {
        if (s.dropAt !== null && !s._planned) { s._planned = true; pending.push({ at: s.dropAt + reactMs, s }); }
      }
      for (let k = pending.length - 1; k >= 0; k--) {
        if (t >= pending[k].at) {
          const s = pending[k].s;
          p = [s.x + offsetX, 1.2, 0];
          events.push({ t, tRaw: t, p: p.slice() });
          pending.splice(k, 1);
        }
      }
    }
    if (extra) extra(seq, t, events, p);
    seq.step(t, { p, speed: 0, events });
  }
  return seq;
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `reactMs`, `offsetX` | 인자 | 낙하 뒤 쥐기까지 시간, 막대 축에서 벗어난 거리 |
| `len`, `gap`, `seed` | 인자 | 막대 길이·간격, 난수 씨앗 |
| `extra` | 인자 | 검사마다 사건을 더 끼워 넣는 함수(헛잡기 검사 등) |
| `pending` | 지역 | 쥐러 갈 예정 `{at, s}` 목록 |
| `s._planned` | 표시 | 이미 예정에 넣은 막대 |
| 반환 | `SticksSequence` | 끝난 시퀀스 |

---

## 5. M1-B — 과제 B 3색 캐치 (PC, 2026-11-30)

> **상태 메모 (2026-11-30) — 과제 B는 여기서 멈춘다.**
> - **문제점**
>   1. 너무 빠르다: 잡는 순간 부른 팔 끝이 약 3.5–4 m/s로 움직여(물체 1.3배 뒤에는 회전 몫이 더 커짐), 지연이 25 ms만 있어도 약 10 cm가 어긋난다. 판정 창 40 ms(§5.8)로 기준선은 잡을 만해졌지만, 사람에게 맞는 난이도인지는 아직 모른다.
>   2. 체공을 늘리면 오히려 빨라진다(더 높이 던져 떨어지는 속도가 커짐, §5.5).
>   3. 색 호출 음성이 아직 녹음되지 않았다. 브라우저 음성 합성으로 대신하고 있어 호출 시각이 정확하지 않다.
>   4. 반응 시간("부른 색 쪽으로 손 방향을 바꾼 시각")의 경계가 과제 A보다 흐리다(계획 §6.3).
> - **진행 순서:** 과제 B의 나머지 작업(난이도 결정, 음성 녹음, 본 실험 포함 여부)은 **Oculus Quest 인식(M3)과 과제 A의 완전 구현 뒤에** 진행한다.

### 5.1 목표와 범위
- PC 브라우저에서 사람 형상이 세 갈래 물체를 돌려 던지고, 음성이 부른 색의 팔 끝을 잡는다(계획 §5).
- 넣은 것: 던지는 사람과 팔 동작, 도착 지점에서 역산한 포물선, 쿼터니언 회전 적분, 색 호출, 판정, 던지기별 기록(색 호출 시각 `tCall` 포함, 계획 §6.6), 봇, 검사.
- 넣지 않은 것: 녹음한 음성 파일(빈 파일이라 PC에서는 브라우저 음성 합성으로 대신함, M3), 기록 저장(M4), 블록(M4), 헤드셋 입력(M3).
- 구조는 과제 A와 같다: three.js 없는 규칙 층 `TriThrow`와 화면·소리를 맡는 과제 층 `CatchTasks.tricatch`.

### 5.2 흐름
- 보정(그립한 높이 = 손 높이) → 던지기 반복.
- 던지기 하나:
  1. 사람 형상이 물체를 든 채 0.8–2.0 s 기다린다(무작위, 언제 던질지 예측하기 어렵게).
  2. 팔을 뒤로 젖히고(350 ms) 앞으로 휘두르며(200 ms), 팔이 35°를 지나는 순간 놓는다.
  3. 물체가 돌며 포물선으로 날아온다(체공 0.9 s). 놓은 뒤 0.15 s에 음성이 색을 부른다.
  4. 비행 중 첫 그립이 판정을 정한다. 아무도 안 잡으면 참가자 뒤로 지나가거나 바닥 근처에서 "놓침".
  5. 결과판을 1.5 s 보여 주고 다음 던지기.
- 좌표("던지기 좌표"): 바닥의 머리 아래가 원점, x는 참가자 오른쪽, y는 위, z는 참가자 쪽(앞이 −z). 사람 형상은 z = −throwDist, 도착 지점은 z = −0.35 m.
- PC에서는 장면 전체를 0.6 m 앞으로 밀어, 도착 지점이 화면 안에 들어오게 했다(헤드셋에서는 밀지 않음). 마우스 손은 도착 지점들이 놓인 평면(z = −0.35) 위를 움직인다.

### 5.3 함수별 구현 (코드 원문은 커밋 85edc71 기준)

#### 5.3.1 규칙 층 상수와 쿼터니언 도우미

원문: `app/js/tricatch.js` (커밋 85edc71, 15–17행)

```js
const G = 9.81;
const COLORS = ['yellow', 'gray', 'red'];
const COLOR_KO = { yellow: '노랑', gray: '회색', red: '빨강' };
```

원문: `app/js/tricatch.js` (커밋 85edc71, 19–45행)

```js
// ------------------------------------------------------------- quaternion helpers [x, y, z, w]
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qnorm = q => { const n = Math.hypot(q[0], q[1], q[2], q[3]); return q.map(v => v / n); };
// rotation by `angle` rad about the unit axis `ax`
const qaxis = (ax, angle) => { const s = Math.sin(angle / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(angle / 2)]; };
// rotate vector v by unit quaternion q: v' = q v q*
function qrot(q, v) {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}
// quaternion that turns unit vector a onto unit vector b
function qfromTo(a, b) {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (d > 1 - 1e-9) return [0, 0, 0, 1];
  if (d < -1 + 1e-9) return [1, 0, 0, 0];                       // half turn about x
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return qnorm([c[0], c[1], c[2], 1 + d]);
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
```

| 이름 | 뜻 |
|---|---|
| `COLORS`, `COLOR_KO` | 팔 순서(0 노랑, 1 회색, 2 빨강)와 호출에 쓰는 한국어 |
| `qmul(a, b)` | 쿼터니언 곱 a ⊗ b (회전을 잇기: b를 먼저, a를 나중에) |
| `qnorm(q)` | 단위 길이로 맞추기(적분할 때 쌓이는 오차를 없앰) |
| `qaxis(ax, angle)` | 단위 축 `ax`를 중심으로 `angle` rad 도는 회전 = [ax·sin(θ/2), cos(θ/2)] |
| `qrot(q, v)` | 벡터 v를 q로 돌린 것(q v q*를 곱셈을 줄여 계산) |
| `qfromTo(a, b)` | 단위 벡터 a를 b로 돌리는 최소 회전. 같으면 항등, 반대면 x축으로 반 바퀴 |
| `cross`, `add`, `dist` | 외적, 합, 두 점의 거리 |

원문: `app/js/tricatch.js` (커밋 85edc71, 48–61행)

```js
const RULES = {
  shoulder: [0.22, 1.45],     // m, throwing shoulder (x, y) of the thrower
  armLen: 0.65,               // m, shoulder to hand
  holdMs: [800, 2000],        // thrower holds the object this long (random) before the wind-up
  windMs: 350,                // arm goes back: 20 -> -30 deg
  swingMs: 200,               // arm swings forward: -30 -> 60 deg
  followMs: 400,              // arm comes back: 60 -> 20 deg
  angHold: 20, angBack: -30, angFwd: 60, angRelease: 35,   // deg, shoulder flexion (0 = hanging down)
  targetZ: -0.35,             // m, landing point in front of the head (plan §5.3)
  jitterX: 0.15, jitterY: 0.10,
  tipR: 0.10,                 // m, center to arm tip
  spinJitter: [0.8, 1.2],
  endZ: 0.3, endY: 0.2,       // flight ends behind the head or near the floor
};
```

| 이름 | 뜻 |
|---|---|
| `shoulder`, `armLen` | 던지는 어깨의 (x, y) = (0.22, 1.45) m, 어깨→손 0.65 m |
| `holdMs`, `windMs`, `swingMs`, `followMs` | 기다림 U(800, 2000), 젖히기 350, 휘두르기 200, 되돌리기 400 ms |
| `angHold`…`angRelease` | 어깨 굽힘 각도(0°는 팔을 내린 상태). 기다림 20°, 젖힘 −30°, 끝 60°, 놓는 각 35° |
| `targetZ`, `jitterX`, `jitterY` | 도착 지점 z = −0.35 m, x ±0.15, y ±0.10 m 흔들기(계획 §5.3) |
| `tipR` | 중심에서 팔 끝까지 0.10 m |
| `spinJitter` | 회전 속도 배율 U(0.8, 1.2) |
| `endZ`, `endY` | 비행이 끝나는 곳: 머리 뒤 0.3 m, 높이 0.2 m |

#### 5.3.2 `TriThrow` (던지기 하나의 규칙)

**`constructor(cfg)`** — 던지기 일정, 도착·놓는 지점, 초기 속도, 회전축·속도·처음 자세를 모두 정한다.

원문: `app/js/tricatch.js` (커밋 85edc71, 65–94행)

```js
constructor(cfg) {
  const c = this.cfg = Object.assign({}, RULES, cfg), T = root.CatchTrials;
  this.color = c.color;
  this.tHoldEnd = c.t0 + T.uniform(c.rng, c.holdMs[0], c.holdMs[1]);
  this.tWindEnd = this.tHoldEnd + c.windMs;
  this.tRelease = this.tWindEnd + c.swingMs * (c.angRelease - c.angBack) / (c.angFwd - c.angBack);
  this.tSwingEnd = this.tWindEnd + c.swingMs;
  this.tCall = this.tRelease + c.callDelay * 1000;
  this.T = c.flightT * 1000;
  this.g = [0, -G * c.gScale, 0];
  // landing point and release point
  this.pT = [T.uniform(c.rng, -c.jitterX, c.jitterX), c.handY + T.uniform(c.rng, -c.jitterY, c.jitterY), c.targetZ];
  this.pR = this.handPos(c.angRelease);
  // initial velocity from the landing point: v0 = (pT - pR - g T^2 / 2) / T   (plan §5.3)
  const Ts = this.T / 1000;
  this.v0 = [0, 1, 2].map(k => (this.pT[k] - this.pR[k] - 0.5 * this.g[k] * Ts * Ts) / Ts);
  // spin: axis = horizontal flight direction, rate = 2 pi spinRps * U(0.8, 1.2)   (plan §5.4)
  const h = Math.hypot(this.v0[0], this.v0[2]) || 1;
  this.axis = [this.v0[0] / h, 0, this.v0[2] / h];
  this.omega = 2 * Math.PI * c.spinRps * T.uniform(c.rng, c.spinJitter[0], c.spinJitter[1]);   // rad/s
  // the object's arms lie in its local xy plane; local +z is turned onto the spin axis, then a random phase
  this.q0 = qmul(qfromTo([0, 0, 1], this.axis), qaxis([0, 0, 1], T.uniform(c.rng, 0, 2 * Math.PI)));
  this.q = this.q0.slice();
  this.p = this.pR.slice();
  this.state = 'HOLD';          // HOLD -> WIND -> FLIGHT -> DONE
  this.lastT = null;
  this.outcome = null;          // 'success' | 'color_error' | 'near_miss' | 'no_grab'
  this.grab = null;             // {tGrabDelayed, tGrabRaw, dCalled, dNearest, nearest, vTip}
  this.minDistRaw = Infinity;
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `cfg` | 인자 | `{t0, handY, throwDist, flightT (s), spinRps, callDelay (s), tipTol (m), gScale, rng, color}` + `RULES` |
| `tHoldEnd`, `tWindEnd`, `tRelease`, `tSwingEnd` | 상태(ms) | 기다림 끝, 젖히기 끝, 놓는 시각(휘두르기 중 35°를 지나는 시각 = 젖히기 끝 + 200 × 65/90 ms), 휘두르기 끝 |
| `tCall` | 상태(ms) | 색 호출 시각 = 놓는 시각 + `callDelay`. **반응 시간의 시작점**(계획 §6.1) |
| `T`, `g` | 상태 | 체공 시간(ms), 중력 벡터 (0, −9.81·gScale, 0) |
| `pT`, `pR` | 상태 | 도착 지점(흔들기 포함), 놓는 지점(35°일 때 손 위치) |
| `v0` | 상태 | 초기 속도 = (pT − pR − ½gT²)/T. T초 뒤 정확히 pT에 닿는다(계획 §5.3) |
| `axis`, `omega` | 상태 | 회전축 = 날아가는 방향의 수평 성분, 각속도(rad/s) = 2π·spinRps·U(0.8, 1.2) |
| `q0`, `q` | 상태 | 놓을 때의 자세: 물체의 국소 z축을 회전축에 맞춘 뒤 무작위 위상만큼 돌림. `q`는 비행 중 적분하는 지금 자세 |
| `p` | 상태 | 물체 중심의 지금 위치 |
| `state` | 상태 | `'HOLD'` → `'WIND'` → `'FLIGHT'` → `'DONE'` |
| `outcome`, `grab`, `minDistRaw` | 상태 | 판정 결과, 잡기 순간 기록, 비행 중 진짜 손과 부른 팔 끝의 최소 거리 |

**`armAngle(t)`, `handPos(angDeg)`** — 시각에 따른 어깨 각도(구간마다 선형 보간)와, 그 각도의 손 위치. 팔은 y–z 평면에서 참가자 쪽(+z)으로 휘두른다: 손 = 어깨 + armLen·(0, −cos θ, sin θ).

원문: `app/js/tricatch.js` (커밋 85edc71, 97–103행)

```js
armAngle(t) {
  const c = this.cfg, lerp = (a, b, u) => a + (b - a) * Math.min(1, Math.max(0, u));
  if (t < this.tHoldEnd) return c.angHold;
  if (t < this.tWindEnd) return lerp(c.angHold, c.angBack, (t - this.tHoldEnd) / c.windMs);
  if (t < this.tSwingEnd) return lerp(c.angBack, c.angFwd, (t - this.tWindEnd) / c.swingMs);
  return lerp(c.angFwd, c.angHold, (t - this.tSwingEnd) / c.followMs);
}
```

원문: `app/js/tricatch.js` (커밋 85edc71, 106–109행)

```js
handPos(angDeg) {
  const c = this.cfg, a = angDeg * Math.PI / 180;
  return [c.shoulder[0], c.shoulder[1] - c.armLen * Math.cos(a), -c.throwDist + c.armLen * Math.sin(a)];
}
```

**`posAt`, `velAt`, `quatAt`** — 놓은 뒤의 닫힌 형태(정확한 식): 위치 pR + v0 s + ½ g s², 속도 v0 + g s, 자세 exp(ω s) ⊗ q0. 그리기(놓친 뒤 계속 날아가는 물체), 봇, 검사가 쓴다. 판정에 쓰는 자세는 `step`이 적분한 `q`다.

원문: `app/js/tricatch.js` (커밋 85edc71, 112–115행)

```js
posAt(t) {
  const s = Math.max(0, t - this.tRelease) / 1000;
  return [0, 1, 2].map(k => this.pR[k] + this.v0[k] * s + 0.5 * this.g[k] * s * s);
}
```

원문: `app/js/tricatch.js` (커밋 85edc71, 116–119행)

```js
velAt(t) {
  const s = Math.max(0, t - this.tRelease) / 1000;
  return [0, 1, 2].map(k => this.v0[k] + this.g[k] * s);
}
```

원문: `app/js/tricatch.js` (커밋 85edc71, 120행)

```js
quatAt(t) { return qnorm(qmul(qaxis(this.axis, this.omega * Math.max(0, t - this.tRelease) / 1000), this.q0)); }
```

**`tipOf`, `tips`, `tipVel`** — 팔 끝 k의 위치 = 중심 + q로 돌린 (r cos a, r sin a, 0), a = 90° + 120°·k. 팔 끝 속도 = 중심 속도 + ω × (팔 끝 − 중심).

원문: `app/js/tricatch.js` (커밋 85edc71, 123–126행)

```js
tipOf(k, p = this.p, q = this.q) {
  const a = Math.PI / 2 + k * 2 * Math.PI / 3, r = this.cfg.tipR;
  return add(p, qrot(q, [r * Math.cos(a), r * Math.sin(a), 0]));
}
```

원문: `app/js/tricatch.js` (커밋 85edc71, 127행)

```js
tips() { return [0, 1, 2].map(k => this.tipOf(k)); }
```

원문: `app/js/tricatch.js` (커밋 85edc71, 129–132행)

```js
tipVel(k, t) {
  const w = this.axis.map(v => v * this.omega);
  return add(this.velAt(t), cross(w, this.tipOf(k, [0, 0, 0], this.q)));   // tipOf already applies q
}
```

| 이름 | 뜻 |
|---|---|
| `k` | 팔 번호(0 노랑, 1 회색, 2 빨강) |
| `w` | 각속도 벡터 = 축 × omega (rad/s) |
| 반환(`tipVel`) | 팔 끝 속도(m/s). 판정 순간 값이 기록 `vTip`으로 남는다(위치 오차 예측 "속도 × Δ"의 속도) |

> 검사가 잡은 버그: 처음에는 `tipVel`에서 `tipOf(k, [0,0,0], q)`(이미 q로 돌린 팔 벡터)를 한 번 더 q로 돌렸다. 자체 검사 5.7(유한 차분과 비교)이 0.62 m/s 차이로 실패해 찾았다.

**`step(t, hand)`** — 매 프레임. 놓기 전에는 물체가 사람 형상의 손을 따라가고, 놓은 뒤에는 자세를 적분하고 위치를 갱신하고, 진짜 손과의 최소 거리를 쌓고, 첫 그립을 판정하고, 끝을 확인한다.

원문: `app/js/tricatch.js` (커밋 85edc71, 135–158행)

```js
step(t, hand) {
  if (this.state === 'DONE') return;
  if (t < this.tHoldEnd) { this.state = 'HOLD'; this.p = this.handPos(this.armAngle(t)); return; }
  if (t < this.tRelease) { this.state = 'WIND'; this.p = this.handPos(this.armAngle(t)); return; }
  if (this.state !== 'FLIGHT') { this.state = 'FLIGHT'; this.lastT = this.tRelease; this.q = this.q0.slice(); }
  // integrate the orientation with the angular velocity, as with a gyroscope:
  //   q <- exp(omega_world * dt / 2) (x) q      (exact for a constant omega)
  const dt = (t - this.lastT) / 1000;
  if (dt > 0) this.q = qnorm(qmul(qaxis(this.axis, this.omega * dt), this.q));
  this.lastT = t;
  this.p = this.posAt(t);
  const called = this.tipOf(this.color);
  if (hand.raw) this.minDistRaw = Math.min(this.minDistRaw, dist(hand.raw, called));
  for (const ev of hand.events) {                  // the first grab during the flight decides (plan §5.6)
    if (this.outcome) break;
    const d = this.tips().map(tp => dist(ev.p, tp));
    const nearest = d.indexOf(Math.min(...d));
    this.outcome = d[nearest] > this.cfg.tipTol ? 'near_miss' : nearest === this.color ? 'success' : 'color_error';
    this.grab = { tGrabDelayed: ev.t, tGrabRaw: ev.tRaw, dCalled: d[this.color], dNearest: d[nearest], nearest,
      vTip: this.tipVel(this.color, t), carry: [this.p[0] - ev.p[0], this.p[1] - ev.p[1], this.p[2] - ev.p[2]] };
  }
  if (this.outcome) { this.state = 'DONE'; return; }
  if (this.p[2] > this.cfg.endZ || this.p[1] < this.cfg.endY) { this.outcome = 'no_grab'; this.state = 'DONE'; }
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `hand.p`, `hand.raw` | 인자 | 던지기 좌표로 바꾼 보이는 손, 진짜 손(없으면 `null`) |
| `hand.events` | 인자 | 그립 사건 `{t, p, tRaw}` (놓기 전 사건은 과제 층이 빼고 넘긴다) |
| `dt` | 지역(s) | 직전 프레임과의 간격. 자세 적분 q ← exp(ω·dt/2) ⊗ q. **IMU 강의의 자이로 적분과 같은 식**이며, ω가 일정하면 정확하다 |
| `called` | 지역 | 부른 색 팔 끝의 지금 위치 |
| `d`, `nearest` | 지역 | 그립 순간 손과 세 팔 끝의 거리, 가장 가까운 팔 |
| `outcome` | 상태 | 가장 가까운 팔이 `tipTol` 밖이면 `near_miss`, 안이고 부른 색이면 `success`, 다른 색이면 `color_error`. 아무도 안 잡고 지나가면 `no_grab` |
| `grab.carry` | 상태 | 잡힌 순간 손과 물체 중심의 상대 위치(잡힌 물체를 손에 붙여 그릴 때) |

**`result()`** — 던지기별 기록(계획 §5.7).

원문: `app/js/tricatch.js` (커밋 85edc71, 161–171행)

```js
result() {
  const g = this.grab;
  return {
    color: COLORS[this.color], tRelease: this.tRelease, tCall: this.tCall, flightT: this.cfg.flightT,
    spin: this.omega, target: this.pT.slice(), outcome: this.outcome,
    tGrabDelayed: g ? g.tGrabDelayed : null, tGrabRaw: g ? g.tGrabRaw : null,
    grabFromCall: g ? g.tGrabDelayed - this.tCall : null,
    dCalled: g ? g.dCalled : null, dNearest: g ? g.dNearest : null, nearestColor: g ? COLORS[g.nearest] : null,
    vTip: g ? g.vTip : null, minDistRaw: isFinite(this.minDistRaw) ? this.minDistRaw : null,
  };
}
```

| 필드 | 뜻 |
|---|---|
| `tCall` | 색 호출 시각(반응 시간의 시작) |
| `tGrabDelayed`, `tGrabRaw` | 지연 후·전 잡은 시각 |
| `grabFromCall` | 호출부터 (지연된) 잡기까지 = 과제 B의 잡기 시간 |
| `dCalled`, `dNearest`, `nearestColor` | 잡는 순간 부른 팔 끝까지 거리, 가장 가까운 팔 끝까지 거리와 그 색 |
| `vTip` | 그 순간 부른 팔 끝의 속도 벡터(m/s) |
| `minDistRaw` | 비행 중 진짜 손이 부른 팔 끝에 가장 가까이 간 거리 |

**`colorBag(rng)`** — 세 번마다 세 색을 한 번씩 무작위 순서로. 12번이면 4번씩이 된다(계획 §5.5).

원문: `app/js/tricatch.js` (커밋 85edc71, 175–178행)

```js
function colorBag(rng) {
  let bag = [];
  return () => { if (!bag.length) bag = root.CatchTrials.shuffle(rng, [0, 1, 2]); return bag.pop(); };
}
```

#### 5.3.3 과제 층 (`CatchTasks.tricatch`)

**화면 쪽 상수.**

원문: `app/js/tricatch.js` (커밋 85edc71, 186–190행)

```js
if (typeof window === 'undefined') return;   // node (self-test): rules only
const DESKTOP_SHIFT = 0.60;   // m, on the PC the scene is pushed this far ahead so the catch zone fits the screen
const FEEDBACK_MS = 1500;
const URLP = new URLSearchParams(location.search);
const BOT_MS = +(URLP.get('bot') || 0);   // B bot: presses at the called tip just before arrival (see botSample)
```

| 이름 | 뜻 |
|---|---|
| `DESKTOP_SHIFT` | PC에서 장면을 0.6 m 앞으로 밀기(도착 지점이 카메라 0.95 m 앞, 화면 중심 아래 약 17°) |
| `FEEDBACK_MS` | 결과판 1.5 s |
| `BOT_MS` | `?bot=` 값(과제 B 봇은 값과 상관없이 아래 규칙으로 잡는다) |

**`audio` (색 호출)** — `unlock()`은 첫 클릭이나 VR 진입 때 Web Audio를 만들고 `audio/<색>.ogg`를 읽는다. `schedule(color, tCall)`은 파일이 있으면 Web Audio로 `tCall`에 맞춰 예약 재생하고, 없으면(지금은 빈 파일) 브라우저 음성 합성으로 대신 말한다(시각이 정확하지 않음). 어느 방법을 썼는지(`webaudio` / `speech` / `none`)를 던지기 기록에 남긴다.

원문: `app/js/tricatch.js` (커밋 85edc71, 195–226행)

```js
const audio = {
  ctx: null, buffers: {}, ready: false,
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    for (const c of COLORS) {
      fetch(`audio/${c}.ogg`).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b))
        .then(buf => { this.buffers[c] = buf; }).catch(() => { this.buffers[c] = null; });
    }
  },
  // play the word for `color` at frame-clock time tCall (same clock as performance.now())
  schedule(color, tCall) {
    const wait = Math.max(0, tCall - performance.now());
    const buf = this.buffers[color];
    if (this.ctx && buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf; src.connect(this.ctx.destination);
      src.start(this.ctx.currentTime + wait / 1000);
      return 'webaudio';
    }
    if (window.speechSynthesis) {
      setTimeout(() => {
        const u = new SpeechSynthesisUtterance(COLOR_KO[color]); u.lang = 'ko-KR'; u.rate = 1.3;
        window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
      }, wait);
      return 'speech';
    }
    return 'none';
  },
};
```

| 이름 | 뜻 |
|---|---|
| `wait` | 지금(`performance.now()`)부터 호출까지 남은 ms. 프레임 시각과 같은 시계다 |
| `src.start(ctx.currentTime + wait/1000)` | Web Audio 시계로 바꿔 예약. 출력 지연(`outputLatency`)은 M3에서 재서 기록한다 |
| `SpeechSynthesisUtterance` | 대체 경로. `ko-KR`, 속도 1.3 |

**`init(ctx)`** — 조명·바닥, 던지기 좌표계, 사람 형상(몸통·머리·다리·내린 팔·던지는 팔), 물체(검은 중심, 팔 3개, 색 끝 3개), 결과판을 만든다. 던지는 팔은 어깨를 중심으로 도는 그룹이다.

원문: `app/js/tricatch.js` (커밋 85edc71, 233–280행)

```js
init(ctx) {
  const { THREE, scene } = ctx;
  this.THREE = THREE; this.ctx = ctx;
  this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root);
  this.root.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.9));
  const dl = new THREE.DirectionalLight(0xffffff, 0.7); dl.position.set(0.5, 3, 1.5); this.root.add(dl);
  this.root.add(new THREE.GridHelper(20, 40, 0x5a6b8c, 0x2c3550));
  this.frame = new THREE.Group(); this.root.add(this.frame);

  // thrower: basic shapes, no face (plan §5.1)
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a8f98, roughness: 0.8 });
  const cyl = (r, h) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), mat);
  const th = this.thrower = new THREE.Group();
  const body = cyl(0.18, 0.7); body.position.y = 1.2; th.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), mat); head.position.y = 1.68; th.add(head);
  for (const sx of [-0.1, 0.1]) { const leg = cyl(0.07, 0.85); leg.position.set(sx, 0.425, 0); th.add(leg); }
  const still = cyl(0.045, RULES.armLen); still.position.set(-RULES.shoulder[0], RULES.shoulder[1] - RULES.armLen / 2, 0); th.add(still);
  this.arm = new THREE.Group(); this.arm.position.set(RULES.shoulder[0], RULES.shoulder[1], 0);   // pivot at the shoulder
  const upper = cyl(0.045, RULES.armLen); upper.position.y = -RULES.armLen / 2; this.arm.add(upper);
  const fist = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), mat); fist.position.y = -RULES.armLen; this.arm.add(fist);
  th.add(this.arm);
  this.frame.add(th);

  // object: black center, three arms, colored tips (plan §5.2)
  this.obj = new THREE.Group();
  this.obj.add(new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), new THREE.MeshStandardMaterial({ color: 0x111111 })));
  const tipColor = [0xffd400, 0x9aa0a6, 0xe53935];
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + k * 2 * Math.PI / 3, dir = [Math.cos(a), Math.sin(a)];
    const armM = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0x222222 }));
    armM.position.set(dir[0] * 0.06, dir[1] * 0.06, 0); armM.rotation.z = a - Math.PI / 2; this.obj.add(armM);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), new THREE.MeshStandardMaterial({ color: tipColor[k], roughness: 0.4 }));
    tip.position.set(dir[0] * RULES.tipR, dir[1] * RULES.tipR, 0); this.obj.add(tip); this.tipMeshes.push(tip);
  }
  this.frame.add(this.obj);

  // result board, to the side of the thrower at eye height
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192;
  this.boardCtx = cv.getContext('2d'); this.boardTex = new THREE.CanvasTexture(cv);
  this.board = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.13), new THREE.MeshBasicMaterial({ map: this.boardTex, transparent: true }));
  this.frame.add(this.board);

  this.rng = root.CatchTrials.mulberry32((Date.now() ^ 0x5bd1e995) & 0xffffffff);
  this.nextColor = colorBag(this.rng);
  window.addEventListener('pointerdown', () => audio.unlock());      // Web Audio needs a user gesture
  ctx.renderer.xr.addEventListener('sessionstart', () => audio.unlock());
  if (BOT_MS > 0) this.botFn = t => this.botSample(t);
},
```

**`setActive(on)`** — 과제가 켜지면 보정부터. 봇은 켜진 과제에만 연결한다(아래 5.3.4).

원문: `app/js/tricatch.js` (커밋 85edc71, 283–290행)

```js
setActive(on) {
  this.root.visible = on;
  if (on) { this.phase = 'CALIBRATE'; this.throw = null; this.placed = false; }
  if (this.botFn) {
    if (on) this.ctx.handOverride = this.botFn;
    else if (this.ctx.handOverride === this.botFn) this.ctx.handOverride = null;
  }
},
```

**`place(ctx)`, `toLocal(p)`** — 머리 위치·시선으로 던지기 좌표를 놓고(PC는 0.6 m 앞으로), 사람 형상 거리와 결과판 위치를 정하고, 마우스 손 평면을 도착 지점 평면(z = −0.35)으로 둔다.

원문: `app/js/tricatch.js` (커밋 85edc71, 293–310행)

```js
place(ctx) {
  const THREE = this.THREE;
  const cam = ctx.renderer.xr.isPresenting ? ctx.renderer.xr.getCamera(ctx.camera) : ctx.camera;
  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  cam.getWorldPosition(pos); cam.getWorldDirection(dir);
  dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize();
  const d = ctx.renderer.xr.isPresenting ? 0 : DESKTOP_SHIFT;
  this.frame.position.set(pos.x + dir.x * d, 0, pos.z + dir.z * d);
  this.frame.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
  this.frame.updateMatrixWorld();
  this.eyeY = pos.y;
  const P = ctx.P;
  this.thrower.position.z = -P.throwDist;
  this.board.position.set(-0.85, this.eyeY - 0.05, -Math.min(1.6, P.throwDist));
  // the mouse hand moves in the plane of the landing points
  const point = new THREE.Vector3(0, 0, RULES.targetZ).applyMatrix4(this.frame.matrixWorld);
  ctx.handPlane = { point, normal: new THREE.Vector3(0, 0, 1).applyQuaternion(this.frame.quaternion) };
},
```

원문: `app/js/tricatch.js` (커밋 85edc71, 312행)

```js
toLocal(p) { const v = new this.THREE.Vector3(p[0], p[1], p[2]); this.frame.worldToLocal(v); return [v.x, v.y, v.z]; },
```

**`newThrow(ctx, t)`** — 지금 P 값과 다음 색으로 새 `TriThrow`를 만든다. 값은 던지기 시작 때만 읽는다.

원문: `app/js/tricatch.js` (커밋 85edc71, 314–321행)

```js
newThrow(ctx, t) {
  const P = ctx.P;
  this.thrower.position.z = -P.throwDist;
  this.throw = new TriThrow({ t0: t, handY: this.handY, throwDist: P.throwDist, flightT: P.flightT, spinRps: P.spinRps,
    callDelay: P.callDelay, tipTol: P.tipTol, gScale: P.gScale, rng: this.rng, color: this.nextColor() });
  this.callScheduled = false; this.callMethod = null;
  this.count++;
},
```

**`update(ctx, t)`** — 보정 → (결과판이 끝나면) 새 던지기 → 좌표 변환 → `step` → 놓는 순간 색 호출 예약 → 끝나면 `finish` → 그리기.

원문: `app/js/tricatch.js` (커밋 85edc71, 323–367행)

```js
update(ctx, t) {
  if (!this.placed) { this.place(ctx); this.placed = true; }
  const hand = ctx.hand || { shown: { valid: false }, raw: { valid: false }, events: [] };
  if (this.phase === 'CALIBRATE') {
    this.text(['손을 가슴 앞 편한 높이에 두고 그립', '(PC: 그 높이에서 클릭)']);
    this.drawArm(RULES.angHold); this.obj.visible = false;
    if (hand.events.length && hand.shown.valid) {
      this.handY = Math.min(1.6, Math.max(0.8, hand.events[0].p[1]));
      this.place(ctx); this.phase = 'RUN'; this.newThrow(ctx, t);
    }
    return;
  }
  const th = this.throw;
  if (th.state === 'DONE' && t >= this.feedbackUntil) this.newThrow(ctx, t);
  const cur = this.throw;
  if (cur.state !== 'DONE') {
    const shownL = hand.shown.valid ? this.toLocal(hand.shown.p) : null;
    const rawL = hand.raw && hand.raw.valid ? this.toLocal(hand.raw.p) : null;
    const evs = hand.events.map(e => ({ t: e.t, tRaw: e.tRaw, p: this.toLocal(e.p) }));
    cur.step(t, { p: shownL, raw: rawL, events: cur.state === 'FLIGHT' || t >= cur.tRelease ? evs : [] });
    if (!this.callScheduled && t >= cur.tRelease) {             // schedule the call at the release
      this.callMethod = audio.schedule(COLORS[cur.color], cur.tCall); this.callScheduled = true;
    }
    if (cur.state === 'DONE') this.finish(cur, t);
    else this.text([]);
  }
  // draw
  this.drawArm(cur.armAngle(t));
  // after the throw is decided: a caught object follows the shown hand; a missed one flies on
  // (closed form) until it passes the participant, so it never freezes in the air
  let p = cur.p, q = cur.q, vis = true;
  if (cur.state === 'DONE') {
    if (cur.outcome === 'success' && hand.shown.valid) {
      const h = this.toLocal(hand.shown.p), c = cur.grab.carry;
      p = [h[0] + c[0], h[1] + c[1], h[2] + c[2]];
    } else if (cur.outcome !== 'success') {
      p = cur.posAt(t); q = cur.quatAt(t);
      vis = p[2] < RULES.endZ + 0.5 && p[1] > 0;
    }
    vis = vis && t < this.feedbackUntil;
  }
  this.obj.visible = vis;
  this.obj.position.set(p[0], p[1], p[2]);
  this.obj.quaternion.set(q[0], q[1], q[2], q[3]);
},
```

| 이름 | 뜻 |
|---|---|
| `shownL`, `rawL`, `evs` | 던지기 좌표로 바꾼 보이는 손, 진짜 손, 그립 사건 |
| 사건 거르기 | 놓기 전 그립은 판정에 넘기지 않는다 |
| `callScheduled`, `callMethod` | 색 호출을 이 던지기에서 예약했는가, 어떤 방법이었나 |
| 그리기 규칙 | 잡히면 물체가 보이는 손을 따라가고, 놓치면 닫힌 형태로 계속 날아가 참가자 뒤로 지나간다(공중에 멈추지 않게) |

**`drawArm`, `finish`, `text`** — 팔 각도 그리기(어깨 그룹을 x축으로 −θ 회전), 던지기가 끝났을 때 기록·결과판·콘솔 출력, 결과판 글.

원문: `app/js/tricatch.js` (커밋 85edc71, 369행)

```js
drawArm(angDeg) { this.arm.rotation.x = -angDeg * Math.PI / 180; },
```

원문: `app/js/tricatch.js` (커밋 85edc71, 371–383행)

```js
finish(th, t) {
  const r = th.result();
  r.callMethod = this.callMethod;
  this.last = r; this.tally[r.outcome]++;
  this.feedbackUntil = t + FEEDBACK_MS;
  const ko = COLOR_KO[r.color], cm = v => (v === null ? '-' : `${(v * 100).toFixed(0)} cm`);
  const head = { success: `성공 · ${ko}`, color_error: `색 오류 · ${COLOR_KO[r.nearestColor]}을(를) 잡음`,
    near_miss: `빗나감 · ${ko} 끝에서 ${cm(r.dCalled)}`, no_grab: `놓침 · ${ko}` }[r.outcome];
  const time = r.grabFromCall === null ? '' : ` · 호출부터 ${Math.round(r.grabFromCall)} ms`;
  const tl = this.tally;
  this.text([head + time, `성공 ${tl.success} · 색 오류 ${tl.color_error} · 빗나감 ${tl.near_miss} · 놓침 ${tl.no_grab}`]);
  console.log(`[tricatch] throw ${this.count}`, r);
},
```

원문: `app/js/tricatch.js` (커밋 85edc71, 385–397행)

```js
text(lines) {
  const key = lines.join('\n');
  if (key === this.lastText) return;
  this.lastText = key;
  const g = this.boardCtx, w = g.canvas.width, h = g.canvas.height;
  g.clearRect(0, 0, w, h);
  if (lines.length) {
    g.fillStyle = 'rgba(20,26,42,0.85)'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8eaee'; g.font = '600 50px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((s, k) => g.fillText(s, w / 2, h / 2 + (k - (lines.length - 1) / 2) * 64));
  }
  this.boardTex.needsUpdate = true;
},
```

**`botSample(t)`** — 과제 B 봇: 도착 예정 20 ms 전에 부른 팔 끝의 그 순간 위치로 옮겨 30 ms 쥔다. 지연을 보고 고치지 않으므로, 지연이 있으면 그 사이 물체가 날아가 "팔 끝 속도 × Δ"만큼 빗나간다. 그 예측을 검사하는 장치다.

원문: `app/js/tricatch.js` (커밋 85edc71, 402–415행)

```js
botSample(t) {
  if (!this.root.visible) return { t, valid: false, p: null, grip: 0, source: 'bot' };
  let p = [0, this.handY, RULES.targetZ], grip = 0;
  if (this.phase === 'CALIBRATE') grip = (Math.floor(t / 400) % 2 === 0 && t % 400 < 40) ? 1 : 0;
  else if (this.throw && this.throw.state !== 'DONE') {
    const th = this.throw, tPress = th.tRelease + th.T - 20;
    if (t >= tPress) {
      if (!this.botAt || this.botAt.th !== th) this.botAt = { th, p: th.tipOf(th.color, th.posAt(t), th.quatAt(t)), t };
      p = this.botAt.p; grip = t < this.botAt.t + 30 ? 1 : 0;
    }
  } else if (this.botAt && this.throw && this.botAt.th === this.throw) p = this.botAt.p;
  const v = new this.THREE.Vector3(p[0], p[1], p[2]); this.frame.localToWorld(v);
  return { t, valid: true, p: [v.x, v.y, v.z], grip, source: 'bot' };
},
```

**`status()`**

원문: `app/js/tricatch.js` (커밋 85edc71, 417–422행)

```js
status() {
  if (this.phase === 'CALIBRATE') return 'tricatch: waiting for calibration (grip)';
  const tl = this.tally;
  return `tricatch: throw ${this.count}, success ${tl.success}/${this.count - (this.throw && this.throw.state !== 'DONE' ? 1 : 0)}` +
    (this.last ? `, call by ${this.last.callMethod}` : '');
},
```

#### 5.3.4 `sticks.js`에서 바꾼 것 — 봇은 켜진 과제에만

두 과제가 모두 `init`에서 `ctx.handOverride`(봇)를 차지하면 나중에 초기화된 과제가 이긴다. 그래서 `init`에서는 봇 함수만 만들어 두고(`botFn`), `setActive`에서 켜질 때 연결하고 꺼질 때 (자기 것이면) 뗀다. 과제 B도 같은 방식이다.

원문: `app/js/sticks.js` (커밋 85edc71, 218–223행)

```js
this.rng = root.CatchTrials.mulberry32(Date.now() & 0xffffffff);
this.ctx = ctx;
if (BOT_MS > 0) {
  this.bot = { pressUntil: -1, done: new Set(), frames: 0, moves: [], truth: [] };
  this.botFn = t => this.botSample(t);    // attached to ctx.handOverride only while active (setActive)
}
```

원문: `app/js/sticks.js` (커밋 85edc71, 266행)

```js
// The scripted hand belongs to the active task only (M1-B: two tasks share ctx.handOverride).
```

원문: `app/js/sticks.js` (커밋 85edc71, 267–274행)

```js
setActive(on) {
  this.root.visible = on;
  if (on) { this.phase = 'CALIBRATE'; this.seq = null; this.placed = false; }
  if (this.botFn) {
    if (on) this.ctx.handOverride = this.botFn;
    else if (this.ctx.handOverride === this.botFn) this.ctx.handOverride = null;
  }
},
```

#### 5.3.5 검사 코드

**자체 검사 6개 추가(모두 30개).** 각 검사가 무엇을 만들어 무엇과 비교하는지는 원문의 주석에 있다.

원문: `app/js/selftest.js` (커밋 85edc71, 165–238행)

```js
// ---------------------------------------------------------------- M1-B: task B rules (plan §5)
{
  const TT = root.TriThrow, T = root.CatchTrials, Q = root.TriQuat;
  const mk = (seed, color = 0, extra = {}) => new TT(Object.assign({ t0: 0, handY: 1.2, throwDist: 2.5, flightT: 0.9,
    spinRps: 2, callDelay: 0.15, tipTol: 0.06, gScale: 0.7, rng: T.mulberry32(seed), color }, extra));
  const angBetween = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * 180 / Math.PI;

  // 1. the parabola computed back from the landing point reaches it after the flight time (several throws)
  let worstEnd = 0;
  for (let s = 1; s <= 20; s++) {
    const th = mk(s), e = th.posAt(th.tRelease + th.T);
    worstEnd = Math.max(worstEnd, Math.hypot(e[0] - th.pT[0], e[1] - th.pT[1], e[2] - th.pT[2]));
  }
  check('5.3', `trajectory from the landing point: p(T) = target within 0.1 mm over 20 throws (worst ${(worstEnd * 1000).toFixed(4)} mm)`, worstEnd < 1e-4);

  // 2. spin by quaternion integration with uneven frames (11.1 / 13.9 ms) matches the closed form after 1 s
  {
    const th = mk(7), steps = [1000 / 90, 1000 / 72];
    let t = th.tRelease, k = 0;
    th.step(t, { p: null, raw: null, events: [] });
    while (t < th.tRelease + 1000) { t = Math.min(th.tRelease + 1000, t + steps[k++ % 2]); th.step(t, { p: null, raw: null, events: [] }); }
    const err = angBetween(th.q, th.quatAt(th.tRelease + 1000));
    const turned = angBetween(th.q, th.q0), expect = (th.omega * 180 / Math.PI) % 360;
    const e2 = Math.min(Math.abs(turned - expect), Math.abs(turned - (360 - expect)));
    check('5.4', `quaternion integration over 1 s matches the closed form within 0.1 deg (err ${err.toFixed(4)} deg, turned ${turned.toFixed(2)} deg)`, err < 0.1 && e2 < 0.1);
  }

  // 3. schedule: hold in [0.8, 2.0] s, release at 35 deg from the thrower's hand, call = release + callDelay
  {
    let ok = true;
    for (let s = 1; s <= 30; s++) {
      const th = mk(s), hold = th.tHoldEnd - 0;
      const pr = th.handPos(th.armAngle(th.tRelease));
      ok = ok && hold >= 800 && hold <= 2000 && Math.abs(th.armAngle(th.tRelease) - 35) < 1e-9 &&
        Math.hypot(pr[0] - th.pR[0], pr[1] - th.pR[1], pr[2] - th.pR[2]) < 1e-9 && Math.abs(th.tCall - th.tRelease - 150) < 1e-9;
    }
    check('5.1', 'hold 0.8-2.0 s; the release happens at 35 deg from the thrower\'s hand; call = release + 150 ms (30 throws)', ok);
  }

  // 4. colors: every 3 throws use each color once (12 throws -> 4 each)
  {
    const next = root.TriColors.colorBag(T.mulberry32(3)), n = [0, 0, 0];
    for (let i = 0; i < 12; i++) n[next()]++;
    check('5.5', `color order is balanced: 12 throws -> ${n.join('/')}`, n.every(v => v === 4));
  }

  // 5. judgment: called tip -> success, another tip -> color error, 20 cm off -> near miss, nothing -> no grab
  {
    const run = (aim) => {
      const th = mk(11, 1);
      for (let t = 0; th.state !== 'DONE' && t < 8000; t += 1000 / 90) {
        th.step(t, { p: null, raw: null, events: [] });         // advance to t first,
        if (aim && th.state === 'FLIGHT' && t >= th.tRelease + th.T - 50 && !th.outcome)
          th.step(t, { p: null, raw: null, events: [{ t, tRaw: t, p: aim(th) }] });   // then grab at that same t
      }
      return th.result();
    };
    const r1 = run(th => th.tipOf(1)), r2 = run(th => th.tipOf(2)), r3 = run(th => { const p = th.tipOf(1); return [p[0] + 0.2, p[1], p[2]]; }), r4 = run(null);
    check('5.6', `grab at the called tip -> success (${r1.outcome}), at another tip -> color_error (${r2.outcome}, took ${r2.nearestColor}), 20 cm off -> near_miss (${r3.outcome}), no grab -> no_grab (${r4.outcome})`,
      r1.outcome === 'success' && r1.dCalled < 1e-9 && r2.outcome === 'color_error' && r2.nearestColor === 'red' &&
      r3.outcome === 'near_miss' && Math.abs(r3.dCalled - 0.2) < 1e-9 && r4.outcome === 'no_grab');
  }

  // 6. tip velocity (center velocity + omega x arm) matches a finite difference of the tip position
  {
    const th = mk(5, 0), t = th.tRelease + 400, h = 0.01;
    th.q = th.quatAt(t);
    const v = th.tipVel(0, t);
    const a = th.tipOf(0, th.posAt(t - h), th.quatAt(t - h)), b = th.tipOf(0, th.posAt(t + h), th.quatAt(t + h));
    const fd = [0, 1, 2].map(k => (b[k] - a[k]) / (2 * h / 1000));
    const err = Math.hypot(fd[0] - v[0], fd[1] - v[1], fd[2] - v[2]);
    check('5.7', `tip velocity = finite difference within 1 mm/s (|v| ${Math.hypot(...v).toFixed(2)} m/s, err ${(err * 1000).toFixed(3)} mm/s)`, err < 1e-3);
  }
}
```

| 절 | 확인 내용 | 결과 |
|---|---|---|
| 5.3 | 도착 지점에서 역산한 궤적이 T초 뒤 목표에 닿음(20회) | 오차 0.0000 mm |
| 5.4 | 11.1/13.9 ms가 섞인 프레임으로 1 s 적분한 자세 = 닫힌 형태 | 0.0000° |
| 5.1 | 기다림 0.8–2.0 s, 놓는 순간 35°이고 그 손 위치 = pR, 호출 = 놓기 + 150 ms(30회) | 통과 |
| 5.5 | 색 12번 → 4/4/4 | 통과 |
| 5.6 | 부른 팔 끝 → success, 다른 팔 → color_error(빨강), 20 cm 옆 → near_miss, 안 잡음 → no_grab | 통과 |
| 5.7 | 팔 끝 속도 = 위치의 유한 차분(±10 ms) | 오차 0.000 mm/s |

**종단 시뮬레이터 `app/tests/sim_tricatch.js`** — 실제 `delay.js`, `hand.js`, `tricatch.js`와 봇을 72 Hz로 60 s씩, 지연 단계마다 새 프로세스로 돌린다.

원문: `app/tests/sim_tricatch.js` (커밋 85edc71, 13–50행)

```js
function runOnce(delayMs) {
  global.window = global;
  global.location = { search: '?bot=1' };
  const ctx2d = new Proxy({}, { get: (o, k) => (k === 'canvas' ? { width: 1024, height: 192 } : () => {}), set: () => true });
  global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
  global.addEventListener = () => {};
  global.THREE = require(path.join(A, 'js/libs/three.min.js'));
  for (const f of ['params', 'trials', 'delay', 'hand', 'tricatch'])
    vm.runInThisContext(fs.readFileSync(path.join(A, `js/${f}.js`), 'utf8'), { filename: f + '.js' });
  const THREE = global.THREE;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1.5, 0.05, 100);
  camera.position.set(0, 1.6, 0); camera.rotation.set(-0.10, 0, 0, 'YXZ'); camera.updateMatrixWorld();
  const P = Object.assign({}, vm.runInThisContext('DEFAULTS'), { delayMs, task: 1 });
  const ctx = { THREE, scene, camera, P, renderer: { xr: { isPresenting: false, addEventListener: () => {} } }, hand: null, handPlane: null };
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx); const task = CatchTasks.tricatch; task.init(ctx); task.setActive(true);

  const lagErr = [], geomErr = [], rows = [];
  let lastThrow = null;
  for (let t = 0; t < RUN_MS; t += F) {
    ctx.hand = CatchHand.update(ctx, t, null);
    for (const e of ctx.hand.events) lagErr.push(e.t - e.tRaw - delayMs);
    task.update(ctx, t, null);
    const th = task.throw;
    if (th && th.state === 'DONE' && lastThrow !== th) {
      lastThrow = th;
      const r = th.result();
      if (r.tGrabDelayed !== null && task.botAt && task.botAt.th === th) {
        const tipNow = th.tipOf(th.color, th.posAt(r.tGrabDelayed), th.quatAt(r.tGrabDelayed));
        const moved = Math.hypot(...[0, 1, 2].map(k => tipNow[k] - task.botAt.p[k]));
        geomErr.push(Math.abs(moved - r.dCalled));
        rows.push({ outcome: r.outcome, dCalled: r.dCalled, pred: Math.hypot(...r.vTip) * (r.tGrabDelayed - r.tGrabRaw) / 1000 });
      } else rows.push({ outcome: r.outcome, dCalled: null, pred: null });
    }
  }
  console.log = log;
  return { lagErr, geomErr, rows };
}
```

원문: `app/tests/sim_tricatch.js` (커밋 85edc71, 52–72행)

```js
const ONE = process.argv.find(a => a.startsWith('--one='));
if (ONE) { process.stdout.write(JSON.stringify(runOnce(+ONE.slice(6)))); process.exit(0); }

const { execFileSync } = require('child_process');
const mean = a => (a.length ? a.reduce((u, v) => u + v, 0) / a.length : NaN);
console.log(`task B bot (presses the called tip 20 ms before arrival), ${HZ} Hz, ${RUN_MS / 1000} s per delay`);
console.log('delay | throws | success / color err / near miss / no grab | mean dCalled cm | mean |v|x(t-tRaw) cm | A: t-tRaw-delay | B: geometry err');
let ok = true;
for (const D of [0, 25, 50, 100]) {
  const r = JSON.parse(execFileSync(process.execPath, [__filename, `--one=${D}`], { encoding: 'utf8', maxBuffer: 64 << 20 }));
  const n = k => r.rows.filter(x => x.outcome === k).length;
  const dc = r.rows.filter(x => x.dCalled !== null);
  const aOk = r.lagErr.length > 0 && r.lagErr.every(e => e >= -1e-6 && e < F);
  const bOk = r.geomErr.length > 0 && r.geomErr.every(e => e < 1e-3);
  ok = ok && aOk && bOk;
  console.log(`${String(D).padStart(5)} | ${String(r.rows.length).padStart(6)} | ${String(n('success')).padStart(7)} / ${String(n('color_error')).padStart(9)} / ${String(n('near_miss')).padStart(9)} / ${String(n('no_grab')).padStart(7)} | ` +
    `${(mean(dc.map(x => x.dCalled)) * 100).toFixed(1).padStart(15)} | ${(mean(dc.map(x => x.pred)) * 100).toFixed(1).padStart(20)} | ` +
    `${(Math.min(...r.lagErr).toFixed(1) + '..' + Math.max(...r.lagErr).toFixed(1) + (aOk ? ' ok' : ' FAIL')).padStart(15)} | ${(Math.max(...r.geomErr) * 1000).toFixed(3)} mm${bOk ? ' ok' : ' FAIL'}`);
}
console.log(ok ? 'ALL OK' : 'SOME CHECKS FAILED');
process.exit(ok ? 0 : 1);
```

| 이름 | 뜻 |
|---|---|
| `lagErr` | 그립 사건마다 t − tRaw − Δ (검사 A) |
| `geomErr` | 기록된 `dCalled`와, 봇이 쥔 위치에서 지연된 그립이 도착한 순간까지 부른 팔 끝이 실제로 움직인 거리의 차이 (검사 B) |
| `pred` | 예측 |vTip| × (t − tRaw) |

### 5.4 검증 결과

`node app/tests/sim_tricatch.js`:

| Δ | 던지기 | 성공 / 색 오류 / 빗나감 / 놓침 | 실제 빗나간 거리 | 예측 속도 × 지연 | A | B |
|---|---|---|---|---|---|---|
| 0 | 14 | 14 / 0 / 0 / 0 | 0.0 cm | 0.0 cm | 0.0 ms | 0.000 mm |
| 25 | 14 | 0 / 0 / 14 / 0 | 10.8 cm | 11.0 cm | 2.8 ms | 0.000 mm |
| 50 | 14 | 0 / 0 / 14 / 0 | 21.6 cm | 22.7 cm | 5.6 ms | 0.000 mm |
| 100 | 14 | 0 / 0 / 14 / 0 | 46.1 cm | 48.0 cm | 11.1 ms | 0.000 mm |

- **계획의 예측("위치 오차 ≈ 팔 끝 속도 × Δ")이 맞았다.** 실제 거리가 예측보다 조금 작은 것은 팔 끝이 돌며 떨어져 곧은 거리가 경로보다 짧기 때문이다.
- 과제 A 회귀 검사(`sim_sticks.js 200 smooth`)도 그대로 통과했다.

### 5.5 새로 드러난 설계 문제 — 과제 B가 너무 빠르다
- 도착 순간 부른 팔 끝의 속도가 약 **3.5–4 m/s**다. 판정 반경 6 cm면 **쥐는 시각을 ±17 ms 안에** 맞춰야 한다. 사람에게는 지연이 없어도 매우 어렵다.
- 체공을 늘리면 오히려 빨라진다. 더 높이 던져 떨어지는 속도가 커지기 때문이다(20회 평균):

| 체공 \ 회전 | 2 rev/s | 1 rev/s | 0 |
|---|---|---|---|
| 0.9 s | 3.70 m/s | 3.48 | 3.42 |
| 1.2 s | 4.30 | 4.06 | 4.17 |
| 1.4 s | 4.89 | 4.78 | 4.78 |

- 지금 판정은 "그립을 누른 한 순간의 손과 팔 끝 거리"라서 엄격하다. 실제 훈련에서는 손을 오므리는 동안 잡히면 된다. 선택지는 사용자에게 묻는다: (가) 판정 반경을 10 cm 안팎으로 키우기, (나) "누르기 직전 일정 시간(예: 40 ms) 동안 한 번이라도 반경 안에 들어왔으면 잡음"으로 판정 창을 두기, (다) 중력·거리를 줄여 도착 속도를 낮추기. 과제 B를 본 실험에서 뺄지와 함께 정한다.

### 5.6 계획과 다른 점
| 무엇 | 계획 | 바꾼 것 | 이유 |
|---|---|---|---|
| 봇 연결 | (정하지 않음) | 켜진 과제에만 `ctx.handOverride` 연결 | 두 과제가 모두 `init`에서 차지하면 나중 과제가 이김 |
| 색 호출 | 녹음 음성 예약 재생 | 파일이 없으면 음성 합성으로 대신 | 녹음 파일이 아직 비어 있음. 시각이 정확하지 않으니 실험 전(M3)에 녹음 필요 |
| PC 배치 | (없음) | 장면을 0.6 m 앞으로 | 도착 지점(머리 앞 35 cm, 가슴 높이)이 PC 화면 밖이라서 |

### 5.7 남은 것
- 녹음 음성 4개(`audio/*.ogg`)와 Quest에서의 소리 출력 지연 측정(M3).
- 기록 저장(M4): `result()` 필드는 계획 §7.2 형식에 맞춰 두었다.
- 과제 B의 반응 시간("부른 색 쪽으로 방향을 바꾼 시각") 검출은 M5 `onset.py`에서. 지금은 기록에 필요한 `tCall`과 진짜 손이 나온다.
- 5.5의 난이도 결정.

### 5.8 수정 (2026-11-30): 판정 창 40 ms, 물체 1.3배, 결과판 지연 표시, 봇 보정 (코드 원문은 커밋 433273c 기준)

#### 무엇을, 왜
- **판정 창 (사용자 결정 (나)):** 누른 한 순간의 거리만 보면, 도착 속도 3.5–4 m/s에서 ±17 ms 안에 쥐어야 했다(§5.5). 손을 오므리는 시간을 흉내 내어, **누르기 직전 40 ms 동안 한 번이라도** 부른 팔 끝이 보이는 손의 `tipTol` 안에 들어왔으면 잡은 것으로 한다. 누른 순간의 거리 `dCalled`는 그대로 기록하므로 "팔 끝 속도 × 지연" 분석은 유지된다.
- **물체 1.3배 (사용자 요청):** 중심 구·팔·끝 구의 크기와 팔 끝 반지름(0.10 → 0.13 m)을 모두 1.3배로. 팔 끝 반지름이 커져 회전으로 생기는 팔 끝 속도도 1.3배가 된다(2 rev/s에서 약 1.3 → 1.6 m/s).
- **결과판에 지금 지연 표시:** 브라우저에서 "자동 손도 못 잡는다"는 보고가 있었다. node에서 브라우저와 같은 구성(두 과제 함께, 큰 시계 값, 16–60 ms 불규칙 프레임)으로 돌리면 0 ms에서 14/14를 잡았고, 25 ms 이상에서는 거의 다 빗나갔다. URL에 값을 넣은 페이지는 서버와 연결되지 않고 브라우저에 저장된 예전 값(지연 포함)을 쓰므로, **남아 있던 지연**이 가장 유력한 원인이다. 그래서 결과판 둘째 줄에 늘 "지연 X ms"를 보인다.
- **봇 보정 누름을 프레임 수로:** 헤드리스 Edge에서 과제 B 봇이 보정 단계를 못 벗어났다. 과제 A 봇은 "40프레임마다 3프레임"(프레임 수)이라 문제가 없었고, 과제 B 봇은 "시계 400 ms마다 40 ms"(시각)라 프레임이 매우 드문 환경에서 그 40 ms를 계속 놓쳤다. 과제 A와 같은 프레임 수 방식으로 바꿨다. (보통 브라우저의 불규칙 프레임에서는 예전 방식도 보정됐으므로, 사용자가 본 현상의 원인은 위의 지연 쪽이 더 유력하다.)

#### 바뀐 값과 함수

**`RULES`의 새 값.**

원문: `app/js/tricatch.js` (커밋 433273c, 58–61행)

```js
objScale: 1.3,              // object size x1.3 (2026-11-30, user): center, arms, tips and tipR
tipR: 0.10 * 1.3,           // m, center to arm tip (0.13)
grabWindowMs: 40,           // judgment (b): the called tip only has to come within tipTol of the shown
                            // hand at some frame in the last 40 ms before the press (hand closing time)
```

| 이름 | 뜻 |
|---|---|
| `objScale` | 물체 크기 배율 1.3 |
| `tipR` | 중심 → 팔 끝 0.13 m |
| `grabWindowMs` | 판정 창 40 ms |

**생성자에 더한 상태.**

원문: `app/js/tricatch.js` (커밋 433273c, 97행)

```js
this.hist = [];               // recent frames {t, d: [distance shown hand -> tip k]} for the grab window
```

| 이름 | 뜻 |
|---|---|
| `hist` | 최근 프레임 기록 `{t, d: [보이는 손 → 팔 끝 k 거리]}`. 판정 창 + 50 ms보다 오래된 것은 버린다 |

**`step(t, hand)`** — 판정 부분이 바뀌었다.

원문: `app/js/tricatch.js` (커밋 433273c, 139–169행)

```js
step(t, hand) {
  if (this.state === 'DONE') return;
  if (t < this.tHoldEnd) { this.state = 'HOLD'; this.p = this.handPos(this.armAngle(t)); return; }
  if (t < this.tRelease) { this.state = 'WIND'; this.p = this.handPos(this.armAngle(t)); return; }
  if (this.state !== 'FLIGHT') { this.state = 'FLIGHT'; this.lastT = this.tRelease; this.q = this.q0.slice(); }
  // integrate the orientation with the angular velocity, as with a gyroscope:
  //   q <- exp(omega_world * dt / 2) (x) q      (exact for a constant omega)
  const dt = (t - this.lastT) / 1000;
  if (dt > 0) this.q = qnorm(qmul(qaxis(this.axis, this.omega * dt), this.q));
  this.lastT = t;
  this.p = this.posAt(t);
  const called = this.tipOf(this.color);
  if (hand.raw) this.minDistRaw = Math.min(this.minDistRaw, dist(hand.raw, called));
  const W = this.cfg.grabWindowMs;
  if (hand.p) this.hist.push({ t, d: this.tips().map(tp => dist(hand.p, tp)) });
  while (this.hist.length && this.hist[0].t < t - W - 50) this.hist.shift();
  for (const ev of hand.events) {                  // the first grab during the flight decides (plan §5.6)
    if (this.outcome) break;
    const d = this.tips().map(tp => dist(ev.p, tp));                  // at the press itself
    // judgment (b): smallest distance to each tip over the frames of the last W ms (and the press)
    const win = this.hist.filter(h => h.t >= ev.t - W && h.t <= ev.t).map(h => h.d).concat([d]);
    const dWin = [0, 1, 2].map(k => Math.min(...win.map(x => x[k])));
    const nearest = dWin.indexOf(Math.min(...dWin));
    this.outcome = dWin[nearest] > this.cfg.tipTol ? 'near_miss' : nearest === this.color ? 'success' : 'color_error';
    this.grab = { tGrabDelayed: ev.t, tGrabRaw: ev.tRaw, dCalled: d[this.color], dNearest: d[nearest], nearest,
      dCalledWin: dWin[this.color], dNearestWin: dWin[nearest],
      vTip: this.tipVel(this.color, t), carry: [this.p[0] - ev.p[0], this.p[1] - ev.p[1], this.p[2] - ev.p[2]] };
  }
  if (this.outcome) { this.state = 'DONE'; return; }
  if (this.p[2] > this.cfg.endZ || this.p[1] < this.cfg.endY) { this.outcome = 'no_grab'; this.state = 'DONE'; }
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `W` | 지역 | 판정 창(ms) |
| `d` | 지역 | 누른 순간 손과 세 팔 끝의 거리(기록 `dCalled`, `dNearest`) |
| `win` | 지역 | 창 안 프레임들의 거리 목록에 누른 순간을 더한 것 |
| `dWin` | 지역 | 팔 끝마다 창 안의 최소 거리. **판정은 이것으로 한다**: 가장 가까운 팔이 `tipTol` 밖이면 빗나감, 안이고 부른 색이면 성공, 다른 색이면 색 오류 |
| `grab.dCalledWin`, `grab.dNearestWin` | 상태 | 창 안 최소 거리(부른 팔, 가장 가까운 팔) |

**`result()`의 새 필드.**

원문: `app/js/tricatch.js` (커밋 433273c, 180행)

```js
dCalledWin: g ? g.dCalledWin : null, grabWindowMs: this.cfg.grabWindowMs,
```

**`init`의 물체 크기.**

원문: `app/js/tricatch.js` (커밋 433273c, 270–278행)

```js
const S = RULES.objScale;   // all object sizes x1.3 (tipR already includes it)
this.obj.add(new THREE.Mesh(new THREE.SphereGeometry(0.02 * S, 16, 12), new THREE.MeshStandardMaterial({ color: 0x111111 })));
const tipColor = [0xffd400, 0x9aa0a6, 0xe53935];
for (let k = 0; k < 3; k++) {
  const a = Math.PI / 2 + k * 2 * Math.PI / 3, dir = [Math.cos(a), Math.sin(a)];
  const armM = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * S, 0.008 * S, 0.08 * S, 10), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  armM.position.set(dir[0] * 0.06 * S, dir[1] * 0.06 * S, 0); armM.rotation.z = a - Math.PI / 2; this.obj.add(armM);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.02 * S, 16, 12), new THREE.MeshStandardMaterial({ color: tipColor[k], roughness: 0.4 }));
  tip.position.set(dir[0] * RULES.tipR, dir[1] * RULES.tipR, 0); this.obj.add(tip); this.tipMeshes.push(tip);
```

**`finish`의 결과판 둘째 줄.**

원문: `app/js/tricatch.js` (커밋 433273c, 394–395행)

```js
// the current delay is always shown, so a delay left over from an earlier test is visible
this.text([head + time, `지연 ${this.ctx.P.delayMs} ms · 성공 ${tl.success} · 색 오류 ${tl.color_error} · 빗나감 ${tl.near_miss} · 놓침 ${tl.no_grab}`]);
```

**`botSample(t)`** — 보정 누름을 프레임 수로.

원문: `app/js/tricatch.js` (커밋 433273c, 416–433행)

```js
botSample(t) {
  if (!this.root.visible) return { t, valid: false, p: null, grip: 0, source: 'bot' };
  let p = [0, this.handY, RULES.targetZ], grip = 0;
  // calibration: press on the first 3 of every 40 frames (frame count, as in sticks.js). A clock-based
  // rule (t % 400 < 40) missed its 40 ms slot when frames came sparsely or unevenly (found 2026-11-30
  // in headless Edge: the bot never left calibration).
  this.botFrames = (this.botFrames || 0) + 1;
  if (this.phase === 'CALIBRATE') grip = this.botFrames % 40 < 3 ? 1 : 0;
  else if (this.throw && this.throw.state !== 'DONE') {
    const th = this.throw, tPress = th.tRelease + th.T - 20;
    if (t >= tPress) {
      if (!this.botAt || this.botAt.th !== th) this.botAt = { th, p: th.tipOf(th.color, th.posAt(t), th.quatAt(t)), t };
      p = this.botAt.p; grip = t < this.botAt.t + 30 ? 1 : 0;
    }
  } else if (this.botAt && this.throw && this.botAt.th === this.throw) p = this.botAt.p;
  const v = new this.THREE.Vector3(p[0], p[1], p[2]); this.frame.localToWorld(v);
  return { t, valid: true, p: [v.x, v.y, v.z], grip, source: 'bot' };
},
```

| 이름 | 뜻 |
|---|---|
| `this.botFrames` | 봇이 불린 횟수. 보정 중 40프레임마다 앞 3프레임을 누른다 |

**자체 검사 5b(판정 창).** 손을 부른 팔 끝이 지나간 자리(t1)에 두고, 30 ms 뒤에 누르면 성공(누른 순간 거리는 13 cm), 60 ms 뒤에 누르면 빗나감이어야 한다.

원문: `app/js/selftest.js` (커밋 433273c, 228–249행)

```js
// 5b. grab window (b, 2026-11-30): the hand sits where the called tip passed at t1; a press 30 ms
//     later still catches (within the 40 ms window), a press 60 ms later does not
{
  const late = (lagMs) => {
    const th = mk(13, 0), F = 1000 / 90;
    let t = 0, handP = null, t1 = null;
    for (; th.state !== 'DONE' && t < 8000; t += F) {
      th.step(t, { p: handP, raw: null, events: [] });
      if (t1 === null && th.state === 'FLIGHT' && t >= th.tRelease + th.T - 100) {
        t1 = t; handP = th.tipOf(0);
        th.step(t, { p: handP, raw: null, events: [] });            // record d = 0 at t1
      }
      if (t1 !== null && t >= t1 + lagMs && !th.outcome)
        th.step(t, { p: handP, raw: null, events: [{ t, tRaw: t, p: handP }] });
    }
    return th.result();
  };
  const r30 = late(30), r60 = late(60);
  check('5.6', `grab window 40 ms: press 30 ms after the tip passed -> ${r30.outcome} (tip ${(r30.dCalled * 100).toFixed(1)} cm away at the press), 60 ms after -> ${r60.outcome}`,
    r30.outcome === 'success' && r30.dCalled > 0.06 && r60.outcome !== 'success');
}

```

#### 검증
- 자체 검사 **31 / 31**. 판정 창 검사: 30 ms 뒤 → success(누른 순간 13.1 cm), 60 ms 뒤 → near_miss.
- `node app/tests/sim_tricatch.js`: 0 ms 14/14 성공. 25/50/100 ms에서도 검사 A(정확히 Δ 뒤 도착), B(빗나간 거리 = 실제 팔 끝 이동) 통과. 판정 창 덕분에 25–50 ms에서 일부 성공·색 오류가 생긴다(기다리던 손 근처를 팔 끝이 지나간 경우).
- 브라우저와 같은 구성(두 과제, 큰 시계 값, 16–60 ms 불규칙 프레임, 60 s): 0 ms 14/14 성공, 25 ms 3/14, 50 ms 0/14, 100 ms 0/14.
- 과제 A 회귀(`sim_sticks.js 200 smooth`) 통과.
- 헤드리스 Edge는 가상 시간에서도 실시간에서도 프레임을 충분히 돌리지 않아, 던지기가 끝까지 진행되는 것은 확인하지 못했다(보정을 벗어나 첫 던지기가 시작되는 것까지만 확인).

## 6. M2 — 지연 버퍼 (2026-11-30)

### 6.1 목표와 완료 기준
- 손 입력(포즈와 버튼)에 Δ ms 지연을 넣는다. 막대와 머리는 늦추지 않는다.
- 반응 시간·이동 시간을 나누는 데 필요한 값(진짜 손, 그린 손, 지연 전·후 쥔 시각)을 내보낸다(계획 §6.2).
- 완료 기준(계획 §12): 자체 검사 통과, 봇 기록에서 두 쥔 시각이 정확히 Δ만큼 갈라짐.

### 6.2 파일별 변경

#### `app/js/delay.js` (새로 씀, three.js 없음)
- `DelayLine(256)`: 원형 배열(90 Hz에서 약 2.8 s). `push({t, p, q, grip})`는 시각이 늘어나는 표본만 받는다.
- `at(tq)`: tq(= 지금 − Δ)의 손.
  - 위치는 tq 앞뒤 두 표본의 선형 보간, 회전은 slerp(가까운 쪽 경로로, 거의 같으면 선형 보간 후 정규화).
  - **버튼은 보간하지 않고 앞 표본의 값**을 쓴다. 버튼은 계단 모양이라 보간하면 누른 시각이 흐려진다.
  - 표본은 최신부터 거꾸로 찾는다. 지연이 짧아 몇 칸 안에서 끝난다.
  - tq가 최신 표본보다 뒤(Δ = 0)면 최신 표본을 쓴다.
  - **tq가 가장 오래된 표본보다 앞이면 그 위치를 쓰되 그립은 0**(아래 6.4).
- `velocityAt(tq, k=3)`: tq 이전 표본 k개의 최소제곱 기울기로 속도(m/s).
- `predictAt(tq, Δ)`: `p(tq) + v·Δ`(등속 예측, M7 확장용). Kalman 필터 predict 단계와 같은 원리.
- 노드에서도 돌도록 `window`가 없으면 `globalThis`에 `DelayLine`, `DelayMath`를 올린다.

#### `app/js/hand.js` (다시 씀)
매 프레임 처리 순서:
1. raw 얻기: 봇(`ctx.handOverride`) 또는 `CatchInput.sample`.
2. raw 쪽 계산: 속도(지수 평활, "가만히" 판정용)와 **진짜 그립을 누른 시각**(히스테리시스 0.6/0.3, 최근 32개 보관).
3. 유효한 raw를 지연 버퍼에 넣는다(추적이 끊긴 프레임은 넣지 않음).
4. `tq = tFrame − P.delayMs`, `shown = line.at(tq)`. `P.predict`가 켜져 있고 Δ > 0이면 `predictAt(tq, Δ)`.
5. **그립 사건은 shown의 그립**으로 만든다(버튼도 함께 늦춤, 11/20 결정). 사건에 두 시각을 붙인다.
   - `t`: 지연된 누름이 도착한 프레임 시각
   - `tRaw`: 그 누름의 원래 시각 = tq 이전의 가장 최근 진짜 누름 시각
6. 손 공은 shown 위치에 그린다. `?ghost=1`이면 진짜 손을 흰 테두리 공으로 함께 그린다(확인용).
- 반환값에 `tq`와 `delayMs`를 더했다: `{raw, shown, pressed, speed, events, tq, delayMs}`. M4 프레임 기록이 그대로 쓴다.
- `reset()`: 버퍼와 그립 상태를 비운다. M4에서 블록이 시작될 때 부른다.
- 과제 코드(`sticks.js`의 규칙과 화면)는 바꾸지 않았다. 늘 `ctx.hand.shown`과 `ctx.hand.events`만 읽기 때문이다. M1-A에서 층을 나눈 이유가 여기서 쓰였다.

#### `app/js/sticks.js` (봇만 바꿈)
- `?bot=ms&smooth=1`: 낙하 후 `ms`에 출발해 **최소 저크 궤적**(s(u) = 10u³ − 15u⁴ + 6u⁵)으로 250 ms 동안 막대로 간 뒤 쥔다. 손을 옮길 필요가 없는 첫 막대는 출발과 동시에 쥔다(이동 시간 0).
- 출발과 누름은 **계획 시각**(프레임 시각이 아님)으로 정하고, 막대마다 정답을 `bot.truth = [{stick, onset, pressRaw, mt}]`에 남긴다. M5의 움직임 시작 검출(`onset.py`)을 검사할 때 쓴다.
- 봇은 지연을 보고 고치지 않는다. 그래서 지연 단계와 상관없이 반응·이동 시간이 같고, 측정 장치가 그것을 그대로 재는지 확인할 수 있다(계획 §6.5).
- `smooth` 없이 쓰면 예전처럼 순간 이동한다.

#### `app/js/selftest.js` (검사 5개 추가, 모두 24개)
| 절 | 확인 내용 |
|---|---|
| 3.2 | 3 Hz·10 cm 손 움직임을 90 Hz로 넣고, 50 ms 전 상태(표본 사이 시각 포함)를 1 mm 안에서 보간 (가장 큰 오차 0.25 mm). 버퍼가 한 바퀴 넘게 돈 뒤에도 맞음 |
| 3.2 | 처음 누른 표본 t_p의 누름이 Δ = 0/25/50/100에서 정확히 t_p + Δ 이후 한 프레임 안에 보임 |
| 3.2 | 빈 버퍼 → 무효, 시작 직후 → 가장 오래된 위치에 누르지 않음, Δ = 0 → 최신 |
| 10 | 1.5 m/s 등속 직선에서 100 ms 등속 예측이 현재 위치를 0.1 mm 안에서 되찾음 |
| 3.2 | slerp: 0°와 90° 사이 절반은 45° |

#### `app/tests/sim_sticks.js` (다시 씀)
- 실제 `delay.js`, `hand.js`, `sticks.js`와 봇을 three.js와 함께 node에서 72 Hz로 40초씩 돌린다. 지연 단계(0/25/50/100)마다 **새 프로세스**로 돌린다(`params.js`의 최상위 상수는 한 컨텍스트에 두 번 올릴 수 없다).
- 검사 A: 모든 그립 사건에서 `t − tRaw − Δ`가 0 이상, 한 프레임 미만.
- 검사 B: 막대마다 기록된 진짜 쥔 시각 `tGrabRaw`가 봇의 정답 `pressRaw`와 한 프레임 안.

### 6.3 검증 결과

`node app/tests/sim_sticks.js 200` (순간 이동 봇):

| Δ | 잡음/막대 | 첫 막대 잡기 시간 | 이동 막대 잡기 시간 | A: t − tRaw − Δ | B: tRaw − 정답 |
|---|---|---|---|---|---|
| 0 | 24/24 | 208.3 ms | 207.3 ms | 0.0 ms | 0.9–13.2 ms |
| 25 | 24/24 | 236.1 | 233.7 | 2.8 | 0.0–12.3 |
| 50 | 24/24 | 263.9 | 262.6 | 5.6 | 1.1–12.7 |
| 100 | 0/18 | 319.4 | 319.1 | 11.1 | 1.4–13.2 |

`node app/tests/sim_sticks.js 200 smooth` (매끄러운 봇, 이동 250 ms):

| Δ | 잡음/막대 | 첫 막대 잡기 시간 | 이동 막대 잡기 시간 | A | B |
|---|---|---|---|---|---|
| 0 | 4/24 | 208.3 | 457.0 | 0.0 | 0.6–13.7 |
| 25 | 3/18 | 236.1 | 484.8 | 2.8 | 1.7–13.7 |
| 50 | 4/24 | 263.9 | 513.8 | 5.6 | 2.9–13.9 |
| 100 | 0/24 | 319.4 | 568.6 | 11.1 | 1.0–12.9 |

읽는 법:
- **잡기 시간이 Δ만큼씩 늘었다**(208 → 236 → 264 → 319 ms). 봇은 지연을 보고 고치지 않으므로 "가산"이 정답이고, 장치가 그것을 그대로 쟀다.
- 검사 A의 값(0, 2.8, 5.6, 11.1 ms)은 프레임 단위로 잘린 몫이다. 72 Hz의 한 프레임은 13.9 ms다. 예: 25 ms는 1.8프레임이라 다음 프레임에 도착해 2.8 ms가 더해진다.
- 검사 B의 0–14 ms는 봇이 계획한 누름 시각이 다음 프레임에서야 표본으로 찍히는 몫이다(한 프레임 미만).
- 100 ms에서 첫 막대를 놓친 것은 예상대로다. 잡기 시간 약 319 ms가 잡을 수 있는 한도 약 290 ms(40 cm, 중력 0.9배)를 넘는다.

### 6.4 만들면서 바꾼 것 (계획과 다른 점)
| 무엇 | 계획 | 바꾼 것 | 이유 |
|---|---|---|---|
| 시작 직후 조회 | 가장 오래된 표본을 그대로 | 위치만 쓰고 그립은 0 | 시뮬레이터 검사 A가 −Δ로 실패했다. 봇이 보정 때 누르고 있던 그립이 시작 직후 지연 없이 보였다. 상태를 모르는 시각에 누름을 보여 주면 안 된다 |
| 보간 검사 주파수 | 30 Hz | 3 Hz | 30 Hz는 90 Hz 표본으로 따라갈 수 없고(한 주기에 3개), 손의 움직임으로도 비현실적이다 |
| 버튼 시각 `tRaw` | 지연된 표본의 시각 | 진짜 누름 시각을 따로 추적 | 프레임이 밀려 표본을 건너뛰어도 원래 누른 시각이 정확히 남는다 |

### 6.5 새로 드러난 설계 문제 — 이동 막대가 거의 잡히지 않는다
- 매끄러운 봇(반응 200 ms + 이동 250 ms)은 **0 ms에서도 이동 막대를 하나도 못 잡았다**(24개 중 첫 막대 4개만).
- 원인: 40 cm 막대(중력 0.9배)는 약 290 ms면 위 끝이 손을 지나간다. 손을 옮겨 잡는 데는 반응 + 이동으로 400–500 ms가 걸린다. 사람도 비슷할 것이다(선택 반응 250–300 ms + 이동 150–250 ms).
- 사람은 막대를 따라 손을 내려 더 낮은 곳에서 잡을 수 있다(놓침 판정은 손이 내려가면 기회를 더 준다). 봇은 수평으로만 움직인다. 그래도 이동 막대의 성공률이 바닥에 붙을 위험이 크다.
- 잡을 수 있는 시간 = √(2(L − 0.03)/(9.81·g)):

| 막대 길이 \ 중력 배율 | 1.0 | 0.9 | 0.7 | 0.5 |
|---|---|---|---|---|
| 40 cm | 275 | 290 | 328 | 388 ms |
| 60 cm | 341 | 359 | 407 | 482 ms |
| 80 cm | 396 | 418 | 474 | 560 ms |

- 이동 막대도 0 ms에서 대부분 잡히려면 약 450–550 ms가 필요하다. 예: 80 cm·0.7배(474 ms), 60 cm·0.5배(482 ms), 80 cm·0.5배(560 ms).
- 결정은 사용자에게 묻는다(파일럿 전에 시작값을 바꿀지, 파일럿에서 볼지). → **2026-11-30 사용자 결정: 80 cm·0.7배로 시작하고 파일럿에서 다듬는다(§6.8).** 잡기 시간은 놓쳐도 기록되므로 데이터는 남지만, 참가자가 "어차피 못 잡는다"며 쥐기를 포기하면 그것도 잃는다.

### 6.6 남은 것
- 블록 중 Δ 변경 잠금, 블록 시작 때 `CatchHand.reset()` 호출: M4(블록이 생길 때).
- 진짜 손·그린 손을 파일에 남기는 것: M4(`logger.js`, `frames.jsonl`). 지금은 `ctx.hand`로 내보내기만 한다.
- 헤드셋에서의 지연: M3에서 진짜 컨트롤러 입력이 들어오면 같은 경로로 늦춰진다.

### 6.7 함수별 구현 (코드 원문은 커밋 20ee480 기준)

#### 6.7.1 `app/js/delay.js` — 지연 버퍼

**`lerp3(a, b, u)`** — 3차원 점 두 개의 선형 보간. u = 0이면 a, 1이면 b.

원문: `app/js/delay.js` (커밋 20ee480, 19행)

```js
const lerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
```

**`slerp(qa, qb, u)`** — 회전(쿼터니언) 두 개의 구면 선형 보간. 두 회전 사이를 같은 각속도로 도는 경로 위의 u 지점.

원문: `app/js/delay.js` (커밋 20ee480, 21–34행)

```js
function slerp(qa, qb, u) {
  let [ax, ay, az, aw] = qa, [bx, by, bz, bw] = qb;
  let cos = ax * bx + ay * by + az * bz + aw * bw;
  if (cos < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; cos = -cos; }   // shortest path
  let ka, kb;
  if (cos > 0.9995) { ka = 1 - u; kb = u; }                               // nearly equal: lerp
  else {
    const th = Math.acos(cos), s = Math.sin(th);
    ka = Math.sin((1 - u) * th) / s; kb = Math.sin(u * th) / s;
  }
  const q = [ax * ka + bx * kb, ay * ka + by * kb, az * ka + bz * kb, aw * ka + bw * kb];
  const n = Math.hypot(q[0], q[1], q[2], q[3]);
  return q.map(v => v / n);
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `qa`, `qb` | 인자 | 쿼터니언 `[x, y, z, w]` |
| `cos` | 지역 | 두 쿼터니언의 내적 = cos(사이각). 음수면 `qb`의 부호를 뒤집는다(q와 −q는 같은 회전이므로 짧은 쪽 경로로 가려고) |
| `th`, `s` | 지역 | 사이각과 그 sin |
| `ka`, `kb` | 지역 | 두 쿼터니언의 가중치. 거의 같으면(cos > 0.9995) sin으로 나누면 불안정하므로 선형 가중치를 쓴다 |
| `n` | 지역 | 정규화용 길이(결과를 단위 쿼터니언으로) |

**`DelayLine` 생성자와 기본 조작** — 원형 배열. `head`는 다음에 쓸 칸, `len`은 들어 있는 표본 수.

원문: `app/js/delay.js` (커밋 20ee480, 37–42행)

```js
constructor(capacity = 256) {   // 256 samples = about 2.8 s at 90 Hz
  this.buf = new Array(capacity);
  this.cap = capacity;
  this.head = 0;                // next write position
  this.len = 0;
}
```

원문: `app/js/delay.js` (커밋 20ee480, 44행)

```js
clear() { this.head = 0; this.len = 0; }
```

원문: `app/js/delay.js` (커밋 20ee480, 47–52행)

```js
push(s) {
  if (this.len && s.t <= this.get(this.len - 1).t) return;   // keep times increasing
  this.buf[this.head] = s;
  this.head = (this.head + 1) % this.cap;
  this.len = Math.min(this.len + 1, this.cap);
}
```

원문: `app/js/delay.js` (커밋 20ee480, 55행)

```js
get(i) { return this.buf[(this.head - this.len + i + this.cap) % this.cap]; }
```

| 이름 | 뜻 |
|---|---|
| `cap` | 칸 수 256(90 Hz에서 약 2.8 s, 100 ms 지연에는 약 10칸이면 충분) |
| `push(s)` | 표본 `{t, p, q, grip}`을 넣는다. 직전보다 시각이 늘지 않은 표본은 버린다(보간이 시각 순서를 전제하므로) |
| `get(i)` | 0이 가장 오래된, `len − 1`이 가장 최신 표본. 원형 배열의 위치 계산 `(head − len + i + cap) % cap` |
| `clear()` | 비우기(배열은 그대로 두고 `len`만 0으로) |

**`at(tq)`** — 시각 `tq`(= 지금 − Δ)의 손. 이 함수가 "화면 속 손이 Δ만큼 늦다"를 만든다.

원문: `app/js/delay.js` (커밋 20ee480, 57–72행)

```js
at(tq) {
  if (!this.len) return { valid: false, t: tq, p: null, q: null, grip: 0, srcT: null };
  const newest = this.get(this.len - 1), oldest = this.get(0);
  if (tq >= newest.t) return { valid: true, t: tq, p: newest.p.slice(), q: newest.q ? newest.q.slice() : null, grip: newest.grip, srcT: newest.t };
  if (tq < oldest.t) return { valid: true, t: tq, p: oldest.p.slice(), q: oldest.q ? oldest.q.slice() : null, grip: 0, srcT: oldest.t, early: true };
  if (tq === oldest.t) return { valid: true, t: tq, p: oldest.p.slice(), q: oldest.q ? oldest.q.slice() : null, grip: oldest.grip, srcT: oldest.t };
  let i = this.len - 2;
  while (i > 0 && this.get(i).t > tq) i--;               // newest-first search: the delay is short
  const a = this.get(i), b = this.get(i + 1);
  const u = (tq - a.t) / (b.t - a.t);
  return {
    valid: true, t: tq, p: lerp3(a.p, b.p, u),
    q: a.q && b.q ? slerp(a.q, b.q, u) : (a.q ? a.q.slice() : null),
    grip: a.grip, srcT: a.t,
  };
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `tq` | 인자 | 조회 시각(ms) |
| `newest`, `oldest` | 지역 | 가장 최신·오래된 표본 |
| `i` | 지역 | 최신부터 거꾸로 내려가며 찾은 위치. `a = get(i)`는 tq 이하의 마지막 표본, `b = get(i + 1)`은 그다음 |
| `u` | 지역 | 보간 비율 (tq − a.t) / (b.t − a.t) |
| 반환 `grip` | — | 보간하지 않은 **앞 표본 a의 값**. 그래서 누름은 tq가 그 표본 시각을 지나는 순간에 정확히 나타난다 |
| 반환 `srcT` | — | 버튼 값을 가져온 표본의 시각 |
| 반환 `early` | — | tq가 가장 오래된 표본보다 앞인 경우. 위치는 그 표본, 그립은 0(§6.4) |

**`velocityAt(tq, k)`** — tq 이전 표본 k개(기본 3)로 최소제곱 직선의 기울기를 구해 속도(m/s)로 돌려준다. 축마다 따로 계산한다.

원문: `app/js/delay.js` (커밋 20ee480, 75–91행)

```js
velocityAt(tq, k = 3) {
  const pts = [];
  for (let i = this.len - 1; i >= 0 && pts.length < k; i--) { const s = this.get(i); if (s.t <= tq) pts.push(s); }
  if (pts.length < 2) return [0, 0, 0];
  const n = pts.length, tm = pts.reduce((u, s) => u + s.t, 0) / n;
  let den = 0;
  for (const s of pts) den += (s.t - tm) ** 2;
  if (den === 0) return [0, 0, 0];
  const v = [0, 0, 0];
  for (let d = 0; d < 3; d++) {
    const pm = pts.reduce((u, s) => u + s.p[d], 0) / n;
    let num = 0;
    for (const s of pts) num += (s.t - tm) * (s.p[d] - pm);
    v[d] = (num / den) * 1000;   // per ms -> per s
  }
  return v;
}
```

| 이름 | 뜻 |
|---|---|
| `pts` | tq 이하인 최신 표본 k개 |
| `tm`, `pm` | 시각과 위치의 평균 |
| `num`, `den` | Σ(t − tm)(p − pm), Σ(t − tm)². 기울기 = num/den (m/ms) → ×1000으로 m/s |

**`predictAt(tq, horizonMs, k)`** — 등속 예측: `p(tq) + v · horizon`. M7 확장에서 Δ만큼 앞을 내다볼 때 쓴다(Kalman 필터 predict 단계의 등속 모델과 같은 계산).

원문: `app/js/delay.js` (커밋 20ee480, 93–100행)

```js
predictAt(tq, horizonMs, k = 3) {
  const s = this.at(tq);
  if (!s.valid || horizonMs <= 0) return s;
  const v = this.velocityAt(tq, k), h = horizonMs / 1000;
  s.p = [s.p[0] + v[0] * h, s.p[1] + v[1] * h, s.p[2] + v[2] * h];
  s.predicted = true;
  return s;
}
```

#### 6.7.2 `app/js/hand.js` — 지연된 손과 두 시각의 그립 사건

**모듈 상수와 상태.**

원문: `app/js/hand.js` (커밋 20ee480, 16–23행)

```js
const PRESS = 0.6, RELEASE = 0.3;   // grip hysteresis (plan §3.1)
const SPEED_ALPHA = 0.5;            // smoothing of the raw speed estimate
const GHOST = typeof location !== 'undefined' && new URLSearchParams(location.search).has('ghost');

const line = new root.DelayLine(256);
let mesh = null, ghost = null, lastRaw = null, speed = 0;
let shownPressed = false, rawPressed = false;
const rawPressTimes = [];           // recent raw press times, newest last
```

| 이름 | 뜻 |
|---|---|
| `GHOST` | URL에 `ghost`가 있으면 진짜 손도 그린다(확인용) |
| `line` | 지연 버퍼 하나(손 하나) |
| `mesh`, `ghost` | 보이는 손 공, 진짜 손 테두리 공 |
| `shownPressed` | 화면 속(지연된) 그립을 쥐고 있다고 보는가 → 그립 사건은 이것이 바뀔 때 생긴다 |
| `rawPressed` | 진짜 그립을 쥐고 있다고 보는가 → 진짜 누름 시각을 기록할 때 쓴다 |
| `rawPressTimes` | 최근 진짜 누름 시각(최대 32개, 최신이 끝) |

**`init(ctx)`** — 손 공과(필요하면) 진짜 손 테두리 공을 만든다.

원문: `app/js/hand.js` (커밋 20ee480, 25–37행)

```js
function init(ctx) {
  const { THREE, scene } = ctx;
  mesh = new THREE.Mesh(new THREE.SphereGeometry(0.02, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.85, roughness: 0.5 }));
  mesh.visible = false;
  scene.add(mesh);
  if (GHOST) {
    ghost = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.5 }));
    ghost.visible = false;
    scene.add(ghost);
  }
}
```

**`reset()`** — 버퍼와 그립·속도 상태를 비운다. M4에서 블록이 시작될 때 부를 예정.

원문: `app/js/hand.js` (커밋 20ee480, 40행)

```js
function reset() { line.clear(); lastRaw = null; speed = 0; shownPressed = false; rawPressed = false; rawPressTimes.length = 0; }
```

**`update(ctx, tFrame, xrFrame)`** — 매 프레임 처리. 순서는 §6.2 참고.

원문: `app/js/hand.js` (커밋 20ee480, 42–88행)

```js
function update(ctx, tFrame, xrFrame) {
  const P = ctx.P || {};
  // ctx.handOverride(tFrame): a scripted hand (index.html?bot=ms, js/sticks.js) replaces the raw input;
  // everything after this line (delay, grip edges, drawing) is the same as for a real hand.
  const raw = ctx.handOverride ? ctx.handOverride(tFrame)
    : root.CatchInput ? root.CatchInput.sample(ctx, tFrame, xrFrame) : { t: tFrame, valid: false, p: null, grip: 0 };

  // raw speed and raw press times
  if (raw.valid && lastRaw && lastRaw.valid && raw.t > lastRaw.t) {
    const d = Math.hypot(raw.p[0] - lastRaw.p[0], raw.p[1] - lastRaw.p[1], raw.p[2] - lastRaw.p[2]);
    speed = SPEED_ALPHA * (d / ((raw.t - lastRaw.t) / 1000)) + (1 - SPEED_ALPHA) * speed;
  }
  if (raw.valid) {
    if (!rawPressed && raw.grip >= PRESS) { rawPressed = true; rawPressTimes.push(raw.t); if (rawPressTimes.length > 32) rawPressTimes.shift(); }
    else if (rawPressed && raw.grip <= RELEASE) rawPressed = false;
    lastRaw = raw;
    line.push({ t: raw.t, p: raw.p.slice(), q: raw.q ? raw.q.slice() : null, grip: raw.grip });
  }

  // shown hand: the hand as it was delayMs ago (optionally predicted forward)
  const delayMs = Math.max(0, +P.delayMs || 0);
  const tq = tFrame - delayMs;
  const shown = P.predict && delayMs > 0 ? line.predictAt(tq, delayMs) : line.at(tq);

  // grip events on the shown (delayed) grip
  const events = [];
  if (!shownPressed && shown.valid && shown.grip >= PRESS) {
    shownPressed = true;
    let tRaw = null;                                 // the real press this delayed press comes from
    for (let i = rawPressTimes.length - 1; i >= 0; i--) if (rawPressTimes[i] <= tq + 1e-6) { tRaw = rawPressTimes[i]; break; }
    events.push({ t: tFrame, p: shown.p.slice(), tRaw: tRaw === null ? shown.srcT : tRaw });
  } else if (shownPressed && shown.valid && shown.grip <= RELEASE) {
    shownPressed = false;
  }

  mesh.visible = !!shown.valid;
  if (shown.valid) {
    mesh.position.set(shown.p[0], shown.p[1], shown.p[2]);
    mesh.material.color.setHex(shownPressed ? 0xffb347 : 0x7fd4ff);
    mesh.scale.setScalar(shownPressed ? 0.75 : 1);
  }
  if (ghost) {
    ghost.visible = !!raw.valid;
    if (raw.valid) ghost.position.set(raw.p[0], raw.p[1], raw.p[2]);
  }
  return { raw, shown, pressed: shownPressed, speed, events, tq, delayMs };
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `raw` | 지역 | 이번 프레임 원래 손(봇 또는 마우스, M3부터 컨트롤러) |
| `d`, `speed` | 지역·상태 | 진짜 손 이동 거리와 평활 속도. **지연과 무관**하게 "가만히"를 판정하려고 raw로 계산 |
| `delayMs` | 지역 | `P.delayMs`(음수·문자열이면 0) |
| `tq` | 지역 | 조회 시각 = `tFrame − delayMs` |
| `shown` | 지역 | `line.at(tq)`, 예측이 켜져 있으면 `line.predictAt(tq, delayMs)` |
| `tRaw` | 지역 | 이 지연된 누름의 원래 시각 = `rawPressTimes` 중 tq 이하의 최신 값 |
| `events[k]` | 반환 | `{t: 지연된 누름이 도착한 프레임 시각, p: 그때 보이는 손 위치, tRaw}`. **t − tRaw = Δ**(+ 한 프레임 미만) |
| 반환 | 객체 | `{raw, shown, pressed, speed, events, tq, delayMs}` |

#### 6.7.3 `app/js/sticks.js` — 매끄러운 봇

**봇 설정 상수.**

원문: `app/js/sticks.js` (커밋 20ee480, 172–181행)

```js
// index.html?bot=200 : a scripted hand that grabs each stick 200 ms after its drop (demo, headless check)
// index.html?bot=200&smooth=1 : the bot starts moving 200 ms after the drop and reaches the stick
//   along a minimum-jerk path in BOT_MT_MS, then presses (plan §6.2, §6.5). It never corrects for
//   the delay, so its reaction and movement times are the same at every delay level: ground truth
//   for the movement-onset detection (bot.truth).
const URLP = new URLSearchParams(location.search);
const BOT_MS = +(URLP.get('bot') || 0);
const BOT_SMOOTH = URLP.has('smooth');
const BOT_MT_MS = 250;
const minJerk = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u));
```

| 이름 | 뜻 |
|---|---|
| `BOT_MS` | 낙하 → 출발까지 시간(봇의 반응 시간) |
| `BOT_SMOOTH` | URL에 `smooth`가 있으면 매끄러운 이동 |
| `BOT_MT_MS` | 이동 시간 250 ms |
| `minJerk(u)` | 최소 저크 위치 비율 s(u) = 10u³ − 15u⁴ + 6u⁵ (u = 0→1에서 0→1, 시작과 끝의 속도·가속도가 0). 사람의 손 뻗기 궤적의 표준 모형 |

**`botSample(t)`** (M2) — 낙하마다 출발·도착·누름 계획을 세우고, 계획 시각을 정답(`truth`)으로 남긴 뒤, 지금 시각의 봇 손 위치와 그립을 돌려준다.

원문: `app/js/sticks.js` (커밋 20ee480, 226–263행)

```js
botSample(t) {
  const b = this.bot, active = this.root.visible;
  b.frames++;
  let p = [0, this.handY, 0], grip = 0;
  if (!active) return { t, valid: false, p: null, grip: 0, source: 'bot' };
  if (this.phase === 'CALIBRATE') {
    grip = b.frames % 40 < 3 ? 1 : 0;
  } else if (this.seq) {
    const seq = this.seq;
    if (seq.state === 'HOME' || seq.state === 'FOREPERIOD') {
      p = seq.ring.slice(); b.done.clear(); b.p = null; b.moves = [];
      if (b.truthSeq !== this.seqCount) { b.truth = []; b.truthSeq = this.seqCount; }
    } else {
      const here = () => (b.p || seq.ring).slice();
      for (const s of seq.sticks) {
        if (s.dropAt === null || b.done.has(s.i) || t < s.dropAt + BOT_MS) continue;
        b.done.add(s.i);
        const from = here(), to = [s.x, this.handY, 0];
        const far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) > 0.01;
        const onset = s.dropAt + BOT_MS;                     // planned time, not the frame time
        const mt = BOT_SMOOTH && far ? BOT_MT_MS : 0;
        if (BOT_SMOOTH) b.moves.push({ from, to, onset, end: onset + mt });
        else b.p = to;
        b.pressAt = onset + mt; b.pressUntil = onset + mt + 30;
        b.truth.push({ stick: s.i, onset, pressRaw: onset + mt, mt });
      }
      if (BOT_SMOOTH) {
        const m = b.moves.filter(m => t >= m.onset).pop();
        if (m) { const u = minJerk((t - m.onset) / Math.max(1, m.end - m.onset)); b.p = m.from.map((v, k) => v + (m.to[k] - v) * u); }
      }
      p = here();
      grip = t >= b.pressAt && t < b.pressUntil ? 1 : 0;
    }
  }
  const v = new this.THREE.Vector3(p[0], p[1], p[2]);
  this.frame.localToWorld(v);
  return { t, valid: true, p: [v.x, v.y, v.z], grip, source: 'bot' };
},
```

| 이름 | 뜻 |
|---|---|
| `b.moves` | 이동 계획 `{from, to, onset, end}` 목록(시퀀스마다 비움) |
| `b.truth` | 막대별 정답 `{stick, onset, pressRaw, mt}`. onset = 출발(계획) 시각, pressRaw = 누름(계획) 시각, mt = 이동 시간(첫 막대는 0) |
| `b.truthSeq` | `truth`가 어느 시퀀스의 것인지(새 시퀀스면 비움) |
| `here()` | 지금 봇 손 위치(없으면 고리) |
| `far` | 목표가 1 cm보다 멀면 이동, 아니면 제자리에서 쥠 |
| `onset`, `mt` | **프레임 시각이 아니라 계획 시각**으로 정한다. 그래야 정답이 프레임 단위로 흔들리지 않는다 |
| `m` | 지금 진행 중인(출발 시각이 지난 마지막) 이동. 위치 = from + (to − from)·minJerk(경과/이동 시간) |
| `b.pressAt`, `b.pressUntil` | 누름 시작과 끝(30 ms) |

#### 6.7.4 `app/js/selftest.js` — 지연 버퍼 검사 5개

검사 목록과 결과는 §6.2 표 참고. 각 검사가 무엇을 만들어 무엇과 비교하는지는 원문의 주석에 있다.

원문: `app/js/selftest.js` (커밋 20ee480, 110–163행)

```js
// ---------------------------------------------------------------- M2: delay line (plan §3.2)
{
  const DL = root.DelayLine, F = 1000 / 90;
  // 1. a 3 Hz, 10 cm hand oscillation sampled at 90 Hz; the state 50 ms ago is interpolated within 1 mm.
  //    (The plan said 30 Hz; at 90 Hz sampling that is 3 samples per cycle, so linear interpolation
  //    cannot follow it, and no hand moves like that. 3 Hz is a fast real hand.)
  const A = 0.10, w = 2 * Math.PI * 3;
  const line = new DL(256);
  let worst = 0;
  for (let k = 0; k < 400; k++) {
    const t = k * F;
    line.push({ t, p: [A * Math.sin(w * t / 1000), 0, 0], q: null, grip: 0 });
    if (t > 200) {
      const tq = t - 50 + 0.37 * F;   // also between samples
      worst = Math.max(worst, Math.abs(line.at(tq).p[0] - A * Math.sin(w * tq / 1000)));
    }
  }
  check('3.2', `3 Hz motion, state 50 ms ago interpolated within 1 mm (worst ${(worst * 1000).toFixed(2)} mm); buffer wrapped`, worst < 0.001);

  // 2. a press at the first sample >= 1000 ms appears exactly delay later (not earlier, < 1 frame late)
  const ok2 = [0, 25, 50, 100].every(D => {
    const ln = new DL(256);
    let tp = null, shownAt = null;
    for (let k = 0; k < 200 && shownAt === null; k++) {
      const t = k * F, g = t >= 1000 ? 1 : 0;
      if (g && tp === null) tp = t;
      ln.push({ t, p: [0, 0, 0], q: null, grip: g });
      if (ln.at(t - D).grip >= 0.6) shownAt = t;
    }
    return shownAt >= tp + D - 1e-9 && shownAt < tp + D + F;
  });
  check('3.2', 'grip pressed at tp shows up at tp + delay (within one frame) for delay 0/25/50/100 ms', ok2);

  // 3. start-up and empty buffer
  const ln3 = new DL(8);
  const empty = ln3.at(0);
  ln3.push({ t: 500, p: [1, 2, 3], q: null, grip: 1 });
  const early = ln3.at(100), late = ln3.at(900);
  check('3.2', 'empty buffer gives an invalid sample; before the oldest -> oldest position but NOT pressed; delay 0 -> newest',
    !empty.valid && early.valid && early.p[0] === 1 && early.grip === 0 && late.p[2] === 3 && late.grip === 1);

  // 4. constant-velocity prediction on a straight line at 1.5 m/s matches the true current position
  const ln4 = new DL(64), v = 1.5;
  for (let k = 0; k < 30; k++) { const t = k * F; ln4.push({ t, p: [v * t / 1000, 0.2, 0], q: null, grip: 0 }); }
  const tNow = 29 * F, D4 = 100;
  const pr = ln4.predictAt(tNow - D4, D4);
  check('10', `constant-velocity prediction recovers the current position within 0.1 mm (error ${(Math.abs(pr.p[0] - v * tNow / 1000) * 1000).toFixed(3)} mm)`,
    Math.abs(pr.p[0] - v * tNow / 1000) < 1e-4);

  // 5. orientation: halfway between identity and 90 deg about y is 45 deg
  const s5 = Math.SQRT1_2, q = root.DelayMath.slerp([0, 0, 0, 1], [0, s5, 0, s5], 0.5);
  const ang = 2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180 / Math.PI;
  check('3.2', `slerp halfway between 0 and 90 deg gives 45 deg (${ang.toFixed(3)})`, Math.abs(ang - 45) < 1e-6);
}
```

| 이름 | 뜻 |
|---|---|
| `F` | 90 Hz 프레임 간격 11.1 ms |
| `A`, `w` | 사인파 진폭 0.10 m, 각주파수 2π·3 rad/s |
| `worst` | 보간값과 참값의 최대 차이(m) |
| `tp`, `shownAt` | 진짜 누름 표본 시각, 지연된 누름이 처음 보인 프레임 시각 |
| `pr` | 등속 예측 결과 |

#### 6.7.5 `app/tests/sim_sticks.js` — 지연 단계별 종단 검사

**`runOnce(delayMs)`** — 실제 `params.js`, `trials.js`, `delay.js`, `hand.js`, `sticks.js`를 브라우저처럼 전역에 올리고(빈 캔버스·문서 껍데기 사용), 봇과 함께 72 Hz로 40초 돌리며 두 오차를 모은다.

원문: `app/tests/sim_sticks.js` (커밋 20ee480, 19–59행)

```js
function runOnce(delayMs) {
  // fresh global state for every run (the scripts keep module-level state)
  global.window = global;
  global.location = { search: `?bot=${BOT}${SMOOTH ? '&smooth=1' : ''}` };
  const ctx2d = new Proxy({}, { get: (o, k) => (k === 'canvas' ? { width: 1024, height: 192 } : () => {}), set: () => true });
  global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
  global.console.table = () => {};
  global.THREE = require(path.join(A, 'js/libs/three.min.js'));
  delete global.CatchTasks;
  for (const f of ['params', 'trials', 'delay', 'hand', 'sticks'])
    vm.runInThisContext(fs.readFileSync(path.join(A, `js/${f}.js`), 'utf8'), { filename: f + '.js' });
  const THREE = global.THREE;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1.5, 0.05, 100);
  camera.position.set(0, 1.6, 0); camera.rotation.set(-0.26, 0, 0, 'YXZ'); camera.updateMatrixWorld();
  const P = Object.assign({}, vm.runInThisContext('DEFAULTS'), { delayMs: delayMs });
  const ctx = { THREE, scene, camera, P, renderer: { xr: { isPresenting: false } }, hand: null, handPlane: null };
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx); const task = CatchTasks.sticks; task.init(ctx); task.setActive(true);

  const lagErr = [], truthErr = [], seqs = [];
  let lastState = null, lastSeq = null;
  for (let t = 0; t < RUN_MS; t += F) {
    ctx.hand = CatchHand.update(ctx, t, null);
    for (const e of ctx.hand.events) lagErr.push(e.t - e.tRaw - delayMs);
    task.update(ctx, t, null);
    const seq = task.seq;
    if (VERBOSE && seq && seq.state !== lastState) { process.stderr.write(`  ${t.toFixed(0).padStart(6)} ms  ${seq.state}
`); lastState = seq.state; }
    if (seq && seq.state === 'DONE' && lastSeq !== seq) {
      lastSeq = seq;
      const res = seq.results(), truth = task.bot.truth;
      for (const r of res) {
        const tr = truth.find(x => x.stick === r.stick);
        if (tr && r.tGrabRaw !== null) truthErr.push(r.tGrabRaw - tr.pressRaw);
      }
      seqs.push({ sum: seq.summary(), res });
    }
  }
  console.log = log;
  return { lagErr, truthErr, seqs };
}
```

| 이름 | 뜻 |
|---|---|
| `lagErr` | 그립 사건마다 `t − tRaw − Δ` (검사 A: 0 이상, 한 프레임 미만이어야 함) |
| `truthErr` | 막대마다 `tGrabRaw − 봇 정답 pressRaw` (검사 B: 한 프레임 안) |
| `seqs` | 끝난 시퀀스의 요약과 막대별 결과 |

**지연 단계별 실행과 판정** — 지연마다 자기 자신을 `--one=Δ`로 새 프로세스에서 다시 실행한다. 앱 스크립트가 최상위에 `const`를 선언해 한 컨텍스트에 두 번 올릴 수 없기 때문이다.

원문: `app/tests/sim_sticks.js` (커밋 20ee480, 63–90행)

```js
const ONE = process.argv.find(a => a.startsWith('--one='));
if (ONE) {
  const r = runOnce(+ONE.slice(6));
  process.stdout.write(JSON.stringify({ lagErr: r.lagErr, truthErr: r.truthErr, all: r.seqs.flatMap(s => s.res), nSeq: r.seqs.length }));
  process.exit(0);
}
const { execFileSync } = require('child_process');
const fmt = a => (a.length ? `${Math.min(...a).toFixed(1)} .. ${Math.max(...a).toFixed(1)}` : '-');
const mean = a => (a.length ? a.reduce((u, v) => u + v, 0) / a.length : NaN);
console.log(`bot ${BOT} ms, ${SMOOTH ? 'smooth (min-jerk 250 ms)' : 'teleport'}, ${HZ} Hz, ${RUN_MS / 1000} s per delay`);
console.log('delay | seq | caught/sticks | first stick grab ms | moving sticks grab ms | A: t-tRaw-delay (ms) | B: tRaw-truth (ms)');
let ok = true;
for (const D of [0, 25, 50, 100]) {
  const args = [__filename, BOT].concat(SMOOTH ? ['smooth'] : [], [`--one=${D}`]);
  const r = JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8', maxBuffer: 64 << 20 }));
  const all = r.all;
  r.seqs = { length: r.nSeq };
  const first = all.filter(x => x.order === 0 && x.rt !== null).map(x => x.rt);
  const moving = all.filter(x => x.order > 0 && x.rt !== null).map(x => x.rt);
  const caught = all.filter(x => x.caught).length;
  const aOk = r.lagErr.length > 0 && r.lagErr.every(e => e >= -1e-6 && e < F);
  const bOk = r.truthErr.length > 0 && r.truthErr.every(e => e >= -1e-6 && e < F);
  ok = ok && aOk && bOk;
  console.log(`${String(D).padStart(5)} | ${String(r.seqs.length).padStart(3)} | ${String(caught).padStart(6)}/${String(all.length).padEnd(6)} | ` +
    `${mean(first).toFixed(1).padStart(19)} | ${mean(moving).toFixed(1).padStart(21)} | ${(fmt(r.lagErr) + (aOk ? ' ok' : ' FAIL')).padStart(20)} | ${fmt(r.truthErr)}${bOk ? ' ok' : ' FAIL'}`);
}
console.log(ok ? 'ALL OK' : 'SOME CHECKS FAILED');
process.exit(ok ? 0 : 1);
```

### 6.8 M2 뒤 조정 (2026-11-30): 막대 80 cm·중력 0.7배

#### 무엇을, 왜
- §6.5의 설계 문제(이동 막대가 0 ms에서도 잡히지 않음)에 따라, 사용자 결정으로 시작값을 **막대 80 cm·중력 0.7배**(잡을 수 있는 시간 약 474 ms)로 바꿨다. 파일럿에서 다듬는다(계획 §14의 3번).
- 막대가 40 cm 길어지면서 두 가지 화면 문제가 생겨 함께 고쳤다(계산 결과).
  - 결과판이 막대 위 끝 위에 있어 헤드셋에서 정면보다 52° 위로 올라가 보이지 않는다.
  - PC 화면에서 막대 위 끝이 시야(±35°) 밖으로 나간다(36°).

#### 바뀐 값과 함수 (코드 원문은 커밋 97d08e2 기준)

**`params.js` 기본값과 슬라이더 범위.** 막대 길이 슬라이더 최대를 0.8에서 1.0 m로 늘렸다(파일럿에서 더 늘릴 여지).

원문: `app/js/params.js` (커밋 97d08e2, 19행)

```js
stickLen: 0.80,     // m (pilot). 0.80 with gScale 0.7: about 474 ms to catch (2026-11-30)
```

원문: `app/js/params.js` (커밋 97d08e2, 22행)

```js
gScale: 0.7,        // gravity scale, same for both tasks (pilot). 0.9 (11-20) -> 0.7 (11-30): moving sticks were uncatchable
```

원문: `app/js/params.js` (커밋 97d08e2, 38행)

```js
['stickLen',      'Stick length (m)',      0.3,  1.0,  0.05,  null],
```

**`main.js` PC 시점.** 처음 내려다보는 각도를 15°에서 6°로 줄여 80 cm 막대 전체가 화면에 들어오게 했다.

원문: `app/js/main.js` (커밋 97d08e2, 56–58행)

```js
// Starts looking 6 degrees down, so that a whole 80 cm stick and its fall fit the screen
// (js/sticks.js DESKTOP_DIST; was 15 degrees for 40 cm sticks).
const look = { yaw: 0, pitch: -0.10, drag: null };
```

**`sticks.js`의 `place(ctx)`** — 한 줄을 더했다: 눈높이 `this.eyeY = pos.y`를 기억해 결과판 높이에 쓴다.

원문: `app/js/sticks.js` (커밋 97d08e2, 271–287행)

```js
place(ctx) {
  const THREE = this.THREE;
  const cam = ctx.renderer.xr.isPresenting ? ctx.renderer.xr.getCamera(ctx.camera) : ctx.camera;
  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  cam.getWorldPosition(pos);
  cam.getWorldDirection(dir);
  dir.y = 0;
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
  dir.normalize();
  const d = ctx.renderer.xr.isPresenting ? DIST : DESKTOP_DIST;
  this.frame.position.set(pos.x + dir.x * d, 0, pos.z + dir.z * d);
  this.frame.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
  this.frame.updateMatrixWorld();
  this.eyeY = pos.y;                       // eye height: the result board is put here (placeBoard)
  const n = new THREE.Vector3(0, 0, 1).applyQuaternion(this.frame.quaternion);
  ctx.handPlane = { point: this.frame.position.clone(), normal: n };
},
```

| 이름 | 뜻 |
|---|---|
| `this.eyeY` (새로 추가) | 배치할 때의 눈 높이(m). 헤드셋이면 머리 높이, PC면 카메라 높이(1.6 m) |

**`sticks.js`의 `placeBoard(handY, len)`** — 결과판을 막대 위가 아니라 **눈높이, 막대 바로 뒤**(막대 평면 z = 0과 뒤판 z = −0.12 사이, z = −0.10)에 둔다. 막대는 굵기 3 cm라 글자를 가는 띠로만 가린다. 아직 눈높이를 모르면(배치 전) 예전처럼 막대 위에 둔다.

원문: `app/js/sticks.js` (커밋 97d08e2, 390–394행)

```js
placeBoard(handY, len) {
  const y = this.eyeY ? this.eyeY - 0.08 : handY - RULES.bottomBelowHand + len + 0.10;
  this.board.position.set(0, y, this.eyeY ? -0.10 : 0.01);
  this.back.position.y = handY + len / 2;
},
```

| 이름 | 뜻 |
|---|---|
| `y` | 결과판 높이 = 눈높이 − 0.08 m (눈높이를 모르면 막대 위 끝 + 0.10 m) |
| z 좌표 | −0.10(막대 뒤, 뒤판 앞). 눈높이를 모르면 0.01(예전 위치) |

#### 검증
- 자체 검사 24 / 24. 검사들은 막대 길이·중력을 직접 정하므로 기본값 변경의 영향을 받지 않는다.
- 파라미터 검사: 새 기본값이 슬라이더 범위 안(0.8 ∈ [0.3, 1.0], 0.7 ∈ [0.5, 1.0]).
- 시뮬레이터(새 기본값):

| Δ | 매끄러운 봇 잡음 | 순간 이동 봇 잡음 | 검사 A·B |
|---|---|---|---|
| 0 | **24/24** (전에는 4/24) | 24/24 | 통과 |
| 25 | 3/18 (첫 막대만) | 24/24 | 통과 |
| 50 | 3/18 (첫 막대만) | 24/24 | 통과 |
| 100 | 4/24 (첫 막대만) | 24/24 | 통과 |

  - 매끄러운 봇은 늘 정확히 456 ms에 잡으므로, 잡을 수 있는 시간(474 ms)을 지연이 넘기는 순간(25 ms부터) 한꺼번에 놓친다. 사람은 잡기 시간이 시행마다 흩어지므로 성공률이 단계적으로 내려갈 것이다.
  - 어림(사람의 이동 막대 잡기 시간을 평균 450 ± 60 ms로 가정): 이동 막대 성공률은 0/25/50/100 ms에서 약 66/49/33/10 %. 첫 막대(210 ± 30 ms)는 100 ms에서도 거의 100 %다. 그래서 **첫 막대는 성공률이 아니라 "잡기 시간이 Δ만큼만 느는가"의 기준선**으로 쓰고, 성공률의 변화는 이동 막대에서 본다(계획 §4.5 개정).
- 화면 위치(계산):

| 위치 | 헤드셋 (눈 1.6 m, 막대 0.40 m 앞) | PC (6° 아래를 봄, 막대 0.95 m 앞) |
|---|---|---|
| 막대 위 끝 (1.97 m) | 정면 위 43° | 화면 중심 위 27° (화면 안) |
| 결과판 | 정면 아래 약 9° | 화면 중심 위 약 1° |
| 막대 아래 끝 (1.17 m) | 정면 아래 47° | 화면 중심 아래 19° |

## 7. M3 — Quest 이식

> **상태 (2026-11-30): 가이드 작성, 7.3의 A–D는 헤드셋 전에 미리 구현(7.7). 헤드셋 확인(7.4)은 아직.** 7.2의 개발자 모드·`adb`·원격 디버깅 절차는 Meta 공식 문서(developers.meta.com, 2026년 7월 갱신본)로 확인했고, 7.6의 ffmpeg 명령에 필요한 `libvorbis`·`silenceremove`가 WSL의 imageio-ffmpeg에 있는 것도 직접 확인했다. 헤드셋을 받으면 7.2(사용자 준비) → 7.3(코드 작업) → 7.4(헤드셋 확인) 순서로 진행한다. 코드를 쓰면 작성 지침대로 7.5 이후에 함수별로 기록한다.

### 7.1 목표와 완료 기준
- 목표: 과제 A를 **Quest 3S 안에서 컨트롤러로** 끝까지 할 수 있게 한다. 지연 버퍼(M2)는 그대로 쓰므로, 진짜 컨트롤러 입력이 들어오면 같은 경로로 늦춰진다.
- 완료 기준(계획 §12): 헤드셋에서 0 ms로 과제 A를 끝까지 할 수 있다. 시간 원천(`predictedDisplayTime` 유무)과 실제 주사율을 확인해 기록한다.
- 범위 밖: 과제 B(상태 메모대로 과제 A 완성 뒤), 기록 저장(M4).

### 7.2 사용자가 할 일 — 헤드셋 연결 (처음 한 번)

| 순서 | 할 일 | 확인 |
|---|---|---|
| 0 | 준비물: Quest 3S(충전), **데이터 전송이 되는** USB-C 케이블, 노트북, 휴대폰의 Meta Horizon 앱, 헤드셋에 로그인된 Meta 계정 | — |
| 1 | **개발자 모드 켜기 (2026-11-30 공식 문서로 확인):** 먼저 developers.meta.com의 개발자 대시보드에서 **팀(조직)에 속하고 계정 인증**을 마쳐야 한다(만 18세 이상, 결제 수단 등록 필요, PayPal 불가). 그다음 휴대폰 Meta Horizon 앱 → 헤드셋 아이콘 → 연결된 헤드셋 선택 → 헤드셋 설정 → 개발자 모드 켜기. 켜지지 않으면 헤드셋을 Wi-Fi에 연결하고 최신으로 업데이트한 뒤 다시 시도. **학교 대여 헤드셋은 이미 켜져 있거나 다른 계정에 묶여 있을 수 있으니, 막히면 조교님께 먼저 묻는다** | 앱에서 개발자 모드 스위치가 켜져 있다. 확실한 확인은 2–3번(USB 디버깅 허용 창, `adb devices`) |
| 2 | USB로 노트북에 연결 → 헤드셋 안에 "USB 디버깅 허용?" 창이 뜨면 **"이 컴퓨터에서 항상 허용"** | — |
| 3 | 노트북 **Windows PowerShell**에서 `adb devices` (WSL에서는 USB가 안 보인다) | 목록에 기기 번호와 `device`. `unauthorized`면 헤드셋을 쓰고 2번의 창을 허용 |
| 4 | `adb reverse tcp:8080 tcp:8080` | 오류 없이 끝남. **케이블을 다시 꽂거나 헤드셋을 재시작하면 다시 실행**해야 한다 |
| 5 | 서버: `cd \\wsl$\Ubuntu\home\smartjim\cse4330_vr_final\app` → `python serve.py` | 주소 안내 줄과 "Ctrl+C to stop." |
| 6 | 노트북 브라우저로 `http://localhost:8080/control.html` | — |
| 7 | 헤드셋의 **Quest 브라우저**에서 `http://localhost:8080/index.html` | 2D 창에 장면과 **ENTER VR** 버튼. 노트북 제어 페이지에 초록 **headset connected** |
| 8 | 경계(Guardian)를 **제자리(stationary)** 모드로 | 서서 팔을 뻗을 공간이 있음 |
| 9 | **ENTER VR** 누르기 | 몰입 화면으로 바뀜 |

**주의할 점**
- WebXR은 `https` 또는 `localhost`에서만 열린다. 노트북의 LAN 주소(`http://192.168…`)로 열면 버튼이 "VR NOT SUPPORTED"가 된다. 그래서 4번(`adb reverse`)으로 헤드셋의 `localhost:8080`을 노트북 서버에 이어 준다.
- URL 뒤에 `?task=0&delayMs=0`처럼 값을 붙이면 그 페이지는 **제어 페이지와 연결되지 않는다**(브라우저에 저장된 값 + URL 값만 씀). 헤드셋에서는 값을 붙이지 말고 제어 페이지로 조절한다.
- **헤드셋의 콘솔 보기(원격 디버깅, 공식 문서로 확인):** 노트북 **Chrome**에서 `chrome://inspect/#devices` → 헤드셋과 브라우저 탭을 찾아 **inspect** → 콘솔에 과제의 시퀀스 결과와 오류가 나온다. 공식 문서는 Chrome 기준이다(Edge의 `edge://inspect`도 같은 Chromium 기능이지만 공식 문서에는 없다). 헤드셋 안에서는 HTML 정보 패널이 보이지 않으므로 확인은 이 콘솔과 제어 페이지로 한다.
- **케이블 없이(선택):** 공식 문서는 Meta Quest Developer Hub(MQDH)로 Wi-Fi ADB를 켜는 방법을 권장한다. 케이블이 거슬리면 그쪽을 쓴다. 이 경우에도 `adb reverse tcp:8080 tcp:8080`은 똑같이 필요하다.
- **헤드셋 없이 미리 보기(선택):** Chrome·Edge 확장 **Immersive Web Emulator**가 헤드셋과 컨트롤러를 흉내 낸다. 7.3의 A–C(컨트롤러 입력, VR 진입 때 다시 보정)를 헤드셋을 받기 전에 대략 확인할 수 있다. 성능·지연·주사율은 실제 헤드셋에서만 알 수 있다.
- 화면 공유(부스 준비 겸): 헤드셋의 "공유 → 캐스트"로 휴대폰·컴퓨터에 띄우거나, `scrcpy`(adb 기반)를 쓴다. M3에서는 되는지만 확인하고, 지연이 적은 쪽은 M8에서 고른다.

### 7.3 코드 작업 (제가 할 일, 순서대로)

| 순서 | 파일 | 할 일 | 완료 확인 |
|---|---|---|---|
| A | `input.js` | **헤드셋 경로 채우기:** `xrFrame.session.inputSources` 중 쓰는 손(`handedness`)을 고르고, `xrFrame.getPose(src.gripSpace, refSpace)`로 위치·회전, `gamepad.buttons[1].value`(그립)로 누름. 손 점은 grip 원점에서 컨트롤러 앞(−z)으로 3 cm(계획 §3.1). 추적이 끊긴 프레임은 `valid: false` | 헤드셋에서 손 공이 컨트롤러를 따라오고, 그립을 쥐면 주황으로 바뀜 |
| B | `params.js` | 쓰는 손 선택 `hand`(0 오른손 / 1 왼손) 추가. 다른 손 입력은 무시 | 제어 페이지에서 바꾸면 바로 반영 |
| C | `main.js`, `sticks.js`, `tricatch.js` | **VR에 들어가면 보정부터 다시:** `sessionstart` 때 켜진 과제의 `setActive(true)`를 다시 불러 PC에서 정한 배치(0.95 m 거리, 0.6 m 밀기)를 버리고, 보정 그립 때 헤드셋 배치(막대 0.40 m)로 놓는다. 세션이 끝날 때도 같은 처리 | VR에 들어가면 "손을 가슴 앞 편한 높이에 두고 그립"이 보임 |
| D | `serve.py`, `main.js`, `control.html` | **헤드셋 상태를 제어 페이지에 보이기:** 헤드셋이 1초마다 상태(시간 원천, 실제 주사율, 프레임 간격, 쓰는 손, 그립 값, 추적 끊김 수, 과제 상태, 소리 출력 지연)를 서버에 보내고, 제어 페이지가 그것을 표시. 지금 중계(`/api/params`)는 숫자만 받으므로 상태 전용 경로(`/api/status`)를 새로 둔다 | 노트북 제어 페이지에 헤드셋 상태 줄이 나옴 |
| E | `hand.js` | 손 표시를 공 대신 장갑 모양(구 + 원기둥)으로 바꿀지 결정. 판정 손 점과 보이는 위치가 일치하는지 확인 | 손 점이 손바닥 가운데쯤에 보임 |
| F | `audio/*.ogg` | (과제 B용, 과제 A 완성 뒤) 녹음 4개 | 7.6 참고 |

### 7.4 헤드셋에서 확인할 것 (M3 확인표)

| 항목 | 방법 | 기대 / 대응 | 기록할 곳 |
|---|---|---|---|
| WebXR 진입 | ENTER VR | 몰입 화면 | — |
| 시간 원천 | 제어 페이지 상태 줄(7.3 D)의 clock | `XRFrame.predictedDisplayTime`이면 좋음. 없으면 애니메이션 루프 시각을 쓰고 보고서에 적음(계획 §13) | 세션 기록(M4), 구현 기록 |
| 실제 주사율 | 상태 줄의 frame rate | 90 Hz 요청이 받아들여졌는지. 72 Hz로 고정되면 프레임 13.9 ms로 보고 | 같음 |
| 프레임 간격 안정 | 상태 줄의 frame ms, 원격 콘솔 | 11–14 ms에서 크게 튀지 않음. 튀면 `setPixelRatio`를 낮춤 | 구현 기록 |
| 그립 값 | 상태 줄의 grip | 0–1 연속값이면 히스테리시스(0.6/0.3) 그대로. 0/1만 나오면 누름 전환만 씀(계획 §13) | 구현 기록 |
| 손 점 위치 | `?ghost=1` 없이, 손 공이 컨트롤러 어디에 보이는지 | 손바닥 가운데쯤. 어긋나면 3 cm 오프셋 조정 | 계획 §3.3 |
| 추적 끊김 | 상태 줄의 추적 끊김 수 | 막대를 잡는 동안 거의 0 | — |
| 과제 A 한 시퀀스 | 보정 → 고리 → 6개 낙하 → 결과판 | 끝까지 진행. 결과판이 눈높이에 보임 | — |
| 막대 거리·높이 | 실제로 서서 해 보기 | 0.40 m가 가깝거나 멀면 값 조정(파일럿 전 시작값) | 계획 §4.1 |
| 지연 체감 | 제어 페이지에서 Delay 0 → 100 | 100에서 손 공이 늦게 따라옴이 뚜렷함 | — |
| 멀미 | 몇 분 해 보기 | 머리에는 지연이 없으므로 어지럽지 않아야 함 | — |
| 원격 콘솔 | `chrome://inspect` | 시퀀스 결과 표가 찍힘, 오류 없음 | — |

### 7.5 문제가 생기면

| 증상 | 원인 | 대응 |
|---|---|---|
| `adb devices`에 안 나옴 | 충전 전용 케이블, 개발자 모드 꺼짐 | 데이터 케이블로 바꾸기, 7.2의 1번 다시 |
| `unauthorized` | 헤드셋에서 USB 디버깅 허용을 안 함 | 헤드셋을 쓰고 허용(항상 허용) |
| 헤드셋 브라우저에서 페이지가 안 열림 | `adb reverse`가 풀림, 서버가 꺼짐 | 7.2의 4·5번 다시 |
| "VR NOT SUPPORTED" | `localhost`가 아닌 주소로 염 | `http://localhost:8080/`으로 열기 |
| 페이지가 혼자 새로고침됨 | 서버가 소스 변경을 감지함 | 실험 중에는 코드를 고치지 않음. 블록 중에는 잠금(M0) |
| 손 공이 안 보임 | 7.3 A 전(지금 상태), 컨트롤러가 꺼짐, 손 추적 모드 | 컨트롤러를 켜고 쥐기. 손 추적이 아니라 컨트롤러를 써야 함 |
| 막대가 엉뚱한 곳에 있음 | PC에서 보정한 배치가 남음 | 7.3 C 전에는 VR에 들어간 뒤 페이지를 새로고침해 보정부터 |
| 소리가 안 남 | 사용자 동작 전 소리 재생 불가 | ENTER VR 버튼을 누르면 풀림(과제 B, 나중) |

### 7.6 (과제 B용, 나중) 색 호출 음성 녹음
- 4개: "노랑", "회색", "빨강", 짧은 삐 소리. 휴대폰이나 노트북으로 녹음한다.
- 앞뒤 무음을 자른다(소리 시작 = 파일 시작). WSL의 conda Python에 imageio-ffmpeg가 있으므로, 예: `python -c "import imageio_ffmpeg,subprocess;f=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([f,'-i','yellow.m4a','-af','silenceremove=start_periods=1:start_threshold=-40dB','-c:a','libvorbis','yellow.ogg'])"`
- `app/audio/`에 넣고, 헤드셋에서 `AudioContext.outputLatency`를 상태 줄로 확인해 기록한다.

### 7.7 헤드셋 전에 미리 만든 것: 7.3 A–D (2026-11-30, 코드 원문은 커밋 2b548fd 기준)

> 헤드셋 없이 만든 것이다. 가짜 WebXR 객체로 검사했고, PC 브라우저에서 상태 표시까지 확인했다. **실제 컨트롤러로 맞는지는 헤드셋에서 7.4 확인표로 확인해야 한다.**

#### 7.7.1 A — `app/js/input.js` 헤드셋 경로

**상수와 상태 통계.**

원문: `app/js/input.js` (커밋 2b548fd, 10–14행)

```js
const HAND_POINT_AHEAD = 0.03;      // m, hand point ahead of the grip origin along -Z (plan §3.3)
const mouse = { ndc: null, down: 0 };
let ray = null, plane = null, hit = null;
// statistics for the headset status line (main.js -> control.html)
const stats = { sources: '', lostFrames: 0, missingHand: 0, lastGrip: null, emulated: false };
```

| 이름 | 뜻 |
|---|---|
| `HAND_POINT_AHEAD` | 손 점을 grip 원점에서 컨트롤러 앞(−Z)으로 0.03 m(계획 §3.3) |
| `stats.sources` | 지금 잡힌 입력 장치 목록(예: `left, right`. 게임패드가 없거나 손 추적이면 표시) |
| `stats.lostFrames` | 쓰는 손 컨트롤러는 있는데 위치를 못 받은 프레임 수(추적 끊김) |
| `stats.missingHand` | 쓰는 손 컨트롤러 자체가 없던 프레임 수 |
| `stats.lastGrip`, `stats.emulated` | 마지막 그립 값(0–1), 위치가 추정값(`emulatedPosition`)이었는가 |

**`qrot(q, v)`** — 벡터 v를 쿼터니언 `{x, y, z, w}`로 돌린다. three.js 없이 계산해 node 검사가 가능하다.

원문: `app/js/input.js` (커밋 2b548fd, 17–21행)

```js
function qrot(q, v) {
  const { x, y, z, w } = q;
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}
```

**`sampleXR(ctx, tFrame, xrFrame)`** — 쓰는 손 컨트롤러의 grip 자세에서 손 점과 그립 값을 만든다.

원문: `app/js/input.js` (커밋 2b548fd, 39–60행)

```js
function sampleXR(ctx, tFrame, xrFrame) {
  const want = ctx.P && ctx.P.hand === 1 ? 'left' : 'right';
  const none = { t: tFrame, valid: false, p: null, q: null, grip: 0, source: `xr-${want}` };
  const ref = ctx.renderer.xr.getReferenceSpace();
  if (!xrFrame || !ref) return none;
  const list = Array.from(xrFrame.session.inputSources || []);
  stats.sources = list.map(s => `${s.handedness}${s.gamepad ? '' : '(no gamepad)'}${s.hand ? '(hand tracking)' : ''}`).join(', ');
  const src = list.find(s => s.handedness === want && s.gripSpace);
  if (!src) { stats.missingHand++; return none; }       // never switch to the other hand silently
  const b = src.gamepad && src.gamepad.buttons;
  const grip = b && b[1] ? b[1].value : 0;
  stats.lastGrip = grip;
  const pose = xrFrame.getPose(src.gripSpace, ref);
  if (!pose) { stats.lostFrames++; return Object.assign(none, { grip }); }
  const pos = pose.transform.position, ori = pose.transform.orientation;
  const ahead = qrot(ori, [0, 0, -HAND_POINT_AHEAD]);
  stats.emulated = !!pose.emulatedPosition;
  return {
    t: tFrame, valid: true, p: [pos.x + ahead[0], pos.y + ahead[1], pos.z + ahead[2]],
    q: [ori.x, ori.y, ori.z, ori.w], grip, source: `xr-${want}`, emulated: !!pose.emulatedPosition,
  };
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `want` | 지역 | `P.hand`가 1이면 `'left'`, 아니면 `'right'` |
| `ref` | 지역 | three.js가 연 기준 공간(`local-floor`). 장면 좌표와 같다 |
| `list` | 지역 | `xrFrame.session.inputSources` 배열 |
| `src` | 지역 | `handedness`가 `want`이고 `gripSpace`가 있는 첫 장치. **없으면 다른 손으로 바꾸지 않고** 무효로 둔다(데이터가 섞이지 않게) |
| `grip` | 지역 | `gamepad.buttons[1].value`(xr-standard 배치의 squeeze). 위치를 못 받아도 읽는다 |
| `pose` | 지역 | `xrFrame.getPose(src.gripSpace, ref)`. `null`이면 추적 끊김 |
| `ahead` | 지역 | grip 자세로 돌린 (0, 0, −0.03). 손 점 = grip 위치 + ahead |
| 반환 | 객체 | `{t, valid, p, q, grip, source: 'xr-right'/'xr-left', emulated}`. `q`는 지연 버퍼가 slerp한다 |

**`sample(ctx, tFrame, xrFrame)`** — 헤드셋 세션이면 `sampleXR`, 아니면 예전과 같은 마우스 손.

원문: `app/js/input.js` (커밋 2b548fd, 63–71행)

```js
function sample(ctx, tFrame, xrFrame) {
  if (ctx.renderer.xr.isPresenting) return sampleXR(ctx, tFrame, xrFrame);
  const hp = ctx.handPlane;
  if (!mouse.ndc || !hp) return { t: tFrame, valid: false, p: null, grip: mouse.down, source: 'mouse' };
  ray.setFromCamera(mouse.ndc, ctx.camera);
  plane.setFromNormalAndCoplanarPoint(hp.normal, hp.point);
  const ok = ray.ray.intersectPlane(plane, hit);
  return { t: tFrame, valid: !!ok, p: ok ? [hit.x, hit.y, hit.z] : null, grip: mouse.down, source: 'mouse' };
}
```

원문: `app/js/input.js` (커밋 2b548fd, 73행)

```js
root.CatchInput = { init, sample, sampleXR, stats, HAND_POINT_AHEAD };
```

#### 7.7.2 B — `app/js/params.js` 쓰는 손

원문: `app/js/params.js` (커밋 2b548fd, 11행)

```js
hand: 0,            // headset controller used as the hand: 0 = right, 1 = left (M3)
```

원문: `app/js/params.js` (커밋 2b548fd, 60행)

```js
['hand', 'Hand', ['Right', 'Left'], ['r', 'l']],
```

| 이름 | 뜻 |
|---|---|
| `hand` | 0 오른손, 1 왼손. 제어 페이지 단축키 `r` / `l` |

#### 7.7.3 C — `app/js/main.js` VR에 들어가고 나올 때 다시 보정

원문: `app/js/main.js` (커밋 2b548fd, 133–143행)

```js
// M3 (2026-11-30): entering or leaving VR starts the active task again from calibration, so a placement
// made on the PC (0.95 m away, scene pushed ahead) is never used in the headset, and the delay buffer
// does not mix desktop and headset samples.
function restartTaskForSession() {
  const m = CatchTasks[activeName];
  if (window.CatchHand && CatchHand.reset) CatchHand.reset();
  if (m && m.setActive) m.setActive(true);
  updateInfo();
}
renderer.xr.addEventListener('sessionstart', restartTaskForSession);
renderer.xr.addEventListener('sessionend', restartTaskForSession);
```

| 이름 | 뜻 |
|---|---|
| `restartTaskForSession()` | 지연 버퍼를 비우고(`CatchHand.reset()`), 켜진 과제의 `setActive(true)`를 다시 불러 보정 단계로 돌린다. 그러면 보정 그립 때 헤드셋 배치(막대 0.40 m, 장면 밀기 없음)로 다시 놓인다 |
| 연결 | `sessionstart`와 `sessionend` 모두. 처음 세션 시작 때 주사율을 요청하는 기존 처리(M0)는 그대로 둔다 |

#### 7.7.4 D — 헤드셋 상태를 제어 페이지에

**`main.js`: 프레임 간격 모으기.**

원문: `app/js/main.js` (커밋 2b548fd, 95행)

```js
const dtWindow = [];   // frame intervals collected for the status line (M3)
```

원문: `app/js/main.js` (커밋 2b548fd, 155행)

```js
if (clock.dtMs !== null) dtWindow.push(clock.dtMs);   // frame intervals of the last second (status line)
```

**`headsetStatus()`, `postStatus(s)`** — 1초마다 상태를 만들어 서버로 보낸다. 헤드셋 안에서는 HTML 정보 패널이 보이지 않으므로, 7.4 확인표는 이것으로 읽는다.

원문: `app/js/main.js` (커밋 2b548fd, 306–329행)

```js
// M3 (2026-11-30): headset status, once a second, to serve.py (/api/status) for the laptop control page.
// Inside the headset the HTML panel cannot be seen, so this is how the checks of guide 7.4 are read.
function headsetStatus() {
  const dts = dtWindow.splice(0);
  const mean = dts.length ? dts.reduce((u, v) => u + v, 0) / dts.length : null;
  const st = window.CatchInput ? CatchInput.stats : {};
  const h = ctx.hand;
  const tri = CatchTasks.tricatch && CatchTasks.tricatch.audioInfo ? CatchTasks.tricatch.audioInfo() : null;
  return {
    presenting: renderer.xr.isPresenting, clock: clock.source, frameRate: clock.frameRate,
    frameMs: mean === null ? null : +mean.toFixed(2), frameMsMax: dts.length ? +Math.max(...dts).toFixed(2) : null,
    frames: dts.length, hand: P.hand === 1 ? 'left' : 'right', inputSources: st.sources || '',
    grip: st.lastGrip, lostFrames: st.lostFrames || 0, missingHand: st.missingHand || 0, emulated: !!st.emulated,
    handValid: !!(h && h.raw && h.raw.valid), handSource: h && h.raw ? h.raw.source : null,
    delayMs: P.delayMs, task: TASK_NAMES[P.task],
    taskStatus: CatchTasks[activeName] && CatchTasks[activeName].status ? CatchTasks[activeName].status() : null,
    audio: tri,
  };
}
function postStatus(s) {
  if (!remote.on) return;
  fetch('api/status', { method: 'POST', body: JSON.stringify(s) }).catch(() => {});
}

```

| 필드 | 뜻 |
|---|---|
| `presenting`, `clock`, `frameRate` | VR 안인가, 시간 원천(`predictedDisplayTime` 여부), 실제 주사율 |
| `frameMs`, `frameMsMax`, `frames` | 지난 1초 프레임 간격의 평균·최대(ms), 프레임 수 |
| `hand`, `inputSources`, `grip`, `lostFrames`, `missingHand`, `emulated` | 쓰는 손, 잡힌 장치, 그립 값, 추적 끊김·손 없음 프레임 수, 위치 추정 여부 |
| `handValid`, `handSource` | 지금 손이 보이는가, 어디서 온 손인가(`mouse`, `xr-right`, `bot`) |
| `delayMs`, `task`, `taskStatus` | 지금 지연, 과제, 과제 상태 줄 |
| `audio` | 과제 B 소리 상태(`tricatch.audioInfo()`) |

**`updateInfo()`** — 위 상태를 만들어 보내고, PC 정보 패널에도 같은 내용(프레임 간격, 입력)을 더 보인다.

원문: `app/js/main.js` (커밋 2b548fd, 330–346행)

```js
function updateInfo() {
  const hs = headsetStatus();
  postStatus(hs);
  const name = TASK_NAMES[P.task];
  const have = TASK_NAMES.map(n => {
    const m = CatchTasks[n];
    return !m ? `${n}: not written` : m.status ? m.status() : `${n}: ready`;
  }).join('\n');
  const fr = clock.frameRate ? `${clock.frameRate} Hz` : (renderer.xr.isPresenting ? 'unknown' : '-');
  document.getElementById('info').textContent =
    `task: ${name}${CatchTasks[name] ? '' : ' (placeholder scene)'}\n${have}\n` +
    `block: ${P.running ? 'running (reload locked)' : 'stopped'}\n` +
    `clock: ${clock.source}${clock.dtMs ? `, frame ${clock.dtMs.toFixed(1)} ms` : ''}\n` +
    `frame rate: ${fr}${hs.frameMs !== null ? `, mean ${hs.frameMs} ms, max ${hs.frameMsMax} ms (${hs.frames} frames/s)` : ''}\n` +
    `input: ${hs.presenting ? `${hs.hand} controller, sources [${hs.inputSources}], grip ${hs.grip}, lost ${hs.lostFrames}, missing ${hs.missingHand}` : 'mouse'}\n` +
    `WebXR: ${'xr' in navigator ? 'available' : 'not available'}${window.isSecureContext ? '' : ' (needs https or localhost)'}`;
}
```

**`tricatch.js`의 `audioInfo()`.**

원문: `app/js/tricatch.js` (커밋 2b548fd, 437–444행)

```js
audioInfo() {
  const c = audio.ctx;
  return {
    state: c ? c.state : 'not started', outputLatency: c && typeof c.outputLatency === 'number' ? c.outputLatency : null,
    baseLatency: c && typeof c.baseLatency === 'number' ? c.baseLatency : null,
    words: COLORS.filter(k => audio.buffers[k]).length, speech: !!window.speechSynthesis,
  };
},
```

| 필드 | 뜻 |
|---|---|
| `state` | Web Audio 상태(`not started` / `suspended` / `running`) |
| `outputLatency`, `baseLatency` | 소리 출력 지연(초). 헤드셋에서 재서 기록한다(7.4) |
| `words` | 해독된 녹음 단어 수(녹음 전에는 0) |

**`serve.py`: 상태 저장소와 `/api/status`.** 지금 중계(`/api/params`)는 숫자만 받으므로 상태 전용 경로를 따로 둔다.

원문: `app/serve.py` (커밋 2b548fd, 38–40행)

```python
# M3: latest headset status (any JSON) posted by the headset page once a second, shown on control.html
headset = {"t": 0.0, "status": None}
MAX_STATUS_BYTES = 64 * 1024
```

원문: `app/serve.py` (커밋 2b548fd, 97–101행)

```python
if u.path == "/api/status":
    with lock:
        age = (time.time() - headset["t"]) if headset["t"] else None
        out = {"age": age, "status": headset["status"]}
    return self._json(out)
```

원문: `app/serve.py` (커밋 2b548fd, 108–124행)

```python
    if path == "/api/status":
        return self._post_status()
    return self._json({"error": "not found"}, 404)

def _post_status(self):
    """M3: the headset page reports its status (clock source, frame rate, controllers, ...)."""
    try:
        body = self._read_json(MAX_STATUS_BYTES)
        if not isinstance(body, dict):
            raise ValueError
    except Exception:
        return self._json({"error": "bad json"}, 400)
    with lock:
        headset["t"] = time.time()
        headset["status"] = body
    return self._json({"ok": True})

```

| 이름 | 뜻 |
|---|---|
| `headset` | 마지막 상태(`status`)와 받은 시각(`t`) |
| `MAX_STATUS_BYTES` | 상태 본문 상한 64 KB |
| `GET /api/status` | `{age: 받은 지 몇 초, status}`. 아직 없으면 `{age: null, status: null}` |
| `POST /api/status` | JSON 객체만 받는다. 아니면 400 `bad json` |

**`control.html`: 상태 상자와 1초 폴링.**

원문: `app/control.html` (커밋 2b548fd, 35행)

```html
<pre id="hs">headset status: (none yet)</pre>
```

원문: `app/control.html` (커밋 2b548fd, 146–171행)

```js
  // M3: headset status posted by the headset page (index.html) once a second; see the M3 guide 7.4
  const hsBox = document.getElementById('hs');
  async function pollStatus() {
    try {
      const r = await fetch('api/status', { cache: 'no-store' });
      const j = await r.json(), s = j.status;
      if (!s) hsBox.textContent = 'headset status: (none yet)';
      else {
        const a = s.audio || {};
        hsBox.textContent =
          `headset status (${j.age === null ? '-' : j.age.toFixed(1) + ' s ago'})
` +
          `  VR: ${s.presenting ? 'in VR' : 'not in VR'} · task ${s.task} · ${s.taskStatus || ''}
` +
          `  clock: ${s.clock} · frame rate: ${s.frameRate || '-'} Hz · frame ${s.frameMs ?? '-'} ms (max ${s.frameMsMax ?? '-'}, ${s.frames}/s)
` +
          `  hand: ${s.hand} · sources [${s.inputSources}] · hand seen: ${s.handValid} (${s.handSource})
` +
          `  grip value: ${s.grip ?? '-'} · tracking lost frames: ${s.lostFrames} · hand missing frames: ${s.missingHand}${s.emulated ? ' · position emulated' : ''}
` +
          `  delay: ${s.delayMs} ms · audio: ${a.state || '-'}, output latency ${a.outputLatency ?? '-'} s, words ${a.words ?? '-'}/3`;
      }
    } catch (e) { hsBox.textContent = 'headset status: serve.py not reachable'; }
    setTimeout(pollStatus, 1000);
  }
  pollStatus();
```

#### 7.7.5 검사

**자체 검사 3개 추가(모두 34개)** — 가짜 WebXR 객체(입력 장치 목록, `getPose`, 게임패드)로 `sampleXR`을 돌린다.

| 확인 내용 | 결과 |
|---|---|
| 오른손 선택. y축으로 90° 돈 grip의 −Z = 세계 −X이므로 손 점이 (−0.03, 1.2, −0.5), 그립 0.8 | 통과 |
| `P.hand = 1`이면 왼손. 돌지 않은 grip에서 손 점이 z로 −0.03 | 통과 |
| 다른 손만 있으면 무효(바꾸지 않음)이고 `missingHand` 증가. 추적이 끊기면 무효지만 그립은 읽고 `lostFrames` 증가 | 통과 |

**서버·브라우저(PC):**
- `GET /api/status` → 처음 `{age: null, status: null}`, 잘못된 본문 → 400.
- 헤드리스 Edge로 연 헤드셋 페이지가 1초마다 상태를 보냄(VR 아님, 마우스, 프레임 16.7 ms, 과제 상태).
- 제어 페이지 상태 상자에 그대로 표시됨.
- 회귀: `sim_sticks.js 200 smooth`, `sim_tricatch.js` 모두 ALL OK.

**확인하지 못한 것(헤드셋 필요):** 실제 컨트롤러의 grip 방향과 손 점 위치, 그립 값이 연속값인지, VR 진입 때 다시 보정되는지, 시간 원천·주사율. 모두 7.4 확인표 항목이다.

### 7.8 헤드셋 첫 확인에서 고친 것: 막대 판 거리와 고리 깜빡임 (2026-12-02, 코드 원문은 커밋 e554696 기준)

**무엇이 문제였나.** 처음 헤드셋으로 해 보니 장면이 너무 가깝고, 초록 고리(출발점)가 처음에 보이지 않았다.
- 막대 판이 머리 앞 0.40 m에 있고, 막대 6개가 12 cm 간격(폭 60 cm)이라 좌우로 약 ±37° 퍼진다.
- 고리는 첫 막대 아래, 보정 손 높이에 생긴다. 손이 눈보다 약 0.4 m 아래면 정면에서 아래로 약 45°다. 정면을 보고 있으면 시야 밖이다.
- 같은 확인에서 입력 장치가 `right(hand tracking), left(hand tracking)`로 나왔다(컨트롤러가 아닌 손 추적). 그립 값이 0이었고 추적 끊김이 49프레임 쌓였다. 실험은 컨트롤러로 한다.

**고른 방법(사용자 결정, 세 안 중 "가").** 보정 그립을 한 손의 깊이에 막대 판을 놓는다(0.30–0.55 m로 제한). 그러면 고리가 처음부터 손이 있던 자리에 생긴다. 보정 전 미리 보기는 0.55 m에 둔다. 고리는 나타날 때 1.2초 동안 깜빡인다.
- 다른 안: 거리를 0.50 m로 고정(팔을 더 뻗어야 하고 고리는 여전히 아래), 안내 화살표만 추가(가까운 느낌은 그대로).
- **왜 측정에 손해가 없나:** 재는 것은 출발점에서 막대까지 가는 시간이다. 그 거리는 좌우 간격(12 cm)과 막대 높이로만 정해지고, 판까지의 깊이와는 무관하다. 사람마다 다른 깊이는 상태 줄(`dist`)에 보이고, M4에서 기록에 넣는다.
- **계획과 다른 점:** 계획 §4.1의 "머리 앞 40 cm 고정"이 "보정 손 깊이(0.30–0.55 m)"로 바뀌었다. PC 배치(0.95 m)는 그대로다.

#### 7.8.1 상수

원문: `app/js/sticks.js` (커밋 e554696, 169–173행)

```js
const DIST = 0.40;          // m, stick plane in front of the head when the hand depth is unknown (plan §4.1)
const DIST_MIN = 0.30, DIST_MAX = 0.55;   // m, limits of the hand-depth stick plane (M3 headset check)
const PREVIEW_DIST = 0.55;  // m, headset, before calibration: 0.40 m looked too close
const FLASH_MS = 1200;      // the home ring pulses this long when it appears
const DESKTOP_DIST = 0.95;  // m, on the PC: farther, so that the hand, ring and falling sticks fit the screen
```

| 이름 | 뜻 |
|---|---|
| `DIST` | 0.40 m. 예전 헤드셋 고정 거리. 이제는 쓰이지 않고 계획 값으로만 남았다 |
| `DIST_MIN`, `DIST_MAX` | 손 깊이로 정한 판 거리의 하한·상한(m). 손을 너무 몸에 붙이거나 뻗어도 이 범위로 자른다 |
| `PREVIEW_DIST` | 0.55 m. 헤드셋에서 보정 전에 막대를 보여 주는 거리 |
| `FLASH_MS` | 1200 ms. 고리가 나타난 뒤 깜빡이는 시간 |
| `DESKTOP_DIST` | 0.95 m. PC 배치(바뀌지 않음) |

#### 7.8.2 과제 상태와 `setActive`

원문: `app/js/sticks.js` (커밋 e554696, 188행)

```js
phase: 'CALIBRATE', handY: 1.2, dist: null, homeT: null, seq: null, seqCount: 0, feedbackUntil: 0, last: null, rng: null, builtLen: null,
```

원문: `app/js/sticks.js` (커밋 e554696, 270–277행)

```js
setActive(on) {
  this.root.visible = on;
  if (on) { this.phase = 'CALIBRATE'; this.seq = null; this.placed = false; this.dist = null; }
  if (this.botFn) {
    if (on) this.ctx.handOverride = this.botFn;
    else if (this.ctx.handOverride === this.botFn) this.ctx.handOverride = null;
  }
},
```

| 이름 | 뜻 |
|---|---|
| `dist` | 지금 판 거리(m). `null`이면 아직 보정 전(미리 보기 거리를 쓴다). `setActive(true)`(과제 켜기, VR 들어가고 나올 때)에서 `null`로 되돌린다 |
| `homeT` | 고리가 나타난(시퀀스가 HOME이 된) 시각(ms). 깜빡임 계산에 쓴다 |

#### 7.8.3 `depthAhead(ctx, p)` — 손이 머리 앞 얼마나 깊이 있나

머리 위치에서 수평 시선 방향으로 잰 점 `p`의 깊이(m)를 돌려준다. 보정 그립 때 한 번 불린다.

원문: `app/js/sticks.js` (커밋 e554696, 280–290행)

```js
depthAhead(ctx, p) {
  const THREE = this.THREE;
  const cam = ctx.renderer.xr.isPresenting ? ctx.renderer.xr.getCamera(ctx.camera) : ctx.camera;
  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  cam.getWorldPosition(pos);
  cam.getWorldDirection(dir);
  dir.y = 0;
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
  dir.normalize();
  return (p[0] - pos.x) * dir.x + (p[2] - pos.z) * dir.z;
},
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `p` | 인자 | 세계 좌표의 점 `[x, y, z]`(m). 보정 그립 사건의 손 위치 |
| `cam` | 지역 | VR이면 three.js의 XR 카메라, 아니면 PC 카메라 |
| `pos`, `dir` | 지역 | 머리 위치, 시선 방향. `dir.y = 0`으로 수평만 남겨 정규화한다(아래를 보고 있어도 깊이가 줄지 않게) |
| 반환 | m | `(p − pos)`를 수평면에서 `dir`에 투영한 값 |

#### 7.8.4 `place(ctx)` — 막대 판을 놓는다

`place()`가 쓰는 거리만 바뀌었다. PC면 0.95 m, 헤드셋이면 `dist`(보정 뒤) 또는 0.55 m(보정 전)다.

원문: `app/js/sticks.js` (커밋 e554696, 294–310행)

```js
place(ctx) {
  const THREE = this.THREE;
  const cam = ctx.renderer.xr.isPresenting ? ctx.renderer.xr.getCamera(ctx.camera) : ctx.camera;
  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  cam.getWorldPosition(pos);
  cam.getWorldDirection(dir);
  dir.y = 0;
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
  dir.normalize();
  const d = !ctx.renderer.xr.isPresenting ? DESKTOP_DIST : this.dist !== null ? this.dist : PREVIEW_DIST;
  this.frame.position.set(pos.x + dir.x * d, 0, pos.z + dir.z * d);
  this.frame.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
  this.frame.updateMatrixWorld();
  this.eyeY = pos.y;                       // eye height: the result board is put here (placeBoard)
  const n = new THREE.Vector3(0, 0, 1).applyQuaternion(this.frame.quaternion);
  ctx.handPlane = { point: this.frame.position.clone(), normal: n };
},
```

| 이름 | 뜻 |
|---|---|
| `d` | 판까지의 거리(m). 위 규칙으로 고른다 |
| `this.frame` | 막대 판. 머리에서 `dir` 방향으로 `d`만큼, 바닥 높이 0, 참가자를 향해 놓인다 |
| `this.eyeY` | 눈높이(m). 결과판 높이에 쓴다 |

#### 7.8.5 `update(ctx, t)`의 보정 부분

보정 그립이 오면 손 높이를 정하고, 헤드셋이면 손 깊이로 `dist`를 정한 뒤 판을 다시 놓는다. 일부(357–377행)만 싣는다.

원문: `app/js/sticks.js` (커밋 e554696, 357–377행)

```js
if (!this.placed) { this.place(ctx); this.placed = true; if (!this.builtLen) this.build(ctx.P.stickLen); }
const hand = ctx.hand || { shown: { valid: false }, events: [], speed: 0 };
const handLocal = hand.shown.valid ? this.toLocal(hand.shown.p) : null;

if (this.phase === 'CALIBRATE') {
  this.layoutIdle(this.handY, ctx.P.stickGap);
  this.text(['손을 가슴 앞 편한 높이에 두고 그립', '(PC: 그 높이에서 클릭)']);
  if (hand.events.length && hand.shown.valid) {
    this.handY = Math.min(1.6, Math.max(0.8, hand.events[0].p[1]));
    // headset: the stick plane goes to the depth of the hand at the calibration grip, so that
    // the home ring appears where the hand already is (it was out of view at 0.40 m)
    if (ctx.renderer.xr.isPresenting) {
      const d = this.depthAhead(ctx, hand.events[0].p);
      this.dist = Math.min(DIST_MAX, Math.max(DIST_MIN, d));
    }
    this.place(ctx);
    this.phase = 'RUN';
    this.newSequence(ctx);
  }
  return;
}
```

| 이름 | 뜻 |
|---|---|
| `hand.events[0].p` | 보정 그립을 누른 순간의 손 위치(세계, m) |
| `handY` | 손 높이(m, 0.8–1.6으로 자름). 고리와 막대 아래 끝의 높이를 정한다(바뀌지 않음) |
| `d` | `depthAhead`로 잰 손 깊이(m). `DIST_MIN`–`DIST_MAX`로 잘라 `dist`에 넣는다 |

#### 7.8.6 `draw(t, handLocal)` — 고리 깜빡임

원문: `app/js/sticks.js` (커밋 e554696, 425–450행)

```js
draw(t, handLocal) {
  const seq = this.seq, len = seq.cfg.len;
  this.placeBoard(this.handY, len);
  this.ring.visible = seq.state === 'HOME' || seq.state === 'FOREPERIOD';
  this.ring.position.set(seq.ring[0], seq.ring[1], seq.ring[2]);
  // pulse when the ring appears, so it is found at once
  if (seq.state !== 'HOME') this.homeT = null;
  else if (this.homeT === null) this.homeT = t;
  const age = this.homeT === null ? Infinity : t - this.homeT;
  const pulse = age < FLASH_MS ? 0.5 + 0.5 * Math.cos(2 * Math.PI * age / 400) : 0;
  this.ring.scale.setScalar(1 + 0.8 * pulse);
  this.ring.material.color.setHex(seq.state === 'FOREPERIOD' ? 0x2f8f57 : pulse > 0.5 ? 0xb8ffd2 : 0x5bd18b);
  seq.sticks.forEach((s, i) => {
    const m = this.meshes[i];
    if (s.status === 'caught') {
      const shown = t - s.tGrab < 500;
      m.visible = shown && !!handLocal;
      if (m.visible) m.position.set(handLocal[0] + s.carry[0], handLocal[1] + s.carry[1] + len / 2, handLocal[2] + s.carry[2]);
      m.material.color.setHex(0x5bd18b);
      return;
    }
    m.visible = s.yBottom + len > 0;
    m.position.set(s.x, s.yBottom + len / 2, 0);
    m.material.color.setHex(s.status === 'missed' ? 0xb85c5c : 0xd8dce3);
  });
},
```

| 이름 | 뜻 |
|---|---|
| `homeT` | HOME 상태가 시작된 시각(ms). HOME이 아니면 `null`로 되돌려, 다음 시퀀스에서 다시 깜빡인다 |
| `age` | 고리가 나타난 뒤 지난 시간(ms) |
| `pulse` | 0–1. 처음 `FLASH_MS` 동안 400 ms 주기의 코사인(0에서 1로 시작), 그 뒤 0 |
| 고리 크기 | `1 + 0.8 × pulse`배. 가장 클 때 반지름 4 cm → 7.2 cm로 보인다. **판정 반지름(`ringR` 4 cm)은 바뀌지 않는다** |
| 고리 색 | 깜빡일 때 밝은 초록(`0xb8ffd2`), 평소 초록(`0x5bd18b`), 대기(FOREPERIOD) 어두운 초록 |

#### 7.8.7 `status()` — 상태 줄에 판 거리

원문: `app/js/sticks.js` (커밋 e554696, 452–457행)

```js
status() {
  if (this.phase === 'CALIBRATE') return 'sticks: waiting for calibration (grip)';
  const s = this.last;
  const d = this.dist !== null ? `, dist ${this.dist.toFixed(2)} m` : '';
  return `sticks: sequence ${this.seqCount}${d}${s ? `, last ${s.caught}/${s.n}` : ''}`;
},
```

| 이름 | 뜻 |
|---|---|
| `d` | 보정 뒤 `, dist 0.42 m` 꼴. 제어 페이지 상태 상자의 `taskStatus`에 보인다 |

#### 7.8.8 검사

| 검사 | 결과 |
|---|---|
| `node app/js/selftest.js` | 34 / 34 통과 |
| `node app/tests/sim_sticks.js 200 smooth` | ALL OK (PC 배치 경로라 거리 변경은 거치지 않음) |
| `node app/tests/sim_tricatch.js` | ALL OK |
| 헤드셋 | 저장하자 페이지가 저절로 새로고침되어 보정 대기 상태가 된 것을 확인. **판 거리와 깜빡임은 헤드셋 재확인 필요** |

### 7.9 헤드셋 첫 확인에서 고친 것 (2026-12-02, 이어서)

7.8 다음에 헤드셋을 쓰며 고친 것 여섯 가지다. 커밋마다 소절 하나이고, 원문은 그 커밋 기준이다. 7.8의 "판 거리 0.30–0.55 m"와 "보정 전 0.55 m 고정"은 아래 7.9.1과 7.9.3에서 다시 바뀌었다.

| 소절 | 무엇 | 커밋 |
|---|---|---|
| 7.9.1 | 머리 자세를 WebXR에서 직접 읽음(막대가 안 보이던 원인) | 1c31dbe |
| 7.9.2 | 막대 굵기 지름 3 → 4 cm(파라미터), 간격 12 → 15 cm | ab6a21f |
| 7.9.3 | 보정 전에 시선이 30° 넘게 벗어날 때만 옮김, 최소 거리 45 cm | e50e8d4 |
| 7.9.4 | 잡기 판정을 앞뒤로 긴 타원으로(앞뒤 7 cm), 손의 좌우·앞뒤 거리 기록 | ac5ffd9 |
| 7.9.5 | 설정창에 공통 설정과 고른 과제의 설정만 보임 | 361e6e5 |
| 7.9.6 | 헤드셋 페이지의 설정 폴링이 멈추지 않게 함 | 83c6fa3 |
| 7.9.7 | 오늘 헤드셋에서 읽은 값(7.4 확인표 일부) | — |

#### 7.9.1 머리 자세를 WebXR에서 직접 읽는다 (1c31dbe)

**문제.** 7.8을 넣은 뒤 헤드셋 스크린샷(23:01)에 바닥 격자만 있고 막대와 안내판이 없었다. 막대 판은 VR에 들어간 첫 프레임에 놓이는데, three.js의 XR 카메라(`renderer.xr.getCamera`)는 그리기를 한 번 해야 자세가 들어온다. 그래서 첫 프레임에는 자세가 원점(단위 행렬)이었다. 판이 바닥 원점 기준의 엉뚱한 곳에 놓였고, 안내판은 눈높이를 0으로 읽어 바닥 아래로 갔다. 처음에 "초록 고리가 안 보인다"고 한 것도 같은 원인이었을 가능성이 크다.

**`headPose(ctx, xrFrame)`** — 머리 위치와 수평 시선 방향을 돌려준다. 헤드셋이면 그 프레임의 `xrFrame.getViewerPose`에서 읽고, 자세가 없으면 `null`이다.

원문: `app/js/sticks.js` (커밋 1c31dbe, 283–301행)

```js
headPose(ctx, xrFrame) {
  const THREE = this.THREE;
  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  if (ctx.renderer.xr.isPresenting) {
    const ref = ctx.renderer.xr.getReferenceSpace();
    const vp = xrFrame && ref ? xrFrame.getViewerPose(ref) : null;
    if (!vp) return null;
    const o = vp.transform.orientation, q = new THREE.Quaternion(o.x, o.y, o.z, o.w);
    pos.set(vp.transform.position.x, vp.transform.position.y, vp.transform.position.z);
    dir.set(0, 0, -1).applyQuaternion(q);
  } else {
    ctx.camera.getWorldPosition(pos);
    ctx.camera.getWorldDirection(dir);
  }
  dir.y = 0;
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
  dir.normalize();
  return { pos, dir };
},
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `xrFrame` | 인자 | 이 프레임의 `XRFrame`. PC에서는 `undefined` |
| `ref` | 지역 | three.js가 연 기준 공간(`local-floor`). 장면 좌표와 같다 |
| `vp` | 지역 | `XRViewerPose`. 세션 첫 프레임 등에서 `null`일 수 있다 |
| `q` | 지역 | 머리 방향 쿼터니언. (0, 0, −1)을 돌려 시선 방향을 얻는다 |
| 반환 | 객체 | `{pos, dir}`. `pos`는 머리 위치(m), `dir`은 y를 0으로 지우고 정규화한 수평 시선 방향 |

**`depthAhead(head, p)`** — 이제 `headPose`의 결과를 받는다.

원문: `app/js/sticks.js` (커밋 1c31dbe, 304–306행)

```js
depthAhead(head, p) {
  return (p[0] - head.pos.x) * head.dir.x + (p[2] - head.pos.z) * head.dir.z;
},
```

**`place(ctx, xrFrame)`** — 자세가 없으면 판을 옮기지 않고 `false`를 돌려준다.

원문: `app/js/sticks.js` (커밋 1c31dbe, 311–324행)

```js
place(ctx, xrFrame) {
  const THREE = this.THREE;
  const head = this.headPose(ctx, xrFrame);
  if (!head) return false;
  const { pos, dir } = head;
  const d = !ctx.renderer.xr.isPresenting ? DESKTOP_DIST : this.dist !== null ? this.dist : PREVIEW_DIST;
  this.frame.position.set(pos.x + dir.x * d, 0, pos.z + dir.z * d);
  this.frame.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
  this.frame.updateMatrixWorld();
  this.eyeY = pos.y;                       // eye height: the result board is put here (placeBoard)
  const n = new THREE.Vector3(0, 0, 1).applyQuaternion(this.frame.quaternion);
  ctx.handPlane = { point: this.frame.position.clone(), normal: n };
  return true;
},
```

| 이름 | 뜻 |
|---|---|
| `head` | `headPose` 결과. `null`이면 바로 `false` |
| `d` | 판 거리(m). PC 0.95, 헤드셋은 `dist`(보정 뒤) 또는 `PREVIEW_DIST`(보정 전) |
| 반환 | 놓았으면 `true`. `update`가 이것으로 `placed`를 정해, 자세가 들어올 때까지 매 프레임 다시 시도한다 |

**`update(ctx, t, xrFrame)`의 앞부분과 보정 부분** (370–394행만 싣는다). `main.js`는 이미 `m.update(ctx, tFrame, xrFrame)`으로 부르고 있어서 세 번째 인자를 받기만 하면 됐다. 이 커밋에서는 보정 전에 매 프레임 `place`를 불러 막대가 시선을 따라오게 했다. 7.9.3에서 이 부분을 다시 바꿨다.

원문: `app/js/sticks.js` (커밋 1c31dbe, 370–394행)

```js
update(ctx, t, xrFrame) {
  if (!this.builtLen) this.build(ctx.P.stickLen);
  if (!this.placed) this.placed = this.place(ctx, xrFrame);
  const hand = ctx.hand || { shown: { valid: false }, events: [], speed: 0 };
  const handLocal = hand.shown.valid ? this.toLocal(hand.shown.p) : null;

  if (this.phase === 'CALIBRATE') {
    // headset: before calibration the sticks follow the gaze, so they are always in view
    if (ctx.renderer.xr.isPresenting) this.place(ctx, xrFrame);
    this.layoutIdle(this.handY, ctx.P.stickGap);
    this.text(['손을 가슴 앞 편한 높이에 두고 그립', '(PC: 그 높이에서 클릭)']);
    if (hand.events.length && hand.shown.valid) {
      this.handY = Math.min(1.6, Math.max(0.8, hand.events[0].p[1]));
      // headset: the stick plane goes to the depth of the hand at the calibration grip, so that
      // the home ring appears where the hand already is (it was out of view at 0.40 m)
      const head = this.headPose(ctx, xrFrame);
      if (ctx.renderer.xr.isPresenting && head) {
        const d = this.depthAhead(head, hand.events[0].p);
        this.dist = Math.min(DIST_MAX, Math.max(DIST_MIN, d));
      }
      this.place(ctx, xrFrame);
      this.phase = 'RUN';
      this.newSequence(ctx);
    }
    return;
```

#### 7.9.2 막대 굵기와 간격 (ab6a21f)

**문제.** "봉이 얇아서 잡았다고 생각했는데 안 되는 경우가 많다"(사용자). 지름 3 cm, 판정은 막대 중심에서 3.5 cm였다.

**`params.js`.** 굵기를 파라미터로 뺐다.

원문: `app/js/params.js` (커밋 ab6a21f, 21–22행)

```js
stickGap: 0.15,     // m (pilot). 0.12 -> 0.15 (12-02): wider with the thicker sticks
stickR: 0.02,       // m, stick radius (pilot). 0.015 -> 0.02 (12-02): grabs that looked right missed
```

원문: `app/js/params.js` (커밋 ab6a21f, 41–42행)

```js
['stickGap',      'Stick gap (m)',         0.08, 0.22, 0.01,  null],
['stickR',        'Stick radius (m)',      0.01, 0.03, 0.0025, null],
```

| 이름 | 뜻 |
|---|---|
| `stickR` | 막대 반지름(m). 1.5 → 2 cm. 판정 범위는 `반지름 + RULES.tolH(2 cm)`라서 3.5 → 4 cm로 함께 커진다 |
| `stickGap` | 막대 간격(m). 12 → 15 cm(전체 폭 75 cm). 이웃한 판정 범위 사이의 빈 간격이 5 → 7 cm로 늘어, 옆 막대를 잘못 잡는 일은 줄어든다. 슬라이더 최대는 18 → 22 cm |

**`build(len, r)`** — 막대 메시를 길이와 반지름으로 만든다. `builtR`에 반지름을 남긴다.

원문: `app/js/sticks.js` (커밋 ab6a21f, 326–338행)

```js
build(len, r) {
  const THREE = this.THREE;
  for (const m of this.meshes) { this.frame.remove(m); m.geometry.dispose(); }
  this.meshes = [];
  for (let i = 0; i < RULES.n; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20),
      new THREE.MeshStandardMaterial({ color: 0xd8dce3, roughness: 0.45 }));
    this.frame.add(m);
    this.meshes.push(m);
  }
  this.builtLen = len;
  this.builtR = r;
},
```

**`newSequence(ctx)`** — 길이나 반지름이 바뀌었으면 다시 만들고, 판정 규칙(`SticksSequence`)에도 반지름을 넘긴다.

원문: `app/js/sticks.js` (커밋 ab6a21f, 354–364행)

```js
newSequence(ctx) {
  const P = ctx.P;
  if (this.builtLen !== P.stickLen || this.builtR !== P.stickR) this.build(P.stickLen, P.stickR);
  // catch zone = radius + RULES.tolH, so a thicker stick is also easier to grab
  this.seq = new SticksSequence({
    len: P.stickLen, radius: P.stickR, gap: P.stickGap, intervalMs: P.stickInterval * 1000, gScale: P.gScale,
    handY: this.handY, rng: this.rng,
  });
  this.seqCount++;
  this.lastText = null;
},
```

**`update`의 첫 줄들** (372–375행). 보정 중에는 슬라이더로 굵기를 바꾸면 바로 다시 만든다. 시퀀스가 도는 중에는 다음 시퀀스부터 바뀐다.

원문: `app/js/sticks.js` (커밋 ab6a21f, 372–375행)

```js
update(ctx, t, xrFrame) {
  // build once; while calibrating also rebuild at once when length or radius is changed
  const P = ctx.P, changed = this.builtLen !== P.stickLen || this.builtR !== P.stickR;
  if (!this.builtLen || (this.phase === 'CALIBRATE' && changed)) this.build(P.stickLen, P.stickR);
```

| 이름 | 뜻 |
|---|---|
| `changed` | 지금 만든 막대의 길이·반지름이 `P`와 다른가 |

#### 7.9.3 보정 전에는 고정, 시선이 30° 넘게 벗어날 때만 옮김. 최소 거리 45 cm (e50e8d4)

**문제.** 7.9.1에서 보정 전에 매 프레임 시선을 따라오게 했더니 "화면에 딱 달라붙은" 것처럼 보였다. 그리고 보정 손 깊이가 0.33 m로 잡혀 판이 처음의 0.40 m보다 가까웠다(맨손 추적으로 손을 몸 쪽에 둔 경우). 사용자가 추천안을 골랐다.

원문: `app/js/sticks.js` (커밋 e50e8d4, 170–171행)

```js
const DIST_MIN = 0.45, DIST_MAX = 0.55;   // m, limits of the hand-depth stick plane. Min 0.30 -> 0.45 (12-02): 0.33 felt stuck to the face
const FOLLOW_DEG = 30;      // deg, before calibration the sticks move back in front only when the gaze is this far off
```

| 이름 | 뜻 |
|---|---|
| `DIST_MIN`, `DIST_MAX` | 판 거리 제한 0.45–0.55 m. 하한이 0.30 m에서 올라갔다 |
| `FOLLOW_DEG` | 30°. 보정 전에 시선과 판 방향의 수평 각도가 이보다 크면 판을 앞으로 다시 놓는다 |

**`offGazeDeg(head)`** — 수평 시선과 머리→판 방향 사이의 각도(°).

원문: `app/js/sticks.js` (커밋 e50e8d4, 305–311행)

```js
offGazeDeg(head) {
  const dx = this.frame.position.x - head.pos.x, dz = this.frame.position.z - head.pos.z;
  const n = Math.hypot(dx, dz);
  if (n < 1e-6) return 180;
  const c = (dx * head.dir.x + dz * head.dir.z) / n;
  return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
},
```

| 이름 | 뜻 |
|---|---|
| `dx`, `dz` | 머리에서 판 중심까지의 수평 벡터(m) |
| `c` | 그 벡터(정규화)와 시선 방향의 내적 = cos(각도) |
| 반환 | 0–180°. 머리가 판 중심 위에 있으면 180(바로 다시 놓게) |

**보정 부분** (390–396행).

원문: `app/js/sticks.js` (커밋 e50e8d4, 390–396행)

```js
if (this.phase === 'CALIBRATE') {
  // headset: before calibration the sticks stay put, and move back in front only when the gaze
  // is more than FOLLOW_DEG away (following every frame looked stuck to the screen)
  if (ctx.renderer.xr.isPresenting) {
    const head = this.headPose(ctx, xrFrame);
    if (head && this.offGazeDeg(head) > FOLLOW_DEG) this.place(ctx, xrFrame);
  }
```

#### 7.9.4 앞뒤로 긴 타원 판정 (ac5ffd9)

**문제.** "원근감이 정확히 잡히지 않아, 잡을 수 있다고 생각한 위치가 그렇지 않다"(사용자). 헤드셋에서는 깊이(앞뒤) 착각이 좌우보다 크다. 세 안(앞뒤만 키운 타원 / 전체 반지름 6 cm / 깊이 단서 추가) 중 사용자가 타원을 골랐다.
- **왜 앞뒤만:** 막대는 좌우로 늘어서 있으므로 좌우를 키우면 옆 막대와 범위가 가까워진다. 깊이 착각으로 놓치는 시행은 지연 효과를 흐리는 잡음이고, 모든 지연 조건에 똑같이 적용되므로 비교는 공정하다.
- **계획과 다른 점:** 계획 §4의 원형 판정(반지름 + 2 cm)이 위에서 본 타원이 됐다.

**규칙 상수** (`RULES`).

원문: `app/js/sticks.js` (커밋 ac5ffd9, 20–22행)

```js
tolH: 0.02,         // m, catch tolerance beyond the radius (pilot) -> 3.5 cm (left-right)
tolZ: null,         // m, front-back catch reach from the stick axis; null = same as left-right.
                    // The task sets it from P.stickTolZ (12-02): depth is misjudged in the headset
```

| 이름 | 뜻 |
|---|---|
| `tolH` | 반지름 밖으로 더 주는 좌우 여유 2 cm(그대로) |
| `tolZ` | 막대 중심에서 앞뒤로 잡히는 거리(m, 전체). `null`이면 좌우와 같다(원). node 검사의 예전 기대값이 그대로 맞도록 기본은 `null`이고, 과제 층이 `P.stickTolZ`로 넣는다 |

**`grab(ev)`** — 그립 사건 하나를 판정한다.

원문: `app/js/sticks.js` (커밋 ac5ffd9, 110–147행)

```js
grab(ev) {
  const c = this.cfg, p = ev.p, tol = c.radius + c.tolH;
  // catch zone seen from above: an ellipse, tol left-right and tolZ front-back (z = depth).
  // horiz(s) is in units of the zone: <= 1 inside. The distance in m is kept for the record.
  const tolZ = c.tolZ === null ? tol : Math.max(tol, c.tolZ);
  const horiz = s => Math.hypot((p[0] - s.x) / tol, p[2] / tolZ);
  const offset = s => ({ h: Math.hypot(p[0] - s.x, p[2]), dx: p[0] - s.x, dz: p[2] });
  const along = s => p[1] >= s.yBottom && p[1] <= s.yBottom + c.len;
  // 1. a falling stick within reach: caught (nearest one)
  let best = null;
  for (const s of this.sticks) {
    if (s.status !== 'falling' || !along(s)) continue;
    const h = horiz(s);
    if (h <= 1 && (!best || h < best.h)) best = { s, h };
  }
  // attempts: the first grab near a dropped stick counts as its attempt (rt even when missed, plan §4.5)
  let attempted = false;
  for (const s of this.sticks) {
    if (s.dropAt === null || ev.t < s.dropAt || ev.t - s.dropAt > c.attemptWindowMs) continue;
    if (s.status === 'caught' || s.attempt) continue;
    if (horiz(s) <= 2) { s.attempt = Object.assign({ t: ev.t, tRaw: ev.tRaw }, offset(s)); attempted = true; }
  }
  if (best) {
    const s = best.s;
    s.status = 'caught';
    s.attempt = Object.assign({ t: ev.t, tRaw: ev.tRaw }, offset(s));
    s.tGrab = ev.t; s.tGrabRaw = ev.tRaw; s.handDist = s.attempt.h;
    s.dropDist = s.y0 - s.yBottom;
    s.carry = [s.x - p[0], s.yBottom - p[1], -p[2]];   // offset from the hand, for drawing
    return 'caught';
  }
  // 2. a stick still hanging: wrong order
  const hanging = this.sticks.find(s => s.status === 'hanging' && along(s) && horiz(s) <= 1);
  // 3. too late for a stick that just went past: its attempt, not a wrong grab
  if (!hanging && attempted) { this.lateGrabs++; return 'late'; }
  this.wrongGrabs.push({ t: ev.t, kind: hanging ? 'hanging' : 'empty', stick: hanging ? hanging.i : null });
  return hanging ? 'hanging' : 'empty';
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `tol` | 지역 | 좌우 반경 = `radius + tolH`(m). 헤드셋 기본 4 cm |
| `tolZ` | 지역 | 앞뒤 반경(m). `tol`보다 작으면 `tol`로 올린다(타원이 원보다 작아지지 않게) |
| `horiz(s)` | 지역 함수 | 타원 단위 거리 √((dx/tol)² + (dz/tolZ)²). 1 이하면 범위 안 |
| `offset(s)` | 지역 함수 | 기록용 실제 거리 `{h, dx, dz}`(m). `h`는 수평 거리, `dx` 좌우, `dz` 앞뒤(판 앞쪽이 +) |
| 잡힘 | 규칙 | 떨어지는 막대 중 높이가 맞고 `horiz ≤ 1`인 가장 가까운 것 |
| 시도 | 규칙 | 떨어진 지 1 s 안에 `horiz ≤ 2`(타원의 두 배) 안에서 쥐면 그 막대의 시도(놓쳐도 잡기 시간이 남는다) |
| `hanging` | 지역 | 아직 매달린 막대를 범위 안에서 쥔 경우(순서 틀림). 같은 타원을 쓴다 |

**`results()`** — 막대마다 결과. `handDx`, `handDz`를 더했다. 파일럿에서 앞뒤 7 cm가 적당했는지 이 값으로 본다(파일 기록은 M4).

원문: `app/js/sticks.js` (커밋 ac5ffd9, 150–158행)

```js
results() {
  return this.sticks.slice().sort((a, b) => a.order - b.order).map(s => ({
    stick: s.i, order: s.order, tDrop: s.dropAt,
    tGrabDelayed: s.attempt ? s.attempt.t : null, tGrabRaw: s.attempt ? s.attempt.tRaw : null,
    rt: s.attempt ? s.attempt.t - s.dropAt : null,
    caught: s.status === 'caught', dropDist: s.dropDist, handDist: s.attempt ? s.attempt.h : null,
    handDx: s.attempt ? s.attempt.dx : null, handDz: s.attempt ? s.attempt.dz : null,   // m, left-right / front-back
  }));
}
```

**과제 층 연결** (376행)과 **`params.js`**.

원문: `app/js/sticks.js` (커밋 ac5ffd9, 376행)

```js
len: P.stickLen, radius: P.stickR, tolZ: P.stickTolZ, gap: P.stickGap, intervalMs: P.stickInterval * 1000, gScale: P.gScale,
```

원문: `app/js/params.js` (커밋 ac5ffd9, 22행)

```js
stickTolZ: 0.07,    // m, front-back catch reach from the stick axis (pilot, 12-02); left-right stays radius + 2 cm
```

원문: `app/js/params.js` (커밋 ac5ffd9, 44행)

```js
['stickTolZ',     'Depth tolerance (m)',   0.04, 0.12, 0.005, null],
```

| 이름 | 뜻 |
|---|---|
| `stickTolZ` | 앞뒤 판정 거리 7 cm(파일럿 값). 슬라이더 `Depth tolerance (m)` 4–12 cm |

**자체 검사 추가(모두 35개).** `runScripted`에 `offsetZ`(앞뒤로 비켜 쥠)와 `cfg`(규칙 덮어쓰기)를 더했다.

원문: `app/js/selftest.js` (커밋 ac5ffd9, 16–40행)

```js
function runScripted({ reactMs, offsetX = 0, offsetZ = 0, len = 0.40, gap = 0.12, seed = 1, extra = null, maxMs = 30000, cfg = {} }) {
  const T = root.CatchTrials;
  const seq = new root.SticksSequence(Object.assign({ len, gap, intervalMs: 800, gScale: 1, handY: 1.2, rng: T.mulberry32(seed) }, cfg));
  let p = seq.ring.slice();
  const pending = [];
  for (let t = 0; t < maxMs && seq.state !== 'DONE'; t += FRAME) {
    const events = [];
    if (seq.state === 'ACTIVE') {
      for (const s of seq.sticks) {
        if (s.dropAt !== null && !s._planned) { s._planned = true; pending.push({ at: s.dropAt + reactMs, s }); }
      }
      for (let k = pending.length - 1; k >= 0; k--) {
        if (t >= pending[k].at) {
          const s = pending[k].s;
          p = [s.x + offsetX, 1.2, offsetZ];
          events.push({ t, tRaw: t, p: p.slice() });
          pending.splice(k, 1);
        }
      }
    }
    if (extra) extra(seq, t, events, p);
    seq.step(t, { p, speed: 0, events });
  }
  return seq;
}
```

원문: `app/js/selftest.js` (커밋 ac5ffd9, 82–90행)

```js
// 6b. headset settings (12-02): radius 2 cm -> 4 cm left-right, depth reach 7 cm front-back
const hs = { radius: 0.02, tolZ: 0.07 };
const z6 = runScripted({ reactMs: 200, offsetZ: 0.06, cfg: hs }).results();
const x5 = runScripted({ reactMs: 200, offsetX: 0.05, cfg: hs }).results();
const zx = runScripted({ reactMs: 200, offsetX: 0.03, offsetZ: 0.05, cfg: hs }).results();
check('4.4', 'elliptic zone (4 cm left-right, 7 cm front-back): 6 cm in front catches, 5 cm beside does not, ' +
  '(3, 5) cm outside the ellipse does not; handDz recorded',
  z6.every(r => r.caught && Math.abs(r.handDz - 0.06) < 1e-9 && Math.abs(r.handDx) < 1e-9) &&
  x5.every(r => !r.caught) && zx.every(r => !r.caught));
```

| 확인 내용 | 결과 |
|---|---|
| 반지름 2 cm, 앞뒤 7 cm: 앞으로 6 cm에서 쥐면 잡힘, `handDz` = 0.06, `handDx` = 0 | 통과 |
| 옆으로 5 cm에서 쥐면 안 잡힘(좌우 4 cm) | 통과 |
| (옆 3, 앞 5) cm: (3/4)² + (5/7)² = 1.07 > 1이라 안 잡힘 | 통과 |

#### 7.9.5 설정창: 공통 설정과 고른 과제의 설정만 보임 (361e6e5)

**`params.js`의 `TASK_OF`** — 한 과제에만 쓰는 슬라이더 목록. 여기 없는 것(지연, 참가자, 평점, 연습 횟수, 중력 배율)은 공통이라 늘 보인다. 중력 배율은 두 과제가 같은 값을 쓰기로 했으므로(계획 §14) 공통이다.

원문: `app/js/params.js` (커밋 361e6e5, 54–59행)

```js
// Sliders that belong to one task (P.task: 0 = A, 1 = B). control.html shows only the chosen
// task's ones; sliders not listed (delay, participant, gravity scale, ...) are shared and always shown.
const TASK_OF = {
  trialsA: 0, stickLen: 0, stickGap: 0, stickR: 0, stickTolZ: 0, stickInterval: 0,
  trialsB: 1, throwDist: 1, flightT: 1, spinRps: 1, callDelay: 1, tipTol: 1,
};
```

**`control.html`.** 과제·손 선택을 슬라이더 위로 옮기고, 어느 묶음이 보이는지 한 줄로 쓴다.

원문: `app/control.html` (커밋 361e6e5, 37–39행)

```html
<div class="toggles" id="toggles"></div>
<div id="shown"></div>
<div id="sliders"></div>
```

원문: `app/control.html` (커밋 361e6e5, 75행, 79–87행)

```js
ui[key].row = row;
// show the shared sliders and the chosen task's ones only (TASK_OF in params.js)
const TASK_NAMES = ['A drop sticks', 'B 3-color catch'];
const showTask = () => {
  SLIDERS.forEach(([key]) => {
    const t = TASK_OF[key];
    ui[key].row.style.display = t === undefined || t === P.task ? '' : 'none';
  });
  document.getElementById('shown').textContent = `Settings: shared + task ${TASK_NAMES[P.task] || P.task}`;
};
```

원문: `app/control.html` (커밋 361e6e5, 106행, 112행)

```js
ui[key].pick = i => { P[key] = i; ui[key](i); if (key === 'task') showTask(); push(); };
const refresh = () => { for (const k in ui) ui[k](P[k]); showTask(); };
```

| 이름 | 뜻 |
|---|---|
| `ui[key].row` | 슬라이더 한 줄의 DOM. 숨기고 보일 때 쓴다 |
| `showTask()` | `TASK_OF[key]`가 없거나 `P.task`와 같으면 보이고, 아니면 숨긴다. 맨 위 한 줄(`#shown`)을 고친다 |
| 불리는 때 | `refresh()`(처음, 서버 값을 받을 때)와 과제를 직접 고를 때(`pick`). 숨긴 슬라이더의 값은 그대로 유지된다 |

헤드리스 Edge로 열어 확인했다. 서버의 과제 값이 B였고, A 슬라이더 6개가 숨겨지고 B 슬라이더가 보였다. A 화면은 서버 값을 바꾸면 헤드셋 과제도 바뀌므로 직접 보지 않았다.

#### 7.9.6 헤드셋 페이지의 설정 폴링이 멈추지 않게 (83c6fa3)

**문제.** 설정창에서 과제 B를 골라도 헤드셋은 막대 과제 그대로였다. 서버의 `viewerAge`(헤드셋이 마지막으로 설정을 받아 간 뒤 지난 시간)가 261 s였다. 그런데도 1초 상태 보고(`/api/status`)는 계속 왔다. `poll()`은 끝날 때 `setTimeout`으로 다음 자신을 예약하는 사슬이었다. 요청 하나가 응답 없이 멈추자 `finally`에 닿지 않아 사슬이 끊겼다. 상태 보고는 `setInterval`이라 살아 있었다.

**`fetchT` 와 상태.**

원문: `app/js/main.js` (커밋 83c6fa3, 268–278행)

```js
const remote = { on: false, ver: -1, rev: null, pending: false, inflight: false };
// Every request gives up after FETCH_MS. In the headset (12-02) one request never answered, so the
// setTimeout chain of poll() stopped for good while the 1 s status kept going: the page stopped
// taking parameters (task B chosen on the laptop, sticks still shown). Now a 100 ms ticker starts
// poll() whenever none is running, and a hung request is aborted.
const FETCH_MS = 2000;
const fetchT = (url, opt = {}) => {
  const ac = new AbortController(), id = setTimeout(() => ac.abort(), FETCH_MS);
  return fetch(url, Object.assign({ signal: ac.signal }, opt)).finally(() => clearTimeout(id));
};
const status = document.getElementById('remote');
```

| 이름 | 뜻 |
|---|---|
| `remote.inflight` | `poll()`이 도는 중인가. 두 개가 겹치지 않게 한다 |
| `FETCH_MS` | 2000 ms. 이보다 오래 응답이 없으면 요청을 끊는다(`AbortController`) |
| `fetchT(url, opt)` | 시간 제한이 있는 `fetch`. 설정 받기·보내기, 상태 보내기 모두 이것을 쓴다 |

**`push()`, `poll()`.**

원문: `app/js/main.js` (커밋 83c6fa3, 280–286행)

```js
function push() {
  if (!remote.on) return;
  remote.pending = true;
  fetchT('api/params', { method: 'POST', body: JSON.stringify(P) })
    .then(r => r.json()).then(s => { remote.ver = s.ver; })
    .catch(() => {}).finally(() => { remote.pending = false; });
}
```

원문: `app/js/main.js` (커밋 83c6fa3, 288–312행)

```js
async function poll() {
  remote.inflight = true;
  try {
    const r = await fetchT('api/params?viewer=1', { cache: 'no-store' });
    if (!r.ok) return;
    const s = await r.json();
    if (!remote.on) { remote.on = true; status.textContent = 'linked to serve.py (control.html)'; }
    if (remote.rev === null) remote.rev = s.rev;
    else if (s.rev !== remote.rev) {
      if (!P.running) { location.reload(); return; }
      status.textContent = 'sources changed: reload after this block';
    }
    if (s.ver === 0) push();                               // server empty: give it ours
    else if (s.ver > remote.ver && !remote.pending) {
      remote.ver = s.ver;
      for (const k in s.params) {
        if (k in setters && s.params[k] !== P[k]) setters[k](s.params[k], true);
      }
    }
  } catch (e) {
    if (remote.on) status.textContent = 'serve.py not reachable';
  } finally {
    remote.inflight = false;
  }
}
```

**시작과 100 ms 박동** (313–317행). 사슬 대신 `setInterval`이 100 ms마다 `poll()`이 쉬고 있으면 새로 시작한다. 처음 연결이 안 되면(`remote.on`이 거짓) 예전처럼 다시 시도하지 않는다.

원문: `app/js/main.js` (커밋 83c6fa3, 313–317행)

```js
if (urlOverrides) status.textContent = 'URL parameters: not linked to serve.py';
else {
  poll();
  setInterval(() => { if (remote.on && !remote.inflight) poll(); }, 100);
}
```

**상태 보내기** (340행).

원문: `app/js/main.js` (커밋 83c6fa3, 340행)

```js
fetchT('api/status', { method: 'POST', body: JSON.stringify(s) }).catch(() => {});
```

**한계.** 이미 폴링이 멈춘 예전 페이지는 저절로 새로고침되지 않는다(새로고침도 폴링이 한다). 이 수정을 받으려면 헤드셋 페이지를 한 번 직접 새로고침해야 한다.

#### 7.9.7 오늘 헤드셋에서 읽은 값 (7.4 확인표 일부)

| 항목 | 값 | 판단 |
|---|---|---|
| 시간 원천 | `XRFrame.predictedDisplayTime` | 계획대로 |
| 주사율 | 90 Hz 요청 → 90 Hz, 프레임 간격 11.11 ms(최대 11.12) | 계획대로 |
| 2D 창일 때 | 13.3 ms(약 75 Hz), 나중에 11.1 ms | 참고 |
| 입력 장치 | `right(hand tracking), left(hand tracking)` | **컨트롤러가 아니라 맨손 추적이었다.** 그립 값 0, 추적 끊김 26–49프레임. 컨트롤러로 다시 확인해야 한다 |
| 소리 | Web Audio `running`, 출력 지연 0.032 s, 기본 지연 0.004 s | 과제 B 기록용 |
| 음성 합성 | 없음(`speech: false`) | 과제 B는 녹음 파일이 필요하다 |
| 보정 판 거리 | 0.33 m(7.9.3 전), 0.53 m(뒤) | 0.45–0.55 m 안 |
| 과제 A 한 시퀀스 | 6개 중 2개, 5개 잡음(맨손) | 컨트롤러로 다시 |

**아직 확인하지 못한 것:** 컨트롤러의 grip 방향과 손 점 위치, 그립 값이 연속값인지, 7.9.1–7.9.6을 헤드셋에서 다시 본 결과.

#### 7.9.8 색 호출 소리: 임시 합성 음성 (2026-12-02)

**문제.** 과제 B에서 색을 말하는 소리가 들리지 않았다. Quest 브라우저에는 음성 합성(`speechSynthesis`)이 없고(7.9.7), `app/audio/*.ogg`는 0바이트 빈 자리 파일이었다. 그래서 `audio.schedule`이 `'none'`을 돌려주고 아무 소리도 나지 않았다. 코드는 바꾸지 않았고 파일만 채웠다.

**만든 방법(임시).** 사용자 녹음(7.6) 전까지 쓸 임시 파일이다.
1. 노트북 Windows의 한국어 음성 `Microsoft Heami Desktop`(System.Speech, 말 빠르기 `Rate = 2`)로 "노랑", "회색", "빨강"을 WAV로 만들었다.
2. WSL의 ffmpeg(imageio-ffmpeg)로 앞뒤 무음(−45 dB 아래)을 잘라 48 kHz 모노 Vorbis로 바꿨다. **앞 무음을 자르는 이유:** 소리는 `src.start(호출 시각)`에 시작한다. 파일 앞에 무음이 있으면 실제 단어가 그만큼 늦게 들려 반응 시간이 길게 재진다.

| 파일 | 길이 | 크기 |
|---|---|---|
| `app/audio/yellow.ogg` (노랑) | 0.35 s | 6.8 KB |
| `app/audio/gray.ogg` (회색) | 0.23 s | 5.7 KB |
| `app/audio/red.ogg` (빨강) | 0.36 s | 7.1 KB |

**남은 것.** 서버는 소리 파일을 소스 변경으로 감시하지 않는다(`serve.py`의 `source_rev`는 `.js/.frag/.vert/.html`만 본다). 그래서 파일을 바꾼 뒤에는 헤드셋 페이지를 새로고침해야 한다. 이번에는 `index.html`의 수정 시각만 바꿔 새로고침시켰다. 헤드셋에서 실제로 들리는지, 상태의 `words`가 3인지는 VR에 들어간 뒤 확인한다. "회색"은 0.23 s로 짧아 끝소리가 잘렸을 수 있다. 본 실험 전에 사람 목소리로 다시 녹음한다(7.6).

#### 7.9.9 과제 B 채점 완화: 물체 + 색 두 단계, 초당 1바퀴, 시간 창 100 ms (2026-12-03, 커밋 b72d8cf)

**문제.** 헤드셋에서 해 보니 과제 B가 너무 어려웠다(사용자). 예전 채점에서는 쥐기 직전 40 ms 안에 **부른 색의 팔 끝**이 화면 속 손에서 6 cm 안에 들어와야 성공이었다. 팔 끝은 회전(초당 2바퀴)과 비행이 겹쳐 초속 3.5–4 m로 움직이므로, 6 cm 안에 머무는 시간이 한 프레임 남짓이었다.

**고른 것(사용자, 추천 1·2·3).** 예전 채점도 설정창에서 고를 수 있게 남겼다.

| 항목 | 예전 | 새 기본 | 설정창 |
|---|---|---|---|
| 채점 방식 | 부른 팔 끝이 `tipTol`(6 cm) 안 | **두 단계:** 물체 중심에서 `objTol`(15 cm) 안이면 잡음, 쥐는 순간 손에 가장 가까운 팔 끝이 부른 색이면 색도 맞음 | `B scoring`(`j` 예전 / `k` 새) |
| 회전 | 초당 2바퀴 | **초당 1바퀴** | `Spin (rev/s)` |
| 판정 시간 창 | 40 ms | **100 ms** | `B grab window (ms)` |
| 물체 반경 | — | 15 cm | `Object radius (m)` |

예전 설정으로 돌리려면 `B scoring`을 `Tip only (old)`, `Spin`을 2, `B grab window`를 40으로 둔다. 결과 네 칸(성공 / 색 오류 / 빗나감 / 놓침)은 두 방식에서 같다. **측정값(색 호출부터 그립까지의 시간)은 채점 방식과 무관하다.** 그립을 쥔 시각으로 재기 때문이다. 채점은 어느 시행을 "성공"으로 칠지만 바꾼다.

**`params.js`.**

원문: `app/js/params.js` (커밋 b72d8cf, 28–31행)

```js
spinRps: 1.0,       // rev/s (pilot). 2.0 -> 1.0 (12-03): task B was too hard; 2.0 is the old setting
bScoring: 1,        // task B scoring: 0 = called tip within tipTol (old, strict), 1 = object + color (12-03)
objTol: 0.15,       // m, scoring 1: the hand within this of the object center counts as caught
bWindowMs: 100,     // ms, task B grab window (judgment b). 40 = old setting
```

원문: `app/js/params.js` (커밋 b72d8cf, 55–56행)

```js
['objTol',        'Object radius (m)',     0.08, 0.25, 0.01,  null],
['bWindowMs',     'B grab window (ms)',    20,   200,  10,    null],
```

원문: `app/js/params.js` (커밋 b72d8cf, 63행)

```js
trialsB: 1, throwDist: 1, flightT: 1, spinRps: 1, callDelay: 1, tipTol: 1, objTol: 1, bWindowMs: 1, bScoring: 1,
```

원문: `app/js/params.js` (커밋 b72d8cf, 77행)

```js
['bScoring', 'B scoring', ['Tip only (old)', 'Object + color'], ['j', 'k']],
```

| 이름 | 뜻 |
|---|---|
| `spinRps` | 회전(초당 바퀴). 2 → 1 |
| `bScoring` | 0 예전(팔 끝), 1 두 단계(물체 + 색). 선택지라 단축키 `j`/`k`. `TASK_OF`에 넣어 과제 B를 고를 때만 보인다 |
| `objTol` | 두 단계 채점에서 "잡음"으로 치는 손–물체 중심 거리(m). 팔 끝까지 0.13 m이므로 15 cm면 물체 전체와 그 바로 바깥이다 |
| `bWindowMs` | 판정 시간 창(ms). 쥐기 직전 이 시간 안의 프레임 중 가장 가까웠던 거리를 쓴다 |

**`tricatch.js` 규칙 상수.** node 검사가 예전 기대값으로 그대로 돌도록 규칙 층의 기본은 예전 방식(`scoring: 0`, 40 ms)이고, 과제 층이 `P`의 값을 넘긴다.

원문: `app/js/tricatch.js` (커밋 b72d8cf, 60–66행)

```js
grabWindowMs: 40,           // judgment (b): the called tip only has to come within tipTol of the shown
                            // hand at some frame in the last 40 ms before the press (hand closing time).
                            // The task sets it from P.bWindowMs (12-03: 100 ms)
scoring: 0,                 // 0: called tip within tipTol (strict, as before). 1 (12-03, the task's default
                            // via P.bScoring): caught = hand within objTol of the object center in the
                            // window; color = the tip nearest the hand at the press
objTol: 0.15,               // m, scoring 1
```

**`step(t, hand)`** — 매 프레임 물체를 움직이고, 그립 사건이 오면 판정한다.

원문: `app/js/tricatch.js` (커밋 b72d8cf, 144–184행)

```js
step(t, hand) {
  if (this.state === 'DONE') return;
  if (t < this.tHoldEnd) { this.state = 'HOLD'; this.p = this.handPos(this.armAngle(t)); return; }
  if (t < this.tRelease) { this.state = 'WIND'; this.p = this.handPos(this.armAngle(t)); return; }
  if (this.state !== 'FLIGHT') { this.state = 'FLIGHT'; this.lastT = this.tRelease; this.q = this.q0.slice(); }
  // integrate the orientation with the angular velocity, as with a gyroscope:
  //   q <- exp(omega_world * dt / 2) (x) q      (exact for a constant omega)
  const dt = (t - this.lastT) / 1000;
  if (dt > 0) this.q = qnorm(qmul(qaxis(this.axis, this.omega * dt), this.q));
  this.lastT = t;
  this.p = this.posAt(t);
  const called = this.tipOf(this.color);
  if (hand.raw) this.minDistRaw = Math.min(this.minDistRaw, dist(hand.raw, called));
  const W = this.cfg.grabWindowMs;
  if (hand.p) this.hist.push({ t, d: this.tips().map(tp => dist(hand.p, tp)), c: dist(hand.p, this.p) });
  while (this.hist.length && this.hist[0].t < t - W - 50) this.hist.shift();
  for (const ev of hand.events) {                  // the first grab during the flight decides (plan §5.6)
    if (this.outcome) break;
    const d = this.tips().map(tp => dist(ev.p, tp));                  // at the press itself
    const dc = dist(ev.p, this.p);                                     // to the object center
    // judgment (b): smallest distance to each tip (and to the center) over the frames of the last W ms
    const win = this.hist.filter(h => h.t >= ev.t - W && h.t <= ev.t).concat([{ d, c: dc }]);
    const dWin = [0, 1, 2].map(k => Math.min(...win.map(x => x.d[k])));
    const cWin = Math.min(...win.map(x => x.c));
    let nearest;
    if (this.cfg.scoring === 1) {
      // two steps: caught if the hand came within objTol of the center; the color is the tip
      // nearest the hand at the press
      nearest = d.indexOf(Math.min(...d));
      this.outcome = cWin > this.cfg.objTol ? 'near_miss' : nearest === this.color ? 'success' : 'color_error';
    } else {
      nearest = dWin.indexOf(Math.min(...dWin));
      this.outcome = dWin[nearest] > this.cfg.tipTol ? 'near_miss' : nearest === this.color ? 'success' : 'color_error';
    }
    this.grab = { tGrabDelayed: ev.t, tGrabRaw: ev.tRaw, dCalled: d[this.color], dNearest: d[nearest], nearest,
      dCalledWin: dWin[this.color], dNearestWin: dWin[nearest], dCenter: dc, dCenterWin: cWin,
      vTip: this.tipVel(this.color, t), carry: [this.p[0] - ev.p[0], this.p[1] - ev.p[1], this.p[2] - ev.p[2]] };
  }
  if (this.outcome) { this.state = 'DONE'; return; }
  if (this.p[2] > this.cfg.endZ || this.p[1] < this.cfg.endY) { this.outcome = 'no_grab'; this.state = 'DONE'; }
}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `this.hist` | 상태 | 최근 프레임 `{t, d, c}`. `d`는 손–팔 끝 셋의 거리, **`c`는 손–물체 중심 거리(새로 추가)**(m) |
| `W` | 지역 | 판정 시간 창(ms) = `cfg.grabWindowMs` |
| `d`, `dc` | 지역 | 쥐는 순간 손–팔 끝 거리 셋, 손–중심 거리(m) |
| `win` | 지역 | 창 안의 프레임과 쥐는 순간 |
| `dWin`, `cWin` | 지역 | 창 안에서 팔 끝마다의 최소 거리, 중심까지의 최소 거리(m) |
| `nearest` | 지역 | 두 단계 채점에서는 **쥐는 순간** 가장 가까운 팔 끝(색 판단). 예전 채점에서는 창 안 최소 거리가 가장 작은 팔 끝 |
| `outcome` | 상태 | 두 단계: `cWin > objTol`이면 빗나감, 아니면 `nearest`가 부른 색이면 성공, 다르면 색 오류. 예전: `dWin[nearest] > tipTol`이면 빗나감 |
| `grab.dCenter`, `grab.dCenterWin` | 상태 | 기록용 중심 거리(쥐는 순간, 창 안 최소) |

**왜 색은 "쥐는 순간 가장 가까운 팔 끝"인가.** 창 안 최소 거리로 색을 고르면, 지나가던 다른 팔 끝이 창 안의 한 프레임에서 손에 스쳐도 그 색이 될 수 있다. 쥐는 순간의 손 위치로 고르는 것이 "어느 색 쪽을 잡았나"라는 뜻에 더 가깝다.

**`result()`** — 시행 기록에 `scoring`, `objTol`, `dCenter`, `dCenterWin`을 더했다.

원문: `app/js/tricatch.js` (커밋 b72d8cf, 187–200행)

```js
result() {
  const g = this.grab;
  return {
    color: COLORS[this.color], tRelease: this.tRelease, tCall: this.tCall, flightT: this.cfg.flightT,
    spin: this.omega, target: this.pT.slice(), outcome: this.outcome,
    tGrabDelayed: g ? g.tGrabDelayed : null, tGrabRaw: g ? g.tGrabRaw : null,
    grabFromCall: g ? g.tGrabDelayed - this.tCall : null,
    dCalled: g ? g.dCalled : null, dNearest: g ? g.dNearest : null, nearestColor: g ? COLORS[g.nearest] : null,
    dCalledWin: g ? g.dCalledWin : null, grabWindowMs: this.cfg.grabWindowMs,
    scoring: this.cfg.scoring, objTol: this.cfg.objTol,
    dCenter: g ? g.dCenter : null, dCenterWin: g ? g.dCenterWin : null,
    vTip: g ? g.vTip : null, minDistRaw: isFinite(this.minDistRaw) ? this.minDistRaw : null,
  };
}
```

**`newThrow(ctx, t)`** — `P`의 세 값을 규칙 층에 넘긴다.

원문: `app/js/tricatch.js` (커밋 b72d8cf, 344–352행)

```js
newThrow(ctx, t) {
  const P = ctx.P;
  this.thrower.position.z = -P.throwDist;
  this.throw = new TriThrow({ t0: t, handY: this.handY, throwDist: P.throwDist, flightT: P.flightT, spinRps: P.spinRps,
    callDelay: P.callDelay, tipTol: P.tipTol, gScale: P.gScale, rng: this.rng, color: this.nextColor(),
    scoring: P.bScoring, objTol: P.objTol, grabWindowMs: P.bWindowMs });
  this.callScheduled = false; this.callMethod = null;
  this.count++;
},
```

**결과판 문구** (403–412행 가운데 409행). 두 단계 채점에서 빗나가면 "물체 중심에서 몇 cm"를 보인다.

원문: `app/js/tricatch.js` (커밋 b72d8cf, 409행)

```js
near_miss: r.scoring === 1 ? `빗나감 · 물체 중심에서 ${cm(r.dCenterWin)}` : `빗나감 · ${ko} 끝에서 ${cm(r.dCalled)}`,
```

**`control.html`.** 선택지(`B scoring`)도 과제별로 숨기고 보이게, 선택지 줄을 `ui[key].row`에 남기고 `showTask`가 슬라이더와 선택지를 함께 본다.

원문: `app/control.html` (커밋 b72d8cf, 82–85행, 107행)

```js
[...SLIDERS, ...CHOICES].forEach(([key]) => {
  const t = TASK_OF[key];
  if (ui[key] && ui[key].row) ui[key].row.style.display = t === undefined || t === P.task ? '' : 'none';
});
ui[key].row = g;
```

**자체 검사 추가(모두 36개).**

원문: `app/js/selftest.js` (커밋 b72d8cf, 239–256행)

```js
// 5a. scoring 1 (2026-12-03): caught within objTol of the center, color = tip nearest at the press
{
  const run = (aim) => {
    const th = mk(11, 1, { scoring: 1, objTol: 0.15 });
    for (let t = 0; th.state !== 'DONE' && t < 8000; t += 1000 / 90) {
      th.step(t, { p: null, raw: null, events: [] });
      if (th.state === 'FLIGHT' && t >= th.tRelease + th.T - 50 && !th.outcome)
        th.step(t, { p: null, raw: null, events: [{ t, tRaw: t, p: aim(th) }] });
    }
    return th.result();
  };
  const toward = k => th => { const c = th.p, tp = th.tipOf(k); return [0, 1, 2].map(i => c[i] + 0.4 * (tp[i] - c[i])); };
  const s1 = run(toward(1)), s2 = run(toward(2)), s3 = run(th => [th.p[0] + 0.2, th.p[1], th.p[2]]);
  check('5.6', `scoring 1: 5 cm from the center toward the called tip -> ${s1.outcome}, toward another tip -> ${s2.outcome} (${s2.nearestColor}), ` +
    `20 cm from the center -> ${s3.outcome}`,
    s1.outcome === 'success' && Math.abs(s1.dCenter - 0.4 * 0.13) < 1e-9 && s2.outcome === 'color_error' && s2.nearestColor === 'red' &&
    s3.outcome === 'near_miss' && Math.abs(s3.dCenterWin - 0.2) < 1e-9);
}
```

| 확인 내용 | 결과 |
|---|---|
| 물체 중심에서 부른 팔 끝 쪽으로 5.2 cm(0.4 × 0.13 m)에서 쥐면 성공, `dCenter` = 0.052 | 통과 |
| 다른 팔 끝(빨강) 쪽으로 같은 거리면 색 오류, 잡은 색 빨강 | 통과 |
| 중심에서 20 cm면 빗나감, `dCenterWin` = 0.20 | 통과 |

**시뮬레이터(`sim_tricatch.js`, 새 기본값).** 봇은 부른 팔 끝에 도착 20 ms 전 위치를 보고 누르며 지연을 보정하지 않는다.

| 지연 | 던짐 | 성공 / 색 오류 / 빗나감 / 놓침 |
|---|---|---|
| 0 ms | 13 | 13 / 0 / 0 / 0 |
| 25 ms | 14 | 14 / 0 / 0 / 0 |
| 50 ms | 14 | 9 / 3 / 2 / 0 |
| 100 ms | 13 | 5 / 8 / 0 / 0 |

지연이 커지면 손이 늦게 보여 다른 팔 끝 쪽에서 쥐게 되므로 색 오류가 늘어난다. 지연의 영향은 쉬워진 채점에서도 남는다. 검사 A(사건 시각 − 원래 시각 − 지연이 한 프레임 안)와 검사 B(기하 오차)는 모두 통과했다.

**서버 값.** 서버를 다시 켠 뒤 새 기본값(`spinRps` 1, `bScoring` 1, `objTol` 0.15, `bWindowMs` 100과 과제 A의 굵기·간격·앞뒤 판정)을 먼저 넣어 두었다. 헤드셋 페이지는 브라우저 저장소(`catch-params`)에 예전 회전값 2를 갖고 있어서, 서버가 비어 있으면 접속하며 그 값을 올리기 때문이다.

## 8. M4 — 기록·제어

> **상태 (2026-12-03): 기록(8.1–8.6)만 구현, 커밋 95ca4eb.** 블록 순서(라틴 방격), 블록 중 지연 잠금, 블록 시작 때 지연 버퍼 비우기, 블록 평점 입력 흐름, `check_delay.py`는 아직이다. 움직임 시작 검출(`analysis/onset.py`)은 다음 단계다.

### 8.1 무엇을, 왜

**왜.** 가설("반응 시간은 지연과 무관하고 이동 시간만 늘어난다")을 확인하려면 잡기 시간을 반응 시간(자극 → 손이 움직이기 시작)과 이동 시간(→ 실제로 쥠)으로 나눠야 한다. 그러려면 **실제 손의 궤적**이 프레임마다 남아 있어야 한다. M3까지는 결과가 콘솔에만 나왔고, 아무것도 저장되지 않았다.

**무엇을.** 블록이 도는 동안(`P.running = 1`, 설정창의 `Block running`) 다음을 서버의 `data/` 폴더에 쌓는다.

| 파일 | 한 줄 | 쓰임 |
|---|---|---|
| `data/<참가자>/<세션>/session.json` | 세션 메타(시작 때의 `P` 전체, 시간 원천, 브라우저) | 조건 재현 |
| `.../trials.jsonl` | 과제 A는 막대 하나, 과제 B는 던지기 하나. 블록 시작·끝 줄 | 자극 시각(`tDrop`, `tCall`), 실제·지연 그립 시각, 결과 |
| `.../frames.jsonl` | 한 프레임: 실제 손(`raw`), 화면 속 손(`shown`), 지연 버퍼를 읽은 시각(`tq`) | 움직임 시작 검출, 넣은 지연 확인 |

**시계는 하나다.** 프레임 시각(`t`), 자극 시각, 그립 시각 모두 `main.js`의 프레임 시계(헤드셋에서는 `XRFrame.predictedDisplayTime`)다. 그래서 frames와 trials를 그대로 맞대어 반응 시간과 이동 시간을 자를 수 있다.

**계획과 다른 점.**
- 참가자 폴더 이름은 계획(§3.6)의 `pilot[1-9]` 대신 `pilot` 하나다. 설정창의 참가자 번호 0이 `pilot`이고, 세션 폴더가 시각으로 나뉘므로 번호가 필요 없다.
- 세션은 계획처럼 "세션 시작" 단추로 만들지 않는다. **페이지가 열린 뒤 첫 블록이 시작될 때**(또는 참가자 번호가 바뀐 뒤 첫 블록) 만든다. 블록 번호는 세션 안에서 1, 2, …로 센다.

### 8.2 `serve.py` — 기록 경로

**상수와 상태.**

원문: `app/serve.py` (커밋 95ca4eb, 48–52행)

```python
DATA = os.path.join(os.path.dirname(ROOT), "data")
PARTICIPANT_RE = re.compile(r"^(P[1-9]|pilot)$")
SESSION_RE = re.compile(r"^\d{8}_\d{6}(_\d{1,2})?$")
MAX_RECORD_BYTES = 16 * 1024 * 1024
record = {"participant": None, "session": None, "trials": 0, "frames": 0, "t": 0.0}
```

| 이름 | 뜻 |
|---|---|
| `DATA` | 레포 루트의 `data/`(`app/` 바깥). `.gitignore`에 있어 커밋되지 않는다 |
| `PARTICIPANT_RE` | 참가자 폴더 이름은 `P1`–`P9`, `pilot`만 허용한다. 요청이 다른 경로에 쓰지 못하게 한다 |
| `SESSION_RE` | 세션 이름 `YYYYmmdd_HHMMSS`(같은 초에 두 번이면 `_2`) |
| `MAX_RECORD_BYTES` | 요청 본문 상한 16 MB |
| `record` | 마지막 세션과 줄 수(`GET /api/record`용) |

**경로 나누기.**

원문: `app/serve.py` (커밋 95ca4eb, 109–113행, 127–130행)

```python
if u.path == "/api/record":
    with lock:
        out = dict(record)
        out["age"] = (time.time() - record["t"]) if record["t"] else None
    return self._json(out)
if path == "/api/session":
    return self._post_session()
if path in ("/api/trial", "/api/frames"):
    return self._post_lines("trials" if path == "/api/trial" else "frames")
```

**`_post_session()`** — 세션 폴더와 `session.json`을 만들고 세션 이름을 돌려준다.

원문: `app/serve.py` (커밋 95ca4eb, 133–154행)

```python
def _post_session(self):
    """M4: start a session. Makes data/<participant>/<YYYYmmdd_HHMMSS>/session.json."""
    try:
        body = self._read_json(1024 * 1024)
        part = body.get("participant")
        if not isinstance(part, str) or not PARTICIPANT_RE.match(part):
            raise ValueError("participant must be P1-P9 or pilot")
    except Exception as e:
        return self._json({"error": f"bad session: {e}"}, 400)
    with lock:
        base = time.strftime("%Y%m%d_%H%M%S")
        sid, k = base, 1
        while os.path.exists(os.path.join(DATA, part, sid)):
            k += 1
            sid = f"{base}_{k}"
        d = os.path.join(DATA, part, sid)
        os.makedirs(d)
        meta = dict(body.get("meta") or {}, session=sid, participant=part, serverTime=time.time())
        with open(os.path.join(d, "session.json"), "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False, indent=1)
        record.update(participant=part, session=sid, trials=0, frames=0, t=time.time())
    return self._json({"session": sid, "dir": os.path.relpath(d, os.path.dirname(ROOT))})
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| 본문 | 인자 | `{participant, meta}` |
| `part` | 지역 | 참가자 폴더 이름. `PARTICIPANT_RE`가 아니면 400 |
| `sid` | 지역 | 지금 시각의 세션 이름. 폴더가 이미 있으면 `_2`, `_3`…을 붙인다 |
| `meta` | 지역 | 페이지가 보낸 메타 + `session`, `participant`, `serverTime`(서버 시계, 초) |
| 반환 | JSON | `{session, dir}` |

**`_post_lines(kind)`** — 시행 기록(`kind = 'trials'`) 또는 프레임(`'frames'`)을 한 줄에 하나씩 덧붙인다.

원문: `app/serve.py` (커밋 95ca4eb, 156–181행)

```python
def _post_lines(self, kind):
    """M4: append records (trials) or frames, one JSON object per line."""
    try:
        body = self._read_json(MAX_RECORD_BYTES)
        part, sid = body.get("participant"), body.get("session")
        rows = body.get("records" if kind == "trials" else "frames")
        if not (isinstance(part, str) and PARTICIPANT_RE.match(part)):
            raise ValueError("participant")
        if not (isinstance(sid, str) and SESSION_RE.match(sid)):
            raise ValueError("session")
        if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
            raise ValueError("rows")
    except Exception as e:
        return self._json({"error": f"bad {kind}: {e}"}, 400)
    d = os.path.join(DATA, part, sid)
    if not os.path.isdir(d):
        return self._json({"error": "unknown session"}, 404)
    text = "".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) + "\n" for r in rows)
    with lock:
        with open(os.path.join(d, f"{kind}.jsonl"), "a", encoding="utf-8") as f:
            f.write(text)
        if record["session"] == sid:
            record[kind] += len(rows)
            record["t"] = time.time()
        n = record[kind] if record["session"] == sid else None
    return self._json({"ok": True, "added": len(rows), kind: n})
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| 본문 | 인자 | `{participant, session, records}` 또는 `{participant, session, frames}` |
| `rows` | 지역 | 덧붙일 객체 목록. 객체가 아닌 것이 섞이면 400 |
| `d` | 지역 | 세션 폴더. 없으면 404(세션 없이 쓰지 못함) |
| `text` | 지역 | 한 줄 JSON들(구분자 공백 없음, 한글 그대로) |
| 반환 | JSON | `{ok, added, trials 또는 frames: 이 세션의 누적 줄 수}` |

### 8.3 `js/logger.js` — 모으고 보내기

**상수와 도우미.**

원문: `app/js/logger.js` (커밋 95ca4eb, 14–26행)

```js
const FLUSH_MS = 1000;
const FETCH_MS = 5000;
const MAX_FRAMES_PER_POST = 3000;   // about 33 s at 90 Hz, under 1 MB
const r4 = v => Math.round(v * 1e4) / 1e4;     // positions: 0.1 mm
const r2 = v => Math.round(v * 100) / 100;     // times: 0.01 ms
const vec = a => (a ? a.map(r4) : null);

function post(url, body) {
  const ac = new AbortController(), id = setTimeout(() => ac.abort(), FETCH_MS);
  return fetch(url, { method: 'POST', body: JSON.stringify(body), signal: ac.signal })
    .then(r => r.json().then(j => { if (!r.ok) throw new Error(j.error || r.status); return j; }))
    .finally(() => clearTimeout(id));
}
```

| 이름 | 뜻 |
|---|---|
| `FLUSH_MS` | 1000 ms마다 보낸다 |
| `FETCH_MS` | 요청 하나가 5 s 안에 끝나지 않으면 끊는다(M3 7.9.6과 같은 이유) |
| `MAX_FRAMES_PER_POST` | 한 요청의 프레임 수 상한 3000(90 Hz로 약 33 s, 1 MB 아래) |
| `r4`, `r2`, `vec` | 위치는 0.1 mm, 시각은 0.01 ms로 반올림해 파일을 줄인다 |
| `post(url, body)` | 시간 제한이 있는 POST. 서버가 오류를 돌려주면 예외 |

**상태.**

원문: `app/js/logger.js` (커밋 95ca4eb, 28–38행)

```js
const log = {
  ctx: null,
  sessions: [],      // {participant, id (null until the server answers), creating, meta, trials: [], frames: []}
  cur: null,         // the session blocks are added to
  running: false,    // P.running as last seen
  block: 0,          // block number in the current session (1, 2, ...)
  blockTask: null,
  trialNo: 0,        // trial number in the current block (a task A sequence or a task B throw)
  sent: { trials: 0, frames: 0 },
  errors: 0, lastError: null, sending: false,

```

| 이름 | 뜻 |
|---|---|
| `sessions` | 보낼 것이 남은 세션들. 각 세션은 `{participant, id, creating, meta, trials, frames}`. `id`는 서버가 답하기 전까지 `null`이고, 그동안 모은 것은 큐에 그대로 있다 |
| `cur` | 지금 블록이 쌓이는 세션 |
| `running` | 지난 프레임에 본 `P.running`. 0→1이면 블록 시작, 1→0이면 블록 끝 |
| `block`, `blockTask`, `trialNo` | 세션 안 블록 번호, 그 블록의 과제, 블록 안 시행 번호(과제 A는 시퀀스, B는 던지기) |
| `sent`, `errors`, `lastError` | 보낸 줄 수, 실패 수와 마지막 오류(설정창에 보인다) |

**`init(ctx)`, `label(P)`.**

원문: `app/js/logger.js` (커밋 95ca4eb, 39–42행)

```js
init(ctx) {
  this.ctx = ctx;
  setInterval(() => this.flush(), FLUSH_MS);
},
```

원문: `app/js/logger.js` (커밋 95ca4eb, 45–48행)

```js
label(P) {
  const n = Math.round(+P.participant || 0);
  return n >= 1 && n <= 9 ? `P${n}` : 'pilot';
},
```

| 이름 | 뜻 |
|---|---|
| `label` | 참가자 번호 1–9 → `P1`–`P9`, 0 → `pilot` |

**`newSession()`** — 새 세션을 큐에 만든다. 서버 등록은 `flush`가 한다.

원문: `app/js/logger.js` (커밋 95ca4eb, 50–60행)

```js
newSession() {
  const ctx = this.ctx, P = ctx.P, clock = ctx.clock || {};
  const meta = {
    params: Object.assign({}, P), userAgent: navigator.userAgent,
    presenting: !!(ctx.renderer && ctx.renderer.xr && ctx.renderer.xr.isPresenting),
    timeSource: clock.source || null, frameRate: clock.frameRate || null, startedAt: new Date().toISOString(),
  };
  this.cur = { participant: this.label(P), id: null, creating: false, meta, trials: [], frames: [] };
  this.sessions.push(this.cur);
  this.block = 0;
},
```

| 이름 | 뜻 |
|---|---|
| `meta.params` | 세션 시작 때의 `P` 전체(지연, 막대 굵기, 채점 방식 등) |
| `meta.timeSource`, `meta.frameRate` | 시간 원천과 주사율(`main.js`의 `clock`) |

**`startBlock(task)`, `endBlock()`** — 블록 시작·끝 줄을 시행 기록에 넣는다.

원문: `app/js/logger.js` (커밋 95ca4eb, 62–70행)

```js
startBlock(task) {
  const P = this.ctx.P;
  if (!this.cur || this.cur.participant !== this.label(P)) this.newSession();
  this.block++;
  this.trialNo = 0;
  this.blockTask = task;
  this.cur.trials.push({ type: 'block_start', block: this.block, task, delayMs: P.delayMs, predict: P.predict,
    hand: P.hand, practiceN: P.practiceN, t: r2(performance.now()), wall: new Date().toISOString() });
},
```

원문: `app/js/logger.js` (커밋 95ca4eb, 72–77행)

```js
endBlock() {
  const P = this.ctx.P;
  if (!this.cur) return;
  this.cur.trials.push({ type: 'block_end', block: this.block, task: this.blockTask, delayMs: P.delayMs,
    rating: P.rating || null, trials: this.trialNo, wall: new Date().toISOString() });
},
```

| 이름 | 뜻 |
|---|---|
| `block_start` | 블록 번호, 과제, 지연, 예측 여부, 쓰는 손, 연습 시행 수, 시각 |
| `block_end` | 블록 번호, 과제, 지연, **평점(`P.rating`, 0이면 `null`)**, 시행 수 |

**`frame(tFrame, task, trial, dtMs)`** — 매 프레임 `main.js`가 과제 갱신 뒤에 부른다. 블록 시작·끝을 알아채고, 블록 중이면 프레임 하나를 큐에 넣는다.

원문: `app/js/logger.js` (커밋 95ca4eb, 80–95행)

```js
frame(tFrame, task, trial, dtMs) {
  const P = this.ctx.P, on = !!P.running;
  if (on && !this.running) this.startBlock(task);
  else if (!on && this.running) this.endBlock();
  this.running = on;
  if (!on) return;
  const h = this.ctx.hand;
  if (!h) return;
  const raw = h.raw || {}, sh = h.shown || {};
  this.cur.frames.push({
    t: r2(tFrame), blk: this.block, task, trial, d: P.delayMs,
    raw: { v: !!raw.valid, p: raw.valid ? vec(raw.p) : null, q: raw.valid ? vec(raw.q) : null, g: r4(raw.grip || 0) },
    shown: { v: !!sh.valid, p: sh.valid ? vec(sh.p) : null, g: r4(sh.grip || 0), tq: r2(h.tq) },
    speed: r4(h.speed || 0), dt: dtMs === null || dtMs === undefined ? null : r2(dtMs),
  });
},
```

| 필드 | 뜻 |
|---|---|
| `t` | 프레임 시각(ms, 프레임 시계) |
| `blk`, `task`, `trial` | 블록 번호, 과제 이름(`sticks`/`tricatch`), 과제의 시행 번호(`seqCount`/`count`). trials의 `seq`/`throw`와 맞대는 열쇠 |
| `d` | 그 프레임의 지연(ms) |
| `raw` | 실제 손 `{v: 유효, p: 위치 m, q: 회전, g: 그립 0–1}`. **움직임 시작은 이것으로 찾는다** |
| `shown` | 화면 속 손 `{v, p, g, tq}`. `tq`는 지연 버퍼를 읽은 시각이라 `t − tq`가 실제로 넣은 지연이다 |
| `speed` | 실제 손 속도(m/s, `hand.js`의 지수 평활 값) |
| `dt` | 앞 프레임과의 간격(ms) |

**`trial(task, records)`** — 끝난 시행의 기록을 블록 정보와 함께 큐에 넣는다. 블록 밖에서는 아무것도 하지 않는다.

원문: `app/js/logger.js` (커밋 95ca4eb, 98–107행)

```js
trial(task, records) {
  if (!this.running || !this.cur) return;
  const P = this.ctx.P;
  this.trialNo++;
  const practice = this.trialNo <= (P.practiceN || 0);
  for (const rec of records) {
    this.cur.trials.push(Object.assign({ task, block: this.block, delayMs: P.delayMs, predict: P.predict,
      trial: this.trialNo, practice }, rec));
  }
},
```

| 이름 | 뜻 |
|---|---|
| `trialNo` | 블록 안 시행 번호. 과제 A는 시퀀스 하나(막대 6개 기록)가 시행 하나다 |
| `practice` | 블록의 처음 `P.practiceN`개 시행이면 연습(분석에서 뺀다) |

**`flush()`** — 1초마다. 세션 등록 → 시행 기록 → 프레임(3000개씩) 순으로 보내고, 보낸 만큼만 큐에서 지운다. 실패하면 남겨 두고 다음 초에 다시 보낸다.

원문: `app/js/logger.js` (커밋 95ca4eb, 109–141행)

```js
async flush() {
  if (this.sending) return;
  this.sending = true;
  try {
    for (const s of this.sessions) {
      if (!s.id) {
        if (s.creating) continue;
        s.creating = true;
        try { s.id = (await post('api/session', { participant: s.participant, meta: s.meta })).session; }
        catch (e) { this.fail(e); continue; }
        finally { s.creating = false; }
      }
      if (s.trials.length) {
        const rows = s.trials.slice();
        try {
          await post('api/trial', { participant: s.participant, session: s.id, records: rows });
          s.trials.splice(0, rows.length); this.sent.trials += rows.length;
        } catch (e) { this.fail(e); }
      }
      while (s.frames.length) {
        const rows = s.frames.slice(0, MAX_FRAMES_PER_POST);
        try {
          await post('api/frames', { participant: s.participant, session: s.id, frames: rows });
          s.frames.splice(0, rows.length); this.sent.frames += rows.length;
        } catch (e) { this.fail(e); break; }
      }
    }
    // drop finished sessions that have nothing left to send
    this.sessions = this.sessions.filter(s => s === this.cur || !s.id || s.trials.length || s.frames.length);
  } finally {
    this.sending = false;
  }
},
```

| 이름 | 뜻 |
|---|---|
| `sending` | 앞 `flush`가 끝나지 않았으면 건너뛴다(겹치지 않게) |
| `s.creating` | 세션 등록 요청이 가는 중 |
| 마지막 `filter` | 다 보낸 지난 세션을 목록에서 뺀다 |

**`fail(e)`, `status()`** — 상태 줄용.

원문: `app/js/logger.js` (커밋 95ca4eb, 143행)

```js
fail(e) { this.errors++; this.lastError = String(e && e.message || e); },
```

원문: `app/js/logger.js` (커밋 95ca4eb, 146–152행)

```js
status() {
  const q = this.sessions.reduce((a, s) => [a[0] + s.trials.length, a[1] + s.frames.length], [0, 0]);
  return { session: this.cur ? this.cur.id : null, participant: this.cur ? this.cur.participant : null,
    running: this.running, block: this.block, trial: this.trialNo,
    queuedTrials: q[0], queuedFrames: q[1], sentTrials: this.sent.trials, sentFrames: this.sent.frames,
    errors: this.errors, lastError: this.lastError };
},
```

### 8.4 과제와 메인 루프에 연결

**`main.js`.** 초기화(115행), 매 프레임 과제 갱신 뒤(167–168행), 상태 보고(339행).

원문: `app/js/main.js` (커밋 95ca4eb, 115행)

```js
if (window.CatchLog) CatchLog.init(ctx);        // M4: records while a block runs (js/logger.js)
```

원문: `app/js/main.js` (커밋 95ca4eb, 167–168행)

```js
// M4: keep this frame (raw and shown hand) while a block runs; the trial counter joins frames to trials
if (window.CatchLog) CatchLog.frame(tFrame, activeName, m ? (m.seqCount ?? m.count ?? null) : null, clock.dtMs);
```

원문: `app/js/main.js` (커밋 95ca4eb, 339행)

```js
record: window.CatchLog ? CatchLog.status() : null,
```

| 이름 | 뜻 |
|---|---|
| `m.seqCount ?? m.count` | 과제 A는 시퀀스 번호, 과제 B는 던지기 번호. 프레임을 시행에 맞대는 열쇠 |
| `clock.dtMs` | 앞 프레임과의 간격 |

**`sticks.js`** — 시퀀스가 끝나는 프레임에 막대 6개의 기록을 보낸다(`update`의 433–442행).

원문: `app/js/sticks.js` (커밋 95ca4eb, 433–442행)

```js
// M4: one record per stick (plan §7.2), with the layout this sequence used
if (window.CatchLog) {
  const c = this.seq.cfg, P = ctx.P;
  CatchLog.trial('A', this.seq.results().map(r => Object.assign({ seq: this.seqCount }, r, {
    len: c.len, gap: c.gap, radius: c.radius, tolH: c.tolH, tolZ: c.tolZ, gScale: c.gScale, intervalMs: c.intervalMs,
    handY: this.handY, dist: this.dist, ring: c.ring || this.seq.ring, tStart: this.seq.tStart,
    firstStick: this.seq.first, wrongGrabs: this.seq.wrongGrabs.length, lateGrabs: this.seq.lateGrabs,
    frameOrigin: this.frame.position.toArray(), frameYaw: this.frame.rotation.y, hand: P.hand,
  })));
}
```

| 필드 | 뜻 |
|---|---|
| `seq` | 시퀀스 번호(프레임의 `trial`과 같다) |
| `results()`의 필드 | `stick, order, tDrop, tGrabDelayed, tGrabRaw, rt, caught, dropDist, handDist, handDx, handDz`(7.9.4) |
| 배치 | 막대 길이·간격·반지름·좌우 판정(`tolH`)·앞뒤 판정(`tolZ`)·중력 배율·낙하 간격, 보정 손 높이(`handY`), 판 거리(`dist`), 고리 위치, 첫 막대, 헛잡기·늦은 잡기 수 |
| `frameOrigin`, `frameYaw` | 막대 판의 세계 위치와 방향. 프레임의 `raw.p`(세계 좌표)를 막대 판 좌표로 바꿀 때 쓴다 |

**`tricatch.js`** — 던지기가 끝날 때(`finish`의 406–407행).

원문: `app/js/tricatch.js` (커밋 95ca4eb, 406–407행)

```js
// M4: one record per throw (plan §7.2)
if (window.CatchLog) CatchLog.trial('B', [Object.assign({ throw: this.count }, r, { handY: this.handY })]);
```

| 필드 | 뜻 |
|---|---|
| `throw` | 던지기 번호(프레임의 `trial`) |
| `result()`의 필드 | 색, 놓은 시각, **호출 시각 `tCall`**, 그립 시각(지연·실제), 결과, 거리들, 채점 방식(7.9.9), 소리 방식 |

**`control.html`** — 상태 상자에 기록 줄을 더했다(181–184행).

원문: `app/control.html` (커밋 95ca4eb, 181–184행)

```js
        (s.record ? `
record: ${s.record.running ? 'BLOCK RUNNING' : 'idle'} · ${s.record.participant || '-'} / ${s.record.session || '(no session)'}` +
          ` · block ${s.record.block} trial ${s.record.trial} · sent ${s.record.sentTrials} trial lines, ${s.record.sentFrames} frames` +
          ` · queued ${s.record.queuedTrials}/${s.record.queuedFrames}${s.record.errors ? ` · ERRORS ${s.record.errors}: ${s.record.lastError}` : ''}` : '');
```

| 보이는 것 | 뜻 |
|---|---|
| `BLOCK RUNNING` / `idle` | 블록 중인가 |
| `pilot / 20261203_131158` | 참가자 폴더와 세션 |
| `sent N trial lines, M frames` | 서버에 보낸 줄 수 |
| `queued a/b` | 아직 못 보낸 시행 줄과 프레임 수. 블록 끝 1–2초 뒤 0이 되어야 한다 |
| `ERRORS` | 보내기 실패. 나타나면 서버가 꺼졌는지 본다 |

### 8.5 검사 — `app/tests/sim_record.js`

실제 과제 A 코드와 매끄러운 자동 손(`?bot=200&smooth=1`), `logger.js`를 node에서 돌리고, **실제로 켜 둔 `serve.py`**로 보낸 뒤 파일을 다시 읽어 검사한다. 2초 대기 → 30초 블록(참가자 0 = `pilot`, 지연은 인자) → 2초 대기 순서다.

    python app/serve.py 8080
    node app/tests/sim_record.js http://localhost:8080/ 50

**돌리는 부분** (38–58행).

원문: `app/tests/sim_record.js` (커밋 95ca4eb, 38–58행)

```js
(async () => {
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx);
  const task = CatchTasks.sticks; task.init(ctx); task.setActive(true);
  CatchLog.ctx = ctx;                      // init() would also start its own 1 s timer; flushed by hand below
  const T_ON = 2000, T_OFF = 32000, T_END = 34000;
  let blockFrames = 0, lastT = null;
  const allTruth = new Map();             // bot.truth is emptied every sequence: collect it as it grows
  for (let t = 0; t < T_END; t += F) {
    P.running = t >= T_ON && t < T_OFF ? 1 : 0;
    ctx.hand = CatchHand.update(ctx, t, null);
    task.update(ctx, t, null);
    CatchLog.frame(t, 'sticks', task.seqCount, lastT === null ? null : t - lastT);
    if (P.running) blockFrames++;
    for (const x of task.bot.truth) allTruth.set(`${task.bot.truthSeq}:${x.stick}`, x);
    lastT = t;
  }
  console.log = log;
  for (let k = 0; k < 10 && (CatchLog.sessions.some(s => !s.id || s.trials.length || s.frames.length)); k++) await CatchLog.flush();
  const st = CatchLog.status();
  if (st.errors) { console.log('send errors:', st.errors, st.lastError); process.exit(1); }
```

**검사 부분** (60–92행).

원문: `app/tests/sim_record.js` (커밋 95ca4eb, 60–92행)

```js
const dir = path.join(REPO, 'data', 'pilot', st.session);
const lines = f => fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const sess = JSON.parse(fs.readFileSync(path.join(dir, 'session.json'), 'utf8'));
const trials = lines('trials.jsonl'), frames = lines('frames.jsonl');
const recs = trials.filter(r => !r.type), starts = trials.filter(r => r.type === 'block_start'), ends = trials.filter(r => r.type === 'block_end');
const seqs = [...new Set(recs.map(r => r.seq))];
const truth = [...allTruth.values()].filter(x => x.onset >= T_ON + 300 && x.onset + x.mt < T_OFF);
const checks = [];
const check = (name, ok, info = '') => checks.push({ name, ok: !!ok, info });

check('1 session.json', sess.participant === 'pilot' && sess.session === st.session && sess.params.delayMs === DELAY, st.session);
check('2 trials: block_start, 6 per sequence, block_end', starts.length === 1 && ends.length === 1 && seqs.length >= 2 &&
  seqs.every(s => recs.filter(r => r.seq === s).length === 6) && recs.every(r => r.block === 1 && r.delayMs === DELAY),
  `${seqs.length} sequences, ${recs.length} stick records`);
check('2 trials: practice = first practiceN sequences', recs.every(r => r.practice === (r.trial <= P.practiceN)));
const inOrder = frames.every((f, i) => i === 0 || f.t > frames[i - 1].t);
check('3 frames: count, order, both hands', frames.length === blockFrames && inOrder &&
  frames.every(f => f.raw.v && f.shown.v && f.blk === 1), `${frames.length} frames (block had ${blockFrames})`);
const lag = frames.map(f => f.t - f.shown.tq);
check('3 frames: t - tq = delay', lag.every(x => Math.abs(x - DELAY) < 0.02), `${Math.min(...lag).toFixed(2)}..${Math.max(...lag).toFixed(2)} ms`);
const rangeOk = recs.filter(r => r.tDrop !== null).every(r => r.tDrop >= frames[0].t && r.tDrop <= frames[frames.length - 1].t);
check('4 stimulus times (tDrop) are on the frame clock, inside the block', rangeOk);
const posAt = t => frames.reduce((b, f) => (Math.abs(f.t - t) < Math.abs(b.t - t) ? f : b)).raw.p;
const moved = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// the first stick of a sequence hangs right above the home ring: the hand only closes there (no reach).
// Every other stick needs a reach: still before the planned onset, moving after it.
const reach = truth.filter(x => moved(posAt(x.onset), posAt(x.pressRaw)) > 0.01);
const inPlace = truth.filter(x => moved(posAt(x.onset), posAt(x.pressRaw)) <= 0.01);
const onsetOk = reach.length > 0 && reach.every(x => moved(posAt(x.onset - 60), posAt(x.onset - 2 * F)) < 1e-4 && moved(posAt(x.onset), posAt(x.onset + 100)) > 0.01);
const firstSticks = recs.filter(r => r.order === 0).length;
check('4 raw hand is still before each planned onset and moving after it (reaches)', onsetOk, `${reach.length} reaches`);
check('4 the sticks grabbed in place are the first sticks (hand already under them)', inPlace.length === firstSticks,
  `${inPlace.length} in place, ${firstSticks} first sticks`);
```

| 검사 | 결과(지연 50 ms) |
|---|---|
| 1. `session.json`에 참가자·세션·지연이 맞게 있음 | 통과 |
| 2. 블록 시작·끝 줄 각 1개, 시퀀스마다 막대 기록 6개, 블록·지연 값 | 통과(시퀀스 3개, 막대 기록 18개) |
| 2. 처음 `practiceN`(3)개 시퀀스만 연습 | 통과 |
| 3. 프레임 수 = 블록 동안의 프레임 수, 시간 순서, 두 손 모두 유효 | 통과(2160 = 30 s × 72 Hz) |
| 3. `t − tq` = 지연 | 통과(50.00 ms) |
| 4. 자극 시각(`tDrop`)이 블록 프레임 시각 범위 안(같은 시계) | 통과 |
| 4. 이동 막대: 계획된 움직임 시작 전에는 손이 정지, 뒤에는 움직임 | 통과(15개) |
| 4. 제자리에서 잡은 막대 = 각 시퀀스의 첫 막대 | 통과(3개 = 3개) |

지연 0 ms로도 모두 통과했다. 서버에 잘못된 참가자(`../x`)와 세션(`../../etc`)을 보내면 400으로 거부되는 것도 확인했다. Windows의 node가 끝날 때 `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)`를 찍는 일이 있는데, 열린 연결이 남은 채 `process.exit`를 불러서 나는 것이라 결과와 무관하다.

**검사로 드러난 설계상의 사실.** 각 시퀀스의 **첫 막대는 초록 고리 바로 위**에 있다(`SticksSequence`가 고리를 첫 막대 아래에 둔다). 그래서 첫 막대는 손을 옮기지 않고 그 자리에서 쥐기만 한다. 즉 **첫 막대의 잡기 시간은 거의 반응 시간(+ 쥐는 동작) + 지연**이고, 이동 시간은 이동 막대에만 있다. 분석(§6)에서는 다음처럼 나눈다.
- 첫 막대: 잡기 시간 = 반응 시간 + 지연. 지연 손해가 0에 가까우면 "반응은 지연과 무관"을 뜻한다.
- 이동 막대: 실제 손의 움직임 시작으로 반응 시간과 이동 시간을 나눈다.

### 8.6 직접 확인하는 방법

1. 노트북에서 `python app/serve.py 8080`, 헤드셋은 `adb reverse tcp:8080 tcp:8080` 뒤 페이지를 연다.
2. 설정창에서 참가자 0(pilot), 과제 A, 지연을 고르고 **`Block running`(`b`)을 켠다.** 상태 상자의 기록 줄이 `BLOCK RUNNING · pilot / <세션>`이 되고, `sent … frames`가 1초마다 늘어나야 한다.
3. 시퀀스를 몇 개 한 뒤 `Block running`을 끈다. `queued 0/0`이 되면 다 보낸 것이다.
4. 레포의 `data/pilot/<세션>/`에 `session.json`, `trials.jsonl`, `frames.jsonl`이 있어야 한다. `trials.jsonl`의 첫 줄은 `block_start`, 마지막 줄은 `block_end`다.

**남은 것(M4의 나머지).** 블록 순서표(라틴 방격)와 블록 진행 안내, 블록 중 지연·과제 변경 잠금, 블록 시작 때 지연 버퍼 비우기(`CatchHand.reset`), 블록 평점 입력 흐름, `analysis/check_delay.py`(파일로 지연 검증).

### 8.7 과제 B 출발 고리: 호출까지 고리에서 대기, 먼저 출발 표시 (2026-12-03, 커밋 1430191)

**무엇을, 왜.** RT와 MT를 나누려면 손이 **멈춰 있다가** 움직이기 시작한 시각(움직임 시작)을 찾아야 한다(계획서 §6.3). 과제 A는 출발 고리에서 손을 멈추고 시작하지만, 과제 B는 지금까지 손을 어디에 두든 상관없어서 호출 전부터 손이 움직일 수 있었다. 그러면 속도 문턱으로는 "호출에 반응해 출발한 시각"을 잡을 수 없다. 그래서 과제 B에도 출발 고리를 두었다(사용자 결정, 가안).

| 규칙 | 내용 |
|---|---|
| 고리 위치 | 보정 때 정한 손 높이 기준, 낙하 지점보다 12 cm 아래·12 cm 앞(몸 쪽). 그래서 모든 잡기가 손을 뻗는 동작이 된다. PC에서는 마우스 손이 낙하 평면에서만 움직이므로 앞뒤 차이 없이 낙하 평면에 둔다 |
| 고리 반경 | 5 cm (`RULES.homeR`) |
| 던지기 시작 | 화면 속 손이 고리 안에 **300 ms** 머물면 던지기를 시작한다(과제 A처럼) |
| 먼저 출발 | 색 호출(`tCall`) 전에 **실제 손(raw)**이 고리를 벗어나면 `early: true`, 처음 벗어난 프레임 시각 `tLeave`를 기록한다. 시행은 그대로 진행하고 채점도 한다. **RT·MT 분석에서만 뺀다.** 고리가 빨갛게 바뀌고 결과판에 "먼저 출발"이 붙는다 |
| 고리 표시 | 대기 중과 호출 전까지 보인다. 호출 뒤에는 사라진다 |

**왜 판정은 실제 손(raw)으로 하나.** "먼저 출발"은 참가자가 실제로 언제 움직였는지의 문제이고, 지연된 화면 속 손은 Δ만큼 늦게 고리를 벗어난다. 지연마다 판정 기준이 달라지지 않도록 raw를 쓴다. 반대로 **던지기 시작 조건은 화면 속 손**으로 본다. 참가자가 보는 것이 화면 속 손이기 때문이다(과제 A와 같다).

**덤으로 고친 것: `place`가 WebXR 머리 자세를 직접 읽는다.** 과제 A에서 고친 첫 프레임 문제(§7.9.1)가 과제 B에도 남아 있었다. three.js XR 카메라는 첫 몇 프레임에 자세가 없어서 판이 엉뚱한 곳에 놓일 수 있었다.

#### 8.7.1 규칙 층 (`TriThrow`)

**`RULES`에 고리 두 값.** 규칙 층 기본은 `home: null`(고리 없음, 예전과 같음)이라 예전 검사가 그대로 돈다. 과제 층이 고리 위치를 넘긴다.

원문: `app/js/tricatch.js` (커밋 1430191, 67–71행)

```js
// home ring (2026-12-03, plan §6.3 as task A): the hand waits in a ring until the color call, so
// the reaction is a start from rest and the same speed-threshold onset detection works for both
// tasks. home = ring center in the throw frame (null: no ring, as before); a raw hand outside
// homeR before the call marks the throw as an early start (kept, left out of the RT/MT analysis).
home: null, homeR: 0.05,
```

**생성자에 `tLeave`.**

원문: `app/js/tricatch.js` (커밋 1430191, 108행)

```js
this.tLeave = null;           // first frame time the raw hand was outside the home ring before the call
```

**`step(t, hand)` 첫 부분** — 매 프레임, 호출 전이면 실제 손이 고리 밖인지 본다. 처음 한 번만 기록한다. (함수의 나머지는 §7.9.9 원문과 같다.)

원문: `app/js/tricatch.js` (커밋 1430191, 150–154행)

```js
step(t, hand) {
  if (this.state === 'DONE') return;
  // early start: the real hand left the home ring before the color call
  if (this.cfg.home && hand.raw && this.tLeave === null && t < this.tCall &&
      dist(hand.raw, this.cfg.home) > this.cfg.homeR) this.tLeave = t;
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `hand.raw` | 인자 | 실제 손 위치(던지기 판 좌표, m). 과제 층이 매 프레임 넘긴다. 없으면 `null` |
| `this.cfg.home`, `this.cfg.homeR` | 설정 | 고리 중심(판 좌표, m), 반경(m) |
| `this.tCall` | 상태 | 색 호출 시각(ms, 프레임 시계) |
| `this.tLeave` | 상태 | 호출 전 실제 손이 고리를 처음 벗어난 프레임 시각(ms). 안 벗어났으면 `null` |

**`result()`에 세 항목** (206행). 시행 기록(`trials.jsonl`)에 그대로 들어간다.

원문: `app/js/tricatch.js` (커밋 1430191, 206행)

```js
home: this.cfg.home, early: this.tLeave !== null, tLeave: this.tLeave,
```

| 이름 | 뜻 |
|---|---|
| `home` | 고리 중심(판 좌표, m). 고리 없이 돌았으면 `null` |
| `early` | 호출 전에 실제 손이 고리를 벗어났는가 |
| `tLeave` | 그 시각(ms). `tLeave − tCall`이 음수일수록 일찍 나갔다 |

#### 8.7.2 과제 층 (`CatchTasks.tricatch`)

**상수와 상태.**

원문: `app/js/tricatch.js` (커밋 1430191, 228–232행)

```js
// home ring (2026-12-03): 12 cm lower and 12 cm nearer than the landing area, so every catch is a reach
const HOME_OFFSET = [0, -0.12, 0.12];
const HOME_HOLD_MS = 300;     // the hand rests this long in the ring, then the thrower starts
const BOT_ONSET_MS = 200;     // scripted hand: leaves the ring this long after the call (ground truth)
const minJerk = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u));
```

원문: `app/js/tricatch.js` (커밋 1430191, 275행)

```js
home: null, homeSince: null, botTruth: [],
```

| 이름 | 뜻 |
|---|---|
| `HOME_OFFSET` | 고리 중심 = 낙하 지점 + (0, −0.12, +0.12) m. +z가 몸 쪽이다 |
| `HOME_HOLD_MS` | 고리 안에 이만큼(ms) 머물면 던지기 시작 |
| `BOT_ONSET_MS` | 자동 손이 호출 뒤 이만큼(ms) 지나 출발한다. 지연과 무관한 정답 출발 시각이다 |
| `minJerk(u)` | 최소 저크 경로의 진행률 10u³ − 15u⁴ + 6u⁵ (0→1). 시작과 끝에서 속도·가속도가 0이다 |
| `home` | 이번 보정의 고리 중심(판 좌표, m) |
| `homeSince` | 화면 속 손이 고리에 들어온 시각(ms). 밖이면 `null` |
| `botTruth` | 자동 손의 계획 출발 `{throw, onset, pressRaw}`. 최근 200개 |

**고리 메시** (`init` 안). 반경 5 cm, 굵기 4 mm 토러스.

원문: `app/js/tricatch.js` (커밋 1430191, 314–318행)

```js

// home ring (2026-12-03)
this.ring = new THREE.Mesh(new THREE.TorusGeometry(RULES.homeR, 0.004, 8, 40),
  new THREE.MeshBasicMaterial({ color: 0x5bd18b }));
this.ring.visible = false;
```

**`place(ctx, xrFrame)`** — 던지기 판을 머리 앞에 놓는다. 헤드셋에서는 이번 프레임의 WebXR viewer pose로 머리 위치·방향을 읽고, 자세가 없으면 `false`를 돌려준다. `update`가 `true`가 될 때까지 매 프레임 다시 부른다.

원문: `app/js/tricatch.js` (커밋 1430191, 347–373행)

```js
place(ctx, xrFrame) {
  const THREE = this.THREE;
  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  if (ctx.renderer.xr.isPresenting) {
    const ref = ctx.renderer.xr.getReferenceSpace();
    const vp = xrFrame && ref ? xrFrame.getViewerPose(ref) : null;
    if (!vp) return false;
    const o = vp.transform.orientation, tp = vp.transform.position;
    pos.set(tp.x, tp.y, tp.z);
    dir.set(0, 0, -1).applyQuaternion(new THREE.Quaternion(o.x, o.y, o.z, o.w));
  } else {
    ctx.camera.getWorldPosition(pos); ctx.camera.getWorldDirection(dir);
  }
  dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize();
  const d = ctx.renderer.xr.isPresenting ? 0 : DESKTOP_SHIFT;
  this.frame.position.set(pos.x + dir.x * d, 0, pos.z + dir.z * d);
  this.frame.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
  this.frame.updateMatrixWorld();
  this.eyeY = pos.y;
  const P = ctx.P;
  this.thrower.position.z = -P.throwDist;
  this.board.position.set(-0.85, this.eyeY - 0.05, -Math.min(1.6, P.throwDist));
  // the mouse hand moves in the plane of the landing points
  const point = new THREE.Vector3(0, 0, RULES.targetZ).applyMatrix4(this.frame.matrixWorld);
  ctx.handPlane = { point, normal: new THREE.Vector3(0, 0, 1).applyQuaternion(this.frame.quaternion) };
  return true;
},
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `xrFrame` | 인자 | 이번 프레임의 `XRFrame`. PC에서는 `null` |
| `ref`, `vp` | 지역 | 기준 공간, viewer pose. `vp`가 없으면 아직 자세가 없다 |
| `pos`, `dir` | 지역 | 머리 위치(m), 앞 방향(수평으로 눌러 단위 벡터) |
| 반환 | | 놓았으면 `true` |

**`homeAt(ctx)`** — 고리 중심을 판 좌표로 계산한다. 보정 그립 때 한 번 부른다.

원문: `app/js/tricatch.js` (커밋 1430191, 377–380행)

```js
homeAt(ctx) {
  const z = ctx.renderer.xr.isPresenting ? RULES.targetZ + HOME_OFFSET[2] : RULES.targetZ;
  return [HOME_OFFSET[0], this.handY + HOME_OFFSET[1], z];
},
```

**`newThrow`가 고리를 넘긴다** (389행).

원문: `app/js/tricatch.js` (커밋 1430191, 389행)

```js
scoring: P.bScoring, objTol: P.objTol, grabWindowMs: P.bWindowMs, home: this.home });
```

**`update(ctx, t, xrFrame)`** — 매 프레임. 단계가 셋이 되었다: `CALIBRATE`(그립으로 손 높이 정하기) → `HOME`(고리에서 대기) → `RUN`(던지기 하나, 피드백 1.5초) → 다시 `HOME`.

원문: `app/js/tricatch.js` (커밋 1430191, 394–451행)

```js
update(ctx, t, xrFrame) {
  if (!this.placed) this.placed = this.place(ctx, xrFrame);
  const hand = ctx.hand || { shown: { valid: false }, raw: { valid: false }, events: [] };
  if (this.phase === 'CALIBRATE') {
    this.text(['손을 가슴 앞 편한 높이에 두고 그립', '(PC: 그 높이에서 클릭)']);
    this.drawArm(RULES.angHold); this.obj.visible = false; this.ring.visible = false;
    if (hand.events.length && hand.shown.valid) {
      this.handY = Math.min(1.6, Math.max(0.8, hand.events[0].p[1]));
      this.place(ctx, xrFrame); this.home = this.homeAt(ctx);
      this.phase = 'HOME'; this.homeSince = null;
    }
    return;
  }
  // HOME (2026-12-03): wait until the shown hand rests in the ring for HOME_HOLD_MS, then throw
  if (this.phase === 'RUN' && this.throw.state === 'DONE' && t >= this.feedbackUntil) { this.phase = 'HOME'; this.homeSince = null; }
  if (this.phase === 'HOME') {
    const inRing = hand.shown.valid && dist(this.toLocal(hand.shown.p), this.home) <= RULES.homeR;
    this.homeSince = inRing ? (this.homeSince === null ? t : this.homeSince) : null;
    this.ring.visible = true; this.ring.position.set(this.home[0], this.home[1], this.home[2]);
    this.ring.material.color.setHex(inRing ? 0x2f8f57 : 0x5bd18b);
    this.drawArm(RULES.angHold); this.obj.visible = false;
    this.text(['초록 고리에 손을 두고 기다리기', '색을 부르면 그 색 끝을 잡기']);
    if (inRing && t - this.homeSince >= HOME_HOLD_MS) { this.phase = 'RUN'; this.newThrow(ctx, t); this.text([]); }
    else return;
  }
  const cur = this.throw;
  if (cur.state !== 'DONE') {
    const shownL = hand.shown.valid ? this.toLocal(hand.shown.p) : null;
    const rawL = hand.raw && hand.raw.valid ? this.toLocal(hand.raw.p) : null;
    const evs = hand.events.map(e => ({ t: e.t, tRaw: e.tRaw, p: this.toLocal(e.p) }));
    cur.step(t, { p: shownL, raw: rawL, events: cur.state === 'FLIGHT' || t >= cur.tRelease ? evs : [] });
    if (!this.callScheduled && t >= cur.tRelease) {             // schedule the call at the release
      this.callMethod = audio.schedule(COLORS[cur.color], cur.tCall); this.callScheduled = true;
    }
    if (cur.state === 'DONE') this.finish(cur, t);
    else this.text([]);
  }
  // draw: the ring stays until the call, red once the hand left it early
  this.ring.visible = cur.state !== 'DONE' && t < cur.tCall;
  this.ring.material.color.setHex(cur.tLeave !== null ? 0xe53935 : 0x2f8f57);
  this.drawArm(cur.armAngle(t));
  // after the throw is decided: a caught object follows the shown hand; a missed one flies on
  // (closed form) until it passes the participant, so it never freezes in the air
  let p = cur.p, q = cur.q, vis = true;
  if (cur.state === 'DONE') {
    if (cur.outcome === 'success' && hand.shown.valid) {
      const h = this.toLocal(hand.shown.p), c = cur.grab.carry;
      p = [h[0] + c[0], h[1] + c[1], h[2] + c[2]];
    } else if (cur.outcome !== 'success') {
      p = cur.posAt(t); q = cur.quatAt(t);
      vis = p[2] < RULES.endZ + 0.5 && p[1] > 0;
    }
    vis = vis && t < this.feedbackUntil;
  }
  this.obj.visible = vis;
  this.obj.position.set(p[0], p[1], p[2]);
  this.obj.quaternion.set(q[0], q[1], q[2], q[3]);
},
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `this.placed` | 상태 | 판을 놓았는가. `place`가 `true`를 줄 때까지 다시 시도 |
| `this.phase` | 상태 | `'CALIBRATE'`, `'HOME'`, `'RUN'` |
| `inRing` | 지역 | 화면 속 손(판 좌표)이 고리 중심에서 `homeR` 안인가 |
| `this.homeSince` | 상태 | 고리에 들어온 시각(ms). 나가면 `null`로 돌아가 다시 센다 |
| `hand.raw` → `rawL` | 지역 | 실제 손을 판 좌표로 바꿔 `step`에 넘긴다(먼저 출발 판정용) |
| `this.ring` | 상태 | 대기 중에는 진한 초록(안)·연한 초록(밖). 던지기 중에는 호출 전까지 보이고, 먼저 출발이면 빨강 |

**결과판 문구** (466행). 먼저 출발이면 끝에 "· 먼저 출발"을 붙인다.

원문: `app/js/tricatch.js` (커밋 1430191, 466행)

```js
const time = (r.grabFromCall === null ? '' : ` · 호출부터 ${Math.round(r.grabFromCall)} ms`) + (r.early ? ' · 먼저 출발' : '');
```

**`botSample(t)`** — 자동 손(`?bot=1`). 고리에서 기다리다 호출 200 ms 뒤 최소 저크 경로로 출발해, 도착 20 ms 전 부른 팔 끝이 있을 자리에 닿아 30 ms 누른다. 지연을 보정하지 않으므로 출발 시각(`botTruth`)은 지연과 무관하다. `analysis/onset.py`가 찾은 출발 시각을 이것과 맞춰 본다.

원문: `app/js/tricatch.js` (커밋 1430191, 492–515행)

```js
botSample(t) {
  if (!this.root.visible) return { t, valid: false, p: null, grip: 0, source: 'bot' };
  let p = this.home ? this.home.slice() : [0, this.handY, RULES.targetZ], grip = 0;
  // calibration: press on the first 3 of every 40 frames (frame count, as in sticks.js). A clock-based
  // rule (t % 400 < 40) missed its 40 ms slot when frames came sparsely or unevenly (found 2026-11-30
  // in headless Edge: the bot never left calibration).
  this.botFrames = (this.botFrames || 0) + 1;
  if (this.phase === 'CALIBRATE') grip = this.botFrames % 40 < 3 ? 1 : 0;
  else if (this.throw && this.throw.state !== 'DONE') {
    const th = this.throw, tPress = th.tRelease + th.T - 20, tOn = th.tCall + BOT_ONSET_MS;
    if (!this.botAt || this.botAt.th !== th) {
      this.botAt = { th, p: th.tipOf(th.color, th.posAt(tPress), th.quatAt(tPress)), t: tPress, tOn };
      this.botTruth.push({ throw: this.count, onset: tOn, pressRaw: tPress });
      if (this.botTruth.length > 200) this.botTruth.shift();
    }
    const b = this.botAt, from = this.home || p;
    const u = minJerk((t - b.tOn) / Math.max(1, b.t - b.tOn));
    p = from.map((v, k) => v + (b.p[k] - v) * u);
    grip = t >= b.t && t < b.t + 30 ? 1 : 0;
  } else if (this.phase === 'RUN' && this.botAt && this.throw && this.botAt.th === this.throw) p = this.botAt.p;
  // (in HOME, after the feedback, the bot is back in the ring and waits there for the next throw)
  const v = new this.THREE.Vector3(p[0], p[1], p[2]); this.frame.localToWorld(v);
  return { t, valid: true, p: [v.x, v.y, v.z], grip, source: 'bot' };
},
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `tPress` | 지역 | 누르는 시각(ms) = 놓은 시각 + 비행 시간 − 20 |
| `tOn` | 지역 | 출발 시각(ms) = `tCall + BOT_ONSET_MS` |
| `this.botAt` | 상태 | 이번 던지기의 목표 `{th, p(판 좌표, m), t: tPress, tOn}` |
| `u` | 지역 | 최소 저크 진행률. `tOn` 전에는 0(고리에 정지), `tPress`에 1 |
| `p` | 지역 | 이번 프레임 손 위치 = 고리 + (목표 − 고리) × u |

**왜 피드백 뒤 고리로 돌아가나.** 처음 구현에서는 잡은 뒤 손이 잡은 자리에 머물러서 다음 던지기가 시작되지 않았다(시뮬레이터에서 지연마다 1번만 던짐). 피드백 동안(`RUN`)만 잡은 자리에 두고, `HOME`이 되면 고리에서 기다리게 했다.

**`status()`** (530행). 첫 던지기 전 대기 중이면 그렇게 알린다.

원문: `app/js/tricatch.js` (커밋 1430191, 530행)

```js
if (this.phase === 'HOME' && !this.throw) return 'tricatch: waiting in the home ring';
```

#### 8.7.3 검사

**자체 검사 5c** (모두 37개).

원문: `app/js/selftest.js` (커밋 1430191, 258–276행)

```js
// 5c. home ring (2026-12-03): a raw hand that leaves the ring before the call marks an early start
//     (tLeave = that frame); leaving after the call, or no ring at all, does not
{
  const home = [0, 1.2, -0.23];
  const run = (leaveAt, cfg) => {
    const th = mk(17, 1, cfg), F = 1000 / 90;
    for (let t = 0; th.state !== 'DONE' && t < 8000; t += F) {
      const away = leaveAt(th) !== null && t >= leaveAt(th);
      th.step(t, { p: null, raw: away ? [0, 1.2, -0.30] : home, events: [] });
    }
    return th.result();
  };
  const e1 = run(th => th.tCall - 100, { home }), e2 = run(th => th.tCall + 150, { home }),
    e3 = run(() => null, { home }), e4 = run(th => th.tCall - 100, {});
  check('5.6', `home ring: leaving 100 ms before the call -> early (tLeave - tCall = ${e1.tLeave === null ? '-' : Math.round(e1.tLeave - e1.tCall)} ms), ` +
    `150 ms after -> ${e2.early}, staying -> ${e3.early}, no ring -> ${e4.early}`,
    e1.early && e1.tLeave - e1.tCall >= -100 && e1.tLeave - e1.tCall < -100 + 1000 / 90 &&
    !e2.early && !e3.early && !e4.early && e4.home === null);
}
```

| 확인 내용 | 결과 |
|---|---|
| 호출 100 ms 전에 실제 손이 고리를 벗어나면 `early`, `tLeave − tCall`이 −100 ms에서 한 프레임 안(−90 ms) | 통과 |
| 호출 150 ms 뒤에 벗어나면 먼저 출발 아님 | 통과 |
| 고리에 계속 있으면 아님 | 통과 |
| 고리 없이(`home: null`) 돌리면 판정하지 않음 | 통과 |

**시뮬레이터 검사 C** (`sim_tricatch.js`). 던지기마다 고리가 있었는지, 자동 손이 먼저 출발로 찍히지 않았는지, 계획 출발이 `tCall + 200 ms`인지 본다.

원문: `app/tests/sim_tricatch.js` (커밋 1430191, 48–49행)

```js
const tr = task.botTruth[task.botTruth.length - 1];
Object.assign(rows[rows.length - 1], { home: !!r.home, early: r.early, onsetErr: tr ? tr.onset - r.tCall - 200 : null });
```

원문: `app/tests/sim_tricatch.js` (커밋 1430191, 70행)

```js
const cOk = r.rows.length > 0 && r.rows.every(x => x.home && !x.early && x.onsetErr !== null && Math.abs(x.onsetErr) < 1e-6);
```

| 지연 | 던짐 | 성공 / 색 오류 / 빗나감 / 놓침 | 검사 A, B, C |
|---|---|---|---|
| 0 ms | 13 | 13 / 0 / 0 / 0 | 통과 |
| 25 ms | 13 | 13 / 0 / 0 / 0 | 통과 |
| 50 ms | 12 | 2 / 10 / 0 / 0 | 통과 |
| 100 ms | 12 | 1 / 6 / 5 / 0 | 통과 |

던지기 순서(색·궤적)가 매번 무작위라 성공 수는 실행마다 조금 다르다. 지연이 커질수록 색 오류와 빗나감이 느는 경향은 같다.

#### 8.7.4 직접 확인하는 방법

1. 설정창에서 과제 B를 고르고 헤드셋에서 컨트롤러로 그립해 손 높이를 정한다.
2. 낙하 지점보다 조금 아래·앞에 **초록 고리**가 보이고 "초록 고리에 손을 두고 기다리기"가 뜬다. 손을 고리에 넣으면 고리가 진해지고 0.3초 뒤 던지기가 시작된다.
3. 일부러 색을 부르기 전에 손을 빼 본다. 고리가 **빨갛게** 바뀌고, 결과판 끝에 "· 먼저 출발"이 붙어야 한다.
4. 기록을 켜고(`Block running`) 몇 번 던진 뒤 `data/pilot/<세션>/trials.jsonl`의 과제 B 줄에 `"early":true`와 `"tLeave"` 값이 있어야 한다. 기다렸다 잡은 줄은 `"early":false`다.
5. PC에서는 `http://localhost:8080/index.html?bot=1`로 열면 자동 손이 고리에서 기다리다 호출 뒤 매끄럽게 뻗는다.

### 8.8 움직임 시작 검출 — `analysis/onset.py` (2026-12-03, 커밋 1c5e63f)

**무엇을, 왜.** 잡기 시간 = RT + MT + Δ를 나누려면 진짜 손이 움직이기 시작한 시각 t_on이 필요하다(계획서 §6.1). 이 단계에서 만든 것은 다음과 같다.

| 파일 | 하는 일 |
|---|---|
| `analysis/load.py` | 세션 폴더(`session.json`, `trials.jsonl`, `frames.jsonl`)를 읽어 블록별 배열로 만든다 |
| `analysis/onset.py` | 시행마다 t_on, RT, MT, 상태를 구해 CSV(`onset.csv`)로 쓴다 |
| `app/tests/sim_export.js` | 실제 과제 코드와 매끄러운 자동 손으로 기록 파일과 정답(`truth.jsonl`)을 만든다(서버 없이) |
| `analysis/tests/test_onset.py` | 합성 궤적, 특수한 경우, 자동 손 기록(지연 0/25/50/100 ms)으로 검사 |

**계획과 달라진 점: t_on은 외삽으로 정한다.** 계획서 §6.3의 규칙은 "속도가 0.2 m/s를 2프레임 넘은 곳에서, 0.05 m/s 아래였던 마지막 프레임으로 되짚기"였다. 합성 최소 저크 궤적으로 재 보니 이 규칙은 **느린 움직임일수록 출발을 늦게 잡았다.** 지연 때문에 이동이 느려지면 RT가 실제보다 늘어난 것처럼 보이므로, 가설("RT는 Δ와 무관") 검정에 정면으로 걸린다. 그래서 문턱은 "움직임이 있었나"와 대략의 위치를 찾는 데만 쓰고, 출발 시각은 다음처럼 정했다.

- 매끄러운 출발에서 속도는 (t − t_on)²에 비례한다. 그래서 √속도는 상승 구간에서 직선이 된다.
- 최고 속도의 5–50% 구간 프레임으로 √속도 직선을 맞추고, 0이 되는 시각을 구한다.
- 5프레임 평활이 이 시각을 1.5프레임 앞당기므로 다시 더한다(72·90·120 Hz에서 거의 일정했다).

합성 궤적(72 Hz, 위치 잡음 0.5 mm, 60회 평균)에서 잰 치우침(검출 − 참값, ms):

| 거리 | 이동 시간 | 계획서 규칙 | 외삽(채택) |
|---|---|---|---|
| 10 cm | 250 / 350 / 500 / 700 ms | −2 / +15 / +40 / +77 | −4 / +2 / −6 / +3 |
| 20 cm | 250 / 350 / 500 / 700 ms | −11 / +3 / +21 / +48 | −5 / 0 / −2 / −3 |
| 40 cm | 250 / 350 / 500 / 700 ms | −19 / −9 / +7 / +27 | −11 / +1 / +1 / −3 |

(이 표는 외삽 구간을 10–40%로 둔 중간 시험의 값이다. 5–50%로 넓힌 뒤에는 빠른 이동의 치우침이 −3 ms 수준으로 더 줄었다. 아래 검사 1 참고.) 계획서 규칙의 값도 `t_on_thr` 열로 남겨 비교할 수 있게 했다. 계획서 §6.3(7번 추가), §6.4, §6.6도 고쳤다.

**과제 B.** 출발 고리(§8.7)를 넣었으므로 과제 A와 같은 방법을 쓴다. 계획서의 "방향 각 30°" 방식은 쓰지 않는다.

#### 8.8.1 `load.py`

**`read_jsonl(path)`** — 한 줄에 JSON 하나인 파일을 dict 목록으로 읽는다. 파일이 없으면 빈 목록이다.

원문: `analysis/load.py` (커밋 1c5e63f, 17–22행)

```python
def read_jsonl(path):
    """List of dicts, one per non-empty line. A missing file gives []."""
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]
```

**`block_frames(frames, block)`** — 한 블록의 프레임을 시각 순으로 정렬해 배열로 만든다. 추적이 끊긴 프레임의 위치는 NaN이다.

원문: `analysis/load.py` (커밋 1c5e63f, 25–43행)

```python
def block_frames(frames, block):
    """Frames of one block as arrays: t (n,) ms; raw (n, 3) m, NaN where the hand was not tracked;
    shown (n, 3) m, NaN where not shown; tq (n,) ms (delay line read time)."""
    fs = [f for f in frames if f.get("blk") == block]
    fs.sort(key=lambda f: f["t"])
    n = len(fs)
    t = np.array([f["t"] for f in fs], dtype=float)
    raw = np.full((n, 3), np.nan)
    shown = np.full((n, 3), np.nan)
    tq = np.full(n, np.nan)
    for i, f in enumerate(fs):
        r, s = f.get("raw") or {}, f.get("shown") or {}
        if r.get("v") and r.get("p") is not None:
            raw[i] = r["p"]
        if s.get("v") and s.get("p") is not None:
            shown[i] = s["p"]
        if s.get("tq") is not None:
            tq[i] = s["tq"]
    return {"t": t, "raw": raw, "shown": shown, "tq": tq}
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `frames` | 인자 | `frames.jsonl`의 모든 줄(dict) |
| `block` | 인자 | 블록 번호(`blk`) |
| `t` | 반환 | (n,) 프레임 시각(ms, 헤드셋 프레임 시계) |
| `raw`, `shown` | 반환 | (n, 3) 진짜 손, 화면 속 손 위치(m). 없으면 NaN |
| `tq` | 반환 | (n,) 지연 버퍼를 읽은 시각(ms). `t − tq`가 실제 지연 |

**`load_session(path)`** — 세션 폴더 하나를 읽는다. 시행 기록과 블록 시작·끝 줄을 나누고, 프레임은 블록별로 묶는다.

원문: `analysis/load.py` (커밋 1c5e63f, 46–59행)

```python
def load_session(path):
    """{dir, meta, trials (records only), blocks (block_start/end lines), frames (by block number)}."""
    meta_path = os.path.join(path, "session.json")
    meta = {}
    if os.path.exists(meta_path):
        with open(meta_path, encoding="utf-8") as f:
            meta = json.load(f)
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    trials = [r for r in lines if not r.get("type")]
    blocks = [r for r in lines if r.get("type")]
    frames = read_jsonl(os.path.join(path, "frames.jsonl"))
    nums = sorted({f.get("blk") for f in frames if f.get("blk") is not None})
    return {"dir": path, "meta": meta, "trials": trials, "blocks": blocks,
            "frames": {b: block_frames(frames, b) for b in nums}}
```

**`session_dirs(path)`** — 세션 폴더 하나, 참가자 폴더, `data/` 전체 중 무엇을 주든 그 아래 세션 폴더 목록을 돌려준다.

원문: `analysis/load.py` (커밋 1c5e63f, 62–71행)

```python
def session_dirs(path):
    """Session folders under path: path itself if it holds trials.jsonl, otherwise every folder below
    it that does (a participant folder or the whole data/ folder)."""
    if os.path.exists(os.path.join(path, "trials.jsonl")):
        return [path]
    out = []
    for d, _, files in os.walk(path):
        if "trials.jsonl" in files:
            out.append(d)
    return sorted(out)
```

#### 8.8.2 `onset.py`

**기준값.** 파일럿 기록을 보고 한 번 정한 뒤 본 실험 전에 고정한다(계획서 §6.3).

원문: `analysis/onset.py` (커밋 1c5e63f, 50–63행)

```python
V_ON = 0.20             # m/s, movement
V_REST = 0.05           # m/s, rest
ON_FRAMES = 2           # frames in a row above V_ON
SMOOTH_FRAMES = 5       # moving average width (frames)
ANTICIPATION_MS = 100   # RT below this: anticipatory (a guess, not a reaction)
REST_LOOKBACK_MS = 500  # the rest frame must lie at most this long before t_s
NO_GRAB_WINDOW_MS = 1500  # search window after t_s when there was no grip
FIT_LO, FIT_HI = 0.05, 0.50   # fraction of the peak: frames used for the sqrt(speed) line
                              # (0.10-0.40 left fast reaches with < 3 frames at 72 Hz)
FIT_MIN_POINTS = 3
FIT_SHIFT_FRAMES = 1.5        # the smoothing bias of the fitted zero (frames), added back
FIT_MAX_EARLY_MS = 120        # the fitted onset may lie at most this long before the rest frame
                              # (the rest frame is up to ~80 ms late for slow reaches)
N_STICKS = 6            # task A: sticks in a row (js/sticks.js RULES.n)
```

| 이름 | 값 | 뜻 |
|---|---|---|
| `V_ON` | 0.20 m/s | 움직임 문턱. `ON_FRAMES`(2)프레임 연속으로 넘어야 한다 |
| `V_REST` | 0.05 m/s | 정지 문턱. 되짚을 때 쓴다 |
| `SMOOTH_FRAMES` | 5 | 이동 평균 폭(프레임) |
| `ANTICIPATION_MS` | 100 ms | RT가 이보다 짧으면 예측 반응(찍기) |
| `REST_LOOKBACK_MS` | 500 ms | 정지 프레임은 자극 전 이 시간 안에 있어야 한다. 없으면 `no_rest` |
| `NO_GRAB_WINDOW_MS` | 1500 ms | 쥐지 않은 시행에서 자극 뒤 찾는 범위 |
| `FIT_LO`, `FIT_HI` | 0.05, 0.50 | 외삽에 쓰는 프레임: 최고 속도의 5–50% |
| `FIT_MIN_POINTS` | 3 | 외삽에 필요한 최소 프레임 수. 모자라면 문턱 방식 값을 쓴다 |
| `FIT_SHIFT_FRAMES` | 1.5 | 평활이 앞당긴 만큼 더하는 값(프레임) |
| `FIT_MAX_EARLY_MS` | 120 ms | 외삽값이 되짚은 정지 프레임보다 이보다 더 이르면 버린다 |
| `N_STICKS` | 6 | 과제 A 막대 수(`sticks.js` `RULES.n`) |

**`velocity(t, p, smooth)`** — 위치에서 속도를 구한다. 3프레임 중앙 차분 뒤, 가운데 기준 5프레임 이동 평균을 한다. 창 안에 NaN이 하나라도 있으면 그 프레임은 NaN으로 남긴다. 추적이 끊긴 구간을 평균으로 덮지 않기 위해서다. 가운데 기준 필터라 시간 지연이 없다.

원문: `analysis/onset.py` (커밋 1c5e63f, 66–82행)

```python
def velocity(t, p, smooth=SMOOTH_FRAMES):
    """(n, 3) velocity in m/s from times t (ms) and positions p (m, NaN = not tracked).
    3-frame central difference, then a centered moving average of `smooth` frames. A frame whose
    window holds a NaN stays NaN, so lost tracking is never smoothed over."""
    n = len(t)
    v = np.full((n, 3), np.nan)
    if n >= 3:
        dt = (t[2:] - t[:-2]) / 1000.0
        with np.errstate(invalid="ignore", divide="ignore"):
            v[1:-1] = (p[2:] - p[:-2]) / dt[:, None]
    if smooth <= 1:
        return v
    h = smooth // 2
    out = np.full((n, 3), np.nan)
    for i in range(h, n - h):
        out[i] = v[i - h:i + h + 1].mean(axis=0)   # NaN if any frame in the window is NaN
    return out
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `t` | 인자 | (n,) 프레임 시각(ms) |
| `p` | 인자 | (n, 3) 위치(m), NaN = 추적 없음 |
| `smooth` | 인자 | 이동 평균 폭(프레임). 1이면 평활 없음 |
| `v` | 지역 | 중앙 차분 속도(m/s). 양 끝 프레임은 NaN |
| 반환 | | (n, 3) 평활한 속도(m/s) |

**`detect(t, s, t_s, t_end, …)`** — 한 신호에서 출발을 찾는다. 세 단계다.

1. 자극 뒤 처음으로 `s > V_ON`이 2프레임 이어진 프레임(`cross`)을 찾는다.
2. 거기서 `s < V_REST`인 마지막 프레임(`j`)으로 되짚는다. 이것이 계획서 방식 값 `t_thr`다.
3. `fit_onset`으로 외삽한 값을 t_on으로 쓴다.

그 뒤 다시 정지했다가 또 문턱을 넘으면 `multiple`이다.

원문: `analysis/onset.py` (커밋 1c5e63f, 85–128행)

```python
def detect(t, s, t_s, t_end, v_on=V_ON, v_rest=V_REST, on_frames=ON_FRAMES, fit=True):
    """Onset in signal s (m/s, one value per frame at times t, ms) between t_s and t_end (ms).
    Returns (t_on or None, status, info) with status 'ok', 'none' (no crossing), 'multiple' (the
    signal fell back to rest and crossed again), 'no_rest' (no rest frame within REST_LOOKBACK_MS
    before t_s) or 'track_loss' (NaN between the rest frame and the crossing).
    info: {t_thr: the plan's rest frame time, method: 'fit' or 'threshold', n_fit: frames fitted}.
    fit=False gives the plan's rule alone (t_on = t_thr)."""
    info = {"t_thr": None, "method": None, "n_fit": 0}
    idx = np.nonzero((t >= t_s) & (t <= t_end))[0]
    if len(idx) == 0:
        return None, "none", info
    above = np.nan_to_num(s, nan=-np.inf) > v_on
    cross = None
    for i in idx:
        if i + on_frames - 1 < len(s) and above[i:i + on_frames].all():
            cross = i
            break
    if cross is None:
        return None, ("track_loss" if np.isnan(s[idx]).any() else "none"), info
    # back to the last rest frame
    j = cross
    while j >= 0 and not (s[j] < v_rest):
        if t[j] < t_s - REST_LOOKBACK_MS:          # moving since long before the stimulus
            return None, "no_rest", info
        if np.isnan(s[j]):
            return None, "track_loss", info
        j -= 1
    if j < 0 or t[j] < t_s - REST_LOOKBACK_MS:
        return None, "no_rest", info
    info["t_thr"] = float(t[j])
    t_on, info["method"] = float(t[j]), "threshold"
    if fit:
        r = fit_onset(t, s, j, cross, t_end)
        if r is not None:
            t_on, info["n_fit"], info["method"] = r[0], r[1], "fit"
    # a second movement: back to rest, then above v_on again, before t_end
    later = np.nonzero((t > t[cross]) & (t <= t_end))[0]
    rested = False
    for i in later:
        if s[i] < v_rest:
            rested = True
        elif rested and i + on_frames - 1 < len(s) and above[i:i + on_frames].all():
            return t_on, "multiple", info
    return t_on, "ok", info
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `s` | 인자 | 프레임마다의 신호(m/s): 속도 크기, 또는 이동 막대에서는 그 막대 쪽 성분 |
| `t_s`, `t_end` | 인자 | 찾는 범위(ms): 자극 시각부터 진짜 손의 그립 시각까지 |
| `fit` | 인자 | `False`면 계획서 방식만 쓴다 |
| `idx` | 지역 | 범위 안 프레임 번호 |
| `above` | 지역 | 프레임마다 `s > v_on`인가. NaN은 거짓으로 본다 |
| `cross` | 지역 | 처음 2프레임 연속으로 문턱을 넘은 프레임 |
| `j` | 지역 | 되짚은 정지 프레임. 되짚다가 자극 전 500 ms를 넘으면 `no_rest`(자극 전부터 계속 움직임), NaN을 만나면 `track_loss` |
| `later`, `rested` | 지역 | `cross` 뒤 정지했다가 다시 문턱을 넘는지 보는 데 쓴다 |
| 반환 | | `(t_on, 상태, info)`. info = `{t_thr, method('fit'·'threshold'), n_fit}` |

**`fit_onset(t, s, j, cross, t_end)`** — 외삽 단계. `cross`부터 `t_end`까지에서 최고 속도 프레임(`k`)을 찾는다. `j..k` 가운데 속도가 최고의 5–50%인 프레임으로 √s를 시각에 대해 직선으로 맞추고, 0이 되는 시각에 1.5프레임을 더한다.

원문: `analysis/onset.py` (커밋 1c5e63f, 131–151행)

```python
def fit_onset(t, s, j, cross, t_end):
    """Step 3b: zero of the line through sqrt(s) on the rising frames (FIT_LO..FIT_HI of the peak)
    between the rest frame j and the peak, plus FIT_SHIFT_FRAMES frames. None when it cannot be fitted
    or lands outside [rest frame - FIT_MAX_EARLY_MS, crossing]."""
    k_end = int(np.searchsorted(t, t_end, side="right"))
    seg = s[cross:max(k_end, cross + 1)]
    if len(seg) == 0 or np.isnan(seg).all():
        return None
    k = cross + int(np.nanargmax(seg))                # peak of this movement
    pk = s[k]
    idx = [i for i in range(j, k + 1) if FIT_LO * pk <= s[i] <= FIT_HI * pk]
    if len(idx) < FIT_MIN_POINTS:
        return None
    m, b = np.polyfit(t[idx], np.sqrt(s[idx]), 1)
    if not m > 0:
        return None
    frame = float(np.median(np.diff(t[max(0, j - 5):k + 1])))
    t_on = -b / m + FIT_SHIFT_FRAMES * frame
    if t_on < t[j] - FIT_MAX_EARLY_MS or t_on > t[cross]:
        return None
    return float(t_on), len(idx)
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `k`, `pk` | 지역 | 최고 속도 프레임, 그 속도(m/s) |
| `idx` | 지역 | 외삽에 쓰는 프레임(최고의 5–50%) |
| `m`, `b` | 지역 | √s = m·t + b의 기울기, 절편 |
| `frame` | 지역 | 프레임 간격(ms)의 중앙값 |
| 반환 | | `(t_on, 쓴 프레임 수)`. 맞출 수 없거나 결과가 `[정지 프레임 − 120 ms, cross]` 밖이면 `None` |

**왜 이 범위로 거르나.** 외삽값이 문턱을 넘은 프레임보다 늦을 수는 없다. 또 느린 움직임에서도 되짚은 정지 프레임보다 80 ms 넘게 이른 경우는 합성 시험에서 없었다. 이 범위를 벗어나면 잡음 때문에 직선이 틀어진 것이므로 문턱 방식 값을 쓴다.

**`stick_world(rec, y)`와 `at(t, arr, tx)`** — 과제 A 시행 기록의 판 위치(`frameOrigin`)와 방향(`frameYaw`), 간격(`gap`)으로 그 막대의 세계 좌표를 다시 계산한다. 막대 판 좌표의 x는 (i − 2.5) × gap이고 z = 0이다. `at`은 시각 `tx`에 가장 가까운 프레임의 값을 고른다.

원문: `analysis/onset.py` (커밋 1c5e63f, 154–165행)

```python
def stick_world(rec, y):
    """Task A: world position (m) of stick rec['stick'] at height y, from the stick frame recorded
    with the trial (frameOrigin, frameYaw; local x = (i - (n-1)/2) * gap, z = 0)."""
    x = (rec["stick"] - (N_STICKS - 1) / 2) * rec["gap"]
    o, yaw = rec["frameOrigin"], rec["frameYaw"]
    # three.js rotation about y: local (x, 0, 0) -> world (x cos, 0, -x sin)
    return np.array([o[0] + x * math.cos(yaw), y, o[2] - x * math.sin(yaw)])


def at(t, arr, tx):
    """Row of arr at the frame nearest to time tx."""
    return arr[int(np.argmin(np.abs(t - tx)))]
```

**`trial_onset(rec, fr, vel)`** — 시행 기록 하나를 처리한다. 자극 시각(과제 A `tDrop`, 과제 B `tCall`)을 고르고, 신호를 정해 `detect`를 부른 뒤 상태를 정한다.

원문: `analysis/onset.py` (커밋 1c5e63f, 168–208행)

```python
def trial_onset(rec, fr, vel):
    """One trial record -> dict with t_s, t_on, RT, MT, status, use_rtmt (see the module text)."""
    task = rec.get("task")
    t, raw = fr["t"], fr["raw"]
    if task == "A":
        t_s, kind = rec.get("tDrop"), ("first" if rec.get("order") == 0 else "moving")
    else:
        t_s, kind = rec.get("tCall"), "throw"
    t_raw = rec.get("tGrabRaw")
    out = {"kind": kind, "t_s": t_s, "t_on": None, "t_on_thr": None, "method": None, "rt_ms": None, "mt_ms": None, "status": None}
    if t_s is None or len(t) == 0:
        out["status"] = "no_stimulus" if t_s is None else "no_frames"
        return out
    t_end = t_raw if t_raw is not None else t_s + NO_GRAB_WINDOW_MS

    speed = np.linalg.norm(vel, axis=1)
    if kind == "moving" and all(k in rec for k in ("gap", "frameOrigin", "frameYaw")):
        h0 = at(t, raw, t_s)
        if np.isnan(h0).any():
            out["status"] = "track_loss"
            return out
        u = stick_world(rec, h0[1]) - h0
        u = u / max(np.linalg.norm(u), 1e-9)
        s = vel @ u
    else:
        s = speed

    t_on, st, info = detect(t, s, t_s, t_end)
    out["t_on_thr"], out["method"] = info["t_thr"], info["method"]
    if kind == "first" and st == "none" and t_raw is not None:
        t_on, st, out["method"] = t_raw, "in_place", "in_place"
    if t_on is not None:
        out["t_on"] = t_on
        out["rt_ms"] = t_on - t_s
        out["mt_ms"] = (t_raw - t_on) if t_raw is not None else None
        if st in ("ok", "in_place") and out["rt_ms"] < ANTICIPATION_MS:
            st = "anticipatory"
    if st in ("ok", "in_place") and rec.get("early"):
        st = "early"
    out["status"] = st if st in ("ok", "in_place", "anticipatory", "early", "track_loss", "no_rest") else "ambiguous_" + st
    return out
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `rec` | 인자 | `trials.jsonl`의 한 줄 |
| `fr`, `vel` | 인자 | 그 블록의 프레임 배열, 진짜 손 속도(m/s) |
| `kind` | 지역 | `first`(과제 A 첫 막대), `moving`(이동 막대), `throw`(과제 B) |
| `t_end` | 지역 | 진짜 그립 시각. 쥐지 않았으면 자극 + 1.5 s |
| `h0`, `u` | 지역 | 이동 막대: 자극 시각의 손 위치(m), 손→새 막대 단위 벡터. 신호는 `vel · u`다. 앞 막대를 잡은 손이 아직 반대로 움직이고 있어도 새 막대 쪽 출발을 찾는다 |
| 상태 | 반환 | `ok`, `in_place`(첫 막대를 제자리에서 쥠: t_on = 그립, MT 0), `anticipatory`(RT < 100 ms), `early`(과제 B 먼저 출발), `no_rest`, `track_loss`, `ambiguous_none`, `ambiguous_multiple` |

**`COLUMNS`, `session_onsets(path)`, `write_csv`, `summary`, `main`** — 세션의 모든 시행에 `trial_onset`을 적용해 CSV 한 줄씩 만든다. 블록마다 속도는 한 번만 계산한다(`vel_cache`). `use_rtmt`는 상태가 `ok`이거나 `in_place`이고 MT가 있을 때만 참이다. RT·MT 분석은 이 열로 거른다. `grab_ms`(잡기 시간)는 상태와 무관하게 채운다.

원문: `analysis/onset.py` (커밋 1c5e63f, 211–243행)

```python
COLUMNS = ["participant", "session", "block", "task", "delayMs", "practice", "trial", "seq", "stick", "order",
           "throw", "kind", "t_s", "t_on", "t_on_thr", "method", "t_grab_raw", "t_grab_delayed", "rt_ms", "mt_ms", "grab_ms",
           "status", "use_rtmt", "caught", "outcome", "early"]


def session_onsets(path):
    """Rows (dicts with COLUMNS) for every trial record of one session folder."""
    s = load_session(path)
    meta = s["meta"]
    vel_cache = {}
    rows = []
    for rec in s["trials"]:
        b = rec.get("block")
        fr = s["frames"].get(b)
        if fr is None:
            fr = {"t": np.zeros(0), "raw": np.zeros((0, 3))}
        if b not in vel_cache:
            vel_cache[b] = velocity(fr["t"], fr["raw"])
        o = trial_onset(rec, fr, vel_cache[b])
        tg = rec.get("tGrabDelayed")
        rows.append({
            "participant": meta.get("participant"), "session": meta.get("session") or os.path.basename(path),
            "block": b, "task": rec.get("task"), "delayMs": rec.get("delayMs"), "practice": rec.get("practice"),
            "trial": rec.get("trial"), "seq": rec.get("seq"), "stick": rec.get("stick"), "order": rec.get("order"),
            "throw": rec.get("throw"), "kind": o["kind"], "t_s": o["t_s"], "t_on": o["t_on"],
            "t_on_thr": o["t_on_thr"], "method": o["method"],
            "t_grab_raw": rec.get("tGrabRaw"), "t_grab_delayed": tg,
            "rt_ms": o["rt_ms"], "mt_ms": o["mt_ms"],
            "grab_ms": (tg - o["t_s"]) if (tg is not None and o["t_s"] is not None) else None,
            "status": o["status"], "use_rtmt": o["status"] in ("ok", "in_place") and o["mt_ms"] is not None,
            "caught": rec.get("caught"), "outcome": rec.get("outcome"), "early": rec.get("early"),
        })
    return rows
```

| 열 | 뜻 |
|---|---|
| `t_s`, `t_on`, `t_on_thr` | 자극, 출발(채택), 출발(계획서 방식) 시각(ms) |
| `method` | `fit`, `threshold`(외삽 불가), `in_place` |
| `t_grab_raw`, `t_grab_delayed` | 진짜 그립, 시스템이 알아챈 그립(ms) |
| `rt_ms`, `mt_ms`, `grab_ms` | RT, MT, 잡기 시간(ms) |
| `status`, `use_rtmt` | 상태, RT·MT 분석에 넣는가 |

실행: `python analysis/onset.py data/pilot/<세션>`이면 그 폴더에 `onset.csv`를 쓴다. 폴더 대신 참가자 폴더나 `data/`를 주면 아래 세션을 모두 처리한다. `-o 파일`을 주면 한 파일로 모은다.

#### 8.8.3 `app/tests/sim_export.js` — 정답이 있는 기록 만들기

`sim_record.js`(§8.5)처럼 실제 과제 코드, `hand.js`, `logger.js`를 node에서 돌린다. 다만 `fetch`를 가짜로 바꿔, `serve.py`가 쓰는 것과 같은 파일을 한 폴더에 바로 쓴다. 그래서 서버 없이 검사할 수 있다. 자동 손의 계획 출발 시각을 `truth.jsonl`로 함께 남긴다.

원문: `app/tests/sim_export.js` (커밋 1c5e63f, 27–41행)

```js
// stand-in for serve.py: the same files, the same one-object-per-line JSON
global.fetch = async (url, opt) => {
  const body = JSON.parse(opt.body), u = String(url);
  let out;
  if (u.endsWith('api/session')) {
    fs.writeFileSync(path.join(OUT, 'session.json'),
      JSON.stringify(Object.assign({}, body.meta, { session: 'sim', participant: body.participant }), null, 1));
    out = { session: 'sim' };
  } else {
    const kind = u.endsWith('api/trial') ? 'trials' : 'frames', rows = body[kind === 'trials' ? 'records' : 'frames'];
    fs.appendFileSync(path.join(OUT, `${kind}.jsonl`), rows.map(r => JSON.stringify(r) + '\n').join(''));
    out = { ok: true };
  }
  return { ok: true, status: 200, json: async () => out };
};
```

원문: `app/tests/sim_export.js` (커밋 1c5e63f, 51–75행)

```js
(async () => {
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx);
  const task = TASK === 'A' ? CatchTasks.sticks : CatchTasks.tricatch;
  task.init(ctx); task.setActive(true);
  CatchLog.ctx = ctx;
  const T_ON = 1000, T_OFF = 1000 + RUN_MS;
  const truth = new Map();
  let lastT = null;
  for (let t = 0; t < T_OFF + 1000; t += F) {
    P.running = t >= T_ON && t < T_OFF ? 1 : 0;
    ctx.hand = CatchHand.update(ctx, t, null);
    task.update(ctx, t, null);
    CatchLog.frame(t, TASK === 'A' ? 'sticks' : 'tricatch', TASK === 'A' ? task.seqCount : task.count, lastT === null ? null : t - lastT);
    if (TASK === 'A') for (const x of task.bot.truth) truth.set(`${task.bot.truthSeq}:${x.stick}`, Object.assign({ seq: task.bot.truthSeq }, x));
    else for (const x of task.botTruth) truth.set(`${x.throw}`, x);
    lastT = t;
  }
  console.log = log;
  for (let k = 0; k < 20 && CatchLog.sessions.some(s => !s.id || s.trials.length || s.frames.length); k++) await CatchLog.flush();
  fs.writeFileSync(path.join(OUT, 'truth.jsonl'), [...truth.values()].map(x => JSON.stringify(x) + '\n').join(''));
  const st = CatchLog.status();
  console.log(JSON.stringify({ out: OUT, task: TASK, delayMs: DELAY, hz: HZ, frames: st.sentFrames, trials: st.sentTrials, truth: truth.size, errors: st.errors }));
  process.exit(st.errors ? 1 : 0);
})();
```

| 이름 | 뜻 |
|---|---|
| 인자 | `<출력 폴더> <A|B> <지연 ms> [초=60] [Hz=72]` |
| `global.fetch` | `api/session`이면 `session.json`을 쓰고, `api/trial`·`api/frames`이면 줄을 덧붙인다 |
| `truth` | 과제 A는 `seq:stick`, 과제 B는 `throw`를 열쇠로 자동 손의 `{onset, pressRaw}`를 모은다 |
| 자동 손 | 과제 A `?bot=200&smooth=1`(낙하 200 ms 뒤 출발, 250 ms 최소 저크), 과제 B `?bot=1`(호출 200 ms 뒤 고리에서 출발). 둘 다 지연을 보정하지 않으므로 참 RT는 지연과 무관하게 200 ms다 |

#### 8.8.4 검사 — `analysis/tests/test_onset.py`

**1. 합성 궤적.** 최소 저크 이동(보통 10–40 cm·250–600 ms, 빠른 이동 15–75 cm·200–300 ms)에 위치 잡음 0.5 mm를 넣었다.

원문: `analysis/tests/test_onset.py` (커밋 1c5e63f, 37–82행)

```python
def reach(hz, t0, D, T, noise, rng, total=3000.0, start=None):
    """Frame times (ms) and positions (m) of a rest -> minimum-jerk reach along x -> rest."""
    t = np.arange(0, total, 1000.0 / hz)
    u = np.clip((t - t0) / T, 0, 1)
    x = D * u ** 3 * (10 - 15 * u + 6 * u * u)
    p = np.stack([x, np.full_like(x, 1.2), np.zeros_like(x)], 1)
    if start is not None:
        p = p + start
    return t, p + rng.normal(0, noise, p.shape)


def speed(t, p):
    return np.linalg.norm(O.velocity(t, p), axis=1)


# ---------------------------------------------------------------- 1. synthetic accuracy
for hz, (Dr, Tr, label) in [(h, c) for h in (72, 90) for c in (((0.10, 0.40), (250, 600), "reach"), ((0.15, 0.75), (200, 300), "fast reach"))]:
    F = 1000.0 / hz
    rng = np.random.default_rng(9)
    err = []
    for _ in range(400):
        D, T, t0 = rng.uniform(*Dr), rng.uniform(*Tr), 1000 + rng.uniform(0, F)
        t, p = reach(hz, t0, D, T, 0.0005, rng)
        t_on, st, _ = O.detect(t, speed(t, p), 800, t0 + T)
        err.append(np.nan if t_on is None else (t_on - t0) / F)
    e = np.array(err)
    within = np.mean(np.abs(e) <= 1)
    check(f"1 synthetic {label} {hz} Hz: all found, mean error within 0.5 frame, >= 90 % within 1 frame",
          not np.isnan(e).any() and abs(np.nanmean(e)) <= 0.5 and within >= 0.90,
          f"mean {np.nanmean(e):+.2f} frames, {within * 100:.0f} % within 1 frame")

F = 1000.0 / 72
rng = np.random.default_rng(3)
bias = {}
for T in (350, 700):
    fit, thr = [], []
    for _ in range(80):
        t0 = 1000 + rng.uniform(0, F)
        t, p = reach(72, t0, 0.20, T, 0.0005, rng)
        t_on, st, info = O.detect(t, speed(t, p), 800, t0 + T)
        fit.append(t_on - t0)
        thr.append(info["t_thr"] - t0)
    bias[T] = (np.mean(fit), np.mean(thr))
d_fit, d_thr = bias[700][0] - bias[350][0], bias[700][1] - bias[350][1]
check("1 slower reach (20 cm in 350 -> 700 ms) does not move the onset by more than 1 frame (fit)",
      abs(d_fit) <= F, f"fit {d_fit:+.1f} ms; the plan's rest frame alone {d_thr:+.1f} ms")
```

**2. 특수한 경우.**

원문: `analysis/tests/test_onset.py` (커밋 1c5e63f, 84–143행)

```python
# ---------------------------------------------------------------- 2. special cases
rng = np.random.default_rng(1)
t = np.arange(0, 3000, F)
still = np.tile([0.0, 1.2, 0.0], (len(t), 1)) + rng.normal(0, 0.0003, (len(t), 3))
r = O.detect(t, speed(t, still), 800, 2500)
check("2 no movement -> none", r[0] is None and r[1] == "none", r[1])

# hand drifting at 0.3 m/s the whole time, from long before the stimulus
drift = still.copy()
drift[:, 0] += 0.3 * t / 1000.0
r = O.detect(t, speed(t, drift), 1500, 2500)
check("2 hand already moving at the stimulus -> no_rest or none (never a clean onset)", r[1] in ("no_rest", "none"), r[1])

# two reaches: 1100 ms and 1800 ms
t2, p2 = reach(72, 1100, 0.15, 300, 0.0003, rng)
_, p3 = reach(72, 1800, 0.15, 300, 0.0, rng)
p2[:, 0] += p3[:, 0]
r = O.detect(t2, speed(t2, p2), 1000, 2300)
check("2 two separate movements before the grip -> multiple", r[1] == "multiple", r[1])

# lost tracking in the middle of the reach
t4, p4 = reach(72, 1100, 0.25, 350, 0.0003, rng)
p4[(t4 > 1180) & (t4 < 1260)] = np.nan
r = O.detect(t4, speed(t4, p4), 1000, 1450)
check("2 lost tracking during the start -> track_loss", r[1] == "track_loss", r[1])


def trial(rec, t, p):
    fr = {"t": t, "raw": p}
    return O.trial_onset(rec, fr, O.velocity(t, p))


# anticipatory: onset 60 ms after the stimulus (task B record)
t5, p5 = reach(72, 1060, 0.25, 350, 0.0003, rng)
o = trial({"task": "B", "tCall": 1000.0, "tGrabRaw": 1410.0}, t5, p5)
check("2 RT < 100 ms -> anticipatory", o["status"] == "anticipatory", f"{o['status']}, RT {o['rt_ms']:.0f} ms")

# task B early start: the record says the hand left the ring before the call
t6, p6 = reach(72, 1250, 0.25, 350, 0.0003, rng)
o = trial({"task": "B", "tCall": 1000.0, "tGrabRaw": 1600.0, "early": True}, t6, p6)
check("2 task B early start -> early (left out of RT/MT)", o["status"] == "early", o["status"])

# first stick: the hand only closes (no reach) -> t_on = t_grab_raw
o = trial({"task": "A", "order": 0, "tDrop": 1000.0, "tGrabRaw": 1230.0}, t, still)
check("2 first stick without a reach -> in_place, RT = grip - drop, MT 0",
      o["status"] == "in_place" and abs(o["rt_ms"] - 230) < 1e-6 and o["mt_ms"] == 0, o["status"])

# moving stick: the hand still moves AWAY from the new stick when it drops -> the component toward
# the new stick finds the new reach (stick 0 at x = -0.375 m with gap 0.15; the hand at x = 0)
t7 = np.arange(0, 3000, F)
u_back = np.clip((t7 - 900) / 300, 0, 1)
u_new = np.clip((t7 - 1250) / 300, 0, 1)
mj = lambda u: u ** 3 * (10 - 15 * u + 6 * u * u)                       # noqa: E731
x7 = 0.15 * mj(u_back) - 0.525 * mj(u_new)                              # still going right at the drop
p7 = np.stack([x7, np.full_like(x7, 1.2), np.zeros_like(x7)], 1) + rng.normal(0, 0.0003, (len(t7), 3))
rec = {"task": "A", "order": 2, "stick": 0, "gap": 0.15, "frameOrigin": [0, 0, 0], "frameYaw": 0.0,
       "tDrop": 1100.0, "tGrabRaw": 1560.0}
o = trial(rec, t7, p7)
check("2 moving stick, hand still moving the other way at the drop -> onset of the new reach",
      o["status"] == "ok" and abs(o["t_on"] - 1250) <= F, f"{o['status']}, t_on {o['t_on']}")
```

**3. 자동 손 기록.** `sim_export.js`로 과제 A·B를 지연 0/25/50/100 ms에서 60초씩 기록하고, 시행마다 정답과 비교한다. 자동 손의 최고 속도(1.875 × 거리 / 시간)가 `V_ON`보다 낮은 던지기는 출발을 못 찾는 것(`ambiguous_none`)이 맞는 답이다. 과제 B의 PC 모드에서는 고리와 팔 끝이 가까워 가끔 생긴다.

원문: `analysis/tests/test_onset.py` (커밋 1c5e63f, 145–196행)

```python
# ---------------------------------------------------------------- 3. scripted hand, real task code
node = shutil.which("node")
if node is None:
    check("3 node found (needed for the scripted hand)", False)
else:
    tmp = tempfile.mkdtemp(prefix="onset_")
    try:
        med = {"A": {}, "B": {}}
        for task in ("A", "B"):
            for delay in (0, 25, 50, 100):
                out = os.path.join(tmp, f"{task}{delay}")
                subprocess.run([node, os.path.join(REPO, "app", "tests", "sim_export.js"), out, task, str(delay), "60"],
                               check=True, capture_output=True)
                rows = O.session_onsets(out)
                truth = [json.loads(line) for line in open(os.path.join(out, "truth.jsonl"), encoding="utf-8")]
                key = (lambda x: (x["seq"], x["stick"])) if task == "A" else (lambda x: x["throw"])
                tr = {key(x): x for x in truth}
                matched, errs, rts, bad, slow = 0, [], [], [], 0
                for r in rows:
                    x = tr.get(key(r))
                    if x is None:
                        continue
                    matched += 1
                    # peak speed of the bot's minimum-jerk path = 1.875 x distance / duration
                    fr = O.load_session(out)["frames"][r["block"]]
                    d = np.linalg.norm(O.at(fr["t"], fr["raw"], x["pressRaw"]) - O.at(fr["t"], fr["raw"], x["onset"]))
                    peak = 1.875 * d / max(x["pressRaw"] - x["onset"], 1) * 1000
                    if r["kind"] == "first":
                        ok = r["status"] == "in_place" and abs(r["t_on"] - r["t_grab_raw"]) < 1e-6
                    elif peak < O.V_ON:          # too slow to cross the threshold: no onset is the right answer
                        ok = r["status"] == "ambiguous_none"
                        slow += 1
                    else:
                        ok = r["status"] == "ok" and r["t_on"] is not None and abs(r["t_on"] - x["onset"]) <= F
                        if r["t_on"] is not None:
                            errs.append(r["t_on"] - x["onset"])
                    if not ok:
                        bad.append((key(r), r["status"], r["t_on"], x["onset"]))
                    if r["use_rtmt"]:
                        rts.append(r["rt_ms"])
                med[task][delay] = float(np.median(rts)) if rts else float("nan")
                e = np.array(errs) if errs else np.array([np.nan])
                check(f"3 task {task}, delay {delay:3d} ms: every onset within 1 frame of the bot's plan",
                      matched >= 5 and not bad,
                      f"{matched} trials ({slow} slower than V_ON), reach error {np.nanmin(e):+.1f}..{np.nanmax(e):+.1f} ms" + (f", bad {bad[:3]}" if bad else ""))
        for task in ("A", "B"):
            m = med[task]
            spread = max(m.values()) - min(m.values())
            check(f"3 task {task}: median RT the same at every delay (within 1 frame)", spread <= F,
                  " / ".join(f"{d} ms: {v:.1f}" for d, v in m.items()))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
```

**결과 (23/23 통과).**

| 검사 | 결과 |
|---|---|
| 합성, 보통 이동, 72 Hz | 평균 −0.06프레임, 99%가 ±1프레임 안 |
| 합성, 빠른 이동, 72 Hz | 평균 −0.26프레임, 98% |
| 합성, 보통 이동, 90 Hz | 평균 −0.15프레임, 92% |
| 합성, 빠른 이동, 90 Hz | 평균 −0.09프레임, 100% |
| 20 cm 이동을 350 → 700 ms로 느리게 | 외삽 −6 ms, 계획서 방식 +45 ms |
| 움직임 없음 / 자극 전부터 계속 움직임 / 두 번 움직임 / 추적 끊김 | `none` / `no_rest` / `multiple` / `track_loss` |
| RT 57 ms / 과제 B 먼저 출발 / 첫 막대 제자리 | `anticipatory` / `early` / `in_place`(RT = 그립 − 낙하, MT 0) |
| 이동 막대, 낙하 때 손이 아직 반대로 움직임 | 새 막대 쪽 출발을 1프레임 안에서 찾음 |
| 자동 손, 과제 A, 지연 0/25/50/100 | 이동 막대 오차 −3.3..−2.2 ms, 첫 막대는 모두 `in_place` |
| 자동 손, 과제 B, 지연 0/25/50/100 | 오차 −11.8..+1.7 ms(한 프레임 13.9 ms 안) |
| RT 중앙값, 과제 A | 197.2 / 197.1 / 197.2 / 197.1 ms (지연 0/25/50/100) |
| RT 중앙값, 과제 B | 200.6 / 200.6 / 199.5 / 200.0 ms |

지연을 바꿔도 RT 중앙값이 1 ms 안에서 그대로다. **"RT는 Δ와 무관"을 재는 장치 자체가 지연에 따라 치우치지 않는다**는 확인이다(계획서 §6.5).

#### 8.8.5 직접 확인하는 방법

1. 레포 루트에서 `python analysis/tests/test_onset.py`를 실행한다(node가 PATH에 있어야 한다). 마지막 줄이 `23 / 23`, `ALL OK`이면 정상이다. 몇 초 걸린다.
2. 헤드셋으로 블록을 하나 기록한 뒤 `python analysis/onset.py data/pilot/<세션>`을 실행한다. 그 폴더에 `onset.csv`가 생기고, 화면에 과제·종류별 상태 개수가 나온다. 과제 A는 `first`가 대부분 `in_place`나 `ok`, `moving`이 대부분 `ok`여야 한다.
3. `onset.csv`를 엑셀로 열어 `rt_ms`가 대략 150–400 ms, `rt_ms + mt_ms + delayMs`가 `grab_ms`와 거의 같은지 본다. 앞의 식은 진짜 그립과 알아챈 그립의 차이(= 지연)만큼만 다를 수 있다.

### 8.9 블록 진행: 라틴 방격 순서, 블록 중 잠금, 자동 종료, 평점 (2026-12-03, 커밋 6354d1b)

**무엇을, 왜.** 지금까지는 실험자가 지연과 과제를 손으로 고르고 "Block running"을 켜고 끄며 시행 수를 세야 했다. 본 실험에서 참가자마다 8블록을 정해진 순서로 돌리려면 다음이 필요하다(계획서 §3.4, §3.7, §9.2).

| 필요한 것 | 구현 |
|---|---|
| 참가자별 블록 순서(Williams 라틴 방격) | `trials.js` `blockOrder(participant)` — 계획서 표 그대로. 홀수 참가자는 A → B, 짝수는 B → A. 파일럿(0)은 P1 순서 |
| 같은 블록은 같은 시행 | `blockSeed` = 참가자 × 1000 + 블록 번호. 블록 시작 때 과제의 난수를 이 씨앗으로 다시 만든다(`reseed`) |
| 블록 시작 때 깨끗한 상태 | 지연 버퍼를 비우고(`CatchHand.reset`), 과제를 보정부터 다시 시작한다 |
| 블록 중 설정 잠금 | `running`과 `rating`을 뺀 모든 값. 설정창은 비활성화하고, 헤드셋은 들어온 값을 거부한 뒤 자기 값을 서버에 되돌려 쓴다 |
| 정해진 시행 수에서 끝 | 연습 + 본 시행(A 3 + 8, B 3 + 12)을 채우면 헤드셋이 스스로 `running`을 0으로 바꾸고, 과제를 멈춘 채 "손이 늦게 느껴졌나요? 1–5"를 띄운다 |
| 평점 | 실험자가 참가자의 말을 듣고 설정창의 1–5 버튼을 누른다. 블록이 끝난 뒤 들어오므로 `rating` 줄을 따로 기록한다 |

**덤으로 고친 것.** 과제 B 자동 손이 두 번째 보정부터 출발 고리(손 높이보다 12 cm 아래)에서 그립해, 블록을 다시 할 때마다 보정 높이가 12 cm씩 내려갔다(`sim_blocks.js` 재실행 비교에서 발견). 보정 중에는 손 높이에서 그립하게 고쳤다.

#### 8.9.1 `trials.js` — 블록 순서와 씨앗

원문: `app/js/trials.js` (커밋 6354d1b, 25–40행)

```js
// Block order (plan §3.4). Delay levels 1-4 = 0 / 25 / 50 / 100 ms; each row is a Williams square row:
// every level once in every position, and every ordered pair of neighbours once over the 4 rows.
// P1, P5, P9 share a row (4 rows only); odd participants do task A first, even ones task B first.
// Participant 0 (pilot) follows P1. Returns 8 blocks [task 'A'|'B', delayMs].
const LEVELS = [0, 25, 50, 100];
const WILLIAMS = [[1, 2, 4, 3], [2, 3, 1, 4], [3, 4, 2, 1], [4, 1, 3, 2]];
function blockOrder(participant) {
  const p = Math.max(1, Math.round(+participant || 0));
  const delays = WILLIAMS[(p - 1) % 4].map(k => LEVELS[k - 1]);
  const tasks = p % 2 === 1 ? ['A', 'B'] : ['B', 'A'];
  return tasks.flatMap(task => delays.map(d => [task, d]));
}
// seed of a planned block: participant x 1000 + block number (plan §3.4), the same on every rerun
const blockSeed = (participant, blockNo) => Math.round(+participant || 0) * 1000 + Math.round(+blockNo || 0);

root.CatchTrials = { mulberry32, uniform, randInt, shuffle, blockOrder, blockSeed, LEVELS, WILLIAMS };
```

| 이름 | 뜻 |
|---|---|
| `LEVELS` | 지연 단계 1–4 = 0 / 25 / 50 / 100 ms |
| `WILLIAMS` | 4행 Williams 방격. 각 행에서 모든 단계가 한 번씩, 네 행을 합치면 모든 위치에 모든 단계가 한 번씩, 이웃한 순서쌍(앞 → 뒤) 12개가 모두 다르다. 앞 블록의 잔효가 고르게 퍼진다 |
| `blockOrder(participant)` | 8블록 `[과제, 지연 ms]`. 행 = (참가자 − 1) mod 4. 그래서 P5는 P1과 같다(4단계 방격의 한계, 보고서에 적는다) |
| `blockSeed(participant, blockNo)` | 참가자 × 1000 + 블록 번호. 파일럿은 1–8 |

#### 8.9.2 `params.js` — 새 키와 잠금 규칙

원문: `app/js/params.js` (커밋 6354d1b, 14행)

```js
blockNo: 0,         // planned block being run, 1-8 of CatchTrials.blockOrder (0 = a free block, no plan)
```

원문: `app/js/params.js` (커밋 6354d1b, 80–85행)

```js

// M4 (2026-12-03): while a block runs every other parameter is locked (plan §3.7: the delay and the
// task change only between blocks). control.html greys them out; the headset ignores such a change
// and writes its own values back to serve.py.
const UNLOCKED_IN_BLOCK = ['running', 'rating'];
const lockedNow = (P, key) => !!P.running && !UNLOCKED_IN_BLOCK.includes(key);
```

| 이름 | 뜻 |
|---|---|
| `blockNo` | 지금(또는 마지막) 블록의 계획 번호 1–8. 0이면 계획 없는 자유 블록. 설정창 순서표의 Start 버튼이 넣는다 |
| `UNLOCKED_IN_BLOCK` | 블록 중에도 바꿀 수 있는 키: `running`(중단), `rating` |
| `lockedNow(P, key)` | 블록 중이고 위 목록에 없으면 참. 설정창과 헤드셋이 함께 쓴다 |

#### 8.9.3 `blocks.js` — 블록 흐름 (새 파일)

`main.js`가 `running`이 바뀔 때 `start`/`stop`을, 매 프레임 `frame`을 부른다. node 검사도 같은 함수를 부른다.

원문: `app/js/blocks.js` (커밋 6354d1b, 14–18행)

```js
(function (root) {
  const PROMPT = ['블록 끝. 손이 늦게 느껴졌나요?', '1 전혀 아님 · 2 · 3 · 4 · 5 매우 · 실험자에게 말해 주세요'];
  const THANKS = r => [`평점 ${r} 기록됨. 고마워요.`, '잠시 쉬고 다음 블록을 기다려 주세요'];
  const STOPPED = ['블록이 중단되었습니다', '실험자의 안내를 기다려 주세요'];

```

**`target(P)`** — 블록의 시행 수 = 연습 + (과제 A면 `trialsA` 시퀀스, B면 `trialsB` 던지기).

원문: `app/js/blocks.js` (커밋 6354d1b, 20행)

```js
target(P) { return (P.practiceN || 0) + (P.task === 1 ? P.trialsB : P.trialsA); },
```

**`start(ctx, task)`** — `running` 0 → 1. 일시정지를 풀고 평점을 0으로 되돌린다. 계획 블록이면 씨앗으로 과제를 다시 만들고, 지연 버퍼를 비우고, 과제를 보정부터 다시 시작한다.

원문: `app/js/blocks.js` (커밋 6354d1b, 23–31행)

```js
start(ctx, task) {
  const P = ctx.P, T = root.CatchTrials;
  ctx.pause = null;
  P.rating = 0;
  ctx.block = { seed: P.blockNo > 0 ? T.blockSeed(P.participant, P.blockNo) : null, auto: false };
  if (task && task.reseed && ctx.block.seed !== null) task.reseed(ctx.block.seed);
  if (root.CatchHand && CatchHand.reset) CatchHand.reset();
  if (task && task.setActive) task.setActive(true);
},
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `ctx.pause` | 상태 | `null`이면 과제가 돈다. `{lines, rating}`이면 과제가 멈추고 결과판에 `lines`를 띄운다 |
| `ctx.block` | 상태 | `{seed, auto}`. `auto`는 헤드셋이 스스로 끝냈는가 |
| `task.reseed(seed)` | 호출 | 과제의 난수(막대 순서·대기 시간, 색·착지점·회전)를 씨앗으로 다시 만든다 |
| `CatchHand.reset()` | 호출 | 지연 버퍼를 비운다. 블록 전 손 표본이 첫 Δ ms에 섞이지 않는다 |
| `task.setActive(true)` | 호출 | 과제를 보정 단계부터 다시 시작한다 |

**`stop(ctx)`** — `running` 1 → 0. 헤드셋이 끝냈으면 평점 질문을, 실험자가 중간에 껐으면 "블록이 중단되었습니다"를 띄운다.

원문: `app/js/blocks.js` (커밋 6354d1b, 34–37행)

```js
stop(ctx) {
  const auto = !!(ctx.block && ctx.block.auto);
  ctx.pause = { lines: auto ? PROMPT : STOPPED, rating: auto };
},
```

**`frame(ctx)`** — 매 프레임 기록 뒤. 이번 블록에 기록된 시행 수(`CatchLog.trialNo`)가 목표에 닿으면 한 번만 `true`를 돌려준다. 그러면 `main.js`가 `running`을 0으로 바꾼다.

원문: `app/js/blocks.js` (커밋 6354d1b, 40–46행)

```js
frame(ctx) {
  const P = ctx.P;
  if (!P.running || !ctx.block || ctx.block.auto || !root.CatchLog) return false;
  if (CatchLog.trialNo < this.target(P)) return false;
  ctx.block.auto = true;
  return true;
},
```

**`rating(ctx)`, `clearPause(ctx)`, `status(ctx)`** — 평점이 들어오면 감사 문구로 바꾼다. 과제를 바꾸면 일시정지를 푼다(자유 연습). 상태 줄에 "block 3: trial 5 / 11"처럼 진행을 보인다.

원문: `app/js/blocks.js` (커밋 6354d1b, 48–62행)

```js
  // P.rating changed (control page)
  rating(ctx) {
    const r = ctx.P.rating;
    if (ctx.pause && ctx.pause.rating && r >= 1) ctx.pause = { lines: THANKS(r), rating: true };
  },

  // the task changed while paused: nothing to rate any more, back to free play
  clearPause(ctx) { ctx.pause = null; },

  status(ctx) {
    const P = ctx.P, n = root.CatchLog ? CatchLog.trialNo : 0;
    if (P.running) return `block ${P.blockNo || 'free'}: trial ${n} / ${this.target(P)} (practice ${P.practiceN})`;
    return ctx.pause ? `paused: ${ctx.pause.lines[0]}` : 'no block';
  },
};
```

#### 8.9.4 과제 쪽 연결

**`reseed(seed)`** — 과제 A는 난수 하나, 과제 B는 난수와 색 순서 주머니(`colorBag`)를 다시 만든다.

원문: `app/js/sticks.js` (커밋 6354d1b, 277–278행)

```js
// M4 (2026-12-03): a planned block draws its trials from seed participant x 1000 + block (js/blocks.js)
reseed(seed) { this.rng = root.CatchTrials.mulberry32(seed); },
```

원문: `app/js/tricatch.js` (커밋 6354d1b, 334–335행)

```js
// M4 (2026-12-03): a planned block draws its throws and colors from a fixed seed (js/blocks.js)
reseed(seed) { this.rng = root.CatchTrials.mulberry32(seed); this.nextColor = colorBag(this.rng); },
```

**일시정지** — `update` 앞부분에서 `ctx.pause`가 있으면 그 자리에서 멈춘다. 과제 A는 막대를 제자리에 걸고, 과제 B는 물체와 고리를 숨긴다. 둘 다 결과판에 문구를 띄우고, 새 시행을 시작하지 않는다.

원문: `app/js/sticks.js` (커밋 6354d1b, 400–401행)

```js
// M4: between blocks (js/blocks.js) the sticks hang still and the board shows the pause text
if (ctx.pause) { this.layoutIdle(this.handY, P.stickGap); this.text(ctx.pause.lines); return; }
```

원문: `app/js/tricatch.js` (커밋 6354d1b, 400–404행)

```js
// M4: between blocks (js/blocks.js) nothing is thrown; the board shows the pause text
if (ctx.pause) {
  this.obj.visible = false; this.ring.visible = false; this.drawArm(RULES.angHold); this.text(ctx.pause.lines);
  return;
}
```

**과제 B 자동 손의 보정 위치.**

원문: `app/js/tricatch.js` (커밋 6354d1b, 502–504행)

```js
// calibration grips at the hand height, not in the ring (12 cm lower): from the ring every new
// calibration lowered handY by 12 cm (found 2026-12-03, sim_blocks.js rerun)
let p = this.home && this.phase !== 'CALIBRATE' ? this.home.slice() : [0, this.handY, RULES.targetZ], grip = 0;
```

#### 8.9.5 `logger.js` — 블록 기록

**`session.json`에 순서표** (59행).

원문: `app/js/logger.js` (커밋 6354d1b, 57–60행)

```js
  timeSource: clock.source || null, frameRate: clock.frameRate || null, startedAt: new Date().toISOString(),
  // the participant's planned blocks [task, delayMs] (plan §3.4, §7.1); the pilot follows P1
  blockOrder: root.CatchTrials ? CatchTrials.blockOrder(P.participant) : null,
};
```

**`startBlock(task)`** — 블록 첫 프레임. `block_start` 줄에 계획 정보를 넣는다.

원문: `app/js/logger.js` (커밋 6354d1b, 66–83행)

```js
startBlock(task) {
  const P = this.ctx.P;
  if (!this.cur || this.cur.participant !== this.label(P)) this.newSession();
  this.block++;
  this.trialNo = 0;
  this.blockTask = task;
  this.awaitRating = null;
  // M4 (12-03): which planned block this is, its seed, how many trials end it, and whether the task
  // and delay really are the planned ones (a block started by hand may differ)
  const T = root.CatchTrials, plan = P.blockNo > 0 && T ? T.blockOrder(P.participant)[P.blockNo - 1] : null;
  this.planBlock = P.blockNo > 0 ? P.blockNo : null;
  this.cur.trials.push({ type: 'block_start', block: this.block, task, delayMs: P.delayMs, predict: P.predict,
    hand: P.hand, practiceN: P.practiceN, planBlock: this.planBlock,
    seed: this.planBlock && T ? T.blockSeed(P.participant, P.blockNo) : null,
    target: root.CatchBlocks ? CatchBlocks.target(P) : null,
    planned: plan, matchesPlan: plan ? plan[0] === (P.task === 1 ? 'B' : 'A') && plan[1] === P.delayMs : null,
    t: r2(performance.now()), wall: new Date().toISOString() });
},
```

| 항목 | 뜻 |
|---|---|
| `planBlock` | `P.blockNo`(1–8). 자유 블록이면 `null` |
| `seed` | 쓴 씨앗 |
| `target` | 연습 + 본 시행 수 |
| `planned`, `matchesPlan` | 순서표의 [과제, 지연]과, 실제 과제·지연이 그와 같은가. 분석에서 잘못 시작한 블록을 거를 수 있다 |

**`endBlock()`** — `block_end` 줄에 `trials`, `target`, `complete`를 넣는다. 평점이 아직 없으면 `awaitRating`에 블록을 남겨 둔다.

원문: `app/js/logger.js` (커밋 6354d1b, 85–94행)

```js
endBlock() {
  const P = this.ctx.P;
  if (!this.cur) return;
  const target = root.CatchBlocks ? CatchBlocks.target(P) : null;
  this.cur.trials.push({ type: 'block_end', block: this.block, task: this.blockTask, delayMs: P.delayMs,
    planBlock: this.planBlock, rating: P.rating || null, trials: this.trialNo, target,
    complete: target === null ? null : this.trialNo >= target, wall: new Date().toISOString() });
  // the rating is usually typed in after the block: wait for it (frame() below)
  this.awaitRating = P.rating ? null : { block: this.block, planBlock: this.planBlock };
},
```

**`frame()` 앞부분** — 블록 밖에서 평점이 들어오면 `{"type":"rating", block, planBlock, rating}` 한 줄을 더한다.

원문: `app/js/logger.js` (커밋 6354d1b, 97–107행)

```js
frame(tFrame, task, trial, dtMs) {
  const P = this.ctx.P, on = !!P.running;
  if (on && !this.running) this.startBlock(task);
  else if (!on && this.running) this.endBlock();
  this.running = on;
  // a rating typed in after the block ended: one extra line {type: 'rating'}
  if (!on && this.awaitRating && P.rating >= 1 && this.cur) {
    this.cur.trials.push(Object.assign({ type: 'rating', rating: P.rating, wall: new Date().toISOString() }, this.awaitRating));
    this.awaitRating = null;
  }
  if (!on) return;
```

시행 줄에도 `planBlock`이 붙는다(126행). `status()`에 `planBlock`과 `awaitingRating`을 더해 설정창이 "평점을 입력하세요"를 보인다.

#### 8.9.6 `main.js` — 잠금과 블록 연결

**매 프레임 자동 종료** (171행).

원문: `app/js/main.js` (커밋 6354d1b, 168–171행)

```js
if (window.CatchLog) CatchLog.frame(tFrame, activeName, m ? (m.seqCount ?? m.count ?? null) : null, clock.dtMs);
else ball.rotation.y = tFrame * 0.0005;
// M4: all trials of the block recorded -> the headset ends the block itself (js/blocks.js)
if (window.CatchBlocks && CatchBlocks.frame(ctx)) setters.running(0);
```

**`onChange(key, prev)`** — 값이 바뀐 뒤. `running`이 켜지면 `CatchBlocks.start`, 꺼지면 `stop`. 평점이 바뀌면 `rating`, 과제가 바뀌면 일시정지를 푼다.

원문: `app/js/main.js` (커밋 6354d1b, 181–190행)

```js
function onChange(key, prev) {
  if (key === 'task') { applyTask(); if (window.CatchBlocks) CatchBlocks.clearPause(ctx); }
  if (key === 'running' && window.CatchBlocks && !!P.running !== !!prev) {
    // M4: block start empties the delay line, seeds and restarts the task; block end pauses it
    if (P.running) { CatchBlocks.start(ctx, CatchTasks[activeName]); if (setters.rating) setters.rating(P.rating, true); }
    else CatchBlocks.stop(ctx);
  }
  if (key === 'rating' && window.CatchBlocks) CatchBlocks.rating(ctx);
  if (key === 'running') updateInfo();
}
```

**setter의 잠금** — 슬라이더·토글·선택지의 setter 셋이 모두 같은 방식이다. 블록 중 잠긴 키의 새 값은 화면을 되돌리고 `false`를 돌려준다(슬라이더 원문만 싣는다).

원문: `app/js/main.js` (커밋 6354d1b, 202–214행)

```js
// returns false when the value is refused (locked during a block, params.js lockedNow)
setters[key] = (v, fromRemote) => {
  v = Math.min(max, Math.max(min, parseFloat(v)));
  if (!isFinite(v)) return true;
  v = +v.toFixed(4);
  if (v !== P[key] && lockedNow(P, key)) { range.value = num.value = P[key]; return false; }
  const prev = P[key];
  P[key] = v; range.value = num.value = P[key];
  save(); onChange(key, prev);
  if (!fromRemote) push();
  return true;
};
range.oninput = () => setters[key](range.value);
```

**화면 조작이 없는 키** — 처음 서버 흐름 시험에서 `blockNo`가 헤드셋에 전달되지 않아 모든 블록이 자유 블록으로 기록됐다. setter가 있는 키만 서버 값을 받기 때문이었다. `DEFAULTS`의 나머지 키에도 같은 setter를 만든다.

원문: `app/js/main.js` (커밋 6354d1b, 256–270행)

```js
// keys without a control on this page (blockNo, ...): set from serve.py like the others, with the same
// lock (M4, 12-03: blockNo was ignored, so every planned block was logged as a free one)
for (const key of Object.keys(DEFAULTS)) {
  if (key in setters) continue;
  setters[key] = (v, fromRemote) => {
    v = +v;
    if (!isFinite(v)) return true;
    if (v !== P[key] && lockedNow(P, key)) return false;
    const prev = P[key];
    P[key] = v; save(); onChange(key, prev);
    if (!fromRemote) push();
    return true;
  };
}

```

**`poll()`에서 서버 값 적용** — `running`을 맨 마지막에 적용한다. 설정창의 Start는 과제·지연·`blockNo`·`running`을 한 번에 보내므로, 블록이 그 값들로 시작한다. 거부된 값이 있으면 헤드셋 값을 다시 보내 서버(와 설정창)를 실제 값으로 되돌린다.

원문: `app/js/main.js` (커밋 6354d1b, 341–350행)

```js
// 'running' last, so that a block start that also sets task, delay and blockNo starts with them
// (and a stop that comes with other changes is applied while they are still locked).
// A refused (locked) value: write ours back, so that the control page shows the real values.
let refused = false;
const keys = Object.keys(s.params).filter(k => k !== 'running');
if ('running' in s.params) keys.push('running');
for (const k of keys) {
  if (k in setters && s.params[k] !== P[k] && setters[k](s.params[k], true) === false) refused = true;
}
if (refused) { push(); status.textContent = 'locked during the block: change refused'; }
```

#### 8.9.7 `control.html` — 실험 진행 칸

설정창 맨 위(헤드셋 상태 아래)에 순서표와 평점 버튼을 두었다.

원문: `app/control.html` (커밋 6354d1b, 45–52행)

```html
<section id="exp">
  <h2>Experiment: block order of <span id="who"></span></h2>
  <table id="plan"></table>
  <div id="rate">Block rating (did the hand feel late?):
    <button data-r="1">1</button> <button data-r="2">2</button> <button data-r="3">3</button>
    <button data-r="4">4</button> <button data-r="5">5</button></div>
  <div id="expmsg"></div>
</section>
```

**`drawPlan()`** — 참가자의 8블록을 표로 그린다. 진행 중인 블록은 초록, 다음 블록은 노랑, 시작한 블록은 회색이고 버튼이 Redo가 된다. 블록 중에는 버튼을 모두 막는다. 아래 줄에 다음 할 일(평점 입력, 다음 블록)을 적는다.

원문: `app/control.html` (커밋 6354d1b, 138–155행)

```js
function drawPlan() {
  const order = CatchTrials.blockOrder(P.participant);
  document.getElementById('who').textContent = P.participant >= 1 ? `P${P.participant}` : 'pilot (= P1 order)';
  plan.innerHTML = '<tr><th>#</th><th>task</th><th>delay</th><th>trials</th><th></th><th></th></tr>' + order.map(([task, d], i) => {
    const n = i + 1, cur = P.blockNo === n, run = cur && P.running;
    const cls = run ? 'cur' : n < P.blockNo || cur ? 'done' : n === P.blockNo + 1 ? 'next' : '';
    const trials = (P.practiceN || 0) + ' + ' + (task === 'A' ? P.trialsA : P.trialsB);
    const state = run ? `running${hsRecord ? ` · trial ${hsRecord.trial}` : ''}` : n < P.blockNo || cur ? 'started' : '';
    return `<tr class="${cls}"><td>${n}</td><td>${task}</td><td>${d} ms</td><td>${trials}</td><td>${state}</td>` +
      `<td><button data-n="${n}" ${P.running ? 'disabled' : ''}>${cur || n < P.blockNo ? 'Redo' : 'Start'}</button></td></tr>`;
  }).join('');
  plan.querySelectorAll('button').forEach(b => { b.onclick = () => startBlock(+b.dataset.n); });
  rateBtns.forEach(b => b.classList.toggle('on', +b.dataset.r === P.rating));
  const waiting = hsRecord && hsRecord.awaitingRating;
  expmsg.textContent = P.running ? 'Block running: the other settings are locked. Stop with "Block running" (b).'
    : waiting ? `Block ${hsRecord.planBlock || '(free)'} finished: type in the rating the participant says.`
    : P.blockNo ? `Next: block ${P.blockNo + 1 <= 8 ? P.blockNo + 1 : '- (all 8 done)'}` : 'Start block 1 when the participant is ready.';
}
```

**`startBlock(n)`** — 순서표의 [과제, 지연]과 `blockNo = n`, `rating = 0`, `running = 1`을 한 번에 보낸다. 이미 시작한 블록이면 다시 할지 묻는다. 단축키 `n`은 다음 블록을 시작한다.

원문: `app/control.html` (커밋 6354d1b, 156–162행)

```js
function startBlock(n) {
  if (P.running) return;
  const [task, d] = CatchTrials.blockOrder(P.participant)[n - 1];
  if (n <= P.blockNo && !confirm(`Block ${n} was already started. Run it again (same trials, a new block in the record)?`)) return;
  Object.assign(P, { task: task === 'A' ? 0 : 1, delayMs: d, blockNo: n, rating: 0, running: 1 });
  refresh(); push();
}
```

**잠금 표시와 자유 블록** — 각 조작의 표시 함수가 `lockedNow`로 비활성화를 정한다. "Block running" 체크로 켠 블록은 `blockNo = 0`(자유 블록)이다.

원문: `app/control.html` (커밋 6354d1b, 111–113행)

```js
ui[key] = v => { cb.checked = !!v; cb.disabled = lockedNow(P, key); };
// M4: a block switched on here (not from the order table) is a free block: blockNo 0
const setT = v => { P[key] = v; if (key === 'running' && v) { P.blockNo = 0; P.rating = 0; } refresh(); push(); };
```

#### 8.9.8 검사

**자체 검사(모두 41개).**

원문: `app/js/selftest.js` (커밋 6354d1b, 338–367행)

```js
  // M4 (2026-12-03): block order (Williams Latin square, plan §3.4), block seeds, parameter lock
  {
    const T = root.CatchTrials;
    const rows = [1, 2, 3, 4].map(p => T.blockOrder(p).slice(0, 4).map(b => b[1]));
    const plan = [[0, 25, 100, 50], [25, 50, 0, 100], [50, 100, 25, 0], [100, 0, 50, 25]];
    const eachPos = [0, 1, 2, 3].every(i => new Set(rows.map(r => r[i])).size === 4);
    const pairs = new Set(rows.flatMap(r => [0, 1, 2].map(i => `${r[i]}>${r[i + 1]}`)));
    check('3.4', `block order = the plan's table (P1 ${rows[0]}, P2 ${rows[1]} ...): every delay once per position, ` +
      `all ${pairs.size} ordered neighbour pairs different (12 = balanced first-order carryover)`,
      JSON.stringify(rows) === JSON.stringify(plan) && eachPos && pairs.size === 12 && rows.every(r => new Set(r).size === 4));
    const o1 = T.blockOrder(1), o2 = T.blockOrder(2), o5 = T.blockOrder(5);
    check('3.4', 'odd participants A then B, even ones B then A, both tasks the same delay order; P5 = P1; pilot (0) = P1',
      o1.length === 8 && o1.slice(0, 4).every(b => b[0] === 'A') && o1.slice(4).every(b => b[0] === 'B') &&
      o2.slice(0, 4).every(b => b[0] === 'B') && JSON.stringify(o1.slice(0, 4).map(b => b[1])) === JSON.stringify(o1.slice(4).map(b => b[1])) &&
      JSON.stringify(o5) === JSON.stringify(o1) && JSON.stringify(T.blockOrder(0)) === JSON.stringify(o1));
    const r1 = T.mulberry32(T.blockSeed(3, 2)), r2 = T.mulberry32(T.blockSeed(3, 2)), r3 = T.mulberry32(T.blockSeed(3, 3));
    const a1 = [r1(), r1(), r1()], a2 = [r2(), r2(), r2()], a3 = [r3(), r3(), r3()];
    check('3.4', `seed = participant x 1000 + block (${T.blockSeed(3, 2)}): same seed, same draws; next block, others`,
      T.blockSeed(3, 2) === 3002 && a1.every((v, i) => v === a2[i]) && a1.some((v, i) => v !== a3[i]));
    if (typeof lockedNow === 'function') {
      const run = { running: 1 }, idle = { running: 0 };
      check('3.7', 'during a block every parameter but running and rating is locked; none is locked between blocks',
        lockedNow(run, 'delayMs') && lockedNow(run, 'task') && lockedNow(run, 'participant') && lockedNow(run, 'stickLen') &&
        !lockedNow(run, 'running') && !lockedNow(run, 'rating') && !lockedNow(idle, 'delayMs'));
    }
  }
  return out;
}

root.runSelfTest = runSelfTest;
```

| 확인 내용 | 결과 |
|---|---|
| 순서가 계획서 표와 같고, 위치마다 모든 지연이 한 번씩, 이웃 순서쌍 12개가 모두 다름 | 통과 |
| 홀수 A → B, 짝수 B → A, 두 과제의 지연 순서 같음, P5 = P1, 파일럿 = P1 | 통과 |
| 같은 씨앗이면 같은 난수, 다음 블록이면 다른 난수 | 통과 |
| 블록 중 `running`·`rating` 말고 모두 잠김, 블록 밖에서는 잠김 없음 | 통과 |

**`app/tests/sim_blocks.js` (새 파일).** 실제 과제 코드, 자동 손, `blocks.js`, `logger.js`로 계획 블록 하나를 두 번(두 번째는 재실행) 돌린다. 프레임 순서와 `running` 처리는 `main.js`와 같다.

원문: `app/tests/sim_blocks.js` (커밋 6354d1b, 59–85행)

```js
const setRunning = v => {                       // main.js setters.running -> onChange
  const prev = P.running; P.running = v;
  if (v && !prev) CatchBlocks.start(ctx, task); else if (!v && prev) CatchBlocks.stop(ctx);
};
let t = 0;
const info = [];
const step = () => {
  ctx.hand = CatchHand.update(ctx, t, null);
  task.update(ctx, t, null);
  CatchLog.frame(t, TASK === 'A' ? 'sticks' : 'tricatch', TASK === 'A' ? task.seqCount : task.count, F);
  if (CatchBlocks.frame(ctx)) setRunning(0);
  t += F;
};
for (let run = 0; run < 2; run++) {
  for (let k = 0; k < 3 * HZ; k++) step();                 // 3 s of free play before the block
  // the control page's "Start block n": task, delay, blockNo, rating 0, running 1
  Object.assign(P, { task: ptask === 'A' ? 0 : 1, delayMs: pdelay, blockNo: BLOCK, rating: 0 });
  const tStart = t;
  setRunning(1);
  let tEnd = null;
  for (let k = 0; k < 400 * HZ && tEnd === null; k++) { step(); if (!P.running) tEnd = t; }
  const after = { trialNo: CatchLog.trialNo, count: TASK === 'A' ? task.seqCount : task.count };
  for (let k = 0; k < 15 * HZ; k++) step();                // 15 s paused, before the rating
  const paused = { trialNo: CatchLog.trialNo, count: TASK === 'A' ? task.seqCount : task.count, text: task.lastText || null, pause: ctx.pause };
  P.rating = 4 - run; CatchBlocks.rating(ctx);               // the rating typed in on the control page
  for (let k = 0; k < 2 * HZ; k++) step();
  info.push({ tStart, tEnd, after, paused, thanks: ctx.pause && ctx.pause.lines[0] });
```

| 확인 내용 | 과제 A (P2, 블록 5: A 25 ms) | 과제 B (P2, 블록 1: B 25 ms) |
|---|---|---|
| `block_start`의 계획·씨앗·목표가 맞음 | 통과(씨앗 2005) | 통과(씨앗 2001) |
| 지연 버퍼를 비움: 첫 25 ms 동안 화면 속 손이 블록 첫 프레임 위치에 그립 0으로 멈춤 | 통과(2프레임) | 통과 |
| 11 / 15시행 뒤 스스로 끝, 앞 3개만 연습 | 통과(111 s) | 통과(71 s) |
| 끝난 뒤 15초 동안 새 시행 없음, 나중에 들어온 평점이 `rating` 줄로 | 통과 | 통과 |
| 재실행이 같은 시행(막대 순서 / 색과 손 높이 기준 착지점) | 통과 | 통과(자동 손 수정 뒤) |
| `session.json`에 순서표 | 통과 | 통과 |

**서버를 거친 확인.** 서버를 켠 채 헤드리스 Edge로 헤드셋 페이지(`?bot=200&smooth=1`)를 띄우고, 설정창이 보내는 것과 같은 요청을 보냈다(연습 1 + 본 시행 1로 줄임).

| 단계 | 결과 |
|---|---|
| 블록 1 시작(파일럿 = P1: A, 0 ms) | 헤드셋 상태 "block 1: trial 0 / 2" |
| 블록 중 `delayMs = 100`을 보냄 | 헤드셋이 거부하고 서버 값을 0으로 되돌림 |
| 시행 2개 뒤 | 헤드셋이 스스로 `running = 0`, 평점 질문 표시, 기록 `awaitingRating` |
| 평점 3 입력 | "평점 3 기록됨", 전송 대기 0 |
| 기록 파일 | `block_start`(`planBlock` 1, `planned` ["A",0], `matchesPlan` true), `block_end`(`complete` true, `rating` null), `rating` 줄(3), `session.json`의 `blockOrder` |
| 설정창(P2, `blockNo` 3) | 1–3 회색 "started / Redo", 4 노랑 "Start", 안내 "Next: block 4" |
| 설정창, 블록 중 | 순서표 버튼과 입력 44/51개 비활성화. 남은 것은 "Block running"과 평점 칸 |

시험으로 생긴 세션 2개(`data/pilot/20261203_135647`, `_135745`, 헤드리스 기록)는 지웠고, 서버 값도 원래대로 돌려놓았다.

#### 8.9.9 직접 확인하는 방법

1. 노트북에서 `http://localhost:8080/control.html`을 연다. 헤드셋 상태 아래에 **"Experiment: block order of …"** 표가 보인다. 참가자 번호를 2로 바꾸면 표가 B 25 ms부터 시작하는 순서로 바뀐다.
2. 참가자를 0(파일럿)으로 두고 1번 블록의 **Start**를 누른다. 헤드셋에서 보정 그립을 하면 블록이 시작되고, 표의 1번 줄이 초록 "running · trial n"이 되며, 지연·과제 슬라이더가 회색으로 막힌다.
3. 시행 11개(과제 A)가 끝나면 헤드셋에 **"블록 끝. 손이 늦게 느껴졌나요?"**가 뜨고, 설정창에 "Block 1 finished: type in the rating"이 나온다. 평점 버튼 하나를 누르면 헤드셋이 "평점 n 기록됨"으로 바뀐다.
4. `data/pilot/<세션>/trials.jsonl`의 마지막 세 종류 줄이 `block_end`(`"complete":true`), `rating`이어야 한다.
5. 같은 블록을 Redo로 다시 하면 막대가 떨어지는 순서가 첫 번째와 같아야 한다.

### 8.10 지연 검증 — `analysis/check_delay.py` (2026-12-03, 커밋 e8508b2)

**무엇을, 왜.** 계획서 §12의 M4 완료 기준은 "`check_delay.py` 결과가 목표 ± 2 ms"이다. 계획서 §7.3은 프레임마다 `t − tq`를 보라고 했다. 그러나 `tq`는 `hand.js`가 `t − delayMs`로 계산한 값이라, 이것만으로는 **설정값을 다시 읽는 것**에 그친다. 지연 버퍼가 틀린 시점의 손을 보여 줘도 잡아낼 수 없다. 그래서 다섯 가지를 블록마다 본다.

| 검사 | 무엇을 | 기준 |
|---|---|---|
| 1. `t − tq` | 프레임 루프가 지연 버퍼에 요청한 지연(계획서 §7.3) | 모든 프레임에서 `delayMs`와 같음 |
| 2. 실측 지연 | **기록된 위치로 잰 지연.** 화면 속 손 궤적에 가장 잘 겹치는 실제 손 궤적의 시간차 L(0.5 ms 단위 탐색, 손이 움직이는 프레임만) | `delayMs` ± 2 ms |
| 3. 재현 오차 | 화면 속 손과 "tq 시각의 실제 손(보간)"의 거리 | 1 mm 이하(기록 반올림 0.1 mm) |
| 4. 그립 지연 | 시행마다 시스템이 알아챈 그립 − 실제 그립 | [Δ, Δ + 1프레임] (반올림 여유 0.05 ms) |
| 5. 프레임 | 평균 간격, 주사율, 끊긴 프레임(중앙값의 1.5배 초과), 추적 손실 | 보고만 함 |

헤드셋 자체의 지연(동작에서 화면까지)은 이 방법으로 잴 수 없다. 모든 조건에 공통이므로 결과는 "추가 지연" 기준으로 보고한다(계획서 §6.1, 한계).

**4번에서 보이는 것: 프레임 양자화.** 그립 사건은 프레임 시각에만 생기므로, 알아챈 그립은 실제 그립보다 Δ에서 Δ + 1프레임 사이만큼 늦다. 72 Hz에서 25 ms 지연이면 27.8 ms(2프레임), 50 ms이면 55.6 ms(4프레임)로 나온다. 잡기 시간(= RT + MT + Δ)에는 이 최대 한 프레임(11–14 ms)이 더해진다. 모든 조건에서 평균적으로 비슷하지만 보고서에 적는다.

#### 8.10.1 `check_delay.py`

**기준값.**

원문: `analysis/check_delay.py` (커밋 e8508b2, 31–38행)

```python
TOL_MS = 2.0             # plan §12: measured delay within the target +- 2 ms
STEP_MS = 0.5            # search step of the measured delay
MAX_LAG_MS = 300.0
MOVE_SPEED = 0.05        # m/s: frames used for the lag search (a still hand says nothing about lag)
MIN_MOVING = 30          # frames needed for a measured delay
REPLAY_MM = 1.0          # replay error allowed (record rounding is 0.1 mm)
DROP_FACTOR = 1.5        # a frame interval above 1.5 x the median counts as a dropped frame
EDGE_MS = 0.05           # rounding margin of the grip check (times recorded to 0.01 ms)
```

**`interp3(t, p, tx)`** — 위치 배열을 시각 `tx`에서 선형 보간한다. 기록 범위 밖은 NaN이다.

원문: `analysis/check_delay.py` (커밋 e8508b2, 41–51행)

```python
def interp3(t, p, tx):
    """Positions p (n, 3) at times t, linearly interpolated at times tx; NaN outside or across gaps."""
    out = np.full((len(tx), 3), np.nan)
    ok = ~np.isnan(p).any(axis=1)
    if ok.sum() < 2:
        return out
    tt, pp = t[ok], p[ok]
    inside = (tx >= tt[0]) & (tx <= tt[-1])
    for k in range(3):
        out[inside, k] = np.interp(tx[inside], tt, pp[:, k])
    return out
```

**`measured_lag(t, raw, shown)`** — 실측 지연. 실제 손 속도가 0.05 m/s를 넘는 프레임에서, 지연 L을 0–300 ms까지 0.5 ms씩 바꾸며 |화면 속 손(t) − 실제 손(t − L)|의 평균이 가장 작은 L을 찾는다. 손이 멈춰 있으면 어떤 L이든 오차가 같아 지연을 알 수 없으므로, 움직이는 프레임만 쓴다. 블록 처음 300 ms(지연 버퍼가 차는 동안)는 뺀다.

원문: `analysis/check_delay.py` (커밋 e8508b2, 54–69행)

```python
def measured_lag(t, raw, shown):
    """Shift L (ms) minimizing the mean distance between shown(t) and raw(t - L) over moving frames.
    Returns (L, mean error at L in mm, frames used) or (None, None, n) when the hand hardly moved."""
    ok = ~np.isnan(raw).any(axis=1) & ~np.isnan(shown).any(axis=1)
    v = np.full(len(t), np.nan)
    if len(t) >= 3:
        v[1:-1] = np.linalg.norm(raw[2:] - raw[:-2], axis=1) / ((t[2:] - t[:-2]) / 1000.0)
    use = ok & (np.nan_to_num(v) > MOVE_SPEED)
    use &= t >= t[0] + MAX_LAG_MS                     # skip the start, where the delay line was filling
    n = int(use.sum())
    if n < MIN_MOVING:
        return None, None, n
    lags = np.arange(0.0, MAX_LAG_MS + STEP_MS / 2, STEP_MS)
    errs = np.array([np.nanmean(np.linalg.norm(shown[use] - interp3(t, raw, t[use] - L), axis=1)) for L in lags])
    i = int(np.nanargmin(errs))
    return float(lags[i]), float(errs[i] * 1000), n
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `v` | 지역 | 실제 손 속도(m/s, 중앙 차분) |
| `use` | 지역 | 탐색에 쓰는 프레임: 두 손 모두 있고, 움직이고, 블록 시작 300 ms 뒤 |
| `lags`, `errs` | 지역 | 후보 지연(ms), 그때의 평균 거리(m) |
| 반환 | | `(L ms, 그때 평균 오차 mm, 쓴 프레임 수)`. 움직인 프레임이 30개 미만이면 L은 `None` |

**`check_block(fr, trials, delay)`** — 한 블록의 다섯 검사. `ok`는 1–4번이 모두 통과하고 실측 지연이 있을 때만 참이다.

원문: `analysis/check_delay.py` (커밋 e8508b2, 72–108행)

```python
def check_block(fr, trials, delay):
    """One block -> dict of the five checks (see the module text) and ok flags."""
    t, raw, shown, tq = fr["t"], fr["raw"], fr["shown"], fr["tq"]
    r = {"frames": len(t), "delayMs": delay}
    lag_set = t - tq
    r["tq_mean"], r["tq_min"], r["tq_max"] = float(np.nanmean(lag_set)), float(np.nanmin(lag_set)), float(np.nanmax(lag_set))
    r["tq_ok"] = bool(np.nanmax(np.abs(lag_set - delay)) <= 0.05)

    L, e, n = measured_lag(t, raw, shown)
    r["measured_ms"], r["measured_err_mm"], r["moving_frames"] = L, e, n
    r["measured_ok"] = None if L is None else abs(L - delay) <= TOL_MS

    settled = t >= t[0] + delay + 1e-6 if len(t) else np.zeros(0, bool)
    rep = np.linalg.norm(shown - interp3(t, raw, tq), axis=1) * 1000
    rep = rep[settled & ~np.isnan(rep)]
    r["replay_max_mm"] = float(rep.max()) if len(rep) else None
    r["replay_ok"] = None if not len(rep) else bool(rep.max() <= REPLAY_MM)

    dt = np.diff(t)
    med = float(np.median(dt)) if len(dt) else float("nan")
    r["frame_ms"] = float(dt.mean()) if len(dt) else None
    r["frame_hz"] = 1000.0 / med if len(dt) else None
    r["dropped_pct"] = float(100 * np.mean(dt > DROP_FACTOR * med)) if len(dt) else None
    r["track_loss_pct"] = float(100 * np.mean(np.isnan(raw).any(axis=1))) if len(t) else None

    g = [(x["tGrabDelayed"] - x["tGrabRaw"]) for x in trials
         if x.get("tGrabDelayed") is not None and x.get("tGrabRaw") is not None]
    frame = med if len(dt) else 1000 / 72
    r["grips"] = len(g)
    r["grip_lag_min"] = float(min(g)) if g else None
    r["grip_lag_max"] = float(max(g)) if g else None
    # frame times are recorded to 0.01 ms, so the bounds get EDGE_MS: with 100 ms at 90 Hz (exactly 9 frames)
    # a press could land on delay + one frame by rounding
    r["grip_ok"] = None if not g else all(delay - EDGE_MS <= x <= delay + frame + EDGE_MS for x in g)
    flags = [r[k] for k in ("tq_ok", "measured_ok", "replay_ok", "grip_ok") if r[k] is not None]
    r["ok"] = bool(flags) and all(flags) and r["measured_ok"] is not None
    return r
```

**`session_checks(path)`** — 세션의 블록마다 `check_block`을 부른다. 지연 설정은 `block_start` 줄에서 읽고, 없으면 시행 줄, 그것도 없으면 `t − tq`의 중앙값을 쓴다.

원문: `analysis/check_delay.py` (커밋 e8508b2, 111–127행)

```python
def session_checks(path):
    s = load_session(path)
    meta = s["meta"]
    out = []
    starts = {b["block"]: b for b in s["blocks"] if b.get("type") == "block_start"}
    for b, fr in sorted(s["frames"].items()):
        st = starts.get(b, {})
        recs = [x for x in s["trials"] if x.get("block") == b]
        delay = st.get("delayMs")
        if delay is None:
            delay = recs[0]["delayMs"] if recs else float(np.nanmedian(fr["t"] - fr["tq"]))
        r = check_block(fr, recs, float(delay))
        r.update({"participant": meta.get("participant"), "session": meta.get("session") or os.path.basename(path),
                  "block": b, "planBlock": st.get("planBlock"), "task": st.get("task"),
                  "timeSource": meta.get("timeSource")})
        out.append(r)
    return out, meta
```

**출력.** `print_table`은 블록마다 한 줄 표를 찍는다. 세션의 시간 출처가 `XRFrame.predictedDisplayTime`이 아니면 경고한다(헤드셋에서는 그래야 한다). `write_csv`는 `delay_check.csv`를 쓴다. `main`은 모든 블록이 통과하면 종료 코드 0을 돌려준다.

원문: `analysis/check_delay.py` (커밋 e8508b2, 154–166행)

```python
def print_table(rows, meta):
    src = meta.get("timeSource")
    note = "" if src == "XRFrame.predictedDisplayTime" else f"  (time source: {src}; in the headset it should be XRFrame.predictedDisplayTime)"
    print(f"{meta.get('participant')} / {meta.get('session')}{note}")
    print(" blk plan task      delay | t-tq (min..max) | measured (err)       | replay max | grips: lag range        | frame ms / Hz / dropped / lost | result")
    for r in rows:
        print(f" {r['block']:>3} {fmt(r['planBlock']):>4} {fmt(r['task']):<9} {r['delayMs']:>5.0f} | "
              f"{fmt(r['tq_min'])}..{fmt(r['tq_max'])} {fmt(r['tq_ok']):>4} | "
              f"{fmt(r['measured_ms'], 1):>6} ms ({fmt(r['measured_err_mm'], 2)} mm) {fmt(r['measured_ok']):>4} | "
              f"{fmt(r['replay_max_mm'])} mm {fmt(r['replay_ok']):>4} | "
              f"{r['grips']:>3}: {fmt(r['grip_lag_min'], 1)}..{fmt(r['grip_lag_max'], 1)} ms {fmt(r['grip_ok']):>4} | "
              f"{fmt(r['frame_ms'])} / {fmt(r['frame_hz'], 1)} / {fmt(r['dropped_pct'], 1)}% / {fmt(r['track_loss_pct'], 1)}% | "
              f"{'OK' if r['ok'] else 'CHECK'}")
```

실행: `python analysis/check_delay.py data/pilot/<세션>`. 참가자 폴더나 `data/`를 주면 아래 세션을 모두 본다.

#### 8.10.2 검사 — `analysis/tests/test_check_delay.py`

**1. 정상 기록.** `sim_export.js`로 과제 A·B × 72·90 Hz × 지연 0/25/50/100 ms를 30초씩 기록해, 16개 블록이 모두 통과하고 실측 지연이 ± 2 ms 안인지 본다.

원문: `analysis/tests/test_check_delay.py` (커밋 e8508b2, 48–59행)

```python
# 1. good records
for task in ("A", "B"):
    for hz in (72, 90):
        for delay in (0, 25, 50, 100):
            out = os.path.join(tmp, f"{task}{hz}_{delay}")
            subprocess.run([node, os.path.join(REPO, "app", "tests", "sim_export.js"), out, task, str(delay), "30", str(hz)],
                           check=True, capture_output=True)
            rows, _ = C.session_checks(out)
            r = rows[0]
            check(f"1 task {task}, {hz} Hz, delay {delay:3d}: block OK, measured {C.fmt(r['measured_ms'], 1)} ms",
                  len(rows) == 1 and r["ok"] and abs(r["measured_ms"] - delay) <= C.TOL_MS and r["grips"] > 0,
                  f"grips {r['grips']} lag {C.fmt(r['grip_lag_min'], 1)}..{C.fmt(r['grip_lag_max'], 1)} ms, replay {C.fmt(r['replay_max_mm'])} mm")
```

**2. 일부러 망가뜨린 기록.** 과제 A, 72 Hz, 50 ms 기록을 복사해 고친 뒤, 검사가 잡아내는지 본다.

원문: `analysis/tests/test_check_delay.py` (커밋 e8508b2, 61–101행)

```python
# 2. broken copies of the task A, 72 Hz, 50 ms record
base = os.path.join(tmp, "A72_50")

def broken(name, edit_frames=None, edit_trials=None):
    d = os.path.join(tmp, name)
    shutil.copytree(base, d)
    if edit_frames:
        fr = lines(os.path.join(d, "frames.jsonl"))
        edit_frames(fr)
        write(os.path.join(d, "frames.jsonl"), fr)
    if edit_trials:
        tr = lines(os.path.join(d, "trials.jsonl"))
        edit_trials(tr)
        write(os.path.join(d, "trials.jsonl"), tr)
    return C.session_checks(d)[0][0]

def lag_more(fr):                     # shown(t) = raw(t - 60 ms) while the record says 50
    t = np.array([f["t"] for f in fr])
    raw = np.array([f["raw"]["p"] for f in fr], dtype=float)
    for f in fr:
        tx = f["t"] - 60.0
        if tx >= t[0]:
            f["shown"]["p"] = [float(np.interp(tx, t, raw[:, k])) for k in range(3)]
r = broken("lag60", lag_more)
check("2a shown hand 10 ms later than the setting -> measured ~60 ms, block not OK",
      not r["ok"] and r["measured_ok"] is False and abs(r["measured_ms"] - 60) <= 1, f"measured {C.fmt(r['measured_ms'], 1)} ms")

def tq_off(fr):
    fr[len(fr) // 2]["shown"]["tq"] += 25
r = broken("tq", tq_off)
check("2b one frame with another delay (t - tq) -> tq check fails", r["tq_ok"] is False and not r["ok"],
      f"t - tq {C.fmt(r['tq_min'])}..{C.fmt(r['tq_max'])}")

def late_grip(tr):
    for x in tr:
        if x.get("tGrabDelayed") is not None:
            x["tGrabDelayed"] += 1000 / 72
            break
r = broken("grip", edit_trials=late_grip)
check("2c one grip a frame too late -> grip check fails", r["grip_ok"] is False and not r["ok"],
      f"lag {C.fmt(r['grip_lag_min'], 1)}..{C.fmt(r['grip_lag_max'], 1)} ms")
```

**결과 (19/19 통과).**

| 경우 | 결과 |
|---|---|
| 정상 16블록 | 모두 통과. 실측 지연 = 설정값(0.0 ms 차이), 재현 오차 0.27 mm 이하, 그립 지연은 72 Hz에서 0 / 27.8 / 55.6 / 111.1 ms, 90 Hz에서 0 / 33.3 / 55.6 / 100–111.1 ms |
| 화면 속 손이 설정보다 10 ms 더 늦음 | 실측 60.0 ms, 실패로 잡음 |
| 한 프레임만 다른 지연(`t − tq` 25 ms) | `t − tq` 검사 실패로 잡음 |
| 그립 하나가 한 프레임 늦음 | 그립 검사 실패로 잡음(69.4 ms) |

처음 시험에서 과제 B, 90 Hz, 100 ms 블록이 그립 검사에서 떨어졌다. 100 ms가 90 Hz의 정확히 9프레임이라, 반올림 때문에 그립이 Δ + 1프레임(111.1 ms)에 걸렸기 때문이다. 경계에 0.05 ms 여유(`EDGE_MS`)를 두어 고쳤다.

#### 8.10.3 직접 확인하는 방법

1. 레포 루트에서 `python analysis/tests/test_check_delay.py`를 실행한다. 마지막 줄이 `19 / 19`, `ALL OK`이면 정상이다(node 필요, 약 6초).
2. 헤드셋으로 블록을 하나 기록한 뒤 `python analysis/check_delay.py data/pilot/<세션>`을 실행한다.
   - 표의 `measured`가 설정 지연과 2 ms 안이고 끝 열이 `OK`이면 정상이다.
   - 첫 줄에 시간 출처 경고가 없어야 한다.
   - `frame ms / Hz`가 11.1 / 90(또는 13.9 / 72) 근처이고, `dropped`가 몇 % 이하인지 본다.

## 9. M5 이후
파일럿(M5)과 본 실험(M6)은 아직 하지 않았다. 헤드셋 없이 먼저 만들 수 있는 분석 스크립트부터 썼다.

### 9.1 분석 스크립트 — `metrics.py`, `figures.py` (2026-12-03, 커밋 69d9ba3)

**무엇을, 왜.** 두 파일은 이름만 있는 빈 파일(0줄)이었다. 헤드셋 리허설이나 파일럿을 마치면 바로 "이대로 본 실험을 해도 되는가"를 판단할 수 있도록, 계획서 §8.1(전처리), §8.2(그림 1–4), §9.3(파일럿에서 정할 것)을 코드로 옮겼다.

```
python analysis/metrics.py data/pilot     → analysis/tables/pilot/ 표 4개 + 판정 출력
python analysis/figures.py data/pilot     → analysis/figures/pilot/ 그림 1–4 + overview.png
```

`data/`를 주면 본 실험 분석이 된다. 계획서 §9.3에 따라 파일럿 세션은 빼고(`--with-pilot`으로 포함), 출력은 `tables/main/`, `figures/main/`에 쓴다. 표와 그림에는 개인정보가 없으므로 커밋한다(계획서 §1).

**계획서와 달라진 점: 그림 2의 지연 손해.** 계획서 정의는 "잡기 시간 증가량 − Δ"이다. 그런데 시스템이 그립을 알아채는 시각은 프레임 단위라서 실제로는 Δ보다 최대 한 프레임 늦다(§8.10: 72 Hz에서 25/50/100 ms → +2.8/+5.6/+11.1 ms). 그래서 이 정의로 재면 사람과 무관한 시스템 반올림이 "손해"로 잡힌다. 지연을 보정하지 않는 자동 손으로 확인했을 때도 계획서 방식은 100 ms에서 +10.9 ms가 나왔다. 그림 2의 값(`cost_ms`)은 **사람이 실제로 그립하기까지 걸린 시간(RT + MT = t_grab,raw − t_s)이 0 ms 때보다 얼마나 늘었는가**로 바꿨다. 두 정의는 프레임 반올림만큼만 다르다. 계획서 방식 값은 `cost_nominal_ms` 열에 남긴다.

**제외 규칙(계획서 §8.1).**
- 모든 지표에서 빼는 시행: 연습 시행, 추적 손실, RT < 100 ms(예측 출발), 과제 B에서 호출 전에 출발한 던지기.
- RT·MT에서만 빼는 시행: 움직임 시작이 불명확한 시행(`ambiguous_*`, `no_rest`).
- `onset.py` 문서에는 예측 출발을 "RT·MT에서만 뺀다"고 적었지만, 분석은 계획서 §8.1을 따라 모든 지표에서 뺀다. 추측으로 잡은 것은 반응이 아니기 때문이다.

#### 9.1.1 `load.py` — 세션을 한 번만 읽기

`metrics.py`는 한 세션에 대해 `onset.py`(움직임 시작)와 `check_delay.py`(지연 검증)를 함께 부르고, 둘 다 `load_session`으로 `frames.jsonl`(20분 블록이면 약 25 MB)을 읽는다. 같은 폴더를 두 번 파싱하지 않도록, 파일 수정 시각이 같으면 메모리에 있는 세션을 돌려준다.

원문: `analysis/load.py` (커밋 69d9ba3, 46–62행)

```python
_CACHE = {}   # path -> (file stamps, session): onset.py, check_delay.py and metrics.py read a session once


def _stamp(path):
    return tuple(os.path.getmtime(os.path.join(path, f)) if os.path.exists(os.path.join(path, f)) else None
                 for f in ("session.json", "trials.jsonl", "frames.jsonl"))


def load_session(path):
    """{dir, meta, trials (records only), blocks (block_start/end lines), frames (by block number)}.
    Kept in memory for the next call on the same folder until one of its files changes."""
    key, st = os.path.abspath(path), _stamp(path)
    if key in _CACHE and _CACHE[key][0] == st:
        return _CACHE[key][1]
    s = _load_session(path)
    _CACHE[key] = (st, s)
    return s
```

| 이름 | 종류 | 뜻 |
|---|---|---|
| `_CACHE` | 모듈 | 폴더 절대 경로 → (세 파일의 수정 시각, 읽은 세션) |
| `_stamp(path)` | 함수 | `session.json`, `trials.jsonl`, `frames.jsonl`의 수정 시각. 하나라도 바뀌면 다시 읽는다 |
| `_load_session` | 함수 | 예전 `load_session`의 본문 그대로(이름만 바뀜, 커밋 1c5e63f의 §8.8 원문) |

#### 9.1.2 `metrics.py`

**기준값.** 조건은 과제 A 첫 막대(`A_first`), 과제 A 이동 막대(`A_moving`), 과제 B(`B`) × 지연 4단계다. 판정 기준은 계획서 §9.3(0 ms 성공률 80–90%, 100 ms에서 뚜렷한 하락)과 §6.4(이동 막대 불명 20% 이하)에서 가져왔다.

원문: `analysis/metrics.py` (커밋 69d9ba3, 48–59행)

```python
LEVELS = [0, 25, 50, 100]
CONDS = ["A_first", "A_moving", "B"]
COND_NAMES = {"A_first": "task A first stick", "A_moving": "task A moving sticks", "B": "task B"}
EXCLUDE_ALL = ("practice", "track_loss", "anticipatory", "early")   # plan §8.1: out of every measure
EXCLUDE_RTMT = ("ambiguous", "no_rest")                             # plan §6.3: out of RT / MT only
# pilot targets (plan §9.3, §6.4)
SUCCESS_LO, SUCCESS_HI = 0.80, 0.90   # success at 0 ms
DROP_MIN = 0.10                       # success should fall by at least 10 points at 100 ms
AMBIGUOUS_MAX = 0.20                  # unclear onsets of moving sticks
GUESS_MAX = 0.10                      # anticipatory / early
TRACK_LOSS_MAX = 0.05
PLANNED_BLOCKS = 8                    # 2 tasks x 4 delays per participant
```

**`cond_of(rec)`, `exclusion(row)`** — 시행 기록을 조건으로 나누고 제외 이유를 붙인다. 빈 문자열이면 남기는 시행이다. `EXCLUDE_ALL`에 속한 이유는 모든 지표에서, `EXCLUDE_RTMT`에 속한 이유는 RT·MT에서만 뺀다.

원문: `analysis/metrics.py` (커밋 69d9ba3, 62–83행)

```python
def cond_of(rec):
    if rec.get("task") == "A":
        return "A_first" if rec.get("order") == 0 else "A_moving"
    return "B"


def exclusion(row):
    """'' (kept), a reason in EXCLUDE_ALL (left out of everything) or one in EXCLUDE_RTMT (RT / MT only)."""
    if row["practice"]:
        return "practice"
    st = row["status"] or ""
    if row["trackLoss"] or st == "track_loss":
        return "track_loss"
    if st == "anticipatory":
        return "anticipatory"
    if st == "early" or row.get("early"):
        return "early"
    if st.startswith("ambiguous"):
        return "ambiguous"
    if st == "no_rest":
        return "no_rest"
    return ""
```

**`session_trials(path)`** — 시행 기록 한 줄과 `onset.py`의 같은 시행 행을 합쳐 분석용 행을 만든다. 두 목록은 `load_session`이 같은 순서로 걸러 내므로 `zip`으로 맞춘다. 성공은 과제 A에서는 막대를 잡은 것, 과제 B에서는 `outcome == 'success'`(맞는 색을 판정 반경 안에서 잡음)다.

원문: `analysis/metrics.py` (커밋 69d9ba3, 86–115행)

```python
def session_trials(path):
    """One row per trial record of a session: the trial record joined with its onset.py row."""
    recs = [r for r in read_jsonl(os.path.join(path, "trials.jsonl")) if not r.get("type")]
    orows = onset.session_onsets(path)          # same order as the records (load.load_session)
    out = []
    for rec, o in zip(recs, orows):
        cond = cond_of(rec)
        vt = rec.get("vTip")
        vtip = float(np.linalg.norm(vt)) if vt else None
        delay = rec.get("delayMs")
        row = {
            "participant": str(o["participant"]), "session": o["session"], "block": rec.get("block"),
            "planBlock": rec.get("planBlock"), "task": rec.get("task"), "cond": cond, "delayMs": delay,
            "trial": rec.get("trial"), "practice": bool(rec.get("practice")),
            "success": bool(rec.get("caught")) if rec.get("task") == "A" else rec.get("outcome") == "success",
            "outcome": rec.get("outcome") if rec.get("task") == "B" else ("caught" if rec.get("caught") else "missed"),
            "grab_ms": o["grab_ms"],
            "raw_ms": (o["t_grab_raw"] - o["t_s"]) if (o["t_grab_raw"] is not None and o["t_s"] is not None) else None,
            "rt_ms": o["rt_ms"], "mt_ms": o["mt_ms"], "status": o["status"],
            "trackLoss": bool(rec.get("trackLoss")), "early": bool(rec.get("early")),
            # task B, plan §8.2 figure 4: how far the called tip moves during the delay, and the miss
            "vtip": vtip,
            "pred_err_cm": vtip * delay / 10.0 if (vtip is not None and delay is not None) else None,
            "dCalled_cm": rec["dCalled"] * 100 if rec.get("dCalled") is not None else None,
        }
        row["exclude"] = exclusion(row)
        row["use"] = row["exclude"] not in EXCLUDE_ALL
        row["use_rtmt"] = row["use"] and not row["exclude"] and o["use_rtmt"]
        out.append(row)
    return out
```

| 열 | 뜻 |
|---|---|
| `grab_ms` | t_grab,delayed − t_s = RT + MT + Δ (+ 최대 한 프레임) |
| `raw_ms` | t_grab,raw − t_s = RT + MT: 사람이 실제로 그립하기까지 |
| `vtip`, `pred_err_cm` | 과제 B: 그립 순간 호출된 색 끝의 속력(m/s), 지연 동안 그 끝이 움직이는 거리 \|v_tip\|·Δ (cm) |
| `dCalled_cm` | 과제 B: 그립 순간 손과 호출된 색 끝의 거리 (cm) |
| `exclude`, `use`, `use_rtmt` | 제외 이유, 모든 지표에 쓰는지, RT·MT에 쓰는지 |

**`session_ratings(path)`, `session_blocks(path)`** — 블록 평점과 끝까지 진행된 계획 블록을 모은다. 평점은 보통 블록이 끝난 뒤 `rating` 줄로 들어오므로(§8.9), `block_end`의 값보다 나중 줄을 우선한다. 블록의 과제와 지연은 `block_start` 줄에서 찾는다.

원문: `analysis/metrics.py` (커밋 69d9ba3, 118–144행)

```python
def session_ratings(path):
    """{(task 'A' | 'B', delayMs): [ratings]} from block_end lines and later 'rating' lines (plan §7.2)."""
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    starts = {r["block"]: r for r in lines if r.get("type") == "block_start"}
    got = {}
    for r in lines:
        if r.get("type") in ("block_end", "rating") and r.get("rating"):
            got[r["block"]] = r["rating"]              # a later 'rating' line wins
    out = {}
    for b, v in got.items():
        st = starts.get(b)
        if st:
            key = ("A" if st.get("task") == "sticks" else "B", st.get("delayMs"))
            out.setdefault(key, []).append(v)
    return out


def session_blocks(path):
    """Planned blocks of the session that ran to the end: [(planBlock, task, delay)]."""
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    starts = {r["block"]: r for r in lines if r.get("type") == "block_start"}
    out = []
    for r in lines:
        if r.get("type") == "block_end" and r.get("complete") and r.get("planBlock"):
            st = starts.get(r["block"], {})
            out.append((r["planBlock"], st.get("task"), st.get("delayMs"), bool(st.get("matchesPlan"))))
    return out
```

**`conditions(trials, ratings)`** — 참가자 × 조건 × 지연마다 시행 수, 성공률, 잡기 시간·RT·MT의 **중앙값**(계획서 §8.1: 꼬리가 긴 분포라서), 지연 손해, 평점 평균, 제외 이유별 개수를 낸다. 지연 0 ms 행을 먼저 처리해 손해의 기준(`base_raw`, `base`)으로 쓴다.

원문: `analysis/metrics.py` (커밋 69d9ba3, 152–182행)

```python
def conditions(trials, ratings=None):
    """Rows per participant x condition x delay (see the module text). ratings: {participant: {(task, delay): [..]}}."""
    ratings = ratings or {}
    rows = []
    parts = sorted({t["participant"] for t in trials})
    for p in parts:
        for c in CONDS:
            base = base_raw = None
            for d in LEVELS:
                ts = [t for t in trials if t["participant"] == p and t["cond"] == c and t["delayMs"] == d]
                if not ts:
                    continue
                use = [t for t in ts if t["use"]]
                rtmt = [t for t in use if t["use_rtmt"]]
                g = median([t["grab_ms"] for t in use])
                graw = median([t["raw_ms"] for t in use])
                rs = ratings.get(p, {}).get(("A" if c.startswith("A") else "B", d), [])
                row = {"participant": p, "cond": c, "delayMs": d, "trials": len(ts), "used": len(use),
                       "used_rtmt": len(rtmt),
                       "success": (sum(t["success"] for t in use) / len(use)) if use else None,
                       "grab_ms": g, "raw_ms": graw, "rt_ms": median([t["rt_ms"] for t in rtmt]),
                       "mt_ms": median([t["mt_ms"] for t in rtmt]),
                       "rating": float(np.mean(rs)) if rs else None}
                for reason in EXCLUDE_ALL + EXCLUDE_RTMT:
                    row["n_" + reason] = sum(t["exclude"] == reason for t in ts)
                if d == 0:
                    base, base_raw = g, graw
                row["cost_ms"] = (graw - base_raw) if (graw is not None and base_raw is not None) else None
                row["cost_nominal_ms"] = (g - base - d) if (g is not None and base is not None) else None
                rows.append(row)
    return rows
```

| 이름 | 뜻 |
|---|---|
| `use`, `rtmt` | 모든 지표에 쓰는 시행, 그중 RT·MT에 쓰는 시행 |
| `cost_ms` | 중앙 raw(Δ) − 중앙 raw(0): 그림 2 |
| `cost_nominal_ms` | 중앙 grab(Δ) − 중앙 grab(0) − Δ: 계획서 정의(프레임 반올림 포함) |
| `rating` | 그 과제 × 지연 블록의 평점 평균. 과제 A의 첫 막대와 이동 막대는 같은 블록 평점을 나눠 쓴다 |

**`group(conds)`, `exclusions(trials)`, `slope(xs, ys)`** — 참가자 값의 평균·표준편차·최소·최대(그림의 굵은 선), 조건별 제외 수 표(계획서 §8.1 "뺀 수는 조건별로 표로"), 지연에 대한 최소제곱 기울기.

원문: `analysis/metrics.py` (커밋 69d9ba3, 188–229행)

```python
def group(conds):
    """Mean (and SD, min, max) over participants per condition x delay."""
    out = []
    for c in CONDS:
        for d in LEVELS:
            rs = [r for r in conds if r["cond"] == c and r["delayMs"] == d]
            if not rs:
                continue
            row = {"cond": c, "delayMs": d, "participants": len(rs), "used": sum(r["used"] for r in rs)}
            for k in GROUP_KEYS:
                v = [r[k] for r in rs if r[k] is not None]
                row[k] = float(np.mean(v)) if v else None
                row[k + "_sd"] = float(np.std(v, ddof=1)) if len(v) > 1 else None
                row[k + "_min"] = float(min(v)) if v else None
                row[k + "_max"] = float(max(v)) if v else None
            out.append(row)
    return out


def exclusions(trials):
    """Left-out trial counts per condition x delay (plan §8.1: report them)."""
    out = []
    for c in CONDS:
        for d in LEVELS:
            ts = [t for t in trials if t["cond"] == c and t["delayMs"] == d]
            if not ts:
                continue
            row = {"cond": c, "delayMs": d, "trials": len(ts), "kept": sum(t["use"] for t in ts),
                   "kept_rtmt": sum(t["use_rtmt"] for t in ts)}
            for reason in EXCLUDE_ALL + EXCLUDE_RTMT:
                row[reason] = sum(t["exclude"] == reason for t in ts)
            out.append(row)
    return out


def slope(xs, ys):
    """Least-squares slope of ys on xs (None with fewer than 2 points)."""
    pts = [(x, y) for x, y in zip(xs, ys) if y is not None]
    if len(pts) < 2 or len({x for x, _ in pts}) < 2:
        return None
    x, y = np.array(pts, dtype=float).T
    return float(np.polyfit(x, y, 1)[0])
```

**`collect(path, with_pilot)`** — 경로 아래 세션을 모두 읽어 위 함수들을 차례로 부른다. `data/`처럼 파일럿 폴더 바깥을 주면 파일럿 세션은 뺀다.

원문: `analysis/metrics.py` (커밋 69d9ba3, 232–247행)

```python
def collect(path, with_pilot=False):
    """Everything from the sessions under path: (trials, conditions, group, exclusions, ratings, blocks)."""
    dirs = session_dirs(path)
    if not with_pilot and "pilot" not in os.path.normpath(path).split(os.sep):
        dirs = [d for d in dirs if "pilot" not in os.path.normpath(d).split(os.sep)]
    trials, ratings, blocks = [], {}, {}
    for d in dirs:
        ts = session_trials(d)
        trials += ts
        p = ts[0]["participant"] if ts else os.path.basename(os.path.dirname(d))
        for k, v in session_ratings(d).items():
            ratings.setdefault(p, {}).setdefault(k, []).extend(v)
        blocks.setdefault(p, []).extend(session_blocks(d))
    conds = conditions(trials, ratings)
    return {"dirs": dirs, "trials": trials, "conditions": conds, "group": group(conds),
            "exclusions": exclusions(trials), "blocks": blocks}
```

**`verdict(res, delay_rows)`** — 리허설·파일럿 직후 읽는 판정이다. 실험자가 읽으므로 한국어로 출력한다. 먼저 조건별 값 표를 찍고, 항목마다 `[OK ]`, `[!! ]`(확인 필요), `[-- ]`(판단할 자료 없음)을 붙인다.

| 판정 항목 | 기준 | 출처 |
|---|---|---|
| 계획 블록 | 참가자마다 8개(2과제 × 4지연)가 끝까지 진행되고 계획과 일치 | §8.9 |
| 지연 검증 | `check_delay.py`의 모든 블록 통과(실측 = 설정 ± 2 ms), 끊긴 프레임 5% 이하 | §8.10 |
| 0 ms 성공률 | 80–90%. 낮으면 "너무 어려움", 높으면 "천장"과 조정 방향 안내 | 계획서 §9.3 |
| 100 ms 하락 | 0 ms보다 10%p 이상 낮음 | 계획서 §9.3 |
| 이동 막대 불명 | 20% 이하. 넘으면 낙하 간격 조정 안내 | 계획서 §6.4 |
| 예측 출발, 추적 손실 | 10% 이하, 5% 이하 | 계획서 §8.1 |

가설(RT는 그대로, MT만 증가)은 통과·실패가 아니라 참고로 보여 준다. 지연 1 ms당 RT·MT 기울기, 100 ms의 지연 손해, 평점 기울기를 찍는다.

원문: `analysis/metrics.py` (커밋 69d9ba3, 299–389행)

```python
def verdict(res, delay_rows=None):
    """Lines of the pilot / rehearsal verdict and a list of (item, ok or None) for the summary."""
    L, marks = [], []
    g = {(r["cond"], r["delayMs"]): r for r in res["group"]}
    tr = res["trials"]

    def mark(item, ok, text):
        marks.append((item, ok))
        L.append(f"  [{'OK ' if ok else ('-- ' if ok is None else '!! ')}] {text}")

    L.append("조건별 값 (참가자 중앙값의 평균; 시간 ms)")
    L.append("  조건                    지연   시행  성공률   잡기   RT    MT   지연손해  평점")
    for c in CONDS:
        for d in LEVELS:
            r = g.get((c, d))
            if r:
                L.append(f"  {COND_NAMES[c]:<22} {d:>4}  {r['used']:>5}  {pct(r['success']):>5}  {ms(r['grab_ms']):>5} "
                         f"{ms(r['rt_ms']):>5} {ms(r['mt_ms']):>5}  {ms(r['cost_ms']):>7}  "
                         f"{num(r['rating'], 1)}")
    L.append("")
    L.append("판정")
    # 1. blocks
    for p, bl in sorted(res["blocks"].items()):
        done = {b[0] for b in bl if b[3]}
        mark("blocks", len(done) >= PLANNED_BLOCKS if done else None,
             f"참가자 {p}: 계획 블록 {len(done)}/{PLANNED_BLOCKS}개 끝까지 진행"
             + (f" (빠진 블록 {sorted(set(range(1, PLANNED_BLOCKS + 1)) - done)})" if done and len(done) < PLANNED_BLOCKS else "")
             + ("" if done else " (계획 블록 기록 없음: 자유 블록만 있음)"))
    # 2. delay check
    if delay_rows is not None:
        bad = [r for r in delay_rows if not r["ok"]]
        mark("delay", not bad and bool(delay_rows),
             f"지연 검증: {len(delay_rows) - len(bad)}/{len(delay_rows)} 블록 통과 (실측 추가 지연 = 설정 ± 2 ms)"
             + (f", 실패 블록 {[(r['session'], r['block']) for r in bad]}" if bad else ""))
        lost = max((r["track_loss_pct"] or 0) for r in delay_rows) if delay_rows else 0
        drop = max((r["dropped_pct"] or 0) for r in delay_rows) if delay_rows else 0
        mark("frames", drop <= 5, f"끊긴 프레임 최대 {drop:.1f}% (블록 중 가장 나쁜 값, 5% 이하 권장), 손 추적 손실 최대 {lost:.1f}%")
    # 3. success at 0 ms, drop at 100 ms
    for c in CONDS:
        r0, r100 = g.get((c, 0)), g.get((c, 100))
        if not r0 or r0["success"] is None:
            continue
        s0 = r0["success"]
        ok = SUCCESS_LO <= s0 <= SUCCESS_HI
        hint = "" if ok else (" → 너무 어려움: 막대 간격·낙하 간격 늘리기 / 체공 시간 늘리기" if s0 < SUCCESS_LO
                              else " → 너무 쉬움(천장): 낙하 간격 줄이기 / 판정 반경 줄이기")
        mark("success0", ok, f"{COND_NAMES[c]}: 0 ms 성공률 {pct(s0)} (목표 {pct(SUCCESS_LO)}–{pct(SUCCESS_HI)}){hint}")
        if r100 and r100["success"] is not None:
            fall = s0 - r100["success"]
            mark("drop100", fall >= DROP_MIN, f"{COND_NAMES[c]}: 100 ms에서 성공률 {pct(r100['success'])}, "
                 f"{100 * fall:+.0f}%p 차이 (목표: {100 * DROP_MIN:.0f}%p 이상 떨어짐)")
    # 4. onset quality (plan §6.4): unclear onsets of moving sticks; guesses; tracking
    mv = [t for t in tr if t["cond"] == "A_moving" and not t["practice"]]
    if mv:
        amb = sum(t["exclude"] in EXCLUDE_RTMT for t in mv) / len(mv)
        mark("ambiguous", amb <= AMBIGUOUS_MAX, f"과제 A 이동 막대의 움직임 시작 불명 {pct(amb)} ({len(mv)}개 중; 기준 "
             f"{pct(AMBIGUOUS_MAX)} 이하. 넘으면 낙하 간격을 늘리거나 '손이 멈출 때까지 다음 낙하 미루기', 계획서 §6.4)")
    for task, name in (("A", "과제 A"), ("B", "과제 B")):
        ts = [t for t in tr if t["task"] == task and not t["practice"]]
        if not ts:
            continue
        guess = sum(t["exclude"] in ("anticipatory", "early") for t in ts) / len(ts)
        lost = sum(t["exclude"] == "track_loss" for t in ts) / len(ts)
        mark("guess", guess <= GUESS_MAX, f"{name}: 예측 출발(RT < 100 ms{' 또는 호출 전 출발' if task == 'B' else ''}) "
             f"{pct(guess)} (기준 {pct(GUESS_MAX)} 이하)")
        mark("track", lost <= TRACK_LOSS_MAX, f"{name}: 추적 손실 시행 {pct(lost)} (기준 {pct(TRACK_LOSS_MAX)} 이하)")
    # 5. hypothesis: RT flat, MT rises (reported, not a pass/fail; plan §6.1)
    L.append("")
    L.append("가설 확인 (판정이 아니라 참고: 반응 시간은 지연과 무관, 이동 시간만 늘어남)")
    for c in CONDS:
        rows = [g.get((c, d)) for d in LEVELS]
        xs = [d for d, r in zip(LEVELS, rows) if r]
        if len(xs) < 2:
            continue
        rs = [r for r in rows if r]
        srt, smt = slope(xs, [r["rt_ms"] for r in rs]), slope(xs, [r["mt_ms"] for r in rs])
        c100 = g.get((c, 100))
        L.append(f"  {COND_NAMES[c]:<22} 지연 1 ms당 RT {num(srt, sign=True)} ms, MT {num(smt, sign=True)} ms; "
                 f"100 ms의 지연 손해 {ms(c100['cost_ms']) if c100 else '-'} ms (0 = 지연만큼만 늦어짐)")
    # ratings belong to blocks (task x delay); A_first and A_moving share task A's, so use A_moving and B
    rs = [(d, g[(c, d)]["rating"]) for c in ("A_moving", "B") for d in LEVELS
          if (c, d) in g and g[(c, d)]["rating"] is not None]
    if rs:
        s = slope(*zip(*rs))
        L.append("  주관 평점: 지연 단계가 하나뿐" if s is None else f"  주관 평점(1–5)의 지연에 따른 기울기: 100 ms당 {100 * s:+.2f}")
    else:
        L.append("  주관 평점: 기록 없음 (블록 끝에 제어 페이지에서 1–5 입력)")
    n_bad = sum(1 for _, ok in marks if ok is False)
    L.append("")
    L.append("요약: " + ("모든 판정 통과" if n_bad == 0 else f"확인할 항목 {n_bad}개 ([!!] 표시)"))
    return L, marks
```

**`main`** — 표 4개(`trials.csv`, `conditions.csv`, `group.csv`, `exclusions.csv`)를 쓰고, 세션마다 `check_delay.session_checks`를 불러(`--no-delay-check`로 생략) 판정을 출력한다. Windows 콘솔에서 한글이 깨지지 않도록 표준 출력을 UTF-8로 바꾼다.

원문: `analysis/metrics.py` (커밋 69d9ba3, 392–417행)

```python
def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", help="a session folder, a participant folder (data/pilot, data/P3) or data/")
    ap.add_argument("-o", "--out", help="output folder (default analysis/tables/<pilot|P3|main|session>)")
    ap.add_argument("--with-pilot", action="store_true", help="with data/ : keep the pilot sessions")
    ap.add_argument("--no-delay-check", action="store_true", help="skip check_delay.py")
    a = ap.parse_args(argv)
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    res = collect(a.path, a.with_pilot)
    if not res["dirs"]:
        sys.exit(f"no session (trials.jsonl) under {a.path}")
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(__file__)), "tables", label_of(a.path))
    write_tables(res, out)
    delay_rows = None
    if not a.no_delay_check:
        import check_delay
        delay_rows = []
        for d in res["dirs"]:
            delay_rows += check_delay.session_checks(d)[0]
    print(f"세션 {len(res['dirs'])}개, 시행 {len(res['trials'])}개 → {out}")
    lines, _ = verdict(res, delay_rows)
    print("\n".join(lines))
    return 0
```

#### 9.1.3 `figures.py`

`metrics.collect`의 결과로 그림을 그린다. 같은 숫자를 쓰므로 표와 그림이 어긋나지 않는다. 그림 글자는 영어다(포스터·보고서용, 한글 글꼴 불필요).

**색.** 조건마다 모든 그림에서 같은 색을 쓴다(파랑 A 첫 막대, 주황 A 이동 막대, 청록 B). 이 세 색은 색각 이상 시뮬레이션에서도 구별됨을 확인했다(가장 가까운 쌍 ΔE 12.6). 다만 흰 바탕 대비가 3:1에 못 미치는 색이 있어, 범례와 선 끝의 직접 표지를 함께 단다. 그림 4의 지연 단계는 순서가 있는 값이므로 파랑 한 색의 명도 단계로 그린다.

원문: `analysis/figures.py` (커밋 69d9ba3, 31–35행)

```python
COLOR = {"A_first": "#257de0", "A_moving": "#f47230", "B": "#00b894"}
LABEL = {"A_first": "A: first stick", "A_moving": "A: moving sticks", "B": "B: three-color catch"}
DELAY_RAMP = {0: "#84b9f3", 25: "#338ced", 50: "#1b64be", 100: "#0e3d7e"}
INK, INK2, GRID = "#191919", "#666666", "#e6e6e6"
SEG = {"rt": "#1757ac", "mt": "#6aabf1", "delay": "#d9d9d9"}
```

**`lines_by_participant(ax, res, key)`** — 그림 1·2 공용. 참가자마다 옅은 가는 선(참가자가 2명 이상일 때)을 긋고, 평균을 굵은 선과 표지로 긋는다. 오른쪽 끝에 조건 이름을 겹치지 않게 단다.

원문: `analysis/figures.py` (커밋 69d9ba3, 57–83행)

```python
def lines_by_participant(ax, res, key, scale=1.0):
    """Thin line per participant, thick mean line with markers and a direct label at its right end."""
    conds = res["conditions"]
    drawn = []
    for c in M.CONDS:
        for p in sorted({r["participant"] for r in conds}):
            pts = [(r["delayMs"], r[key] * scale) for r in conds
                   if r["participant"] == p and r["cond"] == c and r[key] is not None]
            if len(pts) > 1 and len({r["participant"] for r in conds}) > 1:
                ax.plot(*zip(*pts), color=COLOR[c], linewidth=1, alpha=0.35, zorder=2)
        pts = [(r["delayMs"], r[key] * scale) for r in res["group"] if r["cond"] == c and r[key] is not None]
        if not pts:
            continue
        x, y = zip(*pts)
        ax.plot(x, y, color=COLOR[c], linewidth=2, marker="o", markersize=6, markeredgecolor="white",
                markeredgewidth=1.5, label=LABEL[c], zorder=3)
        drawn.append((c, x[-1], y[-1]))
    # direct labels at the right end, nudged apart
    drawn.sort(key=lambda t: t[2])
    lo, hi = ax.get_ylim()
    gap, last = 0.06 * (hi - lo), None
    for c, x, y in drawn:
        yy = y if last is None else max(y, last + gap)
        ax.annotate(LABEL[c].split(":")[0] + (" first" if c == "A_first" else " moving" if c == "A_moving" else ""),
                    (x, y), xytext=(x + 3, yy), textcoords="data", fontsize=8, color=INK2, va="center")
        last = yy
    return drawn
```

**`fig1`–`fig4`** — 그림 1 성공률. 그림 2 지연 손해(점선 0 = 지연만큼만 늦어짐, 가산). 그림 3 RT·MT·Δ 누적 막대(조건 × 지연, 참가자 중앙값의 평균). 그림 4 과제 B 던지기마다 \|v_tip\|·Δ 대 dCalled 산점도와 y = x 선.

원문: `analysis/figures.py` (커밋 69d9ba3, 86–155행)

```python
def fig1(ax, res):
    lines_by_participant(ax, res, "success", 100)
    delay_axis(ax)
    ax.set_ylim(0, 105)
    ax.set_ylabel("success rate (%)")
    ax.set_title("1  Success rate", loc="left", fontsize=11)
    ax.legend(frameon=False, fontsize=8, loc="best")


def fig2(ax, res):
    lines_by_participant(ax, res, "cost_ms")
    delay_axis(ax)
    ax.axhline(0, color=INK2, linewidth=1, linestyle=(0, (4, 3)), zorder=1)
    ax.annotate("additive: grab time grows by the delay only", (0, 0), xytext=(2, 4), textcoords="offset points",
                fontsize=8, color=INK2)
    ax.set_ylabel("delay cost (ms)\nmedian (RT+MT) at Δ − at 0 ms")
    ax.set_title("2  Cost beyond the delay itself", loc="left", fontsize=11)
    ax.legend(frameon=False, fontsize=8, loc="best")


def fig3(ax, res):
    g = {(r["cond"], r["delayMs"]): r for r in res["group"]}
    xs, ticks, w = [], [], 0.8
    x0 = 0
    for c in M.CONDS:
        lv = [d for d in M.LEVELS if (c, d) in g]
        if not lv:
            continue
        for d in lv:
            r = g[(c, d)]
            rt, mt = r["rt_ms"] or 0, r["mt_ms"] or 0
            kw = dict(width=w, edgecolor="white", linewidth=2)
            ax.bar(x0, rt, color=SEG["rt"], label="reaction time (RT)" if not xs else None, **kw)
            ax.bar(x0, mt, bottom=rt, color=SEG["mt"], label="movement time (MT)" if not xs else None, **kw)
            ax.bar(x0, d, bottom=rt + mt, color=SEG["delay"], hatch="///" if d else None,
                   label="added delay Δ" if not xs else None, **kw)
            xs.append(x0)
            ticks.append(f"{d}")
            x0 += 1
        ax.annotate(LABEL[c], ((x0 - len(lv) + x0 - 1) / 2, 0), xytext=(0, -30), textcoords="offset points",
                    ha="center", fontsize=8, color=INK, fontweight="bold",
                    xycoords=("data", "axes fraction"))
        x0 += 0.8
    ax.set_xticks(xs)
    ax.set_xticklabels(ticks)
    ax.set_xlabel("Δ (ms) per condition", labelpad=22)
    ax.set_ylabel("time from the stimulus (ms)")
    ax.set_title("3  Grab time = RT + MT + Δ (medians)", loc="left", fontsize=11)
    ax.legend(frameon=False, fontsize=8, loc="upper left", ncol=3)
    top = max([(g[k]["rt_ms"] or 0) + (g[k]["mt_ms"] or 0) + k[1] for k in g] or [1])
    ax.set_ylim(0, top * 1.18)


def fig4(ax, res):
    ts = [t for t in res["trials"] if t["cond"] == "B" and t["use"] and t["pred_err_cm"] is not None
          and t["dCalled_cm"] is not None]
    for d in M.LEVELS:
        pts = [(t["pred_err_cm"], t["dCalled_cm"]) for t in ts if t["delayMs"] == d]
        if pts:
            ax.scatter(*zip(*pts), s=36, color=DELAY_RAMP[d], edgecolor="white", linewidth=1.2, label=f"{d} ms",
                       zorder=3)
    lim = max([max(a, b) for a, b in ((t["pred_err_cm"], t["dCalled_cm"]) for t in ts)] or [10]) * 1.08
    ax.plot([0, lim], [0, lim], color=INK2, linewidth=1, linestyle=(0, (4, 3)), zorder=1)
    ax.annotate("y = x", (lim, lim), xytext=(-28, -12), textcoords="offset points", fontsize=8, color=INK2)
    ax.set_xlim(0, lim)
    ax.set_ylim(0, lim)
    ax.set_xlabel("|v_tip| × Δ: tip travel during the delay (cm)")
    ax.set_ylabel("distance hand – called tip at the grab (cm)")
    ax.set_title("4  Task B: miss vs. tip travel", loc="left", fontsize=11)
    ax.legend(title="Δ", frameon=False, fontsize=8, title_fontsize=8, loc="upper left")
```

**`draw_all(res, out, pdf)`** — 그림을 한 장씩(200 dpi PNG, `--pdf`이면 A1 포스터용 벡터 PDF도) 저장한다. 리허설 직후 한눈에 보도록 네 장을 모은 `overview.png`도 만든다.

원문: `analysis/figures.py` (커밋 69d9ba3, 162–186행)

```python
def draw_all(res, out, pdf=False, note=""):
    os.makedirs(out, exist_ok=True)
    paths = []
    for name, fn, size in FIGS:
        fig, ax = plt.subplots(figsize=size, dpi=200)
        style(ax)
        fn(ax, res)
        fig.tight_layout()
        for ext in (("png", "pdf") if pdf else ("png",)):
            p = os.path.join(out, f"{name}.{ext}")
            fig.savefig(p, facecolor="white")
            paths.append(p)
        plt.close(fig)
    fig, axs = plt.subplots(2, 2, figsize=(13, 9), dpi=120)
    for ax, (_, fn, _) in zip(axs.flat, FIGS):
        style(ax)
        fn(ax, res)
    n_p = len({t["participant"] for t in res["trials"]})
    fig.suptitle(f"overview: {n_p} participant(s), {sum(t['use'] for t in res['trials'])} trials used{note}",
                 x=0.01, ha="left", fontsize=11, color=INK2)
    fig.tight_layout()
    p = os.path.join(out, "overview.png")
    fig.savefig(p, facecolor="white")
    plt.close(fig)
    return paths + [p]
```

#### 9.1.4 검사 — `analysis/tests/test_metrics.py`

**1. 값을 손으로 정한 시행(계획서 §8.4 "그림 2의 값이 손으로 계산한 값과 맞는지").** 예: P1 이동 막대 0 ms의 잡기 시간 400/420/500 → 중앙값 420, 100 ms의 560/600/640 → 600. 지연 손해는 600 − 420 − 100 = 80이다. P2의 손해 40과 평균하면 60이다. 연습·추적 손실·예측 출발 시행에는 9999 ms를 넣어 두고, 이 값이 중앙값에 섞이지 않는지 본다. 화면 속 그립이 한 프레임 늦은 시행(잡기 611.1, 실제 500)에서는 `cost_ms`가 80 그대로이고 계획서 방식만 91.1이 되는지 본다.

원문: `analysis/tests/test_metrics.py` (커밋 69d9ba3, 45–93행)

```python
# ---------------------------------------------------------------- 1. hand-made rows
T = []
# participant P1, A moving, 0 ms: grabs 400 / 420 / 500 (median 420), RT 200 / 210 / 220, MT 200 / 210 / 280
T += [row("P1", "A_moving", 0, 400, 200, 200), row("P1", "A_moving", 0, 420, 210, 210),
      row("P1", "A_moving", 0, 500, 220, 280, ok=False)]
# left out of everything: practice (grab 9999), lost tracking, anticipatory
T += [row("P1", "A_moving", 0, 9999, 9, 9, practice=True), row("P1", "A_moving", 0, 9999, 200, 200, status="track_loss"),
      row("P1", "A_moving", 0, 9999, 50, 300, status="anticipatory")]
# 100 ms: grabs 560 / 600 / 640 (median 600) -> cost 600 - 420 - 100 = 80; RT median 205; one unclear onset
T += [row("P1", "A_moving", 100, 560, 200, 260, ok=False), row("P1", "A_moving", 100, 600, 210, 290),
      row("P1", "A_moving", 100, 640, None, None, status="ambiguous_none", ok=False)]
# participant P2: 0 ms median 400, 100 ms median 540 -> cost 40; group mean cost (80 + 40) / 2 = 60
T += [row("P2", "A_moving", 0, 400, 190, 210), row("P2", "A_moving", 100, 540, 190, 250)]
# task B, P1, 0 ms: an early throw is left out of everything
T += [row("P1", "B", 0, 700, 300, 300), row("P1", "B", 0, 650, 30, 600, status="early", early=True)]
ratings = {"P1": {("A", 0): [1], ("A", 100): [4, 5]}}
conds = M.conditions(T, ratings)
C = {(r["participant"], r["cond"], r["delayMs"]): r for r in conds}
a0, a100 = C[("P1", "A_moving", 0)], C[("P1", "A_moving", 100)]
check("1 median grab over kept trials only (practice / track loss / anticipatory out)", a0["grab_ms"] == 420 and a0["used"] == 3,
      f"{a0['grab_ms']}, used {a0['used']} of {a0['trials']}")
check("1 success rate over kept trials", abs(a0["success"] - 2 / 3) < 1e-9 and abs(a100["success"] - 1 / 3) < 1e-9,
      f"{a0['success']:.3f}, {a100['success']:.3f}")
check("1 RT / MT medians (unclear onset left out of RT / MT only)",
      a0["rt_ms"] == 210 and a0["mt_ms"] == 210 and a100["rt_ms"] == 205 and a100["mt_ms"] == 275 and a100["used"] == 3
      and a100["used_rtmt"] == 2, f"0 ms {a0['rt_ms']}/{a0['mt_ms']}, 100 ms {a100['rt_ms']}/{a100['mt_ms']}")
check("1 delay cost = median raw(100) - median raw(0) (figure 2, by hand 80 and 40); plan's form the same here",
      a0["cost_ms"] == 0 and a100["cost_ms"] == 80 and C[("P2", "A_moving", 100)]["cost_ms"] == 40
      and a100["cost_nominal_ms"] == 80)
# a grip shown one frame late (frame rounding): grab 611.1 but raw 500 -> cost 80 stays, the plan's form gets +11.1
Tq = [row("P3", "B", 0, 420), row("P3", "B", 100, 611.1, raw=500)]
cq = {r["delayMs"]: r for r in M.conditions(Tq)}
check("1 frame rounding of the shown grip is not counted as cost (plan's form keeps it)",
      abs(cq[100]["cost_ms"] - 80) < 1e-9 and abs(cq[100]["cost_nominal_ms"] - 91.1) < 1e-9,
      f"cost {cq[100]['cost_ms']:.1f}, nominal {cq[100]['cost_nominal_ms']:.1f}")
check("1 exclusion counts per reason", a0["n_practice"] == 1 and a0["n_track_loss"] == 1 and a0["n_anticipatory"] == 1
      and a100["n_ambiguous"] == 1 and C[("P1", "B", 0)]["n_early"] == 1)
check("1 rating: mean of the blocks of that task x delay", a0["rating"] == 1 and a100["rating"] == 4.5)
G = {(r["cond"], r["delayMs"]): r for r in M.group(conds)}
check("1 group: mean over participants (cost (80 + 40) / 2 = 60)", G[("A_moving", 100)]["cost_ms"] == 60
      and G[("A_moving", 100)]["participants"] == 2 and G[("A_moving", 0)]["grab_ms"] == 410)
E = {(r["cond"], r["delayMs"]): r for r in M.exclusions(T)}
check("1 exclusions table", E[("A_moving", 0)]["kept"] == 4 and E[("A_moving", 0)]["trials"] == 7
      and E[("A_moving", 100)]["kept_rtmt"] == 3 and E[("B", 0)]["early"] == 1)
res = {"trials": T, "conditions": conds, "group": M.group(conds), "exclusions": M.exclusions(T), "blocks": {}}
lines, marks = M.verdict(res)
m = dict(marks)
check("1 verdict: moving-stick unclear onsets 1 of 10 = 10% <= 20% passes", m.get("ambiguous") is True,
      next((x for x in lines if "이동 막대" in x), ""))
```

**2. 실제 과제 코드의 기록.** `sim_export.js`로 참가자 2명 × 과제 A·B × 지연 4단계 × 90초(72 Hz)를 만들고, 블록마다 평점 1–4를 `rating` 줄로 덧붙인다. 자동 손은 자극 200 ms 뒤에 출발하고 지연을 보정하지 않는다. 따라서 RT는 모든 지연에서 200 ms여야 하고, 지연 손해는 0에 가까워야 한다. 지연 단계마다 다른 기록이라 던지기가 달라서 몇 ms 차이는 난다.

원문: `analysis/tests/test_metrics.py` (커밋 69d9ba3, 95–144행)

```python
# ---------------------------------------------------------------- 2. simulated sessions
node = shutil.which("node")
tmp = tempfile.mkdtemp(prefix="metrics_")
try:
    if node is None:
        check("node found", False)
    else:
        data = os.path.join(tmp, "data")
        for p in ("P1", "P2"):
            for task in ("A", "B"):
                for d in M.LEVELS:
                    out = os.path.join(data, p, f"{task}_{d}")
                    subprocess.run([node, os.path.join(REPO, "app", "tests", "sim_export.js"), out, task, str(d), "90", "72"],
                                   check=True, capture_output=True)
                    sj = os.path.join(out, "session.json")
                    meta = json.load(open(sj, encoding="utf-8"))
                    meta.update({"participant": p, "session": f"{p}_{task}_{d}"})
                    json.dump(meta, open(sj, "w", encoding="utf-8"))
                    with open(os.path.join(out, "trials.jsonl"), "a", encoding="utf-8") as f:   # a rating typed in later
                        f.write(json.dumps({"type": "rating", "block": 1, "rating": 1 + M.LEVELS.index(d)}) + "\n")
        res = M.collect(data)
        G = {(r["cond"], r["delayMs"]): r for r in res["group"]}
        frame = 1000 / 72
        for c in ("A_moving", "B"):
            rts = [G[(c, d)]["rt_ms"] for d in M.LEVELS]
            costs = [G[(c, d)]["cost_ms"] for d in M.LEVELS]
            check(f"2 {c}: RT ~200 ms at every delay (bot), slope ~0",
                  all(r is not None and abs(r - 200) <= frame for r in rts) and abs(M.slope(M.LEVELS, rts)) < 0.05,
                  f"RT {[round(r) for r in rts]}, used {[G[(c, d)]['used_rtmt'] if 'used_rtmt' in G[(c, d)] else G[(c, d)]['used'] for d in M.LEVELS]}")
            nom = [G[(c, d)]["cost_nominal_ms"] for d in M.LEVELS]
            # each delay level is a separate recording with other throws, so the bot's reach differs by a few ms
            check(f"2 {c}: delay cost ~0 (the bot ignores the delay), plan's form <= one frame more",
                  all(x is not None and abs(x) <= 5 for x in costs)
                  and all(0 <= n - x <= frame + 0.01 for n, x in zip(nom, costs)),
                  f"cost {[round(x, 1) for x in costs]}, nominal {[round(x, 1) for x in nom]}")
            check(f"2 {c}: ratings 1-4 follow the delay", [G[(c, d)]["rating"] for d in M.LEVELS] == [1, 2, 3, 4])
        check("2 both participants, all conditions present", all(G[(c, d)]["participants"] == 2 for c in M.CONDS for d in M.LEVELS))
        tab = os.path.join(tmp, "tables")
        rc = M.main([data, "-o", tab, "--no-delay-check"])
        files = ["trials.csv", "conditions.csv", "group.csv", "exclusions.csv"]
        n = sum(1 for _ in csv.DictReader(open(os.path.join(tab, "trials.csv"), encoding="utf-8")))
        check("2 metrics.py writes the four tables", rc == 0 and all(os.path.exists(os.path.join(tab, f)) for f in files)
              and n == len(res["trials"]), f"{n} trial rows")
        figs = F.draw_all(res, os.path.join(tmp, "figures"))
        check("2 figures.py writes figures 1-4 and the overview", len(figs) == 5 and all(os.path.getsize(p) > 20000 for p in figs),
              ", ".join(f"{os.path.basename(p)} {os.path.getsize(p) // 1000} kB" for p in figs))
finally:
    if os.environ.get("KEEP"):
        print("kept:", tmp)
    else:
```

**결과 (19/19 통과).**

| 항목 | 결과 |
|---|---|
| 손 계산과 일치(중앙값, 성공률, RT·MT, 지연 손해 80·40·평균 60, 제외 수, 평점) | 모두 일치 |
| 프레임 반올림 | `cost_ms` 80.0, 계획서 방식 91.1 |
| 자동 손 RT (이동 막대 / 과제 B, 지연 0·25·50·100) | 197·197·197·197 / 200·200·199·200 ms |
| 자동 손 지연 손해 `cost_ms` | 이동 막대 0.0·−0.1·0.0·−2.5, 과제 B 0.0·−1.7·−1.0·−0.2 ms |
| 계획서 방식 `cost_nominal_ms` | 이동 막대 0.0·2.7·5.6·8.6, 과제 B 0.0·1.1·4.6·10.9 ms (프레임 반올림만큼 큼) |
| 표 4개, 그림 5장 | 생성(549행, 그림 57–198 kB) |

`load.py`를 바꿨으므로 `test_onset.py`(23/23)와 `test_check_delay.py`(19/19)도 다시 돌려 모두 통과했다. 그림은 직접 열어 겹침과 범례 위치를 확인했고, 범례가 선을 가리던 그림 1·2의 범례 위치를 자동(`best`)으로 바꿨다.

#### 9.1.5 직접 확인하는 방법

1. 레포 루트에서 `python analysis/tests/test_metrics.py`를 실행한다. 마지막 줄이 `19 / 19  ALL OK`이면 정상이다(node 필요, 약 10초).
2. 그림을 눈으로 보려면 `KEEP=1 python analysis/tests/test_metrics.py`(PowerShell은 `$env:KEEP=1; python ...`)를 실행한다. 출력의 `kept:` 폴더 아래 `figures\overview.png`를 연다. 자동 손 기록에서는 아래처럼 보이면 정상이다. 확인한 뒤 그 폴더는 지워도 된다.
   - 그림 3에서 RT 막대 높이가 지연과 상관없이 같다(약 200 ms).
   - 그림 2의 선이 0 근처(±3 ms)에 있다.
   - 그림 4의 점이 y = x 선 위쪽을 따라 놓인다.
3. 헤드셋 리허설 뒤에는 `python analysis/metrics.py data/pilot`을 실행한다.
   - 맨 아래 `요약:` 줄과 `[!! ]` 항목을 본다. 각 항목에 무엇을 조정할지 함께 나온다.
   - 이어서 `python analysis/figures.py data/pilot`을 실행하고 `analysis/figures/pilot/overview.png`를 연다.

### 9.2 1분 백업 영상 조립 — `video/make_video.py` (2026-12-03, 커밋 1cd45fd)

**무엇을, 왜.** WA5(12/8)는 "A1 poster PDF and a one-minute backup video"다. 과제 안내 13쪽에 따르면 12/10 데모가 실패하면 이 영상을 대신 튼다. 그래서 소리나 설명하는 사람 없이도 이해되어야 한다. 모든 화면에 자막 한 줄을 넣고, 녹화 화면에는 과제·지연 표지를 붙인다. 계획서 §11대로 두 과제를 0 ms와 100 ms에서 찍은 녹화에 결과 그림을 이어 붙인다. 헤드셋을 받은 날 녹화만 하면 되도록 조립 과정을 미리 만들고, 대역 클립으로 끝까지 시험했다. 기존 `reuse/reference/make_video.py`는 렌더링한 프레임을 이어 붙이는 도구라서, ffmpeg 찾기와 H.264 설정만 참고했다.

**구성(스토리보드).** `video/storyboard.json`이 화면 목록이다. 형식은 네 가지다.

| 형식 | 내용 |
|---|---|
| `title` | 어두운 바탕의 제목·부제·아래 한 줄 |
| `clip` | 녹화 하나(시작 시각·길이), 왼쪽 위 표지, 자막. 녹화의 소리를 쓸지(`audio`) 정한다 |
| `pair` | 녹화 둘을 좌우로(0 ms와 100 ms 비교). 표지 둘, 자막 하나. 소리는 왼쪽·오른쪽·없음 중 하나(두 소리를 섞으면 색 호출이 겹친다) |
| `image` | 그림(흰 바탕, 자막 띠 위에 맞춤). 경로의 `{fig}`는 그림 폴더(기본 `analysis/figures/main`, 없으면 `pilot`) |

기본 스토리보드(58초)는 다음과 같다.
1. 제목 4초
2. 과제 A 0 ms | 100 ms 12초
3. 과제 B 0 ms | 100 ms 12초(왼쪽 소리: 색 호출)
4. 그림 3(RT·MT 분해) 8초
5. 그림 1(성공률) 8초
6. 그림 2(지연 손해) 8초
7. 결과 한 줄 6초. 실험 뒤 채우는 자리다.

자막은 그림 글자에 맞춰 영어로 썼다. JSON만 고치면 한글로 바꿀 수 있다(맑은 고딕을 쓴다).

녹화는 `video/raw/`에, 결과는 `video/out/`에 둔다. 둘 다 크기 때문에 커밋하지 않는다(`.gitignore`).

#### 9.2.1 함수

**기준값.** 1920×1080, 30 fps. 화면마다 0.25초씩 서서히 나타나고 사라진다. 글꼴은 한글과 영문이 모두 되는 맑은 고딕을 먼저 찾는다. WSL에서는 `/mnt/c/Windows/Fonts`에서 읽는다.

원문: `video/make_video.py` (커밋 1cd45fd, 38–44행)

```python
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
W, H, FPS = 1920, 1080, 30
FADE = 0.25                      # s, fade in / out of every segment
BG, INK, INK2 = (16, 18, 24), (240, 241, 245), (170, 175, 190)
FONT_DIRS = ["C:/Windows/Fonts", "/mnt/c/Windows/Fonts", "/usr/share/fonts/truetype/dejavu"]
FONTS = {False: ["malgun.ttf", "DejaVuSans.ttf"], True: ["malgunbd.ttf", "DejaVuSans-Bold.ttf"]}   # Korean + Latin
```

**`find_ffmpeg`, `run`, `probe`** — ffmpeg 위치(`--ffmpeg` > 환경 변수 `FFMPEG` > imageio-ffmpeg > PATH)를 찾는다. 명령을 실행하고, 실패하면 ffmpeg 오류를 그대로 보이고 멈춘다. imageio-ffmpeg에는 ffprobe가 없으므로, `ffmpeg -i`가 찍는 머리말에서 길이·크기·소리 유무를 읽는다.

원문: `video/make_video.py` (커밋 1cd45fd, 56–79행)

```python
def find_ffmpeg(arg=None):
    if arg or os.environ.get("FFMPEG"):
        return arg or os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        return shutil.which("ffmpeg")


def run(ff, args):
    p = subprocess.run([ff, "-hide_banner", "-loglevel", "error", "-y"] + args, capture_output=True, text=True)
    if p.returncode:
        raise SystemExit(f"ffmpeg failed:\n  {' '.join(args)}\n{p.stderr.strip()}")


def probe(ff, path):
    """(duration s, width, height, has audio) from ffmpeg's own header print (no ffprobe needed)."""
    p = subprocess.run([ff, "-hide_banner", "-i", path], capture_output=True, text=True)
    err = p.stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else None
    v = re.search(r"Video: .*?(\d{2,5})x(\d{2,5})", err)
    return dur, (int(v.group(1)) if v else None), (int(v.group(2)) if v else None), "Audio:" in err
```

**`wrap`, `caption_bar`, `tag`** — Pillow로 그린다. ffmpeg의 `drawtext`는 빌드에 따라 없고 한글 글꼴 지정도 까다로워서 쓰지 않았다. 자막은 화면 아래 반투명 검은 띠에 최대 두 줄로 넣는다. 두 줄이 넘으면 글자를 28 px까지 줄인다. 표지는 둥근 검은 상자다.

원문: `video/make_video.py` (커밋 1cd45fd, 84–134행)

```python
def wrap(draw, text, f, width):
    """Lines of text that fit width (breaks at spaces; a long word stays whole)."""
    out = []
    for para in text.split("\n"):
        line = ""
        for word in para.split(" "):
            t = (line + " " + word).strip()
            if draw.textlength(t, font=f) <= width or not line:
                line = t
            else:
                out.append(line)
                line = word
        out.append(line)
    return out


def caption_bar(img, text, size=40):
    """Dark band at the bottom with one or two lines of white text."""
    if not text:
        return
    d = ImageDraw.Draw(img)
    f = font(size)
    lines = wrap(d, text, f, W - 160)
    while len(lines) > 2 and size > 28:
        size -= 2
        f = font(size)
        lines = wrap(d, text, f, W - 160)
    lh = int(size * 1.35)
    h = lh * len(lines) + 36
    d.rectangle([0, H - h, W, H], fill=(0, 0, 0, 175))
    for i, line in enumerate(lines):
        d.text((W // 2, H - h + 18 + i * lh + lh // 2), line, font=f, fill=INK + (255,), anchor="mm")


def tag(img, text, x, y, size=34):
    """Rounded label box (task and delay of a recording)."""
    if not text:
        return
    d = ImageDraw.Draw(img)
    f = font(size, bold=True)
    w = d.textlength(text, font=f)
    d.rounded_rectangle([x, y, x + w + 36, y + size + 24], radius=12, fill=(0, 0, 0, 185))
    d.text((x + 18, y + 12 + size // 2), text, font=f, fill=INK + (255,), anchor="lm")


def overlay_png(path, caption=None, tags=()):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for text, x, y in tags:
        tag(img, text, x, y)
    caption_bar(img, caption)
    img.save(path)
```

**`title_png`, `image_png`** — 제목 화면과 그림 화면을 한 장의 PNG로 만든다. 그림은 비율을 지켜 자막 띠 위 영역에 맞춘다.

원문: `video/make_video.py` (커밋 1cd45fd, 137–162행)

```python
def title_png(path, seg):
    img = Image.new("RGBA", (W, H), BG + (255,))
    d = ImageDraw.Draw(img)
    y = H // 2 - 120
    for line in wrap(d, seg.get("title", ""), font(64, True), W - 300):
        d.text((W // 2, y), line, font=font(64, True), fill=INK, anchor="mm")
        y += 86
    y += 20
    for line in wrap(d, seg.get("subtitle", ""), font(38), W - 300):
        d.text((W // 2, y), line, font=font(38), fill=INK2, anchor="mm")
        y += 54
    if seg.get("footer"):
        d.text((W // 2, H - 90), seg["footer"], font=font(30), fill=INK2, anchor="mm")
    img.convert("RGB").save(path)


def image_png(path, src, caption):
    """A figure on white, fitted above the caption band."""
    img = Image.new("RGBA", (W, H), (255, 255, 255, 255))
    fig = Image.open(src).convert("RGB")
    room_h = H - 170
    s = min((W - 120) / fig.width, room_h / fig.height)
    fig = fig.resize((int(fig.width * s), int(fig.height * s)), Image.LANCZOS)
    img.paste(fig, ((W - fig.width) // 2, (room_h - fig.height) // 2 + 20))
    caption_bar(img, caption)
    img.convert("RGB").save(path)
```

**인코딩 설정과 화면 맞추기.** 모든 조각을 같은 설정(H.264 CRF 20, yuv420p, 30 fps, AAC 48 kHz 스테레오)으로 만든다. 그래야 마지막에 다시 인코딩하지 않고 이어 붙일 수 있다. 소리가 없는 조각에는 무음(`anullsrc`)을 넣는다. 섞여 있으면 이어 붙인 뒤 소리가 어긋난다. `fit`은 녹화의 비율을 지켜 줄이고 남는 곳을 검게 채운다. Quest 녹화는 정사각형(1024×1024)일 수도, 가로형일 수도 있다.

원문: `video/make_video.py` (커밋 1cd45fd, 167–178행)

```python
ENC = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS),
       "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart"]
SILENCE = ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]


def fades(dur):
    return f"fade=t=in:st=0:d={FADE},fade=t=out:st={max(dur - FADE, 0):.3f}:d={FADE}"


def fit(i, w, h, out):
    return (f"[{i}:v]scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=black,"
            f"setsar=1,fps={FPS}[{out}]")
```

**`source`** — 녹화 파일이 있는지, `start + dur`가 녹화 길이를 넘지 않는지 확인한다. 넘으면 몇 초짜리 녹화인지 알려 주고 멈춘다.

원문: `video/make_video.py` (커밋 1cd45fd, 181–190행)

```python
def source(ff, base, part, dur):
    """Checked input of a recording: (path, start, has audio)."""
    src = os.path.join(base, part["src"])
    if not os.path.exists(src):
        raise SystemExit(f"recording not found: {src}")
    length, _, _, audio = probe(ff, src)
    start = float(part.get("start", 0))
    if length is not None and start + dur > length + 0.05:
        raise SystemExit(f"{src}: {start:.1f} + {dur:.1f} s is past its end ({length:.1f} s); lower start or dur")
    return src, start, audio
```

**`seg_clip`, `seg_pair`, `seg_still`** — 화면 형식별 ffmpeg 필터다.
- `clip`: 맞추기 → 표지·자막 PNG 겹치기 → 나타나기·사라지기.
- `pair`: 녹화마다 화면 절반(956 px)에 맞추고 8 px 검은 틈을 두어 나란히 붙인다(`hstack`).
- `still`: PNG 한 장을 정해진 길이만큼 늘인다.

원문: `video/make_video.py` (커밋 1cd45fd, 193–231행)

```python
def seg_clip(ff, base, seg, out, tmp):
    dur = float(seg["dur"])
    src, start, audio = source(ff, base, seg, dur)
    ov = os.path.join(tmp, os.path.basename(out) + ".png")
    overlay_png(ov, seg.get("caption"), [(seg.get("tag"), 40, 36)])
    args = ["-ss", f"{start}", "-t", f"{dur}", "-i", src, "-loop", "1", "-t", f"{dur}", "-i", ov] + SILENCE
    use_audio = audio and seg.get("audio", True)
    fc = (fit(0, W, H, "b") + f";[b][1:v]overlay=0:0,{fades(dur)},format=yuv420p[v]"
          + (";[0:a]aresample=48000,apad[a]" if use_audio else ""))
    run(ff, args + ["-filter_complex", fc, "-map", "[v]", "-map", "[a]" if use_audio else "2:a", "-t", f"{dur}"] + ENC + [out])


def seg_pair(ff, base, seg, out, tmp):
    dur = float(seg["dur"])
    L, R = seg["left"], seg["right"]
    ls, lst, la = source(ff, base, L, dur)
    rs, rst, ra = source(ff, base, R, dur)
    ov = os.path.join(tmp, os.path.basename(out) + ".png")
    overlay_png(ov, seg.get("caption"), [(L.get("tag"), 40, 36), (R.get("tag"), W // 2 + 40, 36)])
    side = seg.get("audio", "none")
    args = (["-ss", f"{lst}", "-t", f"{dur}", "-i", ls, "-ss", f"{rst}", "-t", f"{dur}", "-i", rs,
             "-loop", "1", "-t", f"{dur}", "-i", ov] + SILENCE)
    fc = (fit(0, W // 2 - 4, H, "l") + ";" + fit(1, W // 2 - 4, H, "r")
          + ";[l]pad=iw+8:ih:0:0:color=black[l2];[l2][r]hstack=inputs=2[b]"
          + f";[b][2:v]overlay=0:0,{fades(dur)},format=yuv420p[v]")
    amap = "3:a"
    if side == "left" and la:
        fc += ";[0:a]aresample=48000,apad[a]"
        amap = "[a]"
    elif side == "right" and ra:
        fc += ";[1:a]aresample=48000,apad[a]"
        amap = "[a]"
    run(ff, args + ["-filter_complex", fc, "-map", "[v]", "-map", amap, "-t", f"{dur}"] + ENC + [out])


def seg_still(ff, png, dur, out):
    args = ["-loop", "1", "-t", f"{dur}", "-i", png] + SILENCE
    fc = f"[0:v]scale={W}:{H},setsar=1,fps={FPS},{fades(dur)},format=yuv420p[v]"
    run(ff, args + ["-filter_complex", fc, "-map", "[v]", "-map", "1:a", "-t", f"{dur}"] + ENC + [out])
```

**`resolve`, `build`** — `{fig}`를 바꾸고, 화면마다 조각 mp4를 만든 뒤 concat으로 다시 인코딩 없이 잇는다.

원문: `video/make_video.py` (커밋 1cd45fd, 234–278행)

```python
def resolve(seg, figdir):
    """Replace {fig} in every src of a segment."""
    def r(p):
        return p.replace("{fig}", figdir) if isinstance(p, str) else p
    seg = dict(seg)
    for k in ("src",):
        if k in seg:
            seg[k] = r(seg[k])
    for side in ("left", "right"):
        if side in seg:
            seg[side] = dict(seg[side], src=r(seg[side]["src"]))
    return seg


def build(ff, board, base, figdir, out, tmp):
    parts = []
    for i, seg in enumerate(board["segments"]):
        seg = resolve(seg, figdir)
        p = os.path.join(tmp, f"seg{i:02d}.mp4")
        kind = seg["type"]
        if kind == "title":
            png = os.path.join(tmp, f"seg{i:02d}.png")
            title_png(png, seg)
            seg_still(ff, png, float(seg["dur"]), p)
        elif kind == "image":
            src = os.path.join(base, seg["src"])
            if not os.path.exists(src):
                raise SystemExit(f"figure not found: {src} (python analysis/figures.py data, or --figures)")
            png = os.path.join(tmp, f"seg{i:02d}.png")
            image_png(png, src, seg.get("caption"))
            seg_still(ff, png, float(seg["dur"]), p)
        elif kind == "clip":
            seg_clip(ff, base, seg, p, tmp)
        elif kind == "pair":
            seg_pair(ff, base, seg, p, tmp)
        else:
            raise SystemExit(f"segment {i}: unknown type {kind!r}")
        parts.append(p)
        print(f"  segment {i + 1}/{len(board['segments'])}: {kind:5s} {float(seg['dur']):4.1f} s")
    lst = os.path.join(tmp, "list.txt")
    with open(lst, "w", encoding="utf-8") as f:
        f.writelines(f"file '{p}'\n" for p in parts)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    run(ff, ["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", out])
    return parts
```

**`contact_sheet`** — 화면마다 가운데 프레임을 뽑아 한 장에 모은다(`<영상>_sheet.png`). 영상을 끝까지 틀지 않고도 표지·자막 겹침과 그림 배치를 확인할 수 있다.

원문: `video/make_video.py` (커밋 1cd45fd, 281–298행)

```python
def contact_sheet(ff, video, board, out_png, tmp):
    """The middle frame of every segment in a grid, with its number and duration."""
    t, frames = 0.0, []
    for i, seg in enumerate(board["segments"]):
        d = float(seg["dur"])
        p = os.path.join(tmp, f"sheet{i:02d}.png")
        run(ff, ["-ss", f"{t + d / 2:.2f}", "-i", video, "-frames:v", "1", "-vf", "scale=480:-2", p])
        frames.append((p, f"{i + 1}  {seg['type']}  {t:.0f}–{t + d:.0f} s"))
        t += d
    cols = 3
    rows = (len(frames) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 500 + 20, rows * 310 + 20), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    for k, (p, label) in enumerate(frames):
        x, y = 20 + (k % cols) * 500, 20 + (k // cols) * 310
        sheet.paste(Image.open(p).convert("RGB"), (x, y + 30))
        d.text((x, y + 4), label, font=font(20, True), fill=(25, 25, 25))
    sheet.save(out_png)
```

**`make_demo`, `main`** — `--demo`이면 스토리보드가 가리키는 녹화와 그림 중 없는 것을 대역으로 만든다.
- 녹화 대역: 시험 패턴 1024×1024, 72 Hz. 과제 B 녹화에는 삐 소리를 넣는다.
- 그림 대역: 회색 틀.

대역은 `video/out/demo/`에 따로 두어 진짜 녹화와 섞이지 않게 한다. `main`은 총 길이가 `max_seconds`(60초)를 넘으면 만들기 전에 멈춘다.

원문: `video/make_video.py` (커밋 1cd45fd, 303–331행)

```python
def make_demo(ff, board, base, figdir, tmp):
    """Stand-in recordings (test pattern, a beep in the task B ones; 1024 x 1024 like a Quest capture)
    and stand-in figures, for every path the storyboard names that does not exist."""
    made = []
    for seg in board["segments"]:
        seg = resolve(seg, figdir)
        parts = [seg] if seg["type"] == "clip" else [seg.get("left"), seg.get("right")] if seg["type"] == "pair" else []
        for p in parts:
            src = os.path.join(base, p["src"])
            if os.path.exists(src):
                continue
            os.makedirs(os.path.dirname(src), exist_ok=True)
            n = float(p.get("start", 0)) + float(seg["dur"]) + 2
            beep = "B_" in os.path.basename(src)
            run(ff, ["-f", "lavfi", "-i", f"testsrc2=size=1024x1024:rate=72:duration={n}"]
                + (["-f", "lavfi", "-i", f"sine=frequency=660:duration={n}:beep_factor=4"] if beep else [])
                + ["-c:v", "libx264", "-pix_fmt", "yuv420p"] + (["-c:a", "aac"] if beep else []) + ["-t", f"{n}", src])
            made.append(src)
        if seg["type"] == "image":
            src = os.path.join(base, seg["src"])
            if not os.path.exists(src):
                os.makedirs(os.path.dirname(src), exist_ok=True)
                img = Image.new("RGB", (1040, 760), (255, 255, 255))
                d = ImageDraw.Draw(img)
                d.rectangle([60, 60, 980, 700], outline=(180, 180, 180), width=3)
                d.text((520, 380), f"stand-in for {os.path.basename(src)}", font=font(36), fill=(120, 120, 120), anchor="mm")
                img.save(src)
                made.append(src)
    return made
```

#### 9.2.2 검사

| 시험 | 결과 |
|---|---|
| `--demo` (기본 스토리보드, 대역 녹화 4개·그림 3개) | 58.0초, 1920×1080, 소리 있음, 21.7 MB. 약 26초 걸림. 접촉 시트에서 좌우 비교·표지·자막 띠·그림 화면 확인 |
| 단일 `clip` + 한글 표지·자막 + 한글 제목 | 7.0초, 소리 있음. 한글이 맑은 고딕으로 바르게 나옴 |
| 총 길이 6초 > 한도 5초 | `the storyboard runs 6.0 s: shorten some 'dur' ...`로 멈춤 |
| `start` 30초 > 녹화 19초 | `... 30.0 + 4.0 s is past its end (19.0 s); lower start or dur`로 멈춤 |

#### 9.2.3 헤드셋을 받은 날 할 일

1. 앱을 자유 블록으로 둔다. 지연을 0 ms로 두고 Quest 녹화(메타 버튼 → 카메라 → 동영상 녹화)로 과제 A를 15–20초 찍는다. 지연을 100 ms로 바꾸고 다시 찍는다. 과제 B도 같은 방법으로 찍는다.
2. Windows PowerShell에서 녹화를 받는다. 파일 이름을 `A_0ms.mp4`, `A_100ms.mp4`, `B_0ms.mp4`, `B_100ms.mp4`로 바꿔 `video/raw/`에 둔다.
   ```
   adb pull /sdcard/Oculus/VideoShots/ C:\tmp\quest_video
   ```
3. `storyboard.json`에서 각 녹화의 `start`(볼 만한 장면이 시작하는 초)를 고친다. 결과가 나오면 마지막 화면의 문장을 채운다.
4. 조립한다. `video/out/backup_1min.mp4`와 `_sheet.png`가 생긴다.
   ```
   wsl -e bash -lc "cd ~/cse4330_vr_final && ~/miniconda3/bin/python video/make_video.py"
   ```

#### 9.2.4 직접 확인하는 방법

1. PowerShell에서 아래 명령을 실행한다. 마지막에 `58.0 s, 1920x1080, sound yes`가 나오면 정상이다.
   ```
   wsl -e bash -lc "cd ~/cse4330_vr_final && ~/miniconda3/bin/python video/make_video.py --demo"
   ```
2. `\\wsl$\Ubuntu\home\smartjim\cse4330_vr_final\video\out\demo_backup_1min.mp4`를 재생한다. 아래처럼 나오면 정상이다.
   - 제목 → 무지개 시험 화면 두 개가 좌우로(왼쪽 위에 `Task A · +0 ms` / `+100 ms` 표지, 아래 자막) → 과제 B 쌍(삐 소리) → 그림 자리 세 장 → 결과 화면 순서다.
   - 화면이 바뀔 때 짧게 어두워진다.
3. 같은 폴더의 `demo_backup_1min_sheet.png`에 일곱 화면이 시간과 함께 모여 있어야 한다.

### 9.3 부스 모드 — `js/booth.js` (2026-12-03, 커밋 247a295)

**무엇을, 왜.** 12/10 포스터·데모 세션에서 방문자가 헤드셋을 쓰고 지연을 직접 느껴 보게 하는 모드다(계획서 §11). 과제 안내 13쪽에 따르면 방문자 화면은 노트북으로 캐스팅되고, 팀마다 약 10분이 주어진다. 그래서 한 사람이 약 1분 안에 두 과제를 맛보고, 실험자가 그사이 지연을 바꿔 차이를 보여 줄 수 있어야 한다. 본 실험(20분, 기록함)과 달리 **아무것도 기록하지 않는다.**

| | 본 실험 블록 | 부스 모드 |
|---|---|---|
| 켜는 법 | 제어 페이지 순서표의 Start | 제어 페이지 `Booth mode` (`o`) |
| 기록 | 프레임·시행 모두 | 없음(서버 요청 0) |
| 진행 | 연습 3 + 본 시행, 블록마다 지연 고정·잠금 | 연습 없음. 과제 A 1시퀀스(막대 6개) → 과제 B 5번 → 점수 화면 |
| 지연 | 블록 중 잠김, 참가자에게 알리지 않음 | 언제든 큰 버튼(0/25/50/100 ms, `z x c v`)으로 바꿈. 결과판에 보임 |
| 다음 사람 | 다음 블록 | `Next cycle` (`n`) |

**같이 고친 문제: 실험 중 지연이 결과판에 보였다.** 과제 B 결과판 둘째 줄은 "지연 100 ms · 성공 …"처럼 늘 현재 지연을 보여 줬다. 테스트 중 남은 지연을 알아보려고 넣은 것이었다(§5). 그러나 본 실험 블록에서도 그대로 보여, 계획서 §9.2("참가자에게 각 블록의 지연 값은 알려 주지 않는다")에 어긋났다. 이제 블록 중(`P.running`)에는 빼고, 자유 시행과 부스 모드에서만 보인다. 과제 A 결과판은 원래 지연을 보여 주지 않았고, 부스 모드에서만 " · 지연 N ms"를 덧붙인다.

#### 9.3.1 `js/booth.js`

**기준값.** 사이클 구성(계획서 §11: 과제 A 1시행 → 과제 B 5회), 단계 사이의 대기, 제어 페이지에 남길 사이클 수.

원문: `app/js/booth.js` (커밋 247a295, 15–17행)

```js
  const CYCLE = { a: 1, b: 5 };      // plan §11: task A 1 trial -> task B 5 throws
  const SWITCH_MS = 2500;            // ms after the last result of a stage before the next stage
  const HISTORY = 12;                // finished cycles kept for the control page
```

**`start(ctx, setters)`** — 부스 모드를 켜거나 `P.boothCycle`이 1 늘면 새 사이클을 과제 A부터 시작한다. 과제가 이미 A이면 막대 과제를 보정 단계부터 다시 시작한다. B였으면 `setters.task(0)`으로 바꾼다(main.js가 과제를 바꾸고 서버에도 알린다).

원문: `app/js/booth.js` (커밋 247a295, 28–37행)

```js
    start(ctx, setters) {
      this.on = true;
      this.cycle++;
      this.stage = 'A';
      this.next = null;
      this.results = [];
      ctx.pause = null;
      if (ctx.P.task !== 0) setters.task(0);
      else if (root.CatchTasks && CatchTasks.sticks && CatchTasks.sticks.setActive) CatchTasks.sticks.setActive(true);
    },
```

**`stop(ctx)`** — 부스 모드를 끄면 점수 화면(부스가 띄운 정지 화면)만 지운다. 실험 블록의 정지 화면은 건드리지 않는다.

원문: `app/js/booth.js` (커밋 247a295, 39–44행)

```js
    stop(ctx) {
      this.on = false;
      this.stage = null;
      this.next = null;
      if (ctx.pause && ctx.pause.booth) ctx.pause = null;
    },
```

**`result(ctx, task, s, t)`** — 과제가 시퀀스나 던지기를 끝낼 때 부른다.
- 결과마다 그때의 지연을 붙여 둔다. 실험자가 사이클 중간에 지연을 바꿔도 어느 결과가 몇 ms였는지 남는다.
- 그 단계의 목표 수를 채우면 `SWITCH_MS`(2.5초) 뒤 다음 단계로 넘어가도록 예약한다. 바로 바꾸면 방금 결과가 판에서 사라져 방문자가 읽지 못한다.

원문: `app/js/booth.js` (커밋 247a295, 50–65행)

```js
    result(ctx, task, s, t) {
      if (!this.on || task !== this.stage) return;
      const d = ctx.P.delayMs;
      const ms = v => (v === null || v === undefined ? null : Math.round(v));
      if (task === 'A') {
        this.results.push({ task, delayMs: d, ok: s.caught, n: s.n, firstRt: ms(s.firstRt), movingRt: ms(s.movingMeanRt),
          text: `막대 ${s.caught}/${s.n} · 첫 막대 ${ms(s.firstRt) ?? '-'} ms` });
        if (this.count('A') >= CYCLE.a) this.next = { stage: 'B', at: t + SWITCH_MS };
      } else {
        const ok = s.outcome === 'success';
        this.results.push({ task, delayMs: d, ok, outcome: s.outcome, ms: ms(s.grabFromCall),
          text: `${ok ? '성공' : { color_error: '색 오류', near_miss: '빗나감', no_grab: '놓침' }[s.outcome] || s.outcome}` +
            (s.grabFromCall === null ? '' : ` · ${ms(s.grabFromCall)} ms`) });
        if (this.count('B') >= CYCLE.b) this.next = { stage: 'END', at: t + SWITCH_MS };
      }
    },
```

| 이름 | 뜻 |
|---|---|
| `s` (A) | `SticksSequence.summary()`: 잡은 수 `caught`, 막대 수 `n`, 첫 막대 RT `firstRt`, 이동 막대 평균 RT `movingMeanRt` |
| `s` (B) | `TriThrow.result()`: `outcome`(success, color_error, near_miss, no_grab), 호출부터 잡기까지 `grabFromCall` |
| `this.results` | 이번 사이클의 결과 `{task, delayMs, ok, text, ...}` |
| `this.next` | 예약된 단계 변경 `{stage, at}` |

**`frame(ctx, t, setters)`** — main.js가 매 프레임 부른다. `P.booth`가 켜지거나 꺼진 것을 여기서 알아챈다. 그래서 페이지를 다시 열어 저장된 값으로 부스 모드가 켜져 있어도 사이클이 시작된다. 예약 시각이 되면 과제 B로 바꾸거나 점수 화면을 띄운다.

원문: `app/js/booth.js` (커밋 247a295, 68–77행)

```js
    frame(ctx, t, setters) {
      const P = ctx.P;
      if (!!P.booth !== this.on) { if (P.booth) this.start(ctx, setters); else this.stop(ctx); }
      if (!this.on || !this.next || t < this.next.at) return;
      const stage = this.next.stage;
      this.next = null;
      this.stage = stage;
      if (stage === 'B') setters.task(1);
      else if (stage === 'END') this.end(ctx);
    },
```

**`summary()`, `end(ctx)`** — 사이클 점수(막대 잡은 수, 첫 막대 RT 중앙값, 캐치 성공 수, 호출부터 잡기까지 중앙값, 거친 지연들)를 기록에 앞에서부터 쌓는다. `ctx.pause`에 두 줄을 넣는다. 두 과제는 원래 블록 사이 정지 화면(§8.9)을 위해 `ctx.pause`가 있으면 아무것도 던지거나 떨어뜨리지 않고 그 글을 판에 보여 준다. 부스는 이 장치를 그대로 쓴다. 예: "끝! 막대 6/6 · 캐치 3/5", "지연 0→100 ms · 수고했어요".

원문: `app/js/booth.js` (커밋 247a295, 79–94행)

```js
    summary() {
      const a = this.results.filter(r => r.task === 'A'), b = this.results.filter(r => r.task === 'B');
      const delays = [...new Set(this.results.map(r => r.delayMs))];
      const med = xs => { xs = xs.filter(x => x !== null).sort((u, v) => u - v); return xs.length ? xs[(xs.length - 1) >> 1] : null; };
      return { cycle: this.cycle, delays,
        a: [a.reduce((u, r) => u + r.ok, 0), a.reduce((u, r) => u + r.n, 0)], aRt: med(a.map(r => r.firstRt)),
        b: [b.filter(r => r.ok).length, b.length], bMs: med(b.map(r => r.ms)) };
    },

    end(ctx) {
      const s = this.summary();
      this.history.unshift(s);
      this.history.length = Math.min(this.history.length, HISTORY);
      ctx.pause = { booth: true, rating: false,
        lines: [`끝! 막대 ${s.a[0]}/${s.a[1]} · 캐치 ${s.b[0]}/${s.b[1]}`, `지연 ${s.delays.join('→')} ms · 수고했어요`] };
    },
```

**`delayNote(P)`, `status()`** — 부스 모드일 때만 결과판에 지연을 덧붙이는 문구, 그리고 제어 페이지로 보낼 상태(사이클, 단계, 진행 수, 이번 사이클 결과, 사이클 기록)다.

원문: `app/js/booth.js` (커밋 247a295, 96–105행)

```js
    // the delay shown on the boards in booth mode (the visitor should know it; in the experiment never)
    delayNote(P) { return this.on && P.booth ? ` · 지연 ${P.delayMs} ms` : ''; },

    status() {
      if (!this.on) return null;
      return { cycle: this.cycle, stage: this.stage, a: [this.count('A'), CYCLE.a], b: [this.count('B'), CYCLE.b],
        switching: this.next ? this.next.stage : null, results: this.results.slice(-8), last: this.results[this.results.length - 1] || null,
        history: this.history };
    },
  };
```

#### 9.3.2 연결

**`params.js`** — `boothCycle`을 추가했다. 서버는 숫자만 전달하므로 "다음 사이클" 버튼은 이 값을 1 늘리는 것으로 헤드셋에 알린다.

원문: `app/js/params.js` (커밋 247a295, 16–17행)

```js
  booth: 0,           // booth mode: no records, show scores (js/booth.js, 12-03)
  boothCycle: 0,      // booth mode: +1 on the control page starts the next visitor cycle
```

**`main.js`** — 매 프레임 부스를 진행한다. `boothCycle`이 바뀌면 새 사이클을 시작한다. 부스 모드에서는 `running`이 켜져도 블록을 시작하지 않는다. 헤드셋 상태에 부스 상태를 넣는다.

원문: `app/js/main.js` (커밋 247a295, 172–173행)

```js
    // booth mode (12-03): task A -> task B -> score, one visitor cycle (js/booth.js)
    if (window.CatchBooth) CatchBooth.frame(ctx, tFrame, setters);
```

원문: `app/js/main.js` (커밋 247a295, 185–191행)

```js
    if (key === 'running' && window.CatchBlocks && !!P.running !== !!prev && !P.booth) {
      // M4: block start empties the delay line, seeds and restarts the task; block end pauses it
      if (P.running) { CatchBlocks.start(ctx, CatchTasks[activeName]); if (setters.rating) setters.rating(P.rating, true); }
      else CatchBlocks.stop(ctx);
    }
    if (key === 'rating' && window.CatchBlocks) CatchBlocks.rating(ctx);
    if (key === 'boothCycle' && window.CatchBooth && P.booth) CatchBooth.start(ctx, setters);
```

원문: `app/js/main.js` (커밋 247a295, 386행)

```js
      booth: window.CatchBooth ? CatchBooth.status() : null,
```

**`logger.js`** — 부스 모드에서는 블록이 켜져 있어도 기록하지 않는다. 블록 시작·프레임·시행 모두 `on`에 걸려 있으므로 이 한 줄로 막힌다.

원문: `app/js/logger.js` (커밋 247a295, 97–99행)

```js
    frame(tFrame, task, trial, dtMs) {
      // booth mode (js/booth.js) records nothing, even if a block was switched on by mistake
      const P = this.ctx.P, on = !!P.running && !P.booth;
```

**`sticks.js`, `tricatch.js`** — 결과를 부스에 넘기고, 결과판의 지연 표시를 정한다.

원문: `app/js/sticks.js` (커밋 247a295, 437–454행)

```js
        const s = this.seq.summary();
        this.last = s;
        if (root.CatchBooth) CatchBooth.result(ctx, 'A', s, t);     // booth mode (12-03)
        // M4: one record per stick (plan §7.2), with the layout this sequence used
        if (window.CatchLog) {
          const c = this.seq.cfg, P = ctx.P;
          CatchLog.trial('A', this.seq.results().map(r => Object.assign({ seq: this.seqCount }, r, {
            len: c.len, gap: c.gap, radius: c.radius, tolH: c.tolH, tolZ: c.tolZ, gScale: c.gScale, intervalMs: c.intervalMs,
            handY: this.handY, dist: this.dist, ring: c.ring || this.seq.ring, tStart: this.seq.tStart,
            firstStick: this.seq.first, wrongGrabs: this.seq.wrongGrabs.length, lateGrabs: this.seq.lateGrabs,
            frameOrigin: this.frame.position.toArray(), frameYaw: this.frame.rotation.y, hand: P.hand,
          })));
        }
        this.feedbackUntil = t + FEEDBACK_MS;
        const ms = v => (v === null ? '-' : `${Math.round(v)} ms`);
        this.text([`${s.n}개 중 ${s.caught}개 잡음${s.wrong ? ` · 헛잡기 ${s.wrong}` : ''}`,
          `첫 막대 ${ms(s.firstRt)}${s.firstCaught ? '' : '(놓침)'} · 이동 평균 ${ms(s.movingMeanRt)}` +
          (root.CatchBooth ? CatchBooth.delayNote(ctx.P) : '')]);
```

원문: `app/js/tricatch.js` (커밋 247a295, 468–480행)

```js
      if (window.CatchLog) CatchLog.trial('B', [Object.assign({ throw: this.count }, r, { handY: this.handY })]);
      if (root.CatchBooth) CatchBooth.result(this.ctx, 'B', r, t);     // booth mode (12-03)
      this.feedbackUntil = t + FEEDBACK_MS;
      const ko = COLOR_KO[r.color], cm = v => (v === null ? '-' : `${(v * 100).toFixed(0)} cm`);
      const head = { success: `성공 · ${ko}`, color_error: `색 오류 · ${COLOR_KO[r.nearestColor]}을(를) 잡음`,
        near_miss: r.scoring === 1 ? `빗나감 · 물체 중심에서 ${cm(r.dCenterWin)}` : `빗나감 · ${ko} 끝에서 ${cm(r.dCalled)}`,
        no_grab: `놓침 · ${ko}` }[r.outcome];
      const time = (r.grabFromCall === null ? '' : ` · 호출부터 ${Math.round(r.grabFromCall)} ms`) + (r.early ? ' · 먼저 출발' : '');
      const tl = this.tally;
      // the current delay is shown outside blocks, so a delay left over from an earlier test is visible;
      // never during a block: the participant must not know the block's delay (plan §9.2; fixed 12-03)
      const dn = this.ctx.P.running ? '' : `지연 ${this.ctx.P.delayMs} ms · `;
      this.text([head + time, `${dn}성공 ${tl.success} · 색 오류 ${tl.color_error} · 빗나감 ${tl.near_miss} · 놓침 ${tl.no_grab}`]);
```

**`control.html`** — 부스 모드가 켜지면 노란 테두리 칸이 나타난다.
- 지연 버튼 4개(현재 값은 초록)가 있다. 블록 중이 아니므로 잠기지 않는다.
- 최근 결과를 크게 한 줄로 보여 준다. 예: "Task B · 색 오류 · 838 ms · 100 ms".
- 사이클 진행과 이번 사이클 결과, `Next cycle` 버튼, 사이클 기록 표가 있다.
- 실험 순서표의 Start 버튼과 `Block running`은 비활성화된다.
- 단축키 `n`은 부스 모드에서 "다음 사이클"이 된다.

원문: `app/control.html` (커밋 247a295, 186–212행)

```html
  // booth mode (12-03): four big delay buttons, next cycle, the visitor's results (from the headset status)
  const BOOTH_DELAYS = [0, 25, 50, 100], BOOTH_KEYS = ['z', 'x', 'c', 'v'];
  const boothEl = document.getElementById('booth'), bdelay = document.getElementById('bdelay');
  bdelay.innerHTML = BOOTH_DELAYS.map((d, i) => `<button data-d="${d}">${d} ms <kbd>${BOOTH_KEYS[i]}</kbd></button>`).join('');
  const boothDelay = d => { if (lockedNow(P, 'delayMs')) return; P.delayMs = d; refresh(); push(); };
  const boothNext = () => { if (!P.booth) return; P.boothCycle = (P.boothCycle || 0) + 1; refresh(); push(); };
  bdelay.querySelectorAll('button').forEach(b => { b.onclick = () => boothDelay(+b.dataset.d); });
  document.getElementById('bnext').onclick = boothNext;
  let hsBooth = null;
  function drawBooth() {
    boothEl.hidden = !P.booth;
    if (!P.booth) return;
    bdelay.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.d === P.delayMs));
    const b = hsBooth, name = { A: 'Task A', B: 'Task B' };
    const last = document.getElementById('blast'), prog = document.getElementById('bprog');
    if (!b) { last.textContent = '(waiting for the headset)'; prog.textContent = ''; return; }
    last.textContent = b.last ? `${name[b.last.task]} · ${b.last.text} · ${b.last.delayMs} ms` : 'waiting for the first result';
    const stage = b.stage === 'END' ? 'finished: press Next cycle' : `stage ${b.stage}${b.switching ? ` (task ${b.switching} next)` : ''}`;
    prog.textContent = `cycle ${b.cycle} · ${stage} · task A ${b.a[0]}/${b.a[1]} · task B ${b.b[0]}/${b.b[1]}` +
      (b.results.length ? '  |  ' + b.results.map(r => `${r.task} ${r.delayMs}: ${r.text}`).join('  ·  ') : '');
    const ms = v => (v === null || v === undefined ? '-' : `${v} ms`);
    document.getElementById('bhist').innerHTML = b.history.length ? '<tr><th>cycle</th><th>delay</th><th>sticks caught</th>' +
      '<th>first stick</th><th>catches</th><th>call to grab (median)</th></tr>' + b.history.map(h =>
        `<tr><td>${h.cycle}</td><td>${h.delays.join('→')} ms</td><td>${h.a[0]}/${h.a[1]}</td><td>${ms(h.aRt)}</td>` +
        `<td>${h.b[0]}/${h.b[1]}</td><td>${ms(h.bMs)}</td></tr>`).join('') : '';
  }
  const refresh = () => { for (const k in ui) ui[k](P[k]); showTask(); drawPlan(); drawBooth(); };
```

원문: `app/control.html` (커밋 247a295, 228–232행)

```html
    if (P.booth) {                                   // booth: z x c v = 0 / 25 / 50 / 100 ms, n = next cycle
      const i = BOOTH_KEYS.indexOf(e.key);
      if (i >= 0) { boothDelay(BOOTH_DELAYS[i]); e.preventDefault(); }
      if (e.key === 'n') boothNext();
    } else if (!P.running && e.key === 'n' && P.blockNo < 8) startBlock(P.blockNo + 1);   // n: start the next block
```

#### 9.3.3 검사 — `app/tests/sim_booth.js`

실제 과제 코드와 자동 손(`?bot=200&smooth=1`, 두 과제 모두)으로 부스 사이클을 처음부터 끝까지 돌린다. 기록기는 서버 대신 요청 수를 세는 가짜 `fetch`로 보낸다.

원문: `app/tests/sim_booth.js` (커밋 247a295, 67–119행)

```js
  for (let k = 0; k < 2 * HZ; k++) step();                 // 2 s of free play first
  P.booth = 1;
  // 1. task A, one sequence, then task B by itself
  until(() => CatchBooth.count('A') === 1, 60);
  const tA = t, boardA = CatchTasks.sticks.lastText;
  until(() => P.task === 1, 10);
  check('1 cycle 1 starts with task A; after one sequence task B follows by itself, 2.5 s later',
    CatchBooth.cycle === 1 && CatchBooth.count('A') === 1 && P.task === 1 && Math.abs(t - tA - 2500) < 2 * F,
    `A: ${CatchBooth.results[0].text}; switch after ${Math.round(t - tA)} ms`);
  // 3. two throws at 0 ms, then 100 ms
  until(() => CatchBooth.count('B') === 2, 60);
  P.delayMs = 100;
  const tChange = t;
  until(() => CatchBooth.stage === 'END', 90);
  const st = CatchBooth.status(), hist0 = CatchBooth.history[0];
  const lagAfter = lags.filter(x => x.t > tChange);
  check('2 the cycle ends after five throws: the boards show the score',
    CatchBooth.count('B') === 5 && ctx.pause && ctx.pause.booth && /끝!/.test(ctx.pause.lines[0]),
    ctx.pause && ctx.pause.lines.join(' / '));
  const nThrow = CatchTasks.tricatch.count;
  for (let k = 0; k < 15 * HZ; k++) step();
  check('2 nothing more is thrown while the score is shown (15 s)', CatchTasks.tricatch.count === nThrow && ctx.pause && ctx.pause.booth);
  const delays = CatchBooth.results.map(r => r.delayMs);
  check('3 delay changed after two throws: the hand lags 100 ms at once, results keep their delay, score says 0→100',
    lagAfter.length > 0 && lagAfter.every(x => x.lag >= 100 - 1e-6 && x.lag < 100 + F) &&
    JSON.stringify(delays) === JSON.stringify([0, 0, 0, 100, 100, 100]) && hist0.delays.join('→') === '0→100' &&
    /0→100 ms/.test(ctx.pause.lines[1]),
    `results ${delays.join(', ')}; grips after the change ${lagAfter.length}`);
  check('4 nothing recorded: no request to serve.py, no session, no trial',
    requests === 0 && CatchLog.sessions.length === 0 && CatchLog.trialNo === 0, `requests ${requests}`);
  check('7 boards show the delay in booth mode',
    /지연 0 ms/.test(boardA) && st.history.length === 1, `A board: ${boardA.replace('\n', ' / ')}`);
  // 5. next cycle
  P.boothCycle++; CatchBooth.start(ctx, setters);                       // main.js onChange('boothCycle')
  for (let k = 0; k < 1 * HZ; k++) step();
  check('5 next cycle: back to task A, score in the history, board free',
    CatchBooth.cycle === 2 && P.task === 0 && CatchBooth.stage === 'A' && !ctx.pause && CatchBooth.history.length === 1 &&
    CatchBooth.results.length === 0);
  // 6. booth off
  P.booth = 0;
  step();
  check('6 booth off: no booth status, no pause', CatchBooth.status() === null && !ctx.pause);
  // 7. an experiment block (booth off): the task B board must not show the delay
  setters.task(1);
  P.delayMs = 50; setters.running(1);
  const nB = CatchTasks.tricatch.count;
  until(() => CatchTasks.tricatch.count >= nB + 2 && CatchTasks.tricatch.throw.state === 'DONE', 60);
  const boardB = CatchTasks.tricatch.lastText || '';
  check('7 during a block the task B board does not show the delay (plan §9.2)',
    P.running === 1 && boardB.length > 0 && !/지연/.test(boardB) && CatchLog.trialNo >= 1, boardB.replace('\n', ' / '));
  setters.running(0);
  for (let k = 0; k < 1 * HZ; k++) step();
  const boardFree = CatchTasks.tricatch.lastText || '';
```

**결과 (9/9 통과).**

| 검사 | 결과 |
|---|---|
| 1. A 1시퀀스 뒤 2.5초 후 B로 바뀜 | 막대 6/6, 첫 막대 208 ms, 2514 ms 뒤 바뀜 |
| 2. 5번 던진 뒤 점수 화면, 15초 동안 더 던지지 않음 | "끝! 막대 6/6 · 캐치 2/5 / 지연 0→100 ms · 수고했어요" |
| 3. 던지기 2번 뒤 지연 0 → 100 ms | 바꾼 뒤 그립 4번 모두 100 ms(+1프레임 미만) 늦음. 결과의 지연 0, 0, 0, 100, 100, 100 |
| 4. 기록 없음 | 서버 요청 0, 세션 0, 시행 0 |
| 5. 다음 사이클 | 과제 A, 사이클 2, 기록 1개, 정지 화면 없음 |
| 6. 부스 끔 | 부스 상태 없음, 정지 화면 없음 |
| 7. 결과판의 지연 | 부스에서는 "… · 지연 0 ms"가 보이고, 실험 블록 중 과제 B 판에는 "지연"이 없음 |

고친 파일이 많아 기존 검사를 다시 돌렸고, 모두 통과했다.

| 검사 | 결과 |
|---|---|
| `selftest.js` | 41/41 |
| `sim_blocks.js` A·B | 모두 통과 |
| `sim_tricatch.js` | 통과 |
| `sim_sticks.js 200 smooth` | 통과 |

**브라우저에서 확인.** 실행 중인 `serve.py`에 헤드리스 Edge로 헤드셋 페이지(`index.html?bot=200&smooth=1`, 자동 손)를 붙였다. 그다음 부스 모드를 켜고 20초 뒤 지연을 100 ms로 바꿨다.
- 한 사이클이 끝까지 진행됐다. 기록: A 6/6 첫 막대 200 ms → B 0 ms 성공 2번 → B 100 ms 성공 1번, 색 오류 2번 → 점수.
- 기록기 상태는 세션 없음, 보낸 줄 0이었다.
- 제어 페이지 캡처에서 큰 버튼, 결과 줄, 기록 표, 비활성화된 실험 버튼을 확인했다.
- 끝난 뒤 서버 값(부스 0, 지연 0, 과제 A)을 되돌리고 띄운 Edge만 닫았다. `data/`에 새 세션이 없는 것도 확인했다.

#### 9.3.4 직접 확인하는 방법

1. `node app/tests/sim_booth.js`를 실행한다. 마지막 줄이 `ALL OK`이면 정상이다(약 1분).
2. `cd app && python serve.py`를 실행한다.
   - PC 브라우저에서 `http://localhost:8080/index.html?bot=200&smooth=1`(자동 손)과 `http://localhost:8080/control.html`을 연다.
   - 제어 페이지에서 `Booth mode`를 켜면 노란 칸이 나타난다.
   - 헤드셋 페이지에서는 막대 6개가 떨어진 뒤 저절로 과제 B로 넘어가고, 5번 던진 뒤 판에 "끝! 막대 …"가 뜬다.
   - 그사이 `100 ms` 버튼(`v`)을 누르면 결과 줄과 판의 지연이 바뀐다.
   - `Next cycle`(`n`)을 누르면 다시 과제 A부터 시작한다.
   - 확인이 끝나면 `Booth mode`를 끈다. `data/`에 새 세션 폴더가 생기지 않았으면 정상이다.
3. Quest에서는 자동 손 없이 `http://localhost:8080/`(adb reverse 상태)로 같은 순서를 해 본다. 노트북 화면 공유(캐스팅 또는 scrcpy)와 함께 12/8 부스 리허설에서 확인한다.

### 9.4 첫 헤드셋 리허설과 파일럿에서 바꾼 설정 — `js/params.js` (2026-12-03, 커밋 bfe2879, 403cfef, 7ac109d, 2dd27d1)

**무엇을, 왜.** 2026-12-03 저녁에 Quest 3S를 컨트롤러로 처음 써 보고, 실험자 본인이 참가자가 되어 8블록 파일럿을 끝까지 했다. 그 과정에서 판정 범위 둘과 블록 길이를 바꿨다. 모두 `params.js`의 기본값이다. 실험 중에는 제어 페이지에서 서버 값을 먼저 바꾸고, 파일에는 실험이 끝난 뒤 반영했다(아래 "운영 메모").

**헤드셋에서 읽은 값 (§7.4 확인표 중 12-02에 못 본 것).**

| 항목 | 값 | 판단 |
|---|---|---|
| 입력 장치 | `left, right` (12-02의 `hand tracking`이 아님) | 컨트롤러로 잡힘 |
| 시간 원천, 주사율 | `XRFrame.predictedDisplayTime`, 90 Hz, 11.11 ms(최대 11.12) | 12-02와 같음 |
| 추적 끊김 | 컨트롤러를 내려놓거나 시야 밖에 두면 늘어남(예: 블록 7에서 6.6 s 한 번). 잡는 동안에는 거의 0 | 블록 중 끊긴 프레임은 분석에서 표시됨 |
| 그립 | 블록 기록의 그립 지연이 설정 + 1프레임 안(§9.7 표) | 정상. 연속값 여부는 상태 줄 1 s 주기라 직접 보지 못함 |

**바꾼 값.**

| 파라미터 | 전 | 후 | 이유 |
|---|---|---|---|
| `stickTolZ` (과제 A 앞뒤 판정) | 0.07 m | **0.10 m**, 슬라이더 최대 0.12 → 0.20 | 잡았다고 느낀 막대가 앞뒤 거리 때문에 놓침으로 판정됨 |
| `practiceN` | 3 | **2** | 블록이 너무 길었음(과제 A 11시퀀스 = 막대 66개) |
| `trialsA` | 8 | **6** | 같은 이유. 블록 하나가 약 2–3분 |
| `trialsB` | 12 | **8** | 같은 이유 |
| `objTol` (과제 B 물체 판정) | 0.15 m | **0.25 m**, 슬라이더 최대 0.25 → 0.40 | 블록 5(0 ms) 첫 두 번의 빗나감 13번이 모두 물체 중심에서 16–26 cm |

바꾼 행만 싣는다.

원문: `app/js/params.js` (커밋 2dd27d1, 18–20행)

```js
  practiceN: 2,       // practice trials per block. 3 -> 2 (12-03 headset rehearsal: blocks too long)
  trialsA: 6,         // task A sequences per block (6 sticks each). 8 -> 6 (12-03, same reason)
  trialsB: 8,         // task B throws per block. 12 -> 8 (12-03 headset rehearsal: blocks too long)
```

원문: `app/js/params.js` (커밋 2dd27d1, 24행)

```js
  stickTolZ: 0.10,    // m, front-back catch reach from the stick axis (pilot). 0.07 (12-02) -> 0.10 (12-03): grabs judged short in depth; left-right stays radius + 2 cm
```

원문: `app/js/params.js` (커밋 2dd27d1, 32행)

```js
  objTol: 0.25,       // m, scoring 1: the hand within this of the object center counts as caught. 0.15 -> 0.25 (12-03 rehearsal: near misses at 16-26 cm)
```

원문: `app/js/params.js` (커밋 2dd27d1, 49행)

```js
  ['stickTolZ',     'Depth tolerance (m)',   0.04, 0.20, 0.005, null],
```

원문: `app/js/params.js` (커밋 2dd27d1, 57행)

```js
  ['objTol',        'Object radius (m)',     0.08, 0.40, 0.01,  null],
```

| 이름 | 뜻 |
|---|---|
| `practiceN` | 블록마다 앞의 연습 시행 수. 기록에는 `practice: true`로 남고 분석에서 빠짐 |
| `trialsA` | 과제 A 블록의 본 시행 수. 1시행 = 막대 6개 시퀀스 |
| `trialsB` | 과제 B 블록의 본 시행 수. 1시행 = 던지기 1번 |
| `stickTolZ` | m. 막대 축에서 앞뒤로 이만큼 안이면 잡힘(좌우는 반지름 + 2 cm 그대로, §7.9.4) |
| `objTol` | m. 채점 1(물체 + 색)에서 손이 물체 중심에서 이만큼 안이면 "잡음", 그다음 색으로 성공/색 오류를 가름 |
| 슬라이더 행 | `[키, 이름, 최소, 최대, 간격, 단축키]`. 최대만 늘림 |

**운영 메모 (이번에 겪은 것).**
- **기본값은 서버 값이 아니다.** 제어 페이지는 열릴 때 서버에 남은 현재 값을 가져오고, 바뀐 값을 통째로 다시 보낸다. 그래서 파일 기본값을 바꿔도 이미 열린 제어 페이지가 옛 값을 다시 써 넣었다. 새 기본값은 서버를 새로 켜거나 `Reset`을 눌러야 들어가고, 그렇지 않으면 제어 페이지에서 직접 입력해야 한다.
- **실험 중에는 `app/`의 파일을 저장하지 않는다.** 헤드셋 페이지는 소스 시각이 바뀌면 새로고침한다(블록 중이면 블록이 끝나는 순간). 블록 직후에 새로고침되면 평점 대기 화면이 사라지고, 다음 블록은 새 세션 폴더에 기록된다. 이번에 두 번 겪었다. 그래서 블록 2·4·8의 평점이 블록 중에 들어가지 않았다.
- **평점은 세션 뒤에 덧붙였다.** 8블록 모두 블록 중에는 평점이 입력되지 않았다. 실험 뒤 참가자(본인)가 말한 값(A: 0/25/50/100 ms = 1/1/3/5, B: 1/1/4/5)을 `/api/trial`로 해당 세션 `trials.jsonl`에 `{"type": "rating", ...}` 줄로 덧붙였다. 각 줄에 `source`로 "나중에 입력함"을 남겼다. 기존 줄은 고치지 않았다.
- **영상 녹화 중 켜진 블록.** 세션 `20261203_225516`은 영상 촬영 중 순서표의 Start로 블록 1·3·5·7을 연 기록이다. 모두 끝까지 가지 않아 정리(§9.5)에서 빠진다. 블록 7이 열린 채 남아 있었으므로, 다음에 헤드셋을 쓰기 전에 `Block running`을 끈다.

**`data/pilot/`의 세션.**

| 세션 | 내용 | 분석 |
|---|---|---|
| `20261203_214500` | 블록 1 도중 중단, `stickTolZ` 0.07, 블록 3 + 8 | 빠짐(끝나지 않음) |
| `20261203_220747` | 블록 2 시작 직후 중단, 시행 0 | 빠짐 |
| `20261203_221253` | 블록 1(A 0 ms), 2(A 25 ms) | 들어감 |
| `20261203_222040` | 블록 3(A 100), 4(A 50), 5(B 0) 세 번, 6(B 25), 7(B 100), 8(B 50). 블록 5의 앞 두 번은 `objTol` 0.15 | 블록 5는 마지막 것만 |
| `20261203_225516` | 영상 촬영 중 연 블록 4개, 모두 끝나지 않음 | 빠짐 |

### 9.5 파일럿 기록 정리 — `analysis/export.py` (2026-12-03, 커밋 1bef3e1, 484d992, 930f69c)

**무엇을, 왜.** 보고서와 포스터에 옮길 값을 과제별 폴더 하나에 모은다. `metrics.py`는 폴더 아래의 모든 시행을 쓰므로, 중단된 블록이나 설정을 바꾸기 전의 블록이 섞인다. 원본 `data/`는 건드리지 않고, **끝까지 진행된 블록만, 같은 계획 블록을 여러 번 했으면 마지막 것만** 넣는다.

```
export/<참가자>_<첫 세션 날짜>/
  README.md          넣은 블록과 뺀 블록(이유), 블록별 설정
  verdict.txt        metrics.py의 파일럿 판정
  delay_check.csv    넣은 블록의 check_delay 결과
  overview.png       두 과제를 함께 그린 그림 1–4
  A/, B/             summary.md(보고서용 표), trials.csv, conditions.csv, group.csv, exclusions.csv,
                     blocks.csv, trials_raw.jsonl(원본 시행 줄), figures/
```

`export/`는 참가자 기록이므로 `.gitignore`에 넣었다.

#### 9.5.1 함수

**상수, `task_letter(name)`** — 과제 이름 대응, 블록 설정으로 남길 시행 기록 필드, `blocks.csv`의 열. `task_letter`는 기록의 `sticks`/`tricatch`를 `A`/`B`로 바꾼다.

원문: `analysis/export.py` (커밋 930f69c, 28–38행)

```python
TASKS = {"A": "sticks", "B": "tricatch"}
SETTINGS = {                             # trial record fields that describe the task setting
    "A": ["len", "gap", "radius", "tolH", "tolZ", "gScale", "intervalMs"],
    "B": ["throwDist", "flightT", "spinRps", "bScoring", "objTol", "bWindowMs", "callDelay", "tipTol", "gScale"],
}
BLOCK_COLS = ["session", "block", "planBlock", "task", "delayMs", "practiceN", "target", "trials", "complete",
              "rating", "taken", "why", "settings"]


def task_letter(name):
    return "A" if name in ("sticks", "A") else "B"
```

**`blocks_of(path)`** — 한 세션의 `block_start`마다 끝(`block_end`)의 완료 여부와 시행 수, 평점(나중의 `rating` 줄이 이김), 첫 시행 기록에서 뽑은 설정을 모은다. 끝까지 간 블록만 `taken`이다.

원문: `analysis/export.py` (커밋 930f69c, 41–68행)

```python
def blocks_of(path):
    """Every block_start of a session with its end, rating and settings: [dict]."""
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    sid = os.path.basename(os.path.normpath(path))
    out = {}
    for r in lines:
        if r.get("type") == "block_start":
            out[r["block"]] = {"session": sid, "block": r["block"], "planBlock": r.get("planBlock"),
                               "task": task_letter(r.get("task")), "delayMs": r.get("delayMs"),
                               "practiceN": r.get("practiceN"), "target": r.get("target"), "trials": 0,
                               "complete": False, "rating": None, "settings": ""}
    for r in lines:
        b = out.get(r.get("block"))
        if b is None:
            continue
        if r.get("type") == "block_end":
            b["complete"] = bool(r.get("complete"))
            b["trials"] = r.get("trials")
            b["rating"] = r.get("rating") or b["rating"]
        elif r.get("type") == "rating":
            b["rating"] = r.get("rating")
        elif not r.get("type") and not b["settings"]:
            keys = SETTINGS[b["task"]]
            b["settings"] = " ".join(f"{k}={r[k]}" for k in keys if r.get(k) is not None)
    for b in out.values():
        b["taken"] = b["complete"]
        b["why"] = "yes" if b["complete"] else "NO (not finished)"
    return sorted(out.values(), key=lambda b: b["block"])
```

| 이름 | 뜻 |
|---|---|
| `path` | 세션 폴더 |
| 반환 | 블록 dict 목록: `session`, `block`(세션 안 번호), `planBlock`(순서표 번호 1–8), `task`, `delayMs`, `practiceN`, `target`(연습 + 본 시행), `trials`(끝날 때 기록된 시행 수), `complete`, `rating`, `settings`(문자열), `taken`, `why` |

**`collect(path, skip)`** — 모든 세션의 블록을 시간순으로 보고, 같은 `planBlock`이 여러 번 끝까지 갔으면 앞의 것을 `NO (run again later)`로 뺀다. `skip`(`세션:블록`)은 손으로 뺄 블록이다. 그다음 남은 블록의 시행만 `metrics.session_trials`로 읽고, 평점과 원본 시행 줄을 모은다.

원문: `analysis/export.py` (커밋 930f69c, 71–100행)

```python
def collect(path, skip=()):
    """metrics.collect restricted to the completed blocks. A planned block run more than once (a rerun
    after a setting changed) counts only in its last completed run; skip: 'session:block' left out by hand."""
    dirs = session_dirs(path)
    blocks = [b for d in dirs for b in blocks_of(d)]
    last = {}
    for b in blocks:                     # sessions are sorted by time, blocks by number
        if f"{b['session']}:{b['block']}" in skip:
            b["taken"], b["why"] = False, "NO (skipped by hand)"
        elif b["taken"] and b["planBlock"]:
            if b["planBlock"] in last:
                last[b["planBlock"]]["taken"] = False
                last[b["planBlock"]]["why"] = "NO (run again later)"
            last[b["planBlock"]] = b
    trials, ratings, raw = [], {}, {"A": [], "B": []}
    for d in dirs:
        sid = os.path.basename(os.path.normpath(d))
        bs = [b for b in blocks if b["session"] == sid]
        keep = {b["block"] for b in bs if b["taken"]}
        if not keep:
            continue
        trials += [t for t in M.session_trials(d) if t["block"] in keep]
        for b in bs:
            if b["taken"] and b["rating"]:
                p = os.path.basename(os.path.dirname(os.path.normpath(d)))
                ratings.setdefault(p, {}).setdefault((b["task"], b["delayMs"]), []).append(b["rating"])
        for r in read_jsonl(os.path.join(d, "trials.jsonl")):
            if r.get("block") in keep and not r.get("type"):
                raw[task_letter(r.get("task"))].append(dict(r, session=os.path.basename(os.path.normpath(d))))
    return dirs, blocks, trials, ratings, raw
```

| 이름 | 뜻 |
|---|---|
| `skip` | 손으로 뺄 블록 `{"20261203_222040:3", ...}` |
| `last` | `planBlock` → 지금까지 마지막으로 끝까지 간 블록 |
| `keep` | 한 세션에서 넣을 블록 번호 집합 |
| 반환 | `(dirs, blocks, trials, ratings, raw)`. `trials`는 `metrics.session_trials`의 행(§9.1), `ratings`는 `{참가자: {(과제, 지연): [평점]}}`, `raw`는 과제별 원본 시행 줄 |

**`result(trials, ratings, blocks, dirs)`** — 고른 시행으로 `metrics.py`와 같은 모양의 결과 dict를 만든다. `metrics.verdict`, `metrics.write_tables`, `figures.draw_all`을 그대로 쓰기 위해서다.

원문: `analysis/export.py` (커밋 930f69c, 103–109행)

```python
def result(trials, ratings, blocks, dirs):
    """metrics.py's result dict for these trials; blocks: the completed planned blocks (one participant)."""
    conds = M.conditions(trials, ratings)
    blocks_by_p = {p: sorted({(b["planBlock"], b["task"], b["delayMs"], True) for b in blocks
                              if b["taken"] and b["planBlock"]}) for p in {t["participant"] for t in trials}}
    return {"dirs": dirs, "trials": trials, "conditions": conds, "group": M.group(conds),
            "exclusions": M.exclusions(trials), "blocks": blocks_by_p}
```

**`summary_md(task, res)`** — 보고서에 옮길 표. 조건 × 지연마다 시행 수, 제외 뒤 수, 성공률 두 가지, 잡기·RT·MT 중앙값, 지연 손해, 평점, 그리고 지연에 대한 RT·MT 기울기.

원문: `analysis/export.py` (커밋 930f69c, 112–138행)

```python
def summary_md(task, res):
    """The table to copy into the report: one row per condition and delay."""
    rows = [g for g in res["group"] if g["cond"].startswith(task)]
    excl = {(e["cond"], e["delayMs"]): e for e in res["exclusions"]}
    L = [f"# Task {task}: summary (medians per condition; times in ms)", "",
         "| condition | delay | trials | used | used RT/MT | success (all) | success (used) | grab | RT | MT | delay cost | rating |",
         "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    def all_success(c, d):               # every non-practice trial, before the exclusions of plan 8.1
        xs = [t["success"] for t in res["trials"] if t["cond"] == c and t["delayMs"] == d and not t["practice"]]
        return f"{100 * sum(xs) / len(xs):.0f}% ({sum(xs)}/{len(xs)})" if xs else "-"
    for g in sorted(rows, key=lambda g: (g["cond"], g["delayMs"])):
        e = excl.get((g["cond"], g["delayMs"]), {})
        L.append(f"| {M.COND_NAMES[g['cond']]} | {g['delayMs']} | {e.get('trials', '-')} | {e.get('kept', '-')} | "
                 f"{e.get('kept_rtmt', '-')} | {all_success(g['cond'], g['delayMs'])} | {M.pct(g['success'])} | {M.ms(g['grab_ms'])} | {M.ms(g['rt_ms'])} | "
                 f"{M.ms(g['mt_ms'])} | {M.ms(g['cost_ms'])} | {M.num(g['rating'], 1)} |")
    L += ["", "- success (all): every trial after practice; success (used): only the trials left after the exclusions.",
          "- delay cost = median raw grab time at the delay - at 0 ms (metrics.py cost_ms). "
          "0 means the grab is late by the delay only.",
          "- used: trials left after practice, tracking loss, anticipation (RT < 100 ms) and early starts; "
          "used RT/MT also drops unclear onsets (plan 8.1).", ""]
    L += ["## Slopes over the delay (ms per ms)", "", "| condition | RT | MT |", "|---|---|---|"]
    for c in sorted({g["cond"] for g in rows}):
        gs = sorted((g for g in rows if g["cond"] == c), key=lambda g: g["delayMs"])
        xs = [g["delayMs"] for g in gs]
        L.append(f"| {M.COND_NAMES[c]} | {M.num(M.slope(xs, [g['rt_ms'] for g in gs]), 2, True)} | "
                 f"{M.num(M.slope(xs, [g['mt_ms'] for g in gs]), 2, True)} |")
    return "\n".join(L) + "\n"
```

| 이름 | 뜻 |
|---|---|
| `success (all)` | 연습을 뺀 **모든** 시행의 성공률. 930f69c에서 추가 |
| `success (used)` | 계획서 §8.1 제외(추적 손실, 예측 출발, 이른 출발) 뒤 남은 시행의 성공률 |
| `excl` | `metrics.exclusions` 행: 조건·지연별 `trials`, `kept`, `kept_rtmt` |
| 기울기 | `metrics.slope`: 지연(ms)에 대한 RT, MT의 1차 기울기(ms/ms) |

**왜 성공률을 두 가지로 내나.** 파일럿 과제 B는 던지기 32번 중 23번이 예측 출발로 빠져, 지연마다 남은 시행이 1–3개였다. 그래서 "used" 성공률은 100 ms에서 100%(1/1)처럼 보였지만, 모든 시행으로는 75% → 25%로 떨어졌다. 제외 규칙은 RT·MT를 재기 위한 것이므로, 성공률은 모든 시행 기준을 함께 보고한다.

**`main(argv)`** (일부) — 넣은 블록의 지연 검증과 판정을 쓰고, 과제별 폴더를 만든다. 과제 A에서는 과제 B 전용인 그림 4를 지운다.

원문: `analysis/export.py` (커밋 930f69c, 161–197행)

```python
    import check_delay
    delay_rows = []
    taken = {(b["session"], b["block"]) for b in blocks if b["taken"]}
    for d in dirs:
        rows, _ = check_delay.session_checks(d)
        delay_rows += [r for r in rows if (str(r["session"]), r["block"]) in taken]
    M.write_csv(delay_rows, check_delay.COLUMNS, os.path.join(out, "delay_check.csv"))
    lines, _ = M.verdict(res, delay_rows)
    with open(os.path.join(out, "verdict.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    for task in ("A", "B"):
        tt = [t for t in trials if t["task"] == task]
        if not tt:
            continue
        sub = result(tt, ratings, [b for b in blocks if b["task"] == task], dirs)
        td = os.path.join(out, task)
        M.write_tables(sub, td)
        M.write_csv([b for b in blocks if b["task"] == task], BLOCK_COLS, os.path.join(td, "blocks.csv"))
        with open(os.path.join(td, "trials_raw.jsonl"), "w", encoding="utf-8") as f:
            for r in raw[task]:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")
        with open(os.path.join(td, "summary.md"), "w", encoding="utf-8") as f:
            f.write(summary_md(task, sub))
        if not a.no_figures:
            import figures
            figures.draw_all(sub, os.path.join(td, "figures"), pdf=True)
            if task == "A":                  # figure 4 (called tip vs miss) is task B only
                for ext in ("png", "pdf"):
                    os.remove(os.path.join(td, "figures", f"fig4_tip.{ext}"))
    if not a.no_figures:
        import figures
        p = figures.draw_all(res, os.path.join(out, "_all"), pdf=False)[-1]
        os.replace(p, os.path.join(out, "overview.png"))
        for f in os.listdir(os.path.join(out, "_all")):
            os.remove(os.path.join(out, "_all", f))
        os.rmdir(os.path.join(out, "_all"))
```

#### 9.5.2 첫 파일럿 결과 (참가자 1명 = 본인, 8블록)

| 조건 | 0 ms | 25 ms | 50 ms | 100 ms |
|---|---|---|---|---|
| A 첫 막대 성공 | 5/6 | 6/6 | 6/6 | 6/6 |
| A 이동 막대 성공(모든 시행) | 50% (15/30) | 50% | 53% | 27% (8/30) |
| A 이동 막대 RT / MT 중앙값(ms) | 211 / 226 | 213 / 250 | 193 / 237 | 184 / 277 |
| B 성공(모든 시행) | 75% (6/8) | 88% (7/8) | 75% (6/8) | 25% (2/8, 색 오류 6) |
| 평점 A / B (1–5) | 1 / 1 | 1 / 1 | 3 / 4 | 5 / 5 |

- 지연 검증: 8/8 블록 통과(§9.7 수정 뒤). 끊긴 프레임은 최대 0.7%이다.
- 판정에서 걸린 것:
  - A 이동 막대의 0 ms 성공률이 50%로, 너무 어렵다.
  - 움직임 시작이 불명확한 비율이 41%, 예측 출발이 24%다.
  - B는 예측 출발이 72%다. 공을 놓는 순간 손이 이미 움직여, 그보다 150 ms 늦은 색 호출 기준으로는 RT를 잴 수 없다.

### 9.6 1분 영상의 한국어판과 결과 그림 — `video/video_figs.py`, `video/storyboard.json` (2026-12-03, 커밋 8c6b47e)

**무엇을, 왜.** 영상 4개를 Quest에서 녹화했다(A 0 ms, A 100 ms, B 0 ms, B 100 ms, 각 26–40 s). `adb pull /sdcard/Oculus/VideoShots/`로 받아 `video/raw/`에 넣었다. 녹화 앞뒤 몇 초에는 Quest 메뉴가 찍혀서, 시작 초를 2–6 s로 잡았다. 포스터에 맞춰 자막을 한국어로 바꾸고, 결과 그림은 `figures.py`의 영어 그림 대신 정리 폴더(§9.5)에서 새로 그린다. 성공률은 모든 시행 기준이다.

**`korean_font`, `rows`, `num`, `style`** — 맑은 고딕을 matplotlib에 등록, CSV 읽기, 빈 칸은 `None`, 축 꾸밈(위·오른쪽 축 없음, 가로 격자만).

원문: `video/video_figs.py` (커밋 8c6b47e, 29–53행)

```python
def korean_font():
    for p in ("C:/Windows/Fonts/malgun.ttf", "/mnt/c/Windows/Fonts/malgun.ttf"):
        if os.path.exists(p):
            font_manager.fontManager.addfont(p)
            return font_manager.FontProperties(fname=p).get_name()
    return None


def rows(path):
    with open(path, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def num(v):
    return float(v) if v not in ("", None) else None


def style(ax):
    for k in ("top", "right"):
        ax.spines[k].set_visible(False)
    for k in ("left", "bottom"):
        ax.spines[k].set_color(INK2)
    ax.tick_params(colors=INK2, labelsize=20)
    ax.grid(axis="y", color=GRID, linewidth=1)
    ax.set_axisbelow(True)
```

**`main()`** — 세 그림을 16:9로 그린다.

1. 성공률: 연습을 뺀 모든 시행. 오른쪽 끝에 100 ms 값을 적고, 가까운 두 끝(A 이동, B)은 위아래로 14 pt 떼어 겹치지 않게 했다.

원문: `video/video_figs.py` (커밋 8c6b47e, 70–91행)

```python
    # 1. success over every trial after practice
    fig, ax = plt.subplots(figsize=(16, 9), dpi=120)
    style(ax)
    for c in ("A_first", "A_moving", "B"):
        ys = []
        for d in DELAYS:
            xs = [t["success"] == "True" for t in trials
                  if t["cond"] == c and int(float(t["delayMs"])) == d and t["practice"] != "True"]
            ys.append(100 * sum(xs) / len(xs) if xs else None)
        ax.plot(DELAYS, ys, color=COLORS[c], linewidth=5, marker="o", markersize=14, label=NAMES[c])
        dy = {"A_first": 0, "A_moving": 14, "B": -14}[c]       # the 100 ms ends of A moving and B are close
        ax.annotate(f"{ys[-1]:.0f}%", (DELAYS[-1], ys[-1]), xytext=(14, dy), textcoords="offset points",
                    fontsize=22, color=INK, va="center")
    ax.set_xticks(DELAYS)
    ax.set_ylim(0, 105)
    ax.set_xlabel("손에 더한 지연 (ms)", fontsize=24, color=INK2)
    ax.set_ylabel("성공률 (%)", fontsize=24, color=INK2)
    ax.set_title("지연에 따른 성공률 (연습 제외 모든 시행)", fontsize=30, color=INK, loc="left", pad=20)
    ax.legend(frameon=False, fontsize=22, loc="lower left")
    fig.tight_layout()
    fig.savefig(os.path.join(a.out, "success.png"), facecolor="white")
    plt.close(fig)
```

2. 과제 A 이동 막대의 RT + MT + Δ 누적 막대(중앙값, `group.csv`).

원문: `video/video_figs.py` (커밋 8c6b47e, 93–113행)

```python
    # 2. task A moving sticks: RT + MT + delay
    fig, ax = plt.subplots(figsize=(16, 9), dpi=120)
    style(ax)
    rt = [num(group[("A_moving", d)]["rt_ms"]) for d in DELAYS]
    mt = [num(group[("A_moving", d)]["mt_ms"]) for d in DELAYS]
    x = range(len(DELAYS))
    ax.bar(x, rt, width=0.6, color="#1b64be", label="반응 시간 RT", edgecolor="white", linewidth=2)
    ax.bar(x, mt, width=0.6, bottom=rt, color="#84b9f3", label="이동 시간 MT", edgecolor="white", linewidth=2)
    ax.bar(x, DELAYS, width=0.6, bottom=[r + m for r, m in zip(rt, mt)], color="#c9ced6", label="더한 지연 Δ",
           edgecolor="white", linewidth=2, hatch="//")
    for i, (r, m) in enumerate(zip(rt, mt)):
        ax.text(i, r / 2, f"{r:.0f}", ha="center", va="center", fontsize=22, color="white")
        ax.text(i, r + m / 2, f"{m:.0f}", ha="center", va="center", fontsize=22, color=INK)
    ax.set_xticks(list(x), [f"{d} ms" for d in DELAYS])
    ax.set_ylabel("자극부터 걸린 시간 (ms, 중앙값)", fontsize=24, color=INK2)
    ax.set_title("과제 A 이동 막대: 잡기 시간 = RT + MT + Δ", fontsize=30, color=INK, loc="left", pad=20)
    ax.legend(frameon=False, fontsize=22, loc="upper left", ncol=3)
    ax.set_ylim(0, 700)
    fig.tight_layout()
    fig.savefig(os.path.join(a.out, "rtmt.png"), facecolor="white")
    plt.close(fig)
```

3. 평점(과제 A는 `A_moving` 행의 평점 = 과제 A 블록 평점).

원문: `video/video_figs.py` (커밋 8c6b47e, 115–131행)

```python
    # 3. rating
    fig, ax = plt.subplots(figsize=(16, 9), dpi=120)
    style(ax)
    for c, name, col in (("A_moving", "과제 A", COLORS["A_moving"]), ("B", "과제 B", COLORS["B"])):
        ys = [num(group[(c, d)]["rating"]) for d in DELAYS]
        ax.plot(DELAYS, ys, color=col, linewidth=5, marker="o", markersize=14, label=name)
    ax.set_xticks(DELAYS)
    ax.set_yticks([1, 2, 3, 4, 5])
    ax.set_ylim(0.5, 5.5)
    ax.set_xlabel("손에 더한 지연 (ms)", fontsize=24, color=INK2)
    ax.set_ylabel("1 = 전혀 아님 · 5 = 매우", fontsize=24, color=INK2)
    ax.set_title("“손이 늦게 느껴졌나요?” (블록마다 1–5점)", fontsize=30, color=INK, loc="left", pad=20)
    ax.legend(frameon=False, fontsize=22, loc="upper left")
    fig.tight_layout()
    fig.savefig(os.path.join(a.out, "rating.png"), facecolor="white")
    plt.close(fig)
    print("wrote", a.out)
```

| 이름 | 뜻 |
|---|---|
| `export` | `analysis/export.py`의 출력 폴더(기본 `export/pilot_20261203`) |
| `trials` | A·B `trials.csv` 행. `success`, `practice`는 문자열 `"True"`/`"False"` |
| `group` | `(cond, delayMs)` → `group.csv` 행(`rt_ms`, `mt_ms`, `rating`) |
| `dy` | pt. 100 ms 끝 값 글자의 세로 어긋남 |

**`storyboard.json`** — 56 s. 제목 4 s → A 0/100 ms 나란히 12 s → B 0/100 ms 나란히 12 s(0 ms 쪽 소리) → 그림 3장(8, 8, 6 s) → 결과 요약 6 s. 결과 문장은 "RT는 늘지 않고 MT가 늘어남"이다. RT는 211 → 184 ms로 오히려 줄었으므로 "그대로"라고 쓰지 않았다.

원문: `video/storyboard.json` (커밋 8c6b47e, 1–33행)

```json
{
  "about": "WA5 one-minute backup video (plan §11), Korean captions. Recordings go in video/raw/ (adb pull /sdcard/Oculus/VideoShots/). Set start (s into the recording) and dur of each shot; the total must stay within max_seconds. Result pictures: python video/video_figs.py (from export/). Captions must make sense without sound.",
  "max_seconds": 60,
  "segments": [
    {"type": "title", "dur": 4,
     "title": "VR 손 지연: 반응이 늦어질까, 손 뻗기가 늦어질까?",
     "subtitle": "Quest 3S · 손에만 0 / 25 / 50 / 100 ms의 지연을 더한 두 가지 잡기 과제",
     "footer": "CSE4330 가상현실 · 2026 가을 · 기말 프로젝트 (트랙 B 지각 실험) · 배재영"},

    {"type": "pair", "dur": 12, "audio": "none",
     "left":  {"src": "raw/A_0ms.mp4",   "start": 6, "tag": "과제 A · 지연 0 ms"},
     "right": {"src": "raw/A_100ms.mp4", "start": 2, "tag": "과제 A · 지연 100 ms"},
     "caption": "과제 A: 막대 6개가 차례로 떨어지면 순서대로 잡는다. 늦추는 것은 보이는 손뿐이고, 머리는 늦추지 않는다."},

    {"type": "pair", "dur": 12, "audio": "left",
     "left":  {"src": "raw/B_0ms.mp4",   "start": 6, "tag": "과제 B · 지연 0 ms"},
     "right": {"src": "raw/B_100ms.mp4", "start": 6, "tag": "과제 B · 지연 100 ms"},
     "caption": "과제 B: 날아오는 동안 음성이 색을 부르면, 회전하는 물체에서 그 색의 끝을 잡는다."},

    {"type": "image", "dur": 8, "src": "out/figs/success.png",
     "caption": "두 과제 모두 50 ms까지는 버티고, 100 ms에서 성공률이 크게 떨어졌다 (파일럿, 참가자 1명)."},

    {"type": "image", "dur": 8, "src": "out/figs/rtmt.png",
     "caption": "실제 손의 움직임으로 잡기 시간을 나누면, 지연과 함께 늘어난 것은 반응 시간(RT)이 아니라 이동 시간(MT)이었다. 시행이 적어 경향으로만 본다."},

    {"type": "image", "dur": 6, "src": "out/figs/rating.png",
     "caption": "지연은 50 ms부터 느껴지기 시작했다."},

    {"type": "title", "dur": 6,
     "title": "결과 (파일럿, 참가자 1명)",
     "subtitle": "100 ms에서 성공률 과제 A 50% → 27%, 과제 B 75% → 25% · RT는 늘지 않고 MT가 늘어남",
     "footer": "넣은 지연은 기록으로 확인: 모든 블록에서 설정 ± 2 ms · 참가자 5명 본 실험 예정"}
  ]
```

**포스터 (git 밖).** WA5 A1 포스터는 `poster/make_poster.js`(pptxgenjs, 한 장짜리 A1 세로 슬라이드)로 만들고, PowerPoint로 PDF를 뽑는다. 사용자 요청으로 `poster/` 전체를 `.gitignore`에 넣었으므로(커밋 7cb9399) 여기에는 원문을 싣지 않는다. 구성은 다섯 구역이다: 연구 질문, 방법(지연 주입 흐름도), 강의 개념(W1, W11–12, W13, W5–6), 파일럿 결과(PowerPoint 차트), 배운 것. 수치는 스크립트 맨 위 `DATA` 한 곳에 있다.

### 9.7 다시 보기 검사의 오판 고침 — `analysis/check_delay.py` (2026-12-03, 커밋 852c310)

**무엇이 문제였나.** 파일럿의 과제 B 블록 5(0 ms)와 7(100 ms)이 지연 검증에서 "실패"로 나왔다. 실패한 항목은 다섯 검사(§8.10) 중 3번 "다시 보기"(replay) 하나였다. 이 검사는 보이는 손이 "실제 손을 Δ ms 전 시각(`tq`)에서 본 위치"와 같은지 본다. 실측 지연과 그립 지연은 두 블록 모두 정확했다.

| 블록 | 지연 | 추적이 끊긴 프레임 | 다시 보기 오차 > 1 mm인 프레임 | 그중 `tq`가 끊긴 구간 안 | 최대 오차 |
|---|---|---|---|---|---|
| 5 | 0 ms | 40 (구간 2개: 블록 시작 0.8 s, 2.5 s 지점 0.12 s) | 12 | 12 | 71.6 mm |
| 6 | 25 ms | 0 | 0 | — | 0.1 mm |
| 7 | 100 ms | 590 (3.5–10.1 s, 한 구간 6.6 s) | 580 | 580 | 428.4 mm |
| 8 | 50 ms | 0 | 0 | — | 0.1 mm |

**원인.** 틀린 쪽은 지연 장치가 아니라 검사였다.
- `js/delay.js`는 추적이 끊긴 프레임의 표본을 버퍼에 넣지 않는다. 그래서 `tq`가 가장 최근 표본보다 뒤이면 그 표본에 멈춰 있다(`sample()`의 `tq >= newest.t`). 앞으로 올 위치는 아직 모르니 이것이 맞는 동작이다.
- 그런데 검사의 `interp3`는 기록 전체를 놓고, 끊긴 구간을 앞뒤 표본으로 이어 붙여(보간) 비교했다. 헤드셋이 그 프레임에는 아직 받지 못한 "나중 표본"을 쓴 셈이다.
- 그 결과 끊긴 동안 손이 움직인 거리만큼 오차가 났다.
- 두 끊김 모두 던지기 앞뒤 2 s 안에는 없었다(홈 링에서 기다리는 중). 그래서 시행의 판정에는 영향이 없다.

**고친 것.** `replay_expected(t, raw, tq)`를 새로 만들었다. 각 프레임에서 **그 프레임까지 기록된 유효 표본만으로** 지연 버퍼가 보여 줄 수 있는 위치를 계산한다. 끊긴 동안 멈춘 프레임 수는 `held_frames`로 남긴다. 이렇게 해도 버퍼가 다른 시각을 읽거나 엉뚱한 곳을 그리면 여전히 잡힌다(검사 2e).

원문: `analysis/check_delay.py` (커밋 852c310, 56–78행)

```python
def replay_expected(t, raw, tq):
    """What the delay line can show at each frame (js/delay.js sample()): the real hand at tq, from the
    valid samples recorded up to that frame only. Past the newest such sample (tracking lost, or Δ = 0)
    it holds the newest; before the oldest it shows the oldest; NaN before any valid sample.
    Returns (positions (n, 3), held (n,) bool: frames that showed a held sample while tracking was lost)."""
    n = len(t)
    out, held = np.full((n, 3), np.nan), np.zeros(n, bool)
    ok = ~np.isnan(raw).any(axis=1)
    if not ok.any():
        return out, held
    vt, vp = t[ok], raw[ok]
    newest = np.searchsorted(vt, t, side="right") - 1      # newest valid sample at or before each frame
    has = newest >= 0
    nt = vt[np.clip(newest, 0, None)]
    hold = has & (tq >= nt)
    out[hold] = vp[newest[hold]]
    held = hold & (tq > nt) & ~ok                           # the frame itself untracked: a real hold
    early = has & ~hold & (tq < vt[0])
    out[early] = vp[0]
    inner = has & ~hold & ~early
    for k in range(3):
        out[inner, k] = np.interp(tq[inner], vt, vp[:, k])   # both neighbours are at or before newest
    return out, held
```

| 이름 | 뜻 |
|---|---|
| `t`, `raw`, `tq` | 블록의 프레임 시각(ms), 실제 손(m, 끊긴 프레임은 NaN), 버퍼를 읽은 시각(ms) |
| `vt`, `vp` | 유효 표본의 시각과 위치 |
| `newest` | 각 프레임에서 그 프레임 이전(포함)의 가장 최근 유효 표본 번호 |
| `hold` | `tq`가 그 표본 이후: 가장 최근 표본을 그대로 보여 줌(Δ = 0이면 늘 이 경우) |
| `held` | `hold` 중 그 프레임 자체가 추적 끊김인 것 = 실제로 "멈춘 손" |
| `early` | `tq`가 첫 표본보다 앞: 첫 표본(버퍼가 차는 중) |
| `inner` | 나머지: 앞뒤 유효 표본 사이 보간. 두 표본 모두 그 프레임 이전 것 |
| 반환 | `(위치 (n, 3), held (n,))` |

`check_block`에서 바뀐 부분.

원문: `analysis/check_delay.py` (커밋 852c310, 111–117행)

```python
    settled = t >= t[0] + delay + 1e-6 if len(t) else np.zeros(0, bool)
    expect, held = replay_expected(t, raw, tq)
    r["held_frames"] = int(held.sum())
    rep = np.linalg.norm(shown - expect, axis=1) * 1000
    rep = rep[settled & ~np.isnan(rep)]
    r["replay_max_mm"] = float(rep.max()) if len(rep) else None
    r["replay_ok"] = None if not len(rep) else bool(rep.max() <= REPLAY_MM)
```

**검사 추가 — `analysis/tests/test_check_delay.py` 2d, 2e.**
- 자동 손 기록(과제 A, 72 Hz, 50 ms)의 가운데 40프레임을 추적 끊김으로 바꾼다.
- 보이는 손은 `delay.js`처럼 다시 만든다. 검사와 따로 쓴 프레임별 반복문이다.
- 2d: 그대로면 블록이 통과해야 한다.
- 2e: 멈춘 손을 20 mm 옆에 그리면 다시 보기 검사가 실패해야 한다.

원문: `analysis/tests/test_check_delay.py` (커밋 852c310, 103–135행)

```python
        # 2d/2e (2026-12-03, pilot blocks 5 and 7): tracking lost for 40 frames. js/delay.js skips the lost
        # samples, so while tq is past the newest sample it shows that sample (held); written here as its
        # own loop over the frames, separate from check_delay.replay_expected
        def lose_tracking(fr, wrong_mm=0.0):
            a = len(fr) // 2
            for f in fr[a:a + 40]:
                f["raw"]["v"], f["raw"]["p"] = False, None
            samples = []                                   # (t, p) of the valid samples so far
            for f in fr:
                if f["raw"].get("v") and f["raw"].get("p") is not None:
                    samples.append((f["t"], f["raw"]["p"]))
                tq = f["shown"].get("tq")
                if tq is None or not samples or not f["shown"].get("v"):
                    continue
                if tq >= samples[-1][0]:
                    p = list(samples[-1][1])
                    if not (f["raw"].get("v")) and tq > samples[-1][0]:
                        p[0] += wrong_mm / 1000
                elif tq < samples[0][0]:
                    p = list(samples[0][1])
                else:
                    j = next(i for i in range(len(samples) - 1, -1, -1) if samples[i][0] <= tq)
                    (ta, pa), (tb, pb) = samples[j], samples[j + 1]
                    u = (tq - ta) / (tb - ta)
                    p = [pa[k] + u * (pb[k] - pa[k]) for k in range(3)]
                f["shown"]["p"] = p
        r = broken("gap", lose_tracking)
        check("2d tracking lost for 40 frames, the shown hand held at the newest sample -> block OK",
              r["ok"] and r["replay_ok"] and r["held_frames"] > 0,
              f"held {r['held_frames']} frames, replay max {C.fmt(r['replay_max_mm'])} mm")
        r = broken("gap_wrong", lambda fr: lose_tracking(fr, 20.0))
        check("2e the same gap, but the held hand drawn 20 mm off -> replay check fails",
              r["replay_ok"] is False and not r["ok"], f"replay max {C.fmt(r['replay_max_mm'])} mm")
```

**결과.** `test_check_delay.py` 21/21(전 19 + 2d, 2e), `test_metrics.py` 19/19. 파일럿 세션 `20261203_222040`을 다시 보면 8블록 모두 통과했다. 블록 5는 `held_frames` 12, 블록 7은 581, 다시 보기 최대 오차는 0.0–0.13 mm다.

#### 9.4–9.7 직접 확인하는 방법

1. `python analysis/tests/test_check_delay.py` → 마지막 줄 `21 / 21`, `ALL OK`.
2. `python analysis/export.py data/pilot` → 판정에 `[OK ] 지연 검증: 8/8 블록 통과`.
   - `export/pilot_20261203/README.md`에서 블록 5가 세 줄이고 마지막만 `yes`인지 본다.
   - `B/summary.md`의 `success (all)`이 75%, 88%, 75%, 25%인지 본다.
3. `python video/video_figs.py` → `video/out/figs/`에 그림 3장. 영상은 WSL에서 `~/miniconda3/bin/python video/make_video.py` → `video/out/backup_1min.mp4`(56 s).
4. 제어 페이지에서 `Reset`을 누르면 `Depth tolerance` 0.10, `Object radius` 0.25, `Practice / block` 2, `A sequences / block` 6, `B throws / block` 8이 된다. 실험 중에는 누르지 않는다.

### 9.8 파일럿에서 걸린 두 가지 손보기 — 과제 B 호출 시각 무작위화, 과제 A 낙하 간격 (2026-12-06, 커밋 76e8185)

**무엇이 문제였나.** 1차 파일럿 판정에서 두 가지가 걸렸다(§9.5).

1. **과제 B:** 던지기의 72%가 "예측 출발"로 빠졌다.
2. **과제 A:** 이동 막대가 너무 어려워 0 ms에서도 성공률이 50%였다.

**과제 B 원인 확인.** 바꾸기 전에 세션 `20261203_222040` 블록 5–8(40회)의 움직임 시작 시각을 두 기준으로 다시 쟀다. `export/pilot_20261203/B/trials.csv`의 `rt_ms`는 색 호출 기준이다. 호출은 공을 놓은 뒤 150 ms이므로, 공을 놓은 기준 시각은 `rt_ms + 150`이다.

| 기준 | 중앙값 | 0 미만 | 0–100 ms | 100–200 ms | 200 ms 이상 |
|---|---|---|---|---|---|
| 색 호출 | −43 ms | 23 | 7 | 5 | 5 |
| 공을 놓은 순간 | 107 ms | 6 | 13 | 7 | 14 |

- 손은 대개 공을 놓는 순간을 전후해 움직이기 시작했다. 공을 놓기 전 대기 시간은 이미 0.8–2.0 s 무작위다(`RULES.holdMs`). 하지만 그 뒤의 팔 와인드업(350 ms)과 스윙이 눈에 보이고 길이가 고정이다. 그래서 공을 놓는 순간을 미리 알 수 있고, 호출도 그보다 늘 150 ms 뒤였다.
- 기준을 공을 놓은 순간으로 바꾸면 100 ms 미만이 19/40(48%)이다. 여전히 예측 출발로 빠지므로 분석 기준만 바꿔서는 해결되지 않는다.
- 출발 고리(반지름 5 cm)를 호출 전에 벗어난 던지기(`tLeave`)는 1번뿐이었다. 손이 움직이기 시작해도 150 ms 안에 5 cm를 벗어나지는 않았다.

**고친 것 (사용자 결정, 12-06).**

| 무엇 | 전 | 후 | 이유 |
|---|---|---|---|
| 과제 B 색 호출 | 공을 놓고 0.15 s 뒤 (고정) | 0.15 s + U(0, 0.25) s 뒤, 곧 0.15–0.40 s | 호출 시각을 와인드업에서 읽을 수 없게 한다. RT는 계속 "색에 대한 반응"이다(계획 §6의 RT/MT 분리) |
| 과제 B 비행시간 `flightT` | 0.9 s | 1.1 s | 호출이 늦어도 잡을 시간을 남긴다 |
| 과제 A 낙하 간격 하한 `stickInterval` | 0.8 s | 1.2 s | 0 ms 성공률 50%: 지연 효과가 바닥 효과에 묻히지 않게 한다. 너무 쉬우면 재파일럿에서 1.0 s로 줄인다 |

다른 안도 검토했지만 고르지 않았다.
- 분석 기준만 공을 놓은 순간으로 옮기는 안: 위 표대로 48%가 그대로 빠지고, RT가 색이 아니라 던지는 동작에 대한 반응이 된다.
- 와인드업을 시작할 때 색을 부르는 안: 공을 놓는 시각을 여전히 예측할 수 있다.

#### 9.8.1 `params.js` — 기본값과 슬라이더

원문: `app/js/params.js` (커밋 76e8185, 26·29·34–35·56–57·67행)

```js
  stickInterval: 1.2, // s, lower bound of the gap between drops. 0.8 (pilot) -> 1.2 (12-06): 0 ms success was 50%
  flightT: 1.1,       // s, flight time of a throw. 0.9 (pilot) -> 1.1 (12-06): time to catch after a late call
  callDelay: 0.15,    // s from release to the color call (pilot); the shortest call delay since 12-06
  callJitter: 0.25,   // s, call = release + callDelay + U(0, callJitter) (12-06): the pilot started with the release
  ['callDelay',     'Call delay (s)',        0,    0.5,  0.05,  null],
  ['callJitter',    'Call jitter (s)',       0,    0.5,  0.05,  null],
  trialsB: 1, throwDist: 1, flightT: 1, spinRps: 1, callDelay: 1, callJitter: 1, tipTol: 1, objTol: 1, bWindowMs: 1, bScoring: 1,
```

| 이름 | 값 | 단위 | 뜻 |
|---|---|---|---|
| `stickInterval` | 1.2 | s | 과제 A 낙하 간격의 하한. 실제 간격은 U(하한, 하한 + 0.4 s)이다(`sticks.js`의 `intervalExtraMs`) |
| `flightT` | 1.1 | s | 과제 B 공의 비행시간(놓는 순간부터 착지점까지) |
| `callDelay` | 0.15 | s | 공을 놓은 뒤 호출까지의 최소 시간 |
| `callJitter` | 0.25 | s | 호출에 더하는 무작위 시간의 폭. 0이면 예전처럼 고정이다 |
| 슬라이더 `Call jitter (s)` | 0–0.5, 0.05 단위 | s | 제어 페이지에서 과제 B를 골랐을 때만 보인다(`TASK_OF`의 `callJitter: 1`) |

#### 9.8.2 `TriThrow` 생성자 — 호출 시각에 무작위 시간 더하기

역할: 던지기 하나의 일정(대기, 와인드업, 놓기, 호출), 착지점, 회전을 정한다. 과제가 새 던지기를 시작할 때(`newThrow`) 불린다. 이번에 바뀐 것은 마지막 무작위 뽑기 한 줄이다(`RULES`에 기본값 `callJitter: 0` 추가, 72–74행).

원문: `app/js/tricatch.js` (커밋 76e8185, 80–114행)

```js
    // cfg: { t0, handY, throwDist, flightT (s), spinRps, callDelay (s), tipTol (m), gScale, rng, color (0..2) }
    constructor(cfg) {
      const c = this.cfg = Object.assign({}, RULES, cfg), T = root.CatchTrials;
      this.color = c.color;
      this.tHoldEnd = c.t0 + T.uniform(c.rng, c.holdMs[0], c.holdMs[1]);
      this.tWindEnd = this.tHoldEnd + c.windMs;
      this.tRelease = this.tWindEnd + c.swingMs * (c.angRelease - c.angBack) / (c.angFwd - c.angBack);
      this.tSwingEnd = this.tWindEnd + c.swingMs;
      this.tCall = this.tRelease + c.callDelay * 1000;
      this.T = c.flightT * 1000;
      this.g = [0, -G * c.gScale, 0];
      // landing point and release point
      this.pT = [T.uniform(c.rng, -c.jitterX, c.jitterX), c.handY + T.uniform(c.rng, -c.jitterY, c.jitterY), c.targetZ];
      this.pR = this.handPos(c.angRelease);
      // initial velocity from the landing point: v0 = (pT - pR - g T^2 / 2) / T   (plan §5.3)
      const Ts = this.T / 1000;
      this.v0 = [0, 1, 2].map(k => (this.pT[k] - this.pR[k] - 0.5 * this.g[k] * Ts * Ts) / Ts);
      // spin: axis = horizontal flight direction, rate = 2 pi spinRps * U(0.8, 1.2)   (plan §5.4)
      const h = Math.hypot(this.v0[0], this.v0[2]) || 1;
      this.axis = [this.v0[0] / h, 0, this.v0[2] / h];
      this.omega = 2 * Math.PI * c.spinRps * T.uniform(c.rng, c.spinJitter[0], c.spinJitter[1]);   // rad/s
      // the object's arms lie in its local xy plane; local +z is turned onto the spin axis, then a random phase
      this.q0 = qmul(qfromTo([0, 0, 1], this.axis), qaxis([0, 0, 1], T.uniform(c.rng, 0, 2 * Math.PI)));
      this.q = this.q0.slice();
      // drawn last so the other draws of a throw stay as before
      if (c.callJitter > 0) this.tCall += T.uniform(c.rng, 0, c.callJitter) * 1000;
      this.p = this.pR.slice();
      this.state = 'HOLD';          // HOLD -> WIND -> FLIGHT -> DONE
      this.lastT = null;
      this.outcome = null;          // 'success' | 'color_error' | 'near_miss' | 'no_grab'
      this.grab = null;             // {tGrabDelayed, tGrabRaw, dCalled, dNearest, nearest, vTip}
      this.minDistRaw = Infinity;
      this.hist = [];               // recent frames {t, d: [distance shown hand -> tip k]} for the grab window
      this.tLeave = null;           // first frame time the raw hand was outside the home ring before the call
    }
```

| 이름 | 단위 | 뜻 |
|---|---|---|
| `c.callDelay` | s | 공을 놓은 뒤 호출까지의 최소 시간(`P.callDelay`) |
| `c.callJitter` | s | 무작위 폭(`P.callJitter`). `newThrow`가 넘긴다(397행). 넘기지 않으면 `RULES`의 0 |
| `c.rng` | — | 블록 씨앗으로 만든 난수 함수. 블록 안의 모든 던지기가 함께 쓴다 |
| `this.tRelease` | ms | 공을 놓는 시각 |
| `this.tCall` | ms | 색을 부르는 시각. 음성 예약(`audio.schedule`), 출발 고리의 "먼저 출발" 판정(158행), `grabFromCall`, 분석의 RT 기준(`onset.py`)이 모두 이 값을 쓴다 |

**왜 마지막에 뽑나.** 무작위 뽑기를 생성자의 마지막에 두었다. 그래서 착지점(`pT`), 회전(`omega`, `q0`)은 무작위화를 켜도 같은 씨앗이면 예전과 같다. 블록 안 다음 던지기의 뽑기는 하나씩 밀리지만, 같은 설정과 같은 씨앗이면 재실행 결과는 같다(`sim_blocks.js B` 검사 4).

**기록.** 던지기 기록(`result()`, 204–205행)에 `callDelay`, `callJitter`를 넣었다. 실제 호출 지연은 `tCall − tRelease`로 알 수 있다. `analysis/export.py`의 과제 B 설정 목록(31행)에도 `callJitter`를 넣어, `README.md`의 블록 표에 설정이 함께 나온다.

#### 9.8.3 검사

원문: `app/js/selftest.js` (커밋 76e8185, 213–220행)

```js
        // call jitter (12-06): call - release in [150, 400] ms and spread out; the other draws stay as without jitter
        let inR = true, lo = Infinity, hi = -Infinity, same = true;
        for (let s = 1; s <= 30; s++) {
          const a = mk(s, 0, { callJitter: 0.25 }), b = mk(s), dc = a.tCall - a.tRelease;
          inR = inR && dc >= 150 && dc <= 400; lo = Math.min(lo, dc); hi = Math.max(hi, dc);
          same = same && a.tRelease === b.tRelease && a.pT.every((v, k) => v === b.pT[k]) && a.omega === b.omega;
        }
        check('5.1', `call jitter 0.25 s: call - release in [150, 400] ms (${lo.toFixed(0)}-${hi.toFixed(0)}), spread > 150 ms, other draws unchanged (30 throws)`, inR && hi - lo > 150 && same);
```

| 이름 | 뜻 |
|---|---|
| `a`, `b` | 같은 씨앗 `s`의 던지기. `a`는 무작위화 0.25 s, `b`는 무작위화 없음 |
| `dc` | ms, `a`의 호출 − 놓기 |
| `inR` | 30번 모두 150–400 ms 안인가 |
| `lo`, `hi` | ms, 가장 짧은·긴 호출 지연. 결과는 152–374 ms였다 |
| `same` | 놓는 시각, 착지점, 회전 속도가 `b`와 같은가 |

**`test_metrics.py`가 처음에 18/19였던 이유.** 무작위화를 켜자 "자동 손 기록의 과제 B 지연 손해가 0 근처"(검사 2)가 −24 ~ −38 ms로 나왔다.
- 자동 손은 호출 200 ms 뒤에 출발하지만, 공이 오는 시각은 정해져 있다. 그래서 호출이 늦을수록 이동 시간과 잡기 시간이 짧아진다.
- 게다가 이 손은 지연을 보정하지 않아서, 지연마다 성공하는 던지기의 조합이 다르다. 결국 조건별 중앙값이 흔들린다.
- 무작위화를 0으로 두면 19/19였다. 앱이 틀린 것이 아니라 "모든 조건에서 시간이 같다"는 검사의 전제가 깨진 것이다.
- 이 검사는 지표 계산을 확인하는 것이므로, 시뮬레이터에 무작위화를 끄는 환경 변수를 두고 그 검사에서만 0으로 돌린다.

원문: `app/tests/sim_export.js` (커밋 76e8185, 48–50행), `analysis/tests/test_metrics.py` (같은 커밋, 107–109행)

```js
// SIM_CALL_JITTER=0 (12-06): task B call at a fixed time after the release, as before the call jitter.
// test_metrics.py needs it: the bot ignores the delay, so every delay level should give the same times
if (process.env.SIM_CALL_JITTER !== undefined) P.callJitter = +process.env.SIM_CALL_JITTER;
```

```python
                    subprocess.run([node, os.path.join(REPO, "app", "tests", "sim_export.js"), out, task, str(d), "90", "72"],
                                   check=True, capture_output=True,
                                   env=dict(os.environ, SIM_CALL_JITTER="0"))   # 12-06: fixed call time, see sim_export.js
```

`test_onset.py`와 `test_check_delay.py`는 무작위화를 켠 기본값으로 돌린다. RT는 호출 기준이라 호출 시각이 달라도 변하지 않기 때문이다.

**결과.** selftest 42/42. `sim_tricatch`, `sim_booth`, `sim_blocks A`·`B`, `sim_sticks 200` 모두 `ALL OK`. `test_onset.py`, `test_check_delay.py` `ALL OK`, `test_metrics.py` 19/19.

**남은 일.** 헤드셋 재파일럿(본인, 과제 A·B를 0 ms와 100 ms에서 한 블록씩)으로 다음을 본다.
- 과제 B의 예측 출발 비율이 떨어졌는지.
- 과제 A 0 ms 성공률이 목표(80–90%)에 들어오는지.

#### 9.8 직접 확인하는 방법

1. `node app/js/selftest.js` → 마지막 줄 `42 / 42`, 그 위에 `PASS [5.1] call jitter 0.25 s: …` 줄이 있다.
2. `python analysis/tests/test_metrics.py` → `19 / 19  ALL OK`.
3. 서버를 켜고(`cd app; python serve.py 8080`) 제어 페이지에서 `Reset`을 누른다. 그리고 다음을 본다.
   - 과제 A: `Drop interval (s)` 1.2.
   - 과제 B: `Flight time (s)` 1.1, `Call delay (s)` 0.15, 새 슬라이더 `Call jitter (s)` 0.25.
4. 헤드셋이나 PC 브라우저에서 과제 B를 몇 번 던져 본다.
   - 공을 놓은 뒤 색을 부르는 시각이 매번 조금씩 다르면 정상이다.
   - `data/` 기록의 과제 B 줄에 `"callJitter":0.25`가 있고, `tCall − tRelease`가 150–400 ms 사이다.

### 9.9 재파일럿과 과제 B 색 판정 — `js/tricatch.js` `colorTie`, 회전 0.5 rev/s (2026-12-06, 커밋 1358271)

**재파일럿.** §9.8의 설정으로 세션 `20261206_223239`를 기록했다(실험자 본인).
- 과제 A: 계획 블록 1(0 ms)과 3(100 ms)을 한 번씩 했다.
- 과제 B: 계획 블록 5(0 ms)를 다섯 번 다시 했다(한 번은 7번째 던지기에서 멈춤). 블록 7(100 ms)은 하지 않았다.
- 같은 계획 블록을 다시 하면 씨앗이 같아 던지기 순서도 같다(호출 지연 265, 153, 331 … ms가 매번 같음).
- 분석:
  - `python analysis/export.py data/pilot/20261206_223239 -o <스크래치>`: 같은 계획 블록은 마지막 것만 쓴다.
  - `python analysis/onset.py data/pilot/20261206_223239`: 과제 B 다섯 블록 47번을 모두 본다.

**과제 A: 낙하 간격 1.2 s가 효과가 있었다.**

| 이동 막대 | 1차 파일럿 (0.8 s) | 재파일럿 (1.2 s) | 기준 |
|---|---|---|---|
| 0 ms 성공률 | 50% | 78% | 80–90% |
| 100 ms 성공률 | — | 24% (0 ms보다 54%p 낮음) | 10%p 이상 낮음 |
| 예측 출발 | 24% | 10% | 10% 이하 |
| 움직임 시작 불명 | 41% | 23% | 20% 이하 |

사용자는 1.2 s를 유지하기로 했다(12-06).

**과제 B: 호출 시각 무작위화는 효과가 없었다.** 47번을 봤다.

| 값 | 중앙값 | 사분위 |
|---|---|---|
| 호출 − 놓기 | 345 ms | 265–370 |
| 출발 − 놓기 | 279 ms | 207–361 |
| 출발 − 호출 | −12 ms | −125 – 103 |

- 출발(놓기 기준)과 호출 지연의 상관은 0.07이다(기울기 0.11). 손은 색 호출이 아니라 날아오는 공에 맞춰 출발한다.
- 1차 파일럿(비행 0.9 s)에서는 놓은 뒤 107 ms에 출발했는데, 비행을 1.1 s로 늘리자 279 ms로 늦어졌다. 출발 시각이 공의 도착에 맞춰진다는 해석과 맞는다.
- 그래서 예측 출발이 75%로 그대로다.
- 결과: 성공 13, 색 오류 19, 빗나감 15. 0 ms 성공률은 28%다.

**색 오류는 판정 문제도 컸다(사용자 지적).** 지금 판정은 누른 순간 손에서 가장 가까운 끝 하나로 색을 정한다.
- 성공한 던지기도 손과 중심의 거리가 약 18 cm다. 끝은 중심에서 13 cm다. 손은 특정 끝을 쥐는 것이 아니라 물체 근처를 잡는다.
- 색 오류 19번 가운데 8번은 부른 색 끝이 가장 가까운 끝보다 6 cm 이내로만 멀었다(0.4–5.6 cm).

같은 47번을 규칙만 바꿔 다시 매긴 결과다.

| 판정 | 성공 | 성공률 |
|---|---|---|
| 지금(가장 가까운 끝) | 13 | 28% |
| 동점 3 cm | 16 | 34% |
| 동점 6 cm | 22 | 47% |
| 동점 10 cm | 26 | 55% |
| 색 무시(잡기만) | 32 | 68% |

**결정 (사용자, 12-06).**
- 판정: 동점 6 cm를 허용하고, 회전을 1.0 → 0.5 rev/s로 줄인다. 회전을 줄이면 누르는 동안 끝이 덜 돈다.
- 분석: 지금 설계를 유지한다. 두 과제 모두 RT/MT를 재고, 과제 B의 RT 기준은 색 호출이다.
  - 위 데이터로는 과제 B 시행의 약 75%가 예측 출발로 빠질 수 있다.
  - 이 점은 본 실험 뒤 결과와 함께 다시 본다.

#### 9.9.1 `params.js`

원문: `app/js/params.js` (커밋 1358271, 30·32·60·69행)

```js
  spinRps: 0.5,       // rev/s. 2.0 -> 1.0 (12-03): task B was too hard; 1.0 -> 0.5 (12-06 re-pilot): the tips turn less around the press
  colorTie: 0.06,     // m, scoring 1: the called tip counts if at most this much farther than the nearest tip (12-06 re-pilot: 8 of 19 color errors within 6 cm)
  ['colorTie',      'Color tie (m)',         0,    0.15, 0.01,  null],
  trialsB: 1, throwDist: 1, flightT: 1, spinRps: 1, callDelay: 1, callJitter: 1, tipTol: 1, colorTie: 1, objTol: 1, bWindowMs: 1, bScoring: 1,
```

| 이름 | 값 | 단위 | 뜻 |
|---|---|---|---|
| `spinRps` | 0.5 | rev/s | 물체 회전 속도. 던지기마다 ×U(0.8, 1.2) |
| `colorTie` | 0.06 | m | 판정 1에서 부른 색 끝을 성공으로 인정하는 동점 폭. 슬라이더 `Color tie (m)` 0–0.15 |

#### 9.9.2 `TriThrow.step()`의 판정 부분 — 동점 허용

역할: 비행 중 그립 사건이 들어오면 결과(`success`, `color_error`, `near_miss`)를 정한다. 이번에는 판정 1(`scoring === 1`, 과제의 기본값) 갈래만 바뀌었다. `RULES`에 기본값 `colorTie: 0`을 더했으므로, 넘기지 않으면 예전과 같다(67행).

원문: `app/js/tricatch.js` (커밋 1358271, 183–196행; `step()`의 일부)

```js
        const cWin = Math.min(...win.map(x => x.c));
        let nearest;
        if (this.cfg.scoring === 1) {
          // two steps: caught if the hand came within objTol of the center; the color is the tip
          // nearest the hand at the press, or the called tip when it is within colorTie of that one (12-06)
          nearest = d.indexOf(Math.min(...d));
          const colorOk = nearest === this.color || d[this.color] - d[nearest] <= this.cfg.colorTie;
          this.outcome = cWin > this.cfg.objTol ? 'near_miss' : colorOk ? 'success' : 'color_error';
        } else {
          nearest = dWin.indexOf(Math.min(...dWin));
          this.outcome = dWin[nearest] > this.cfg.tipTol ? 'near_miss' : nearest === this.color ? 'success' : 'color_error';
        }
        this.grab = { tGrabDelayed: ev.t, tGrabRaw: ev.tRaw, dCalled: d[this.color], dNearest: d[nearest], nearest,
          dCalledWin: dWin[this.color], dNearestWin: dWin[nearest], dCenter: dc, dCenterWin: cWin,
```

| 이름 | 단위 | 뜻 |
|---|---|---|
| `d` | m | 누른 순간 보이는 손에서 세 끝까지의 거리 |
| `cWin` | m | 마지막 `grabWindowMs` 동안 손과 물체 중심의 최소 거리 |
| `nearest` | 0–2 | 누른 순간 가장 가까운 끝. 기록의 `nearestColor` |
| `colorOk` | bool | 가장 가까운 끝이 부른 색이거나, 부른 색 끝이 그보다 `colorTie` 이하로만 멀다 |
| `this.cfg.colorTie` | m | `P.colorTie`(402행에서 넘김) |

**기록.** `result()`(214–215행)에 `colorTie`와 `tie`를 넣었다. `tie`는 동점 규칙 덕분에만 성공한 던지기이고, 이때 `nearestColor`는 부른 색과 다르다. `analysis/export.py`의 과제 B 설정 목록(31행)에 `colorTie`를 더했다. 분석 코드는 `outcome`만 읽으므로 따로 고칠 것이 없다.

**왜 동점 폭인가.** 다른 안도 검토했다.
- 색을 무시하는 안(68%): "부른 색을 잡는다"는 과제의 뜻이 사라진다.
- 판정 창(`grabWindowMs`) 동안의 최소 거리로 색을 정하는 안: 이미 판정 0이 쓰는 방식이다. 회전하는 끝이 창 안에서 손을 스치면 오히려 엉뚱한 색이 잡힌다.

#### 9.9.3 검사

원문: `app/js/selftest.js` (커밋 1358271, 264–282행)

```js
        // color tie (12-06): a press between the called tip (1) and another (2), a little nearer the other one,
        // is a success with colorTie 6 cm (tie: true) and a color error without; toward the other tip stays an error
        const runT = (aim, tie) => {
          const th = mk(11, 1, { scoring: 1, objTol: 0.15, colorTie: tie });
          for (let t = 0; th.state !== 'DONE' && t < 8000; t += 1000 / 90) {
            th.step(t, { p: null, raw: null, events: [] });
            if (th.state === 'FLIGHT' && t >= th.tRelease + th.T - 50 && !th.outcome)
              th.step(t, { p: null, raw: null, events: [{ t, tRaw: t, p: aim(th) }] });
          }
          return th.result();
        };
        const between = th => { const c = th.p, a = th.tipOf(1), b = th.tipOf(2);
          return [0, 1, 2].map(i => c[i] + 0.3 * (0.45 * (a[i] - c[i]) + 0.55 * (b[i] - c[i]))); };
        const t1 = runT(between, 0.06), t0 = runT(between, 0), t2 = runT(toward(2), 0.06);
        const gap = r => ((r.dCalled - r.dNearest) * 100).toFixed(1);
        check('5.6', `color tie 6 cm: between two tips (called ${gap(t1)} cm farther) -> ${t1.outcome}${t1.tie ? ' (tie)' : ''}, ` +
          `same with tie 0 -> ${t0.outcome}; toward the other tip (${gap(t2)} cm farther) -> ${t2.outcome}`,
          t1.outcome === 'success' && t1.tie === true && t1.dCalled - t1.dNearest > 0 && t0.outcome === 'color_error' &&
          t2.outcome === 'color_error' && t2.dCalled - t2.dNearest > 0.06 && s1.tie === false);
```

| 이름 | 뜻 |
|---|---|
| `runT(aim, tie)` | 씨앗 11, 부른 색 1로 던지고, 도착 50 ms 전에 `aim(th)` 위치에서 한 번 누른다 |
| `between` | 중심에서 끝 1과 끝 2 사이 방향(끝 2 쪽으로 약간 치우침)으로 약 2.0 cm 떨어진 점. 부른 끝이 0.6 cm 더 멀다 |
| `toward(2)` | 앞 검사(5a)의 도우미. 끝 2 쪽으로 5.2 cm. 부른 끝이 8.4 cm 더 멀다 |
| `t1`, `t0`, `t2` | 동점 6 cm / 동점 0 / 다른 끝 쪽(동점 6 cm)의 결과. 기대값: 성공(`tie`) / 색 오류 / 색 오류 |

**결과.**
- selftest 43/43. `sim_tricatch`, `sim_booth`, `sim_blocks B` `ALL OK`. `test_metrics.py` 19/19, `test_check_delay.py` `ALL OK`.
- `test_onset.py`는 한 번은 21/23이었고(검사 3: 과제 A·B의 25 ms 기록에서 한 시행이 1프레임보다 약 17 ms 빨랐다), 다시 두 번 돌리면 23/23이었다.
  - 원인: `sim_export.js`가 도는 자유 블록은 시행을 `Date.now()`로 섞어 실행마다 다르다(`sticks.js` 229행, `tricatch.js` 337행).
  - 과제 A에서도 같이 나므로 이번 변경과는 관계없다. 고정 씨앗으로 바꾸는 것은 남은 일이다.

**남은 일.**
- 과제 B를 0 ms와 100 ms에서 한 블록씩 다시 해서 성공률을 확인한다(재계산 기준 47%; 회전을 줄인 효과는 아직 모른다).
- B 100 ms 블록은 아직 기록이 없다.

#### 9.9 직접 확인하는 방법

1. `node app/js/selftest.js` → `43 / 43`, `PASS [5.6] color tie 6 cm: … -> success (tie), same with tie 0 -> color_error; … -> color_error`.
2. 제어 페이지에서 `Reset` → 과제 B에서 `Spin (rev/s)` 0.5, `Color tie (m)` 0.06.
3. 과제 B를 몇 번 던져 본다.
   - 물체가 예전보다 느리게 돌면 정상이다.
   - 두 끝 사이를 잡았을 때 성공으로 뜨는 경우가 늘어난다. 기록의 과제 B 줄에서 `"tie":true`인 던지기가 그 경우다.

### 9.10 과제 B 재확인과 보고 방향 (2026-12-06, 코드 변경 없음)

**기록.** §9.9의 설정(회전 0.5 rev/s, 동점 6 cm)으로 세션 `20261206_225127`을 기록했다(실험자 본인).
- 계획 블록 5(B 0 ms)와 7(B 100 ms)을 끝까지 했다.
- 블록 8(B 50 ms)은 시작 직후 멈춰 시행이 0개다.
- 분석: `python analysis/onset.py data/pilot/20261206_225127`, 그리고 기록을 직접 집계했다.

| | 0 ms | 100 ms |
|---|---|---|
| 본시행 성공 (연습 2 제외) | 8/8 (동점 규칙 덕분 1) | 4/8 (동점 규칙 덕분 2) |
| 결과 (연습 포함 10회) | 성공 8, 놓침 2 | 성공 6, 색 오류 2, 빗나감 2 |
| 예측 출발 (연습 포함) | 6/10 | 6/10 |
| 호출 전 출발 | 3/10 | 6/8 |
| 출발 − 놓기 중앙값 | 336 ms | 138 ms |
| 출발(놓기 기준)과 호출 지연의 상관 | 0.48 | 0.28 |
| RT/MT를 쓸 수 있는 본시행 | 3 (RT 228, MT 511 ms) | 1 |
| 평점 | 1 | 5 |

- 성공률은 0 ms와 100 ms가 50%p 차이로, 지연 효과가 잘 드러난다. 0 ms 100%는 목표(80–90%)보다 높지만 8회뿐이라 설정은 그대로 둔다.
- 예측 출발은 여전히 많다(20회 중 12회).

**보고 방향 (사용자 결정, 12-06).**
- 과제 B도 과제 A와 같은 정의로 RT/MT를 재서 결과 보고서와 포스터에 싣는다.
- 예측 출발은 한계로 쓴다. 이때 다음을 함께 적는다.
  - RT/MT를 계산한 시행 수.
  - 빠진 이유: 출발이 호출보다 물체 도착에 맞춰짐(상관 0.07 → 0.48).
  - 과제 B의 RT 기준이 색 호출이라는 것.
- 결론의 근거는 과제 A의 RT/MT와 과제 B의 성공률로 잡는다.
- 참가자를 못 구하면, 확정 설정으로 본인이 8블록 전체를 해서 "실험자 1명"으로 밝히고 쓸 수 있다.

**보고서 초안.** `report/wa4.tex`를 `report/wa5.tex`로 복사해 최종 보고서 초안으로 쓴다(git 밖, `report/`는 무시됨). 바꾼 곳은 다음과 같다.
- 과제 A: 막대 간격 15 cm, 낙하 간격 1.2–1.6 s, 파일럿 근거.
- 과제 B: 출발 고리, 회전 0.5 rev/s, 비행 1.1 s, 호출 0.15–0.40 s 무작위, 판정(중심 25 cm, 동점 6 cm).
- RT 기준: A는 낙하, B는 색 호출. 예측 출발의 정의.
- 블록 구성: 연습 2 + 6시퀀스 / 8회, 과제 순서 교대, 블록마다 평점.
- 한계에 과제 B의 예측 출발.

### 9.11 본 실험과 분석 — `analysis/study.py` (2026-12-19–20, 커밋 21b15ca)

**기록.** 참가자 3명이 확정 설정(§9.8–9.9)으로 했다. 세 명 모두 90 Hz였다.

| 참가자 | 세션 | 블록 | 비고 |
|---|---|---|---|
| P1 | `20261219_223750` | 계획 8 + 자유 A 75, B 75 | 계획 1·2는 중간에 멈춰 다시 함(마지막 것만 씀). 자유 블록 12·13(B 75)은 시작 직후 멈춰 시행 0개 |
| P2 | `20261219_231320` | 계획 8 + 자유 A 75, B 75 | **실험자 본인.** 보고서에 밝히고, 모든 결과를 P2 없이도 낸다 |
| P3 | `20261219_233857` | 계획 8 + 자유 B 75, A 75 | |

- 지연 검증(`check_delay.py`): 분석에 쓴 30블록 모두 실측 지연이 설정값 ± 2 ms 안이다.
- 쥐기 검사는 1개만 걸렸다(P1 블록 14, A 75 ms, 43개 중 1개가 88.9 ms).
  - 쥐기 값은 보간하지 않고 프레임 단위로 바뀐다. 그래서 75 ms 설정은 보통 7프레임(77.8 ms) 뒤에 반영된다.
  - 이 1개는 프레임 하나가 밀려 8프레임 뒤에 반영됐다. 검사 기준(지연 + 1프레임 = 86.1 ms)보다 2.8 ms 늦다.
  - 75 ms가 프레임 길이(11.1 ms)의 배수가 아니어서 생긴 일이고, 지연 장치의 오류는 아니다.
- 75 ms는 블록 순서표 밖의 자유 블록(`planBlock` 없음)으로, 계획 8블록 뒤에 했다.

**무엇을, 왜.** `metrics.py`(§9.1)는 파일럿 판정용이라 세 가지가 본 실험과 맞지 않았다.
1. 지연 단계가 `LEVELS = [0, 25, 50, 100]`로 고정되어 75 ms를 버린다.
2. 끝까지 하지 않은 블록과, 같은 계획 블록을 다시 한 경우의 앞선 실행까지 모두 센다.
3. 성공률을 예측 출발 등을 뺀 시행으로만 낸다.

`metrics.py`는 파일럿 판정과 검사(`test_metrics.py`)가 쓰므로 그대로 두었다. 대신 본 실험용 모듈을 새로 만들었고, 시행 한 줄을 만드는 `metrics.session_trials`는 그대로 가져다 쓴다. 새로 넣은 분석은 교수님 지적(성공률이 비례인지 임계값인지 확인하고, 데이터를 과장하지 말 것)에 맞춘 것이다.
- 성공률은 연습을 뺀 **모든** 시행으로 세고, Wilson 95% 구간을 붙인다.
- 곡선의 모양을 세 모형(무관, 로지스틱 직선, 계단형)으로 맞춰 AIC로 비교한다.
- RT를 놓친 시행까지 포함해 낸다.
  - 판정 잡기 시간과 MT는 쥔 시행에서만 있다.
  - 지연이 커져 쥐기까지 가는 시행이 줄면 느린 시도가 빠져 짧게 나온다(생존 편향, 재파일럿에서 의심, §9.10 뒤 보고서 초안).
  - 움직임 시작은 놓친 시행에서도 잴 수 있으니, 이 RT에는 그 편향이 없다.
- 실험자를 뺀 결과를 함께 낸다.

**실행.**

```bash
python analysis/study.py data --experimenter P2      # -> analysis/tables/main/ (표 7개, summary.md, 그림 2개)
python analysis/tests/test_study.py                  # 13 checks
```

**결과 요약** (`analysis/tables/main/summary.md`).

| 조건 | 0 | 25 | 50 | 75 | 100 ms |
|---|---|---|---|---|---|
| A 첫 막대 | 18/18 | 18/18 | 18/18 | 18/18 | 18/18 |
| A 이동 막대 (n = 90) | 68% | 68% | 61% | 56% | 44% |
| A 이동 막대, P2 제외 (n = 60) | 68% | 77% | 60% | 58% | 42% |
| B 3색 캐치 (n = 24) | 58% | 71% | 71% | 83% | 88% |

- **이동 막대의 곡선 모양:** 직선이 가장 낫다.
  - AIC는 무관 610.1, 직선 599.0, 계단형 603.3이고, 기울기 우도비 검정 p = 0.0003이다.
  - P2를 빼도 403.2, 392.1, 395.7로 직선이 가장 낫다.
- **과제 B:** 직선이 가장 낫지만 기울기가 양수다(p = 0.011). 빗나감(중심 25 cm 밖)이 0 ms 9회에서 100 ms 0회로 줄었다.
  - 실제로 쥔 시각은 던진 뒤 약 1.0 s로 일정했다.
  - 판정되는 쥐기는 Δ만큼 늦어져 물체 도착 쪽으로 밀렸다.
- **이동 막대의 시간** (참가자 중앙값의 평균, 0 → 100 ms): RT(놓친 시행 포함) 209 → 197, MT 214 → 209, RT+MT 425 → 402, 판정 잡기 425 → 503 ms.
  - 쥐기까지 간 비율은 78% → 82%로 비슷해, 생존 편향은 작았다.
- **과제 B의 예측 출발:** 77%(120회 중 92회)이다.

---

#### 상수

원문: `analysis/study.py` (커밋 21b15ca, 37–39행)

```python
CONDS = ["A_first", "A_moving", "B"]
COND_KO = {"A_first": "A 첫 막대", "A_moving": "A 이동 막대", "B": "B 3색 캐치"}
Z95 = 1.959964
```

| 이름 | 뜻 |
|---|---|
| `CONDS` | 조건 순서. `A_first` 첫 막대, `A_moving` 이동 막대, `B` 과제 B (`metrics.cond_of`와 같은 이름) |
| `COND_KO` | 그림과 요약에 쓰는 한국어 조건 이름 |
| `Z95` | 정규분포 97.5% 분위수(95% 양측 구간) |

#### `taken_blocks(path)` — 분석에 넣을 블록 고르기

역할: 세션 폴더 하나의 `trials.jsonl`에서 분석에 넣을 블록을 고른다. `block_end`가 `complete: true`인 블록만 넣는다. 같은 계획 블록(`planBlock`)을 여러 번 했으면 마지막 실행만 넣는다. 자유 블록(75 ms)은 끝까지 했으면 넣는다. `export.py`(§9.5)의 규칙과 같다.

원문: `analysis/study.py` (커밋 21b15ca, 44–62행)

```python
def taken_blocks(path):
    """Blocks of one session that count: {block: (planBlock or None, task 'A' | 'B', delayMs, rating)}.
    Only blocks whose block_end says complete; of a planned block run more than once, the last run."""
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    starts = {r["block"]: r for r in lines if r.get("type") == "block_start"}
    rating = {}
    for r in lines:
        if r.get("type") in ("block_end", "rating") and r.get("rating"):
            rating[r["block"]] = r["rating"]
    done, last_of_plan = {}, {}
    for r in lines:
        if r.get("type") != "block_end" or not r.get("complete"):
            continue
        b, st = r["block"], starts.get(r["block"], {})
        task = "A" if st.get("task") == "sticks" else "B"
        done[b] = (st.get("planBlock"), task, st.get("delayMs"), rating.get(b))
        if st.get("planBlock"):
            last_of_plan[st["planBlock"]] = max(b, last_of_plan.get(st["planBlock"], 0))
    return {b: v for b, v in done.items() if not v[0] or last_of_plan[v[0]] == b}
```

| 변수 | 뜻 |
|---|---|
| `path` | 세션 폴더 (`data/P1/20261219_223750`) |
| `lines` | `trials.jsonl`의 모든 줄 (시행, `block_start`, `block_end`, `rating`) |
| `starts` | 블록 번호 → `block_start` 줄 (과제, 지연, 계획 번호를 여기서 읽는다) |
| `rating` | 블록 번호 → 평점 1–5. 뒤에 온 `rating` 줄이 이긴다 |
| `done` | 끝까지 한 블록 → (계획 번호 또는 None, 과제 'A'/'B', 지연 ms, 평점) |
| `last_of_plan` | 계획 번호 → 그 계획을 끝까지 한 마지막 블록 번호 |
| 반환 | `done`에서 다시 한 계획 블록의 앞선 실행을 뺀 것 |

#### `collect(path, with_pilot=False)` — 시행과 블록 모으기

역할: `path` 아래의 세션들(기본은 `pilot` 폴더 제외)에서 `taken_blocks`로 고른 블록의 시행만 `metrics.session_trials`로 읽는다. 블록마다 한 줄(참가자, 계획 번호, 과제, 지연, 평점, 본시행 수)도 만든다.

원문: `analysis/study.py` (커밋 21b15ca, 65–80행)

```python
def collect(path, with_pilot=False):
    """(trials, blocks): metrics.session_trials rows of the taken blocks only, and one row per taken block."""
    dirs = session_dirs(path)
    if not with_pilot:
        dirs = [d for d in dirs if "pilot" not in os.path.normpath(d).split(os.sep)]
    trials, blocks = [], []
    for d in dirs:
        keep = taken_blocks(d)
        rows = [t for t in M.session_trials(d) if t["block"] in keep]
        trials += rows
        part = rows[0]["participant"] if rows else os.path.basename(os.path.dirname(d))
        for b, (plan, task, delay, rating) in sorted(keep.items()):
            blocks.append({"participant": part, "session": os.path.basename(d), "block": b, "planBlock": plan,
                           "task": task, "delayMs": delay, "rating": rating,
                           "trials": sum(1 for t in rows if t["block"] == b and not t["practice"])})
    return trials, blocks
```

| 변수 | 뜻 |
|---|---|
| `dirs` | 세션 폴더 목록 (`load.session_dirs`) |
| `keep` | 그 세션의 `taken_blocks` 결과 |
| `rows` | 고른 블록의 시행 줄. `metrics.session_trials`의 열(성공, RT, MT, 제외 이유 등) |
| `part` | 참가자 이름 (`P1`). 시행이 없는 세션은 폴더 이름 |
| 반환 `trials` | 모든 시행 줄 |
| 반환 `blocks` | 블록 줄. `trials`는 연습을 뺀 시행 수 |

#### `wilson(k, n, z)`, `loglik(k, n, p)` — 구간과 우도

역할: `wilson`은 n번 중 k번 성공의 Wilson 점수 구간을 낸다. 성공률이 0%나 100% 근처이고 n이 작아도 구간이 0–1 안에 있다. `loglik`은 이항 로그우도(상수항 없음)이고, 아래 세 모형이 함께 쓴다.

원문: `analysis/study.py` (커밋 21b15ca, 85–99행)

```python
def wilson(k, n, z=Z95):
    """Wilson score interval (lo, hi) of k successes in n trials; (None, None) for n = 0."""
    if n == 0:
        return None, None
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return max(0.0, c - h), min(1.0, c + h)


def loglik(k, n, p):
    """Binomial log likelihood (without the constant) of counts k of n at probabilities p (arrays)."""
    p = np.clip(np.asarray(p, float), 1e-12, 1 - 1e-12)
    return float(np.sum(k * np.log(p) + (n - k) * np.log(1 - p)))
```

| 변수 | 뜻 |
|---|---|
| `k`, `n` | 성공 수, 시행 수 (배열이어도 됨) |
| `z` | 분위수 (기본 `Z95`) |
| `p`, `d`, `c`, `h` | 관측 비율, 분모 보정, 구간 중심, 반폭 |
| `p` (loglik) | 각 칸의 성공 확률. log 0을 피하려고 1e-12로 자른다 |

#### `fit_logistic(d, k, n)`, `fit_step(d, k, n)`, `shape(d, k, n)` — 곡선 모양 비교

역할:
- `fit_logistic`은 logit p = a + b·d를 뉴턴-랩슨으로 맞춘다.
- `fit_step`은 측정한 지연 사이의 모든 꺾는 점 c에 대해 "c 이하 p_lo, c 초과 p_hi"를 맞추고, 우도가 가장 큰 c를 고른다.
- `shape`는 무관(상수) 모형까지 셋을 맞춰 AIC와 기울기 우도비 검정을 낸다.
  - 계단형은 꺾는 점도 데이터로 고르므로 모수를 3개로 센다. 2개로 세면 계단형에 유리하다.
  - 파일럿 비교(보고서 초안)는 꺾는 점을 데이터를 보고 50/100 사이로 정해 2개로 셌다. 여기서는 고쳤다.

원문: `analysis/study.py` (커밋 21b15ca, 102–151행)

```python
def fit_logistic(d, k, n, iters=100):
    """Maximum-likelihood a, b of logit p = a + b d (Newton-Raphson). Returns (a, b, logL)."""
    d, k, n = (np.asarray(x, float) for x in (d, k, n))
    X = np.column_stack([np.ones_like(d), d])
    beta = np.array([math.log((k.sum() + 0.5) / (n.sum() - k.sum() + 0.5)), 0.0])
    for _ in range(iters):
        p = 1 / (1 + np.exp(-X @ beta))
        g = X.T @ (k - n * p)
        H = (X * (n * p * (1 - p))[:, None]).T @ X
        try:
            step = np.linalg.solve(H, g)
        except np.linalg.LinAlgError:
            break
        beta = beta + step
        if np.abs(step).max() < 1e-10:
            break
    p = 1 / (1 + np.exp(-X @ beta))
    return float(beta[0]), float(beta[1]), loglik(k, n, p)


def fit_step(d, k, n):
    """Best step p_lo (d <= c) / p_hi (d > c) over the cut c between measured levels.
    Returns (c, p_lo, p_hi, logL); c is the last level of the low side."""
    d, k, n = (np.asarray(x, float) for x in (d, k, n))
    best = None
    for c in sorted(set(d))[:-1]:
        lo, hi = d <= c, d > c
        p_lo, p_hi = k[lo].sum() / n[lo].sum(), k[hi].sum() / n[hi].sum()
        ll = loglik(k, n, np.where(lo, p_lo, p_hi))
        if best is None or ll > best[3]:
            best = (float(c), float(p_lo), float(p_hi), ll)
    return best


def shape(d, k, n):
    """Flat / logistic / step fits of one condition's counts per delay (see the module text)."""
    d, k, n = (np.asarray(x, float) for x in (d, k, n))
    p0 = k.sum() / n.sum()
    ll0 = loglik(k, n, np.full_like(d, p0))
    a, b, ll1 = fit_logistic(d, k, n)
    c, p_lo, p_hi, ll2 = fit_step(d, k, n)
    llsat = loglik(k, n, k / n)
    aic = {"flat": 2 * 1 - 2 * ll0, "logistic": 2 * 2 - 2 * ll1, "step": 2 * 3 - 2 * ll2}
    return {"levels": len(d), "trials": int(n.sum()), "p_flat": p0, "logL_flat": ll0,
            "a": a, "b_per_100ms": 100 * b, "logL_logistic": ll1,
            "step_cut_ms": c, "p_lo": p_lo, "p_hi": p_hi, "logL_step": ll2, "logL_saturated": llsat,
            "aic_flat": aic["flat"], "aic_logistic": aic["logistic"], "aic_step": aic["step"],
            "best": min(aic, key=aic.get),
            # likelihood-ratio test of the logistic slope (does success depend on the delay at all), 1 df
            "lr_slope": 2 * (ll1 - ll0), "p_slope": math.erfc(math.sqrt(max(0.0, ll1 - ll0)))}
```

| 변수 | 뜻 |
|---|---|
| `d`, `k`, `n` | 지연 단계별 지연(ms), 성공 수, 시행 수 |
| `X`, `beta` | 설계 행렬 [1, d], 모수 [a, b]. 시작값은 전체 비율의 logit, 기울기 0 |
| `g`, `H`, `step` | 우도의 기울기, 헤시안(정보 행렬), 뉴턴 한 걸음. 걸음이 1e-10보다 작으면 멈춘다 |
| `c`, `p_lo`, `p_hi` | 계단의 꺾는 점(그 이하가 낮은 쪽), 양쪽 성공률 |
| `ll0`, `ll1`, `ll2`, `llsat` | 무관, 직선, 계단, 포화 모형의 로그우도 |
| `aic` | 2·모수 수 − 2·로그우도. 작을수록 낫고, 2 미만 차이는 차이로 보지 않는다 |
| `b_per_100ms` | 100 ms당 로그 오즈 변화 |
| `lr_slope`, `p_slope` | 직선 대 무관의 우도비 통계량과 자유도 1 카이제곱 p (= erfc(√(ll1 − ll0))) |
| `best` | AIC가 가장 작은 모형 이름 |

#### `median`, `levels_of`, `write_csv`, `pct`, `ms` — 도우미

`median`은 `metrics.median`(None, NaN 제외)을 그대로 부른다. `levels_of`는 시행에 나온 지연 단계를 정렬해 돌려준다(75 ms가 여기서 들어온다). `write_csv`는 첫 줄의 열 순서에 뒤 줄에만 있는 열을 덧붙여 `metrics.write_csv`로 쓴다. `pct`, `ms`는 요약 표의 숫자 형식이다.

원문: `analysis/study.py` (커밋 21b15ca, 154–161행, 248–254행, 343–348행)

```python
def median(xs):
    return M.median(xs)


# ---------------------------------------------------------------- tables

def levels_of(trials):
    return sorted({t["delayMs"] for t in trials if t["delayMs"] is not None})
```

```python
def write_csv(rows, path):
    if not rows:
        return
    cols = list(rows[0])
    for r in rows:
        cols += [k for k in r if k not in cols]
    M.write_csv(rows, cols, path)
```

```python
def pct(v):
    return "-" if v is None else f"{100 * v:.0f}%"


def ms(v):
    return "-" if v is None else f"{v:.0f}"
```

#### `success_rows(trials, parts=None)` — 성공률 표

역할: 참가자 × 조건 × 지연마다, 그리고 모두 합친 줄(`participant = "all"`)마다 성공 수, 시행 수, 성공률, Wilson 구간을 낸다. 연습만 빼고 **모든** 시행을 센다. 예측 출발도 막대를 잡았는지는 정해지기 때문이다. 합친 줄에는 참가자별 성공률의 평균과 최소·최대도 붙인다. `parts`를 주면 그 참가자만 쓴다(실험자 제외).

원문: `analysis/study.py` (커밋 21b15ca, 164–185행)

```python
def success_rows(trials, parts=None):
    """Success over every trial after practice, per participant x condition x delay and pooled ('all')."""
    trials = [t for t in trials if not t["practice"] and (parts is None or t["participant"] in parts)]
    out = []
    who = sorted({t["participant"] for t in trials})
    for c in CONDS:
        for d in levels_of(trials):
            for p in who + ["all"]:
                ts = [t for t in trials if t["cond"] == c and t["delayMs"] == d and (p == "all" or t["participant"] == p)]
                if not ts:
                    continue
                k, n = sum(t["success"] for t in ts), len(ts)
                lo, hi = wilson(k, n)
                row = {"participant": p, "cond": c, "delayMs": d, "k": k, "n": n, "success": k / n, "lo": lo, "hi": hi}
                if p == "all":   # the mean of the participants' rates and their spread
                    rates = [sum(t["success"] for t in ts if t["participant"] == q) / sum(1 for t in ts if t["participant"] == q)
                             for q in who if any(t["participant"] == q for t in ts)]
                    row["participants"] = len(rates)
                    row["mean_of_participants"] = float(np.mean(rates))
                    row["min_participant"], row["max_participant"] = float(min(rates)), float(max(rates))
                out.append(row)
    return out
```

| 변수 | 뜻 |
|---|---|
| `parts` | 쓸 참가자 목록 (None = 모두) |
| `who` | 남은 참가자 |
| `ts` | 그 칸의 시행 |
| `k`, `n`, `lo`, `hi` | 성공 수, 시행 수, Wilson 구간 |
| `rates` | 합친 줄에서 참가자별 성공률 |
| 열 `mean_of_participants`, `min_participant`, `max_participant` | 참가자 성공률의 평균, 최소, 최대 |

#### `shape_rows(success, label)` — 조건마다 모양 비교

역할: `success_rows`의 합친 줄로 조건마다 `shape`를 부른다. 지연 단계가 3개 미만이면 건너뛴다. `label`은 "all" 또는 "without P2"다.

원문: `analysis/study.py` (커밋 21b15ca, 188–197행)

```python
def shape_rows(success, label):
    """shape() of every condition from the pooled rows of success_rows()."""
    out = []
    for c in CONDS:
        rs = sorted((r for r in success if r["participant"] == "all" and r["cond"] == c), key=lambda r: r["delayMs"])
        if len(rs) < 3:
            continue
        s = shape([r["delayMs"] for r in rs], [r["k"] for r in rs], [r["n"] for r in rs])
        out.append(dict(set=label, cond=c, **s))
    return out
```

#### `timing_rows(trials)`, `timing_slopes(timing)` — RT와 MT

역할: `timing_rows`는 참가자 × 조건 × 지연마다 RT·MT 중앙값을 두 가지 기준으로 낸다.
- 움직임이 분명한 모든 시행의 RT. 놓친 시행도 들어가므로 생존 편향이 없다.
- 쥐기까지 간 시행(`use_rtmt`)의 RT, MT, RT+MT, 그리고 그 비율.

`timing_slopes`는 참가자마다 지연에 대한 최소제곱 기울기를 100 ms당 ms로 낸다.

원문: `analysis/study.py` (커밋 21b15ca, 200–235행)

```python
def timing_rows(trials):
    """Per participant x condition x delay: RT over all trials with a clear onset (caught or missed), and
    RT / MT / raw grab time over the trials that ended in a grab, with the share that did."""
    out = []
    who = sorted({t["participant"] for t in trials})
    for c in CONDS:
        for d in levels_of(trials):
            for p in who:
                ts = [t for t in trials if t["cond"] == c and t["delayMs"] == d and t["participant"] == p and t["use"]]
                if not ts:
                    continue
                clear = [t for t in ts if not t["exclude"] and t["rt_ms"] is not None]
                grab = [t for t in ts if t["use_rtmt"]]
                out.append({"participant": p, "cond": c, "delayMs": d, "used": len(ts),
                            "n_rt_all": len(clear), "rt_all_ms": median([t["rt_ms"] for t in clear]),
                            "n_grab": len(grab), "grab_share": len(grab) / len(clear) if clear else None,
                            "rt_grab_ms": median([t["rt_ms"] for t in grab]),
                            "mt_grab_ms": median([t["mt_ms"] for t in grab]),
                            "raw_grab_ms": median([t["raw_ms"] for t in grab])})
    return out


def timing_slopes(timing):
    """Least-squares slope over the delay (ms per 100 ms of delay) of each participant's medians."""
    out = []
    for c in CONDS:
        for p in sorted({r["participant"] for r in timing}):
            rs = [r for r in timing if r["cond"] == c and r["participant"] == p]
            if not rs:
                continue
            row = {"participant": p, "cond": c}
            for k in ("rt_all_ms", "rt_grab_ms", "mt_grab_ms", "raw_grab_ms"):
                s = M.slope([r["delayMs"] for r in rs], [r[k] for r in rs])
                row[k.replace("_ms", "_per100")] = None if s is None else 100 * s
            out.append(row)
    return out
```

| 변수 | 뜻 |
|---|---|
| `ts` | 그 칸에서 모든 분석에 쓰는 시행 (`use`: 연습, 추적 손실, 예측 출발, 이른 출발 제외) |
| `clear` | 그중 움직임 시작이 분명하고(`exclude` 빈 값) RT가 있는 시행. 놓친 시행 포함 |
| `grab` | 그중 쥐기까지 가서 MT가 있는 시행 (`use_rtmt`) |
| 열 `rt_all_ms`, `n_rt_all` | `clear`의 RT 중앙값(ms)과 시행 수 |
| 열 `grab_share` | `grab` / `clear`. 지연에 따라 크게 바뀌면 쥔 시행 기준 값에 생존 편향이 있다 |
| 열 `rt_grab_ms`, `mt_grab_ms`, `raw_grab_ms` | 쥔 시행의 RT, MT, RT+MT 중앙값(ms) |
| 열 `*_per100` | 100 ms 지연당 기울기(ms), `metrics.slope` × 100 |

#### `rating_rows(blocks)` — 평점

역할: 참가자 × 과제 × 지연마다 블록 평점(1–5)을 낸다. 같은 지연을 두 번 평가했으면 평균한다.

원문: `analysis/study.py` (커밋 21b15ca, 238–245행)

```python
def rating_rows(blocks):
    """Rating (1-5) per participant x task x delay (the mean if a delay was rated twice)."""
    out = {}
    for b in blocks:
        if b["rating"]:
            out.setdefault((b["participant"], b["task"], b["delayMs"]), []).append(b["rating"])
    return [{"participant": p, "task": t, "delayMs": d, "rating": float(np.mean(v))}
            for (p, t, d), v in sorted(out.items())]
```

#### `figures(success, timing, out, experimenter)` — 보고서 그림 두 장

역할: 한국어 그림 두 장을 `out`에 쓴다. 한글 글꼴은 Malgun Gothic → NanumGothic → Noto Sans CJK KR 순서로 있는 것을 고른다.
- `fig_success.png`: 조건마다 합친 성공률과 Wilson 구간(굵은 선), 참가자별 성공률(가는 선, 실험자는 점선).
- `fig_timing.png`: 이동 막대의 판정 잡기(RT+MT+Δ), 실제 잡기(RT+MT), MT, 모든 시행의 RT. 값은 참가자 중앙값의 평균이고, 막대는 참가자 범위다.

**왜 세로축을 0부터 그리나.** 처음에는 RT와 MT만 180–240 ms 축에 그렸다. 그러자 참가자 사이에서도 흔들리는 ±20 ms가 큰 변화처럼 보였다. 교수님 지적(과장 금지)에 맞춰 0–600 ms로 그리고, 판정 잡기와 실제 잡기를 함께 넣었다. "실제 손은 그대로, 판정만 Δ만큼 늦어짐"이 한눈에 보인다.

원문: `analysis/study.py` (커밋 21b15ca, 259–340행)

```python
SERIES = {"A_first": "#257DE0", "A_moving": "#F47230", "B": "#00B894"}   # the poster's colors


def figures(success, timing, out, experimenter=None):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    for f in ("Malgun Gothic", "NanumGothic", "Noto Sans CJK KR"):
        if any(f == x.name for x in matplotlib.font_manager.fontManager.ttflist):
            plt.rcParams["font.family"] = f
            break
    plt.rcParams.update({"font.size": 8, "axes.unicode_minus": False})
    paths = []

    # success vs delay: pooled with Wilson intervals (thick), each participant (thin)
    fig, ax = plt.subplots(figsize=(3.3, 2.6), dpi=300)
    for i, c in enumerate(["A_moving", "B", "A_first"]):
        rs = sorted((r for r in success if r["participant"] == "all" and r["cond"] == c), key=lambda r: r["delayMs"])
        if not rs:
            continue
        x = np.array([r["delayMs"] for r in rs]) + (i - 1) * 1.6
        y = np.array([100 * r["success"] for r in rs])
        e = [y - [100 * r["lo"] for r in rs], [100 * r["hi"] for r in rs] - y]
        for p in sorted({r["participant"] for r in success if r["participant"] != "all"}):
            ps = sorted((r for r in success if r["participant"] == p and r["cond"] == c), key=lambda r: r["delayMs"])
            ax.plot([r["delayMs"] for r in ps], [100 * r["success"] for r in ps], color=SERIES[c], lw=0.6,
                    alpha=0.35, ls=":" if p == experimenter else "-")
        ax.errorbar(x, y, yerr=e, fmt="-o", color=SERIES[c], lw=1.5, ms=4, capsize=2, elinewidth=0.8,
                    label=f"{COND_KO[c]} (n={rs[0]['n']}/단계)")
    lv = sorted({r["delayMs"] for r in success})
    ax.set_xticks(lv)
    ax.set_xlabel("더한 손 지연 Δ (ms)")
    ax.set_ylabel("성공률 (%)")
    ax.set_ylim(0, 105)
    ax.grid(axis="y", color="#DDE3EA", lw=0.6)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    ax.legend(fontsize=6, frameon=False, loc="lower center", bbox_to_anchor=(0.5, 1.0), ncol=2,
              columnspacing=0.8, handletextpad=0.4)
    fig.tight_layout(pad=0.3)
    paths.append(os.path.join(out, "fig_success.png"))
    fig.savefig(paths[-1])
    plt.close(fig)

    # task A moving sticks, from 0 ms: the grab the game judged (raw + delay), the real grab (RT + MT), MT, and
    # RT over every trial with a clear onset (caught or missed). Mean of the participant medians, bars = range.
    fig, ax = plt.subplots(figsize=(3.3, 2.5), dpi=300)
    rows = [r for r in timing if r["cond"] == "A_moving"]
    lv = sorted({r["delayMs"] for r in rows})

    def series(key, add_delay=False):
        m, lo, hi = [], [], []
        for d in lv:
            v = [r[key] + (d if add_delay else 0) for r in rows if r["delayMs"] == d and r[key] is not None]
            m.append(np.mean(v) if v else np.nan)
            lo.append(min(v) if v else np.nan)
            hi.append(max(v) if v else np.nan)
        return map(np.array, (m, lo, hi))

    for key, add, label, color, style in (("raw_grab_ms", True, "판정 잡기 (RT+MT+Δ)", "#14213D", "--o"),
                                          ("raw_grab_ms", False, "실제 잡기 (RT+MT)", "#14213D", "-o"),
                                          ("mt_grab_ms", False, "MT (잡은 시행)", "#F47230", "-s"),
                                          ("rt_all_ms", False, "RT (모든 시행)", "#5B6880", "-^")):
        m, lo, hi = series(key, add)
        ax.errorbar(lv, m, yerr=[m - lo, hi - m], fmt=style, color=color, lw=1.3, ms=3.5, capsize=2,
                    elinewidth=0.7, mfc="white" if style.startswith("--") else color, label=label)
    ax.set_xticks(lv)
    ax.set_ylim(0, 600)
    ax.set_xlabel("더한 손 지연 Δ (ms)")
    ax.set_ylabel("시간 (ms, 참가자 중앙값의 평균)")
    ax.grid(axis="y", color="#DDE3EA", lw=0.6)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    ax.legend(fontsize=6, frameon=False, loc="lower center", bbox_to_anchor=(0.5, 1.0), ncol=2,
              columnspacing=0.8, handletextpad=0.4)
    fig.tight_layout(pad=0.3)
    paths.append(os.path.join(out, "fig_timing.png"))
    fig.savefig(paths[-1])
    plt.close(fig)
    return paths


```

| 변수 | 뜻 |
|---|---|
| `SERIES` | 조건 색. 포스터, `figures.py`와 같다 |
| `x` | 지연에 조건마다 ±1.6 ms를 더한 위치 (구간 막대가 겹치지 않게) |
| `e` | 구간 막대의 아래·위 길이(%p) |
| `series(key, add_delay)` | 지연마다 참가자 값의 평균, 최소, 최대. `add_delay`이면 Δ를 더한다(판정 잡기) |

#### `summary(...)`, `main(argv)` — 요약과 실행

역할: `summary`는 블록, 성공률, 모양 비교, 이동 막대 시간, 기울기, 평점을 마크다운 표로 만든다. `main`은 인자를 읽고 `collect` → 표 → (`--experimenter`면 그 참가자 없이 한 번 더) → CSV 7개, `summary.md`, 그림을 쓴다.

원문: `analysis/study.py` (커밋 21b15ca, 351–446행)

```python
def summary(blocks, success, shapes, timing, slopes, ratings, experimenter):
    L = ["# Main study summary (analysis/study.py)", ""]
    parts = sorted({b["participant"] for b in blocks})
    L.append(f"Participants: {', '.join(parts)}" + (f" ({experimenter} = the experimenter)" if experimenter else ""))
    L += ["", "## Blocks taken", "", "| participant | planned (of 8) | free blocks | delays |", "|---|---|---|---|"]
    for p in parts:
        bs = [b for b in blocks if b["participant"] == p]
        free = [f"{b['task']} {b['delayMs']}" for b in bs if not b["planBlock"]]
        L.append(f"| {p} | {sum(1 for b in bs if b['planBlock'])} | {', '.join(free) or '-'} | "
                 f"{', '.join(str(d) for d in sorted({b['delayMs'] for b in bs}))} |")
    L += ["", "## Success (every trial after practice; pooled k/n, Wilson 95%; mean and range of participants)", ""]
    lv = sorted({r["delayMs"] for r in success})
    L += ["| condition | " + " | ".join(f"{d} ms" for d in lv) + " |", "|---|" + "---|" * len(lv)]
    for c in CONDS:
        cells = []
        for d in lv:
            r = next((r for r in success if r["participant"] == "all" and r["cond"] == c and r["delayMs"] == d), None)
            cells.append("-" if not r else f"{pct(r['success'])} ({r['k']}/{r['n']}, {pct(r['lo'])}–{pct(r['hi'])}; "
                         f"P {pct(r['min_participant'])}–{pct(r['max_participant'])})")
        L.append(f"| {COND_KO[c]} | " + " | ".join(cells) + " |")
    L += ["", "## Shape of the success curve (pooled; AIC, lower is better, < 2 apart = no difference)", "",
          "| set | condition | flat | logistic (slope /100 ms) | step (cut, p_lo → p_hi) | best | slope LR p |",
          "|---|---|---|---|---|---|---|"]
    for s in shapes:
        L.append(f"| {s['set']} | {COND_KO[s['cond']]} | {s['aic_flat']:.1f} | {s['aic_logistic']:.1f} "
                 f"({s['b_per_100ms']:+.2f}) | {s['aic_step']:.1f} ({s['step_cut_ms']:.0f}/{s['step_cut_ms']:.0f}+, "
                 f"{pct(s['p_lo'])} → {pct(s['p_hi'])}) | {s['best']} | {s['p_slope']:.3f} |")
    L += ["", "## Task A moving sticks: timing (participant medians, ms)", "",
          "| participant | delay | RT all (n) | grabs / clear | RT grab | MT grab | raw grab |", "|---|---|---|---|---|---|---|"]
    for r in timing:
        if r["cond"] == "A_moving":
            L.append(f"| {r['participant']} | {r['delayMs']} | {ms(r['rt_all_ms'])} ({r['n_rt_all']}) | "
                     f"{r['n_grab']}/{r['n_rt_all']} | {ms(r['rt_grab_ms'])} | {ms(r['mt_grab_ms'])} | {ms(r['raw_grab_ms'])} |")
    L += ["", "## Slopes over the delay (ms per 100 ms of delay)", "",
          "| participant | condition | RT all | RT grab | MT grab | raw grab |", "|---|---|---|---|---|---|"]
    f = lambda v: "-" if v is None else f"{v:+.0f}"  # noqa: E731
    for s in slopes:
        L.append(f"| {s['participant']} | {COND_KO[s['cond']]} | {f(s['rt_all_per100'])} | {f(s['rt_grab_per100'])} | "
                 f"{f(s['mt_grab_per100'])} | {f(s['raw_grab_per100'])} |")
    L += ["", "## Ratings (1–5)", "", "| participant | task | " + " | ".join(f"{d}" for d in lv) + " |",
          "|---|---|" + "---|" * len(lv)]
    for p in parts:
        for t in ("A", "B"):
            vals = {r["delayMs"]: r["rating"] for r in ratings if r["participant"] == p and r["task"] == t}
            L.append(f"| {p} | {t} | " + " | ".join(f"{vals[d]:.0f}" if d in vals else "-" for d in lv) + " |")
    return "\n".join(L) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", help="data/ (or one participant folder)")
    ap.add_argument("-o", "--out", help="output folder (default analysis/tables/main)")
    ap.add_argument("--experimenter", help="participant id of the experimenter: results are also given without them")
    ap.add_argument("--with-pilot", action="store_true")
    ap.add_argument("--no-figures", action="store_true")
    a = ap.parse_args(argv)
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(__file__)), "tables", "main")
    os.makedirs(out, exist_ok=True)
    trials, blocks = collect(a.path, a.with_pilot)
    if not trials:
        print("no trials under", a.path)
        return 1
    parts = sorted({t["participant"] for t in trials})
    success = success_rows(trials)
    shapes = shape_rows(success, "all")
    if a.experimenter and a.experimenter in parts:
        rest = [p for p in parts if p != a.experimenter]
        success_wo = success_rows(trials, rest)
        shapes += shape_rows(success_wo, "without " + a.experimenter)
        write_csv(success_wo, os.path.join(out, "success_without_experimenter.csv"))
    timing = timing_rows(trials)
    slopes = timing_slopes(timing)
    ratings = rating_rows(blocks)
    write_csv(blocks, os.path.join(out, "blocks.csv"))
    write_csv(success, os.path.join(out, "success.csv"))
    write_csv(shapes, os.path.join(out, "shape.csv"))
    write_csv(timing, os.path.join(out, "timing.csv"))
    write_csv(slopes, os.path.join(out, "timing_slopes.csv"))
    write_csv(ratings, os.path.join(out, "ratings.csv"))
    text = summary(blocks, success, shapes, timing, slopes, ratings, a.experimenter)
    with open(os.path.join(out, "summary.md"), "w", encoding="utf-8") as fh:
        fh.write(text)
    if not a.no_figures:
        for p in figures(success, timing, out, a.experimenter):
            print("figure", p)
    print(text)
    print("tables ->", out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

| 인자·출력 | 뜻 |
|---|---|
| `path` | `data` (참가자 폴더 하나도 됨) |
| `-o` | 출력 폴더. 기본 `analysis/tables/main` |
| `--experimenter P2` | 그 참가자를 뺀 성공률(`success_without_experimenter.csv`)과 모양 비교(`shape.csv`의 "without P2" 줄)를 더 낸다 |
| 출력 | `blocks.csv`, `success.csv`, `shape.csv`, `timing.csv`, `timing_slopes.csv`, `ratings.csv`, `summary.md`, `fig_success.png`, `fig_timing.png` |

#### 검사 — `analysis/tests/test_study.py`

결과: 13/13 통과. 기존 `test_metrics.py`도 19/19 그대로다.
1. `wilson`: 교과서 값(0/10 → 0–27.8%, 5/10 → 23.7–76.3%, 10/10 → 72.2–100%), n = 0.
2. `fit_logistic`: 큰 시행 수에서 알려진 직선(a = 0.8, b = −0.02)을 되찾는다. 평평한 데이터는 기울기 0이다.
3. `fit_step`: 계단 데이터의 꺾는 점(50 ms, 80% → 20%)을 찾는다. `shape`는 계단 데이터에서 step, 직선 데이터에서 logistic, 평평한 데이터에서 flat을 고른다.
4. `taken_blocks`: 손으로 쓴 세션에서 다음을 확인한다.
   - 끝까지 한 블록만 넣는다.
   - 계획 블록은 마지막 실행만 넣는다.
   - 끝까지 한 자유 블록(B 75 ms)은 넣고, 시행 0개로 멈춘 자유 블록은 뺀다.
   - 평점이 제 블록에 붙는다.

원문: `analysis/tests/test_study.py` (커밋 21b15ca, 전체)

```python
"""Checks of analysis/study.py (main-study analysis, 2026-12-19).

    python analysis/tests/test_study.py            (from the repo root; no node needed)

1. wilson(): the textbook values (Wilson 1927 / Newcombe 1998: 0/10 -> 0-27.8%, 5/10 -> 23.7-76.3%,
   10/10 -> 72.2-100%)
2. fit_logistic(): recovers a known line from large counts; flat counts give slope 0
3. fit_step(): finds the cut of counts made as a step; shape() prefers step there and logistic on a line
4. taken_blocks(): only complete blocks, the last run of a planned block, free blocks kept (a written session)
"""
import json
import math
import os
import shutil
import sys
import tempfile

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import study as S  # noqa: E402

fails = []


def check(name, ok, info=""):
    print(f"  [{'OK ' if ok else 'FAIL'}] {name}" + (f"  ({info})" if info else ""))
    if not ok:
        fails.append(name)


print("1. wilson")
for (k, n), (lo, hi) in {(0, 10): (0.0, 0.2775), (5, 10): (0.2366, 0.7634), (10, 10): (0.7225, 1.0)}.items():
    a, b = S.wilson(k, n)
    check(f"{k}/{n}", abs(a - lo) < 5e-4 and abs(b - hi) < 5e-4, f"{a:.4f}-{b:.4f}")
check("n = 0", S.wilson(0, 0) == (None, None))

print("2. fit_logistic")
d = [0, 25, 50, 75, 100]
n = [100000] * 5
k = [round(nn / (1 + math.exp(-(0.8 - 0.02 * x)))) for x, nn in zip(d, n)]
a, b, _ = S.fit_logistic(d, k, n)
check("recovers a = 0.8, b = -0.02", abs(a - 0.8) < 0.01 and abs(b + 0.02) < 2e-4, f"a {a:.4f}, b {b:.5f}")
a, b, _ = S.fit_logistic(d, [30] * 5, [60] * 5)
check("flat counts: slope 0", abs(b) < 1e-9, f"b {b:.2e}")

print("3. fit_step / shape")
step_k, nn = [80, 80, 80, 20, 20], [100] * 5
c, p_lo, p_hi, _ = S.fit_step(d, step_k, nn)
check("cut after 50 ms, 80% -> 20%", c == 50 and abs(p_lo - 0.8) < 1e-9 and abs(p_hi - 0.2) < 1e-9, f"{c}, {p_lo}, {p_hi}")
check("step counts: step wins", S.shape(d, step_k, nn)["best"] == "step")
line_k = [round(1000 * (0.8 - 0.004 * x)) for x in d]
check("line counts: logistic wins", S.shape(d, line_k, [1000] * 5)["best"] == "logistic")
check("flat counts: flat wins", S.shape(d, [500] * 5, [1000] * 5)["best"] == "flat")

print("4. taken_blocks")
tmp = tempfile.mkdtemp()
try:
    lines = []

    def block(b, plan, task, delay, complete, rating=None):
        lines.append({"type": "block_start", "block": b, "planBlock": plan, "task": task, "delayMs": delay})
        lines.append({"type": "block_end", "block": b, "planBlock": plan, "complete": complete})
        if rating:
            lines.append({"type": "rating", "block": b, "rating": rating})

    block(1, 1, "sticks", 0, True, 2)       # planned 1, run again later -> left out
    block(2, 2, "sticks", 25, False)        # stopped early -> left out
    block(3, 1, "sticks", 0, True, 1)       # the last run of planned 1 -> taken
    block(4, 2, "sticks", 25, True, 1)      # taken
    block(5, None, "tricatch", 75, False)   # free, stopped at once -> left out
    block(6, None, "tricatch", 75, True, 3)  # free, complete -> taken
    with open(os.path.join(tmp, "trials.jsonl"), "w", encoding="utf-8") as f:
        f.write("\n".join(json.dumps(x) for x in lines) + "\n")
    got = S.taken_blocks(tmp)
    check("blocks 3, 4, 6", sorted(got) == [3, 4, 6], str(sorted(got)))
    check("block 6 is task B 75 ms, rating 3", got.get(6) == (None, "B", 75, 3), str(got.get(6)))
    check("block 3 keeps its own rating", got.get(3) == (1, "A", 0, 1), str(got.get(3)))
finally:
    shutil.rmtree(tmp)

print("\n" + ("all checks passed" if not fails else f"{len(fails)} FAILED: {fails}"))
sys.exit(1 if fails else 0)
```

---

## 부록. 검사 명령 모음

| 명령 (레포 루트에서) | 보는 것 |
|---|---|
| `node app/js/selftest.js` | 규칙·지연 버퍼·과제 B·헤드셋 입력·블록 순서 자체 검사 (지금 43개, §9.9) |
| `node app/tests/sim_sticks.js 200` / `200 smooth` | 지연 0/25/50/100에서 실제 과제 코드 + 봇: 검사 A(사건이 정확히 Δ 뒤), B(진짜 쥔 시각 = 봇 정답) |
| `node app/tests/sim_tricatch.js` | 과제 B 실제 코드 + 봇: 지연별 결과, 검사 A, 기하 오차, 검사 C(출발 고리, §8.7) |
| `node app/tests/sim_record.js http://localhost:8080/ 50` | (serve.py를 켠 상태에서) 30초 블록을 기록해 `data/pilot/`의 세 파일을 다시 읽어 검사 (M4, §8.5) |
| `node app/tests/sim_blocks.js A` / `B` | 블록 흐름: 계획·씨앗, 지연 버퍼 비우기, 자동 종료, 평점 줄, 재실행 같은 시행 (§8.9) |
| `python analysis/tests/test_onset.py` | 움직임 시작 검출: 합성 궤적, 특수한 경우, 자동 손 기록(과제 A·B, 지연 4단계)의 RT 불변 (§8.8) |
| `python analysis/tests/test_check_delay.py` | 지연 검증: 자동 손 기록 16블록 통과, 망가뜨린 기록 3가지를 잡는지 (§8.10) |
| `python analysis/check_delay.py data/pilot/<세션>` | 블록마다 실측 추가 지연(목표 ± 2 ms), 그립 지연, 프레임 상태 (§8.10) |
| `python analysis/tests/test_metrics.py` | 지표·그림: 손 계산과 일치, 자동 손 기록의 RT 불변·지연 손해 0, 표 4개·그림 5장 (§9.1) |
| `python analysis/metrics.py data/pilot` | 리허설·파일럿 판정 + 표 4개(`analysis/tables/pilot/`). `data`를 주면 본 실험 (§9.1) |
| `python analysis/figures.py data/pilot` | 그림 1–4 + `overview.png`(`analysis/figures/pilot/`), `--pdf`로 포스터용 PDF (§9.1) |
| `python analysis/onset.py data/pilot/<세션>` | 세션의 시행별 RT·MT를 `onset.csv`로 (§8.8) |
| `wsl -e bash -lc "cd ~/cse4330_vr_final && ~/miniconda3/bin/python video/make_video.py --demo"` | 1분 영상 조립을 대역 녹화·그림으로 끝까지 (§9.2). `--demo`를 빼면 `video/raw/`의 실제 녹화로 |
| `node app/tests/sim_booth.js` | 부스 모드: A 1시퀀스 → B 5번 → 점수, 중간 지연 변경, 기록 없음, 실험 중 지연 비표시 (§9.3) |
| `python analysis/export.py data/pilot` | 끝까지 간 블록만(같은 계획 블록은 마지막 것) 과제별 폴더로 정리: export/<참가자>_<날짜>/ (§9.5) |
| `python video/video_figs.py` | 영상용 한국어 결과 그림 3장: video/out/figs/ (§9.6) |
| `for f in app/js/*.js; do node --check "$f"; done` | JS 문법 |
| `cd app && python serve.py` → `http://localhost:8080/index.html?bot=200` | 브라우저에서 봇이 잡는 모습 |
| `http://localhost:8080/index.html` → `v` 키 | 브라우저 자체 검사 |

**헤드셋 연결과 화면 공유 (Windows PowerShell, 2026-12-06).** adb와 scrcpy는 Windows에서만 USB 헤드셋이 보인다. scrcpy 5.0.1은 `winget install --exact Genymobile.scrcpy`로 설치했다(설치 뒤 셸을 새로 연다).

| 명령 | 하는 일 |
|---|---|
| `adb devices` | 헤드셋 연결 확인(`340YC10H0800BB  device`) |
| `adb reverse tcp:8080 tcp:8080` | 헤드셋의 `localhost:8080`을 노트북 서버로 연결. USB를 다시 꽂을 때마다 다시 실행 |
| `adb shell am start -a android.intent.action.VIEW -d "http://localhost:8080/" com.oculus.browser` | 헤드셋 브라우저에 실험 페이지 열기 |
| `scrcpy --no-audio --crop=1832:1920:0:0 --max-size=1400 --video-bit-rate=8M --window-title="Quest 3S"` | 헤드셋 화면을 노트북 창에 띄우기. Quest 3S 화면은 3664×1920(양쪽 눈)이라 왼쪽 눈 1832×1920만 자른다. 창에서 `Alt+F` = 전체 화면 |
| `adb tcpip 5555` → (USB 뽑기) → `adb connect <헤드셋 IP>:5555` | 무선 adb. 같은 와이파이가 필요하고, 학교 망은 기기 간 통신을 막을 수 있다. 그 뒤 `adb reverse`와 `scrcpy`를 다시 실행 |
