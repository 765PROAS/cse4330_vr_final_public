# 인수인계 (2026-11-20)

이전 대화(legacy 레포 창)에서 이어받는 내용이다. 새 대화는 이 파일과 `CLAUDE.md`부터 읽는다.

## 지금 상황

- WA1(11/10)은 "WSE에서의 foveated rendering과 작업 분배"(Track A)로 냈다. 원문은 [WA1_original_trackA_wse.md](WA1_original_trackA_wse.md)다.
- 피드백([feedback_2026-11.md](feedback_2026-11.md)):
  - VR과 멀다. 다른 하드웨어에 기존 기법을 옮기는 것은 부적절하다. 기존 프로젝트는 전량 폐기한다.
  - 교수님은 "떨어지는 물체 잡기 순발력 실험"을 제안했다. 조교 방향(Quest에서 레이어 해상도를 실제로 낮추기)도 괜찮다고 했다.
- 그래서 주제를 다시 정했다. 이 레포는 그 때문에 새로 만들었다(커밋 7327b35).
- **2026-11-23: 후보 1로 확정** (손 지연 × 다중 낙하 스틱 / 3색 캐치, Track B). 아래 "받을 답" 1번은 끝났다. 최신 상태는 [implementation_how.md](implementation_how.md)와 [implementation_plan.md](implementation_plan.md)를 본다.
- 이전 레포에는 legacy 표시를 넣고 커밋했다(1110818). GitHub 이름 변경(`foveated_wse` → `foveated_wse_legacy`)은 사용자가 웹에서 한다.
  - 변경이 끝났다고 하면 이전 레포의 remote를 `https://github.com/765PROAS/foveated_wse_legacy.git`로 바꾼다.
- 이 레포는 사용자가 GitHub Desktop에서 비공개로 publish한다.

## 사용자에게 받을 답 (대기 중)

1. **주제를 고른다.** 후보는 [topic_candidates.md](topic_candidates.md)에 있다.
   - 1 (추천): 손 지연(0/50/100/150 ms)이 떨어지는 공 잡기에 주는 영향 (Track B)
   - 2: Quest 3S에서 레이어 해상도를 실제로 낮춘 foveation. GPU 시간, PSNR, 경계 인지 (조교 제안)
   - 3: 주변 해상도를 낮추면 주변 물체에 대한 반응이 느려지는가
2. **WA2에서 다른 팀이 써 준 동료 리뷰 두 편**이 있는지, 있다면 어디에 있는지 묻는다.
   - `C:\대학\8학기\가상현실\final_project\wa2\`에는 사용자가 **쓴** 리뷰만 있다.
   - 위 [A]·[B]가 그 리뷰인지도 확인한다. → **끝남 (2026-11-23):** [A]는 교수님, [B]는 조교님 피드백이다. 동료 리뷰 두 편은 따로 받아 `feedback_2026-11.md`에 기록했다.

## 다음 작업: WA3 (마감 11/24(화) 23:59)

- 과제 안내: "Use both reviews and the instructor's notes; list what changed."
- 양식: WA1 템플릿(`final_project\2026F_CSE4330_WA1_template.docx`)과 같은 한 쪽 분량이다.
  - 제목 / 팀·유형 / 초록(500–700자, 다섯 문장) / Goal / Today(인용 2–3개) / Approach(수업 개념 명시) / Validation(비교 대상, 참가자 수, 가설) / Schedule(주 단위) / 참고문헌(IEEE)
  - 여기에 **"바뀐 점 목록"**을 더한다. 피드백 항목마다 무엇을 어떻게 바꿨는지 적는다.
- 결과물: docx(제출용) 초안을 만들고, PDF 변환은 사용자가 한다.
- 템플릿 예시(TurnFOV)의 문체를 따른다. 계획은 "~한다", 기대는 "~할 수 있다".
- 일정 기준:
  - 11/24 WA3
  - 12/1 WA4: 서론, 관련 연구, 나머지 개요
  - 12/8 WA5: A1 포스터와 1분 영상, 부스 리허설
  - 12/10 포스터·데모 세션
  - 12/20 최종 보고서 2–3쪽(IEEE)
- 채점: Quest 3S 동작 30%, 수업 개념 명시 30%, 근거와 분석 25%, 설명 15%. 실패해도 이유를 설명하면 점수를 받는다.

## 참고할 사실

- Stanford EE267 조사: [ee267_survey.md](ee267_survey.md).
  - 떨어지는 물체를 잡는 통제 실험은 없다.
  - 가까운 것은 RC카 반사신경(2024, 5명, 완주 시간만 측정)과 주변시 구분(2024, 10명)이다.
- 이전 프로젝트에서 칭찬받은 문제의식: HW3의 foveation은 풀해상도로 그린 뒤 블러를 씌울 뿐이라 계산이 줄지 않는다.
  - `_ref/hw3/js/render.js:194-202`: 1패스로 FBO에 풀해상도 렌더
  - `_ref/hw3/js/shaders/fShaderFoveated.js`: 2패스에서 5×5 / 9×9 가우시안 블러
  - 후보 2와 3을 고르면 이 내용을 그대로 쓸 수 있다.
- 후보 1의 관련 연구 후보. 인용 전에 서지사항을 확인할 것:
  - Waltemate et al., "The impact of latency on perceptual judgments and motor performance in closed-loop interaction in virtual reality," VRST 2016
  - MacKenzie & Ware, "Lag as a determinant of human performance in interactive systems," INTERCHI 1993
  - Fink, Foo & Warren, "Catching fly balls in virtual reality: A critical test of the outfielder problem," J. Vision 2009
- Quest 3S에는 시선 추적이 없다(고정 foveation만 가능). WSE는 실시간이 아니라서 헤드셋 데모는 GPU 셰이더로 했다.
- Quest 연결 절차:
  1. 개발자 모드와 USB 디버깅을 켠다.
  2. Windows에서 `adb devices`로 확인하고 `adb reverse tcp:8080 tcp:8080`을 실행한다.
  3. `cd reuse/web && python serve.py`로 서버를 띄운다.
  4. Quest 브라우저에서 `http://localhost:8080/`을 열고 ENTER VR을 누른다.
