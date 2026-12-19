# Stanford EE267 과거 프로젝트 조사

출처: https://web.stanford.edu/class/ee267/projects.html (2026-11-20 확인). 2016–2019, 2024, 2025
학기에 약 170개 프로젝트가 올라와 있다. 우리 과제 안내(9쪽)가 예로 든 7개도 모두 여기 있다.

## 전체 경향

- 가장 많은 것은 **게임·응용**(슈터, Fruit Ninja, 리듬 게임, 교육)이다. 2024–2025년에는 절반 이상이 이 종류다.
- 그다음은 **추적**(IMU 융합, Kalman, 위치 추적, 손 추적)과 **AR 가림(occlusion)** 이다.
- **지각 실험**은 적다. 대신 있는 것들은 "변수 하나를 바꾸고 사람을 잰다"는 형태가 분명하다.
- 수업의 하드웨어(VRduino IMU + 직접 만든 HMD)를 쓰는 프로젝트가 많다. 우리는 Quest 3S를 쓴다.

## 이번 주제와 가까운 프로젝트

| 연도 | 제목 | 무엇을 했나 |
|---|---|---|
| 2024 | Visual Acuity and Detail Perception in Peripheral Vision (Song) | 중앙 화살표를 따라가며 시야 가장자리에 나타나는 물체를 색 / 모양 / 글자로 구분해 클릭. 10명. 색 > 모양 > 글자 순으로 쉬웠다. 한계: 머리를 돌리면 물체가 시야 밖으로 나가 "놓침"이 많이 기록됨 |
| 2024 | Enhancing remote control systems through a VR RC car for the investigation of users' reflexes (Chin, Raphael) | 실제 RC카 카메라 영상을 HMD로 보며 머리 기울기 + 손 입력으로 주행. 시나리오 2개 × 5명, 완주 시간과 조작감·몰입 설문. 지연과 멀미가 문제로 언급됨 |
| 2024 | Ball Wall: Creating Bilateral Racket Sport Games in VR (Sierra) | 라켓 스포츠형 공 치기 게임 |
| 2024 | Bottle Flip in VR, Interactive Fruit Ninja | 손으로 물체를 던지거나 베는 게임 |
| 2025 | Teapot Saber (Yazzolino) | MediaPipe 손 추적으로 패스스루 AR 비트 베기 |
| 2025 | Impact of Compute on Orientation Tracking (Bshara) | 연산 자원이 방향 추적 정확도에 주는 영향 (우리 안내서 예시) |
| 2018 | Does naive ChromaBlur drive accommodation? (Morris) | 색수차 블러가 조절을 유도하는지 지각 실험 |
| 2017 | Mitigating Motion Sickness in FPV Drones (Wu) | 멀미 완화 지각 실험 |
| 2017 | Kalman filter for orientation tracking (Melanson) | 기법 확장 예시 |
| 2017 | Fruit Ninja VR, Duck hunt, Unity Shooting Range with Haptic Feedback | 반응·조준형 게임 |
| 2016 | Gaze Attention Guidance; Dynamic Blanking for VR Image Displacement | 시선·지각 쪽 |
| 2019 | VR/AR Foveated Lens; MobileGaze | foveation·시선 추적 |

## 이번 주제 선정에 주는 시사점

1. **떨어지는/날아오는 물체를 잡는 반응 실험은 아직 없다.** 반응·손 협응은 게임(Fruit Ninja, Ball Wall)으로만
   다뤘고, 변수를 통제해 측정한 프로젝트는 RC카(2024) 하나다. 그것도 완주 시간 하나만 쟀다.
2. 좋은 지각 실험은 **질문 하나, 변수 하나, 5–10명**이다(Song 2024: 10명, Chin 2024: 5명).
3. Song 2024의 한계(머리를 돌리면 자극이 시야를 벗어남)는 Quest에서 **자극을 머리 기준으로 띄우거나 시선 고정점을 두면** 피할 수 있다.
4. Chin 2024는 지연을 문제로만 언급했다. **지연을 일부러 넣어 단계별로 재는** 설계(우리 안내서 Track B ① Latency and aiming)가 한 걸음 더 나간다.
