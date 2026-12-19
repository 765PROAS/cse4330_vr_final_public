# 손 지연이 떨어지거나 날아오는 물체 잡기에 미치는 영향 (Quest 3S, WebXR)

CSE4330 가상현실(2026 가을) 기말 프로젝트, 유형 B 지각 실험. 1인 팀(배재영).

머리 추적은 그대로 두고 **손(컨트롤러) 입력에만** 0, 25, 50, 100 ms 지연을 더한다.
두 과제에서 잡기 시간을 반응 시간(RT)과 이동 시간(MT)으로 나눠 잰다.

- **과제 A, 다중 낙하 스틱:** 가슴 높이의 막대 6개가 차례로 떨어지면 순서대로 잡는다.
- **과제 B, 3색 캐치:** 2.5 m 앞에서 던진 세 갈래 물체에서, 음성이 부른 색의 끝을 잡는다.

실제 손의 움직임은 지연 없이 따로 기록한다. 그래서 다음 식으로 나눌 수 있다.

```
잡기 시간 = RT + MT + Δ        지연 손해 = 잡기 시간 증가량 − Δ
```

## 지연을 넣는 방법

- 매 프레임 컨트롤러 포즈와 그립 값을 시각과 함께 링 버퍼(`app/js/delay.js`, 256샘플)에 넣는다.
- 그 프레임 시각보다 Δ 앞선 상태를 꺼낸다. 위치는 선형 보간, 회전은 쿼터니언 보간, 그립은 직전 샘플을 쓴다.
- 꺼낸 상태로 손을 그리고 잡기를 판정한다. Δ = 0도 같은 경로를 지난다.
- 실제 손은 버퍼를 거치지 않고 기록된다(`app/js/hand.js`).
- 넣은 지연이 맞는지는 기록에서 직접 잰다(`analysis/check_delay.py`). 보여 준 손 궤적과 실제 손 궤적의 상호상관으로 구한 지연이 설정값 ± 2 ms 안이어야 한다.

## 실행

필요한 것: Python 3(표준 라이브러리만), Quest 3S(또는 WebXR을 지원하는 헤드셋), USB 케이블, adb.

```bash
cd app
python serve.py                    # http://localhost:8080/ (다른 포트: python serve.py 9000)
adb reverse tcp:8080 tcp:8080      # WebXR은 https나 localhost에서만 동작한다
```

1. Quest 브라우저에서 `http://localhost:8080/`을 열고 ENTER VR을 누른다.
2. 노트북에서 제어 페이지 `http://localhost:8080/control.html`을 연다.

**제어 페이지**
- 참가자 번호와 손을 정한다.
- 블록 순서표대로 `n` 키로 다음 블록을 시작한다(참가자마다 다른 순서).
- 블록이 끝나면 지연을 느낀 정도(1–5)를 입력한다.
- Delay 슬라이더(0–200 ms, `[` `]`)로 순서표 밖의 자유 블록도 돌릴 수 있다.
- 부스(데모) 모드: `o`로 켜고 끈다. `z x c v`로 지연 0/25/50/100 ms를 고른다.

**기록:** `data/<참가자>/<세션>/`에 `session.json`, `trials.jsonl`, `frames.jsonl`이 쌓인다. `data/`는 git에 올리지 않는다.

**자체 검사:** 헤드셋 페이지의 Self-test 버튼(또는 주소에 `?selftest=1`)이 지연 버퍼, 판정, 블록 순서를 검사한다. `node app/tests/sim_*.js`는 노트북에서 블록, 부스, 기록 흐름을 흉내 낸다.

## 분석

numpy와 matplotlib가 필요하다.

```bash
python analysis/export.py data/P1      # 참가자 한 명: 표, 그림, 요약 (export/)
python analysis/metrics.py data        # 전체: 조건별 표 (analysis/tables/)
python analysis/figures.py data        # 전체: 그림 (analysis/figures/)
python analysis/check_delay.py data    # 넣은 지연 검증
python analysis/study.py data --experimenter P2   # 본 실험: 75 ms 포함 성공률·신뢰구간, 곡선 모양, RT/MT (analysis/tables/main/)
python analysis/tests/test_metrics.py   # test_onset.py, test_check_delay.py도 같은 방식 (node 필요)
python analysis/tests/test_study.py
```

## 폴더

| 폴더 | 내용 |
|---|---|
| `app/` | 헤드셋 페이지(`index.html`), 제어 페이지(`control.html`), 서버(`serve.py`). `js/`에 과제(`sticks.js`, `tricatch.js`), 지연(`delay.js`, `hand.js`), 입력, 기록, 블록 순서가 있다 |
| `analysis/` | 움직임 시작 검출(`onset.py`), 조건별 지표(`metrics.py`), 그림, 지연 검증, 테스트 |
| `docs/` | 설계와 구현 기록. [구현 계획](docs/implementation_plan.md), [구현 기록](docs/implementation_how.md)(함수별 설명과 코드 원문) |

## 현재 상태

- 실험 앱과 분석 도구는 완성됐다.
- 본 실험(2026-12-19)은 참가자 3명이 했다. 그중 1명(P2)은 실험자다.
  - 지연은 0/25/50/100 ms를 Williams 순서로 돌렸고, 이어서 75 ms를 더했다.
  - 분석: `analysis/study.py`, 구현 기록 §9.11.
- 과제 A에서 손을 옮겨 잡는 막대의 성공률은 0 → 100 ms에서 68% → 44%로 점차 내려갔다(계단형보다 직선이 더 잘 맞음).
- 실제 손의 RT와 MT는 거의 변하지 않았다.
- 참가자가 적으므로 경향으로 읽어야 한다.

## 출처와 라이선스

- `app/`의 서버, 제어 페이지, 헤드셋 페이지 뼈대는 CSE4330 HW4(Stanford EE267 기반) 코드를 바탕으로 확장했다. 각 파일 머리에 바뀐 점을 적었다.
- 수업 숙제 원본과 이를 옮긴 코드는 이 레포에 포함하지 않는다.
- three.js r128과 `VRButton.js`는 MIT 라이선스다(`app/js/libs/THREE_LICENSE.txt`).
- 색 호출 음성(`app/audio/`)은 합성 음성으로 만들었다.
