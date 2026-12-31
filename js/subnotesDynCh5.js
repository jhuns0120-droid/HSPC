/**
 * HSPC Corp. 5급 기상직 2차 기상역학 서브노트 — 제5장: 경계층 및 대기대순환 (5.1 ~ 5.3)
 * 규격: [5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트
 * 출처: Holton 4판 Ch.5 (5판 Ch.8), Ch.9.7, Ch.10~12 + 중급예보관훈련용기술서(대기역학) Ch.11
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_DYN_CH5 = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 5.1 행성경계층과 에크만 층
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-51",
    track: "dyn",
    chapterNo: 5,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "V. 경계층 및 대기대순환 — 5.1 행성경계층과 에크만 층",
    title: "5.1 행성경계층·에크만층",
    subtitle: "Reynolds 평균 · 대수풍속분포(u*, z0) · Monin-Obukhov L · 에크만 나선/펌핑/스핀다운 유도 · TKE & 리처드슨 수",
    unitWeight: 13,
    planMatchKeywords: ["5.1", "행성경계층", "에크만", "PBL", "TKE"],
    pastExams: [
      { grade: "5급", year: "'16", label: "지표층 대수풍속분포(속 기울기론)", examId: "dyn-ex-51-5a" },
      { grade: "5급", year: "'13", label: "에크만 층 운동방정식·해·높이", examId: "dyn-ex-51-5b" },
      { grade: "5급", year: "'09", label: "리처드슨 수와 난류(TKE)", examId: "dyn-ex-51-5c" },
      { grade: "7급", year: "'22", label: "에크만 펌핑·스핀다운 시간", examId: "dyn-ex-51-7a" }
    ],
    topics: [
      {
        id: "t-d51-1",
        title: "5.1.1 난류 플럭스, 접지층(Surface Layer) 대수풍속분포 및 Monin-Obukhov 상사성",
        items: [
          {
            id: "ref-d51-surface",
            heading: "① Reynolds 평균 · $K$-이론 · 마찰속도($u_*$) · 대수풍속분포 · Monin-Obukhov 길이($L$)",
            definition: "지표면 마찰과 열플럭스의 직접적 영향을 받는 최하층(~1 km)을 {{행성경계층(PBL)}}이라 하며, 하부 ~10%(50~100 m)의 일정플럭스층(접지층)에서는 전향력을 무시하고 난류 응력 일정 조건으로부터 {{대수풍속분포}}가 성립한다.",
            equations: [
              {
                latex: "\\tau = -\\rho\\overline{u'w'} = \\rho u_*^2 = \\rho K_m\\frac{\\partial\\bar{u}}{\\partial z}, \\qquad K_m = l^2\\left|\\frac{\\partial\\bar{u}}{\\partial z}\\right| = (\\kappa z)^2\\left|\\frac{\\partial\\bar{u}}{\\partial z}\\right|",
                variables: "u_* = \\sqrt{\\tau/\\rho}: 마찰속도,\\; \\kappa \\approx 0.4: 폰 카르만 상수,\\; l = \\kappa z: 프란틀 혼합길이"
              },
              {
                latex: "\\bar{u}(z) = \\frac{u_*}{\\kappa}\\ln\\left(\\frac{z - d}{z_0}\\right) \\quad (\\text{중립 접지층 대수풍속분포}), \\qquad L = -\\frac{u_*^3\\bar{\\theta}}{\\kappa g\\overline{w'\\theta'}}",
                variables: "z_0: 거칠기 길이(\\bar{u}=0\\text{ 외삽고도}),\\; d: 영면변위(삼림·도시),\\; L: \\text{Monin-Obukhov 길이}(L<0\\text{ 불안정}, L>0\\text{ 안정}, |L|\\to\\infty\\text{ 중립})"
              }
            ],
            mechanisms: [
              "▶ **안정도별 풍속 연직분포 편차**: 불안정($z/L < 0$) 시 연직 혼합이 활발해 연직 풍속시어가 중립보다 **작고**(대수선보다 완만), 안정($z/L > 0$) 시 난류 억제로 연직 풍속시어가 중립보다 **크다**.",
              "▶ **TKE(난류운동에너지) 방정식과 리처드슨 수 (5급 '09 기출)**: $\\frac{D\\bar{e}}{Dt} = -\\overline{u'w'}\\frac{\\partial\\bar{u}}{\\partial z} + \\frac{g}{\\bar{\\theta}}\\overline{w'\\theta'} - \\frac{\\partial}{\\partial z}(\\dots) - \\varepsilon$. 부력생성항과 시어생성항의 비가 **플럭스 리처드슨 수 $R_f$**, 평균장 기울기로 표현한 것이 **구배 리처드슨 수 $Ri = \\frac{(g/\\bar{\\theta})(\\partial\\bar{\\theta}/\\partial z)}{(\\partial\\bar{u}/\\partial z)^2}$**이다. 층류 → 난류 전환 임계값은 {{$Ri_c = 0.25$}} ($Ri < 0.25$ 시 난류 발생·유지)."
            ]
          }
        ]
      },
      {
        id: "t-d51-2",
        title: "5.1.2 에크만 층(Ekman Layer): 에크만 나선 · 에크만 펌핑 · 스핀다운",
        items: [
          {
            id: "ref-d51-ekman",
            heading: "① 에크만 나선 해 완전 유도, 에크만 펌핑($w_E$) 및 스핀다운 시간($\\tau_E$)",
            definition: "접지층 위쪽(~100 m~1 km)에서는 기압경도력·전향력·난류마찰력의 3자 균형이 성립하며, 풍향은 지표에서 등압선을 가로질러 저기압 쪽으로 **45° 편향**(실제 대기 ~15~30°)되었다가 고도가 높아질수록 지균풍으로 시계방향 회전한다({{에크만 나선}}).",
            equations: [
              {
                latex: "-f(v - v_g) = K_m\\frac{d^2 u}{dz^2}, \\qquad f(u - u_g) = K_m\\frac{d^2 v}{dz^2}",
                variables: "K_m = \\text{const}: 일정 와동점성계수, \\; (u_g, v_g): 상층 자유대기 지균풍"
              },
              {
                latex: "u(z) = u_g\\left(1 - e^{-\\gamma z}\\cos\\gamma z\\right), \\quad v(z) = u_g e^{-\\gamma z}\\sin\\gamma z, \\quad \\gamma = \\sqrt{\\frac{f}{2K_m}}, \\quad D_E = \\frac{\\pi}{\\gamma} = \\pi\\sqrt{\\frac{2K_m}{f}}",
                variables: "D_E: 에크만 층 두께(v=0, u=u_g(1+e^{-\\pi})\\approx 1.043u_g\\text{ 최초 도달 고도, 약 } 1\\,\\mathrm{km})"
              },
              {
                latex: "w_E = \\sqrt{\\frac{K_m}{2f}}\\,\\zeta_g = \\frac{D_E}{2\\pi}\\zeta_g, \\qquad \\tau_E = \\frac{H}{\\sqrt{f K_m / 2}} \\approx \\frac{2\\pi H}{f D_E} \\;(\\text{약 3--5일})",
                variables: "w_E: 에크만 펌핑 연직속도(\\text{저기압 } \\zeta_g>0\\implies w_E>0\\text{ 상승}),\\; \\tau_E: 마찰 스핀다운 시간"
              }
            ],
            mechanisms: [
              "▶ **에크만 펌핑과 스핀다운(Spin-down) 메커니즘**: 저기압($\\zeta_g > 0$)에서는 경계층 내 등압선 횡단 유입(수렴) → 경계층 상단 상승류($w_E > 0$) → 상층 자유대기에서 수평 발산($\\nabla\\cdot\\mathbf{V} > 0$) → 소용돌이도 방정식($\\partial\\zeta_g/\\partial t = -f\\nabla\\cdot\\mathbf{V} = -f w_E/H = -\\zeta_g/\\tau_E$)에 의해 지균와도가 $\\tau_E$(수 일)의 시정수로 지수 감쇄한다."
            ],
            derivations: [
              {
                num: "①",
                title: "에크만 층 복소 운동방정식 풀이 및 지표 45° 편향 증명 (5급 '09, '13 기출)",
                steps: [
                  "Step 1. $v_g = 0$($x$-축이 지균풍 방향)으로 두고 복소속도 $W = (u - u_g) + i v$를 정의하면 두 에크만 방정식이 단일 상미분방정식으로 통합된다:",
                  "$$K_m\\frac{d^2 W}{dz^2} - i f W = 0 \\implies \\frac{d^2 W}{dz^2} - \\frac{i f}{K_m} W = 0$$",
                  "Step 2. 특성근 $r = \\pm\\sqrt{\\frac{if}{K_m}} = \\pm(1+i)\\gamma$ (단, $\\gamma = \\sqrt{\\frac{f}{2K_m}}$, $(1+i)^2 = 2i$). 일반해:",
                  "$$W(z) = A e^{(1+i)\\gamma z} + B e^{-(1+i)\\gamma z}$$",
                  "Step 3. 경계조건 ① $z\\to\\infty$에서 $W\\to 0 \\implies A = 0$. ② $z=0$에서 점착조건 $u(0)=v(0)=0 \\implies W(0) = -u_g \\implies B = -u_g$.",
                  "Step 4. 실수부와 허수부를 분리하면($e^{-i\\gamma z} = \\cos\\gamma z - i\\sin\\gamma z$):",
                  "$$u(z) = u_g(1 - e^{-\\gamma z}\\cos\\gamma z), \\qquad v(z) = u_g e^{-\\gamma z}\\sin\\gamma z$$",
                  "Step 5. 지표($z\\to 0^+$) 편향각: 로피탈 정리로 $\\lim_{z\\to 0}\\frac{v(z)}{u(z)} = \\lim_{z\\to 0}\\frac{\\gamma\\cos\\gamma z - \\gamma\\sin\\gamma z}{\\gamma\\cos\\gamma z + \\gamma\\sin\\gamma z} = 1 \\implies \\arctan(1) = 45^\\circ$."
                ],
                note: "5급 '13 기출(25점)의 정석 답안! 에크만 수송 $M_y = \\int_0^\\infty \\rho v\\,dz = \\frac{\\rho u_g}{2\\gamma}$는 지균풍의 왼쪽 90°(저기압 쪽)로 향하며, 이것의 수평수렴이 에크만 펌핑 $w_E = \\zeta_g/(2\\gamma)$를 만든다."
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d51-1",
        type: "mcq",
        noteRef: "ref-d51-ekman",
        q: "북반구 자유대기 지균풍이 서풍($u_g>0, v_g=0$)인 이상화된 에크만 층에 관한 설명 중 옳지 않은 것은?",
        choices: [
          "지표면($z\\to 0^+$) 부근의 풍향은 지균풍에 대해 저기압 쪽(왼쪽)으로 45° 편향된다.",
          "에크만 층 두께 $D_E = \\pi\\sqrt{2K_m/f}$는 와동점성계수 $K_m$이 클수록 두꺼워진다.",
          "에크만 층 상단($z=D_E$)에서 풍속 $u(D_E)$는 지균풍 $u_g$보다 약 4.3% 크다(초지균).",
          "저기압 중심($\\zeta_g>0$)에서는 에크만 펌핑에 의해 경계층 상단에서 하강류($w_E<0$)가 발생한다."
        ],
        answer: 3,
        exp: "저기압($\\zeta_g>0$)에서는 마찰에 의한 하층 수렴으로 경계층 상단에서 **상승류($w_E = \\sqrt{K_m/(2f)}\\zeta_g > 0$)**가 발생합니다."
      },
      {
        id: "q-d51-2",
        type: "essay",
        noteRef: "ref-d51-ekman",
        q: "[5급 기출 유형] 에크만 층 수평 운동방정식으로부터 에크만 나선 해 $(u(z), v(z))$와 에크만 층 두께 $D_E$를 유도하고, 지표 45° 편향 및 저기압 스핀다운(Spin-down) 메커니즘을 서술하시오.",
        answer: "1) $K_m d^2 W/dz^2 - ifW = 0$ ($W=(u-u_g)+iv$)의 경계조건($z\\to\\infty: W\\to 0$, $z=0: W=-u_g$) 해 → $u=u_g(1-e^{-\\gamma z}\\cos\\gamma z), v=u_g e^{-\\gamma z}\\sin\\gamma z$ ($\\gamma=\\sqrt{f/(2K_m)}$, $D_E=\\pi/\\gamma$).\n2) $\\lim_{z\\to 0}(v/u) = 1 \\implies 45^\\circ$ 저기압 쪽 편향.\n3) 저기압($\\zeta_g>0$) 경계층 수렴 → $w_E = \\zeta_g/(2\\gamma) > 0$ 상승 → 자유대기 발산 → $\\partial\\zeta_g/\\partial t = -\\zeta_g/\\tau_E$로 수 일 내 지수 감쇄(스핀다운).",
        exp: "2009·2013년 5급 기출 핵심 유도 문항입니다.",
        rubric: [
          "에크만 층 운동방정식과 복소수 변환 $W=(u-u_g)+iv$를 정확히 전개했는가?",
          "경계조건을 적용해 $u(z), v(z)$ 및 $D_E = \\pi\\sqrt{2K_m/f}$를 유도했는가?",
          "로피탈 정리로 $z\\to 0$에서 45° 편향을 증명했는가?",
          "에크만 펌핑($w_E$) → 자유대기 발산 → 와도 감쇄(스핀다운 $\\tau_E$) 인과를 서술했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 5.2 대기 대순환
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-52",
    track: "dyn",
    chapterNo: 5,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "V. 경계층 및 대기대순환 — 5.2 대기 대순환",
    title: "5.2 대기 대순환",
    subtitle: "3세포 순환 & 각운동량 보존 · 동서평균 페렐순환 유지 · 변환 오일러 평균(TEM) & EP Flux · 비가속 정리 · Lorenz 에너지 순환",
    unitWeight: 11,
    planMatchKeywords: ["5.2", "대기 대순환", "대순환", "EP", "TEM", "Lorenz"],
    pastExams: [
      { grade: "5급", year: "'18", label: "동서평균 QG·열/운동량속·자오면유선", examId: "dyn-ex-52-5a" },
      { grade: "5급", year: "'12", label: "질량수송 유선함수·페렐 순환 유지", examId: "dyn-ex-52-5b" },
      { grade: "5급", year: "'13", label: "동서평균·시간평균 분해·평균 연직운동", examId: "dyn-ex-52-5c" },
      { grade: "임용", year: "'21", label: "각운동량 보존·아열대 제트·EP 플럭스", examId: "dyn-ex-52-im" }
    ],
    topics: [
      {
        id: "t-d52-1",
        title: "5.2.1 3세포 순환, 각운동량 수송 및 오일러 동서평균 방정식 (페렐 순환)",
        items: [
          {
            id: "ref-d52-cells",
            heading: "① 각운동량 보존($m$), 해들리·페렐·극세포 및 페렐 간접순환 유지 메커니즘",
            definition: "적도 과잉 복사가열과 극지 복사냉각의 불균형을 해소하는 자오면 순환은 저위도 **해들리 세포(열적 직접)**, 중위도 **페렐 세포(에디 구동 열적 간접)**, 고위도 **극세포(열적 직접)**의 3세포로 구성된다.",
            equations: [
              {
                latex: "m = a\\cos\\phi\\,(\\Omega a\\cos\\phi + u) \\implies u_M(\\phi) = \\Omega a\\frac{\\sin^2\\phi}{\\cos\\phi} \\;(\\text{적도 } u=0\\text{ 출발 시})",
                variables: "m: 단위질량당 절대각운동량.\\; \\text{실제 아열대제트가 } u_M\\text{보다 약한 이유는 중위도 에디의 운동량 수송 때문}"
              },
              {
                latex: "\\frac{\\partial\\bar{u}}{\\partial t} - f_0\\bar{v}_a = -\\frac{\\partial\\overline{u'v'}}{\\partial y}, \\qquad \\frac{\\partial\\bar{T}}{\\partial t} - S_p\\bar{\\omega} = -\\frac{\\partial\\overline{v'T'}}{\\partial y} + \\frac{\\bar{J}}{c_p}",
                variables: "\\overline{u'v'}: \\text{에디 운동량 플럭스(중위도 수렴 } -\\partial\\overline{u'v'}/\\partial y > 0),\\; \\overline{v'T'}: \\text{에디 열 플럭스(극향 수송 } > 0)"
              }
            ],
            mechanisms: [
              "▶ **페렐 세포(열적 간접순환)가 유지되는 역학적 이유 (5급 '12, '18 기출)**: 중위도 경압에디가 열($\\overline{v'T'}>0$)과 동서운동량($\\overline{u'v'}$)을 극향 수송하여 남북 온도경도를 완화하고 상층 서풍을 가속시키면 **온도풍 균형이 깨진다**. 이를 복원하기 위해 상층 적도향 비지균류($\\bar{v}_a < 0$, 전향력으로 서풍 감속) → 아열대 하강 → 지표 극향류 → 고위도 상승의 **열적 간접 페렐 순환**이 강제된다.",
              "▶ **Lorenz 4-Box 에너지 순환**: 태양 복사 불균형 → 동서평균 유효위치에너지($A_Z$) 생성 → 경압불안정 에디 열수송으로 에디 유효위치에너지($A_E$) 전환 → 따뜻한 공기 상승·찬 공기 하강으로 에디 운동에너지($K_E$) 전환 → 에디 운동량 수송으로 동서평균 운동에너지($K_Z$, 제트) 유지."
            ]
          }
        ]
      },
      {
        id: "t-d52-2",
        title: "5.2.2 변환 오일러 평균(TEM), Eliassen-Palm(EP) 플럭스 및 비가속 정리",
        items: [
          {
            id: "ref-d52-tem",
            heading: "① TEM 방정식, EP 플럭스($\\mathbf{F}$) 및 비가속 정리(Non-Acceleration Theorem)",
            definition: "오일러 평균에서 에디 열플럭스와 평균 자오면순환이 서로 크게 상쇄되는 단점을 제거하기 위해 잔여평균자오면순환($\\bar{v}^*, \\bar{w}^*$)을 도입한 것이 {{변환 오일러 평균(TEM)}}이며, 모든 에디 강제력은 단일 벡터인 {{EP 플럭스($\\mathbf{F}$)의 발산}}으로 통합된다.",
            equations: [
              {
                latex: "\\bar{v}^* \\equiv \\bar{v} - \\frac{1}{\\rho_0}\\frac{\\partial}{\\partial z}\\left(\\rho_0\\frac{\\overline{v'\\theta'}}{\\bar{\\theta}_z}\\right), \\qquad \\bar{w}^* \\equiv \\bar{w} + \\frac{\\partial}{\\partial y}\\left(\\frac{\\overline{v'\\theta'}}{\\bar{\\theta}_z}\\right)",
                variables: "(\\bar{v}^*, \\bar{w}^*): \\text{잔여평균순환(실제 물질/미량기체 수송인 라그랑주 평균순환에 근사 — 전 지구 단일 세포)}"
              },
              {
                latex: "\\frac{\\partial\\bar{u}}{\\partial t} - f_0\\bar{v}^* = \\frac{1}{\\rho_0}\\nabla\\cdot\\mathbf{F}, \\qquad \\mathbf{F} = (0,\\; F_y,\\; F_z) = \\left(0,\\; -\\rho_0\\overline{u'v'},\\; \\rho_0 f_0\\frac{\\overline{v'\\theta'}}{\\bar{\\theta}_z}\\right)",
                variables: "\\mathbf{F}: \\text{Eliassen-Palm(EP) 플럭스(로스비파 파동활동도 전파 방향)}.\\; \\nabla\\cdot\\mathbf{F} < 0\\text{ (수렴)} \\implies \\text{평균 서풍 감속}"
              }
            ],
            mechanisms: [
              "▶ **비가속 정리(Charney-Drazin Non-Acceleration Theorem)**: 파동이 ① **정상(steady)**, ② **선형(소진폭)**, ③ **단열·비마찰(소산 없음)**이고 임계고도($\\bar{u}=c$)가 없으면 {{$\\nabla\\cdot\\mathbf{F} = 0$}}이 되어, 파동이 존재하더라도 동서평균류($\\bar{u}$)를 전혀 가속/감속시키지 못한다.",
              "▶ **EP 플럭스 수렴($\\nabla\\cdot\\mathbf{F}<0$)의 의미**: 파동 쇄파(Wave Breaking)·소산 시 $\\nabla\\cdot\\mathbf{F}<0$이 발생하여 평균 서풍을 감속(동풍 가속)시키고, 정상상태에서는 $-f_0\\bar{v}^* = \\frac{1}{\\rho_0}\\nabla\\cdot\\mathbf{F} < 0 \\implies \\bar{v}^* > 0$(극향 잔여순환, 즉 Brewer-Dobson 순환)을 구동한다.",
              "▶ **가용위치에너지(APE, Lorenz)** [7D·9D]: 남북 온도경도(등온위면 경사)로 단열 재배치 시 KE로 전환 가능한 최대 위치에너지(전위치에너지의 약 $0.5\\%$, $\\mathrm{APE}\\propto\\overline{T'^2}/(\\Gamma_d-\\Gamma)$)."
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d52-1",
        type: "mcq",
        noteRef: "ref-d52-tem",
        q: "변환 오일러 평균(TEM) 방정식과 Eliassen-Palm(EP) 플럭스 $\\mathbf{F} = (0, -\\rho_0\\overline{u'v'}, \\rho_0 f_0\\overline{v'\\theta'}/\\bar{\\theta}_z)$에 대한 설명으로 옳은 것은?",
        choices: [
          "파동 쇄파 등으로 EP 플럭스가 수렴($\\nabla\\cdot\\mathbf{F} < 0$)하면 동서평균 서풍이 감속하고 극향 잔여순환($\\bar{v}^*>0$)이 유도된다.",
          "정상·선형·비소산 파동에서는 $\\nabla\\cdot\\mathbf{F} > 0$이 되어 평균 서풍이 무한히 가속된다.",
          "EP 플럭스의 연직성분 $F_z$는 에디 운동량 플럭스 $\\overline{u'v'}$에 비례한다.",
          "잔여평균순환($\\bar{v}^*, \\bar{w}^*$)은 중위도에서 오일러 페렐 세포와 동일한 열적 간접순환을 보인다."
        ],
        answer: 0,
        exp: "정상·선형·비소산 파동에서는 비가속 정리($\\nabla\\cdot\\mathbf{F}=0$)가 성립하고, $F_z$는 열플럭스 $\\overline{v'\\theta'}$에 비례하며, 잔여순환은 중위도에서도 적도→극 단일 직접순환을 보입니다."
      },
      {
        id: "q-d52-2",
        type: "essay",
        noteRef: "ref-d52-cells",
        q: "[5급 기출 유형] 동서평균 준지균 방정식을 이용하여 중위도 에디 열플럭스($\\overline{v'T'}$)와 운동량플럭스($\\overline{u'v'}$)가 열적 간접순환인 페렐 세포를 유지하는 역학적 메커니즘을 설명하고, 이를 TEM의 EP 플럭스 관점과 비교하시오.",
        answer: "1) 오일러 동서평균: 중위도 경압에디가 극향 열수송($\\overline{v'T'}>0$)과 운동량 수렴($-\\partial\\overline{u'v'}/\\partial y>0$)으로 남북 온도경도를 약화·상층 서풍을 가속시키면 온도풍 균형이 깨진다. 이를 복구하기 위해 상층 적도향 비지균류($\\bar{v}_a<0$)·아열대 하강·고위도 상승의 열적 간접 페렐 순환이 강제된다.\n2) TEM 비교: 오일러 평균에서는 에디 열수송과 페렐순환의 단열 냉각/가열이 크게 상쇄되나, TEM($\\bar{v}^*, \\bar{w}^*$)은 이를 제거해 모든 에디 효과를 $\\nabla\\cdot\\mathbf{F}$ 하나로 통합하며, 실제 물질 수송은 적도→극 단일 세포로 나타난다.",
        exp: "2012·2018년 5급 기출의 핵심 서술 구조입니다.",
        rubric: [
          "동서평균 운동식과 열역학식에 에디 운동량속/열속 항을 정확히 제시했는가?",
          "에디 강제에 의한 온도풍 불균형 → 페렐 간접순환 유도 인과를 설명했는가?",
          "TEM 잔여순환($\\bar{v}^*, \\bar{w}^*$)과 EP 플럭스($\\mathbf{F}$)의 정의를 제시했는가?",
          "비가속 정리($\\nabla\\cdot\\mathbf{F}=0$)와 오일러 상쇄 문제 해결을 연결했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 5.3 열대 및 중층대기 역학
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-53",
    track: "dyn",
    chapterNo: 5,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "V. 경계층 및 대기대순환 — 5.3 열대 및 중층대기 역학",
    title: "5.3 열대·중층대기 역학",
    subtitle: "태풍 WISHE · ENSO/MJO · 적도 β-평면 Kelvin/MRG 파동 분산관계 · Brewer-Dobson 순환 · SSW · QBO",
    unitWeight: 11,
    planMatchKeywords: ["5.3", "열대", "중층대기", "켈빈", "QBO", "SSW", "WISHE"],
    pastExams: [
      { grade: "5급", year: "'24", label: "적도 베타평면 적도파 분산관계", examId: "dyn-ex-53-5a" },
      { grade: "5급", year: "'15", label: "선형화 천수방정식과 적도 켈빈파", examId: "dyn-ex-53-5b" },
      { grade: "5급", year: "'11", label: "성층권 준2년주기진동(QBO)", examId: "dyn-ex-53-5c" },
      { grade: "5급", year: "'08", label: "지구온난화와 태풍 WISHE 강도 변화", examId: "dyn-ex-53-5d" }
    ],
    topics: [
      {
        id: "t-d53-1",
        title: "5.3.1 열대 역학: 태풍(WISHE) · ENSO/MJO · 적도 $\\beta$-평면 파동(Kelvin · MRG)",
        items: [
          {
            id: "ref-d53-tropics",
            heading: "① 태풍 WISHE 열기관 및 적도 $\\beta$-평면 천수파(켈빈파 · MRG파 · 적도 로스비파)",
            definition: "열대($f\\to 0$, $Ro\\sim O(1)$)에서는 지균근사가 성립하지 않으며, 적도 $\\beta$-평면($f=\\beta y$)이 적도 도파관(Waveguide) 역할을 하여 {{적도 켈빈파}}·{{혼합 로스비-중력파(MRG)}} 등 적도 포획 파동을 생성한다.",
            equations: [
              {
                latex: "v' = 0 \\implies \\frac{\\partial u'}{\\partial t} = -g\\frac{\\partial\\eta'}{\\partial x},\\; \\beta y u' = -g\\frac{\\partial\\eta'}{\\partial y},\\; \\frac{\\partial\\eta'}{\\partial t} + H_e\\frac{\\partial u'}{\\partial x} = 0",
                variables: "\\text{적도 켈빈파}(n=-1): \\text{남북풍 } v'=0,\\; \\text{동서방향 비분산 중력파}(c = +\\sqrt{gH_e}\\text{ 동진만 가능}),\\; \\text{남북방향 지균균형}(\\eta' \\propto e^{-\\beta y^2/(2c)})"
              },
              {
                latex: "\\frac{\\nu^2}{gH_e} - k^2 - \\frac{\\beta k}{\\nu} = (2n + 1)\\frac{\\beta}{\\sqrt{gH_e}} \\qquad (n = 0, 1, 2, \\dots)",
                variables: "H_e: 등가깊이.\\; n=0\\text{이 혼합 로스비-중력파(MRG/Yanai파: 동진 시 중력파, 서진 시 로스비파)},\\; n\\ge 1\\text{이 적도 로스비파·관성중력파}"
              }
            ],
            mechanisms: [
              "▶ **태풍 WISHE (Wind-Induced Surface Heat Exchange, 5급 '08 기출)**: 태풍을 해양(고온열원 $T_s$)과 상층 대류권계면(저온열원 $T_o$) 사이의 **카르노 열기관**으로 모델링. 표면 풍속 증가 → 해면 잠열·현열 플럭스 급증 → 중심 온난핵 강화 → 기압 하강 → 풍속 재증가의 양의 되먹임. 지구온난화로 SST 상승 시 잠재최대강도(MPI) 증가.",
              "▶ **적도 켈빈파가 동진($c > 0$)만 가능한 이유 (5급 '15, '24 기출)**: 남북 지균균형 $\\beta y u' = -g\\partial\\eta'/\\partial y$에 $u' = (g/c)\\eta'$를 대입해 적분하면 $\\eta'(y) = \\eta_0\\exp\\left(-\\frac{\\beta y^2}{2c}\\right)$가 된다. $|y|\\to\\infty$에서 진폭이 발산하지 않고 적도에 포획되려면 반드시 **{{$c = +\\sqrt{gH_e} > 0$ (동진)}}**이어야 한다!",
              "▶ **MJO(매든-줄리안 진동) & ENSO**: MJO는 적도 대류복합체가 30~60일 주기로 동진(~5 m/s)하는 열대 계절내 진동(켈빈파+로스비파 결합). ENSO는 무역풍 약화 ↔ 동태평양 SST 상승 ↔ 워커순환 약화의 **Bjerknes 양의 되먹임** + 적도 해양 켈빈파/로스비파 지연진동자로 발생.",
              "▶ **적도 베타평면 천수파 무차원화·분산관계** [17-5D-04][24-5D-03]: $L_e=(c/\\beta)^{1/2}, T_e=(c\\beta)^{-1/2}$ 무차원화 시 적도 켈빈파($v'=0$, 동진 비분산 $\\omega=ck$), 혼합로스비중력파(Yanai, $n=0$), 적도 로스비파(서진) 구분.",
              "▶ **ENSO 지연진동자 모형** [24-7D-23][26-7D-21]: 적도 동진 켈빈파(온난화 증폭)와 서진 로스비파가 서태평양 경계 반사 후 음의 켈빈파로 귀환해 엘니뇨를 종결·전환(3~7년 주기)."
            ],
            derivations: [
              {
                num: "①",
                title: "적도 $\\beta$-평면 천수방정식에서 적도 켈빈파 해 및 동진 조건 증명 (5급 '15, '24 기출)",
                steps: [
                  "Step 1. 적도 $\\beta$-평면($f = \\beta y$) 선형 천수방정식에 $v' \\equiv 0$을 대입한다:",
                  "$$(1)\\; \\frac{\\partial u'}{\\partial t} = -g\\frac{\\partial\\eta'}{\\partial x}, \\quad (2)\\; \\beta y u' = -g\\frac{\\partial\\eta'}{\\partial y}, \\quad (3)\\; \\frac{\\partial\\eta'}{\\partial t} + H_e\\frac{\\partial u'}{\\partial x} = 0$$",
                  "Step 2. (1)과 (3)에서 $u'$를 소거하면 1차원 비분산 파동방정식 $\\frac{\\partial^2\\eta'}{\\partial t^2} - gH_e\\frac{\\partial^2\\eta'}{\\partial x^2} = 0$을 얻으므로 위상속도는 $c = \\pm\\sqrt{gH_e}$, 그리고 $u' = \\frac{g}{c}\\eta'$이다.",
                  "Step 3. $u' = \\frac{g}{c}\\eta'$를 (2)에 대입해 $y$에 대해 적분한다:",
                  "$$\\frac{\\partial\\eta'}{\\partial y} = -\\frac{\\beta y}{c}\\eta' \\implies \\eta'(y) = \\eta_0\\exp\\left(-\\frac{\\beta y^2}{2c}\\right)$$",
                  "Step 4. $|y|\\to\\infty$에서 유계(적도 포획) 조건을 만족하려면 지수부가 음수여야 하므로 $c > 0$, 즉 $c = +\\sqrt{gH_e}$(동진)만 물리적 해로 허용된다."
                ],
                note: "5급 '15 기출(30점) 및 '24 기출(30점)에 직결되는 핵심 유도! 적도 변형반경(포획 폭)은 $L_{eq} = \\sqrt{2c/\\beta}$이다."
              }
            ]
          }
        ]
      },
      {
        id: "t-d53-2",
        title: "5.3.2 중층대기 역학: Brewer-Dobson 순환 · 성층권 돌연승온(SSW) · QBO",
        items: [
          {
            id: "ref-d53-middle",
            heading: "① Brewer-Dobson 순환 · SSW(Matsuno 메커니즘) · QBO(Lindzen-Holton 메커니즘)",
            definition: "성층권·중간권(중층대기)의 대순환과 변동성은 대류권에서 상향 전파된 행성파·중력파·적도파가 임계고도에서 쇄파·흡수되며 평균류에 운동량을 전달하는 **파동-평균류 상호작용($\\nabla\\cdot\\mathbf{F}$)**에 의해 지배된다.",
            equations: [
              {
                latex: "\\text{Charney-Drazin 연직전파 조건: } 0 < \\bar{u} < U_c \\equiv \\frac{\\beta}{k^2 + l^2 + f_0^2/(4N^2 H^2)}",
                variables: "\\text{행성 로스비파는 } \\bar{u}>0\\text{(겨울철 서풍)} \\text{이면서 임계속도 } U_c\\text{ 이하인 초장파(파수 1--2)만 성층권으로 연직 전파}"
              }
            ],
            mechanisms: [
              "▶ **Brewer-Dobson 순환**: 열대 성층권 상승 → 극향 이동 → 중·고위도 하강하는 잔여평균순환($\\bar{v}^*, \\bar{w}^*$). 복사 가열이 아니라 중위도 성층권에서 행성 로스비파 쇄파에 의한 **EP 플럭스 수렴($\\nabla\\cdot\\mathbf{F}<0$, 파동 구동 펌프)**이 구동한다. 열대 오존을 극지방으로 수송.",
              "▶ **성층권 돌연승온(SSW, Matsuno 메커니즘)**: 겨울철 대류권에서 파수 1·2 초장파가 성층권으로 강력히 상향 전파 → 극소용돌이(Polar Vortex) 주변에서 쇄파($\\nabla\\cdot\\mathbf{F} \\ll 0$) → 서풍 급감·동풍 역전 → 강한 극향 잔여순환($\\bar{v}^*>0$)과 극지 단열 하강($\\bar{w}^*<0$) → 수 일 만에 극 성층권 기온 **30~50 K 급상승**.",
              "▶ **준2년 진동(QBO, Lindzen-Holton 메커니즘, 5급 '11 기출)**: 적도 하부 성층권(16~35 km)에서 동풍과 서풍이 평균 **28개월 주기**로 교대하며 **하향 전파**하는 현상. 상향 전파하는 **적도 켈빈파(동진, $c>0$)**가 서풍 시어층 하단에서 선택 흡수되어 서풍을 아래로 끌어내리고, **적도 MRG파(서진, $c<0$)**(및 중력파)가 동풍 시어층 하단에서 선택 흡수되어 동풍을 아래로 끌어내린다."
            ],
            tables: [
              {
                title: "중층대기 3대 핵심 현상 비교 정리",
                headers: ["현상", "발생 영역 · 주기", "구동 파동", "핵심 메커니즘"],
                rows: [
                  ["Brewer-Dobson 순환", "전 지구 성층권 (상시, 겨울 강함)", "행성 로스비파 (파수 1~2)", "중위도 $\\nabla\\cdot\\mathbf{F}<0$ 파동 펌프 → 열대 상승·극지 하강"],
                  ["성층권 돌연승온 (SSW)", "겨울철 극 성층권 (수 일~수 주)", "행성 로스비파 (파수 1~2)", "대규모 $\\nabla\\cdot\\mathbf{F} \\ll 0$ → 서풍→동풍 역전 · 극지 단열압축 승온"],
                  ["준2년 진동 (QBO)", "적도 성층권 (평균 28개월)", "{{켈빈파(서풍) + MRG/중력파(동풍)}}", "임계고도 선택적 흡수 → 동·서풍 시어층 하향 전파"]
                ]
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d53-1",
        type: "mcq",
        noteRef: "ref-d53-middle",
        q: "적도 성층권 준2년 진동(QBO)의 Lindzen-Holton 메커니즘에 관한 설명으로 옳은 것은?",
        choices: [
          "상향 전파하는 적도 켈빈파(동진)는 서풍 위상을, MRG파(서진)는 동풍 위상을 각각 하향 전파시킨다.",
          "QBO의 동풍과 서풍 위상은 하부 성층권에서 발생해 상층으로 상향 전파한다.",
          "여름철 성층권 동풍 영역에서는 행성 로스비파가 자유롭게 상향 전파한다.",
          "QBO의 주기는 태양 흑점 주기(11년)에 의해 정확히 24개월로 고정된다."
        ],
        answer: 0,
        exp: "QBO는 평균 약 28개월 주기로 상층에서 하층으로 **하향 전파**하며, 켈빈파가 서풍을, MRG/중력파가 동풍을 하향 전파시킵니다."
      },
      {
        id: "q-d53-2",
        type: "essay",
        noteRef: "ref-d53-tropics",
        q: "[5급 기출 유형] 적도 $\\beta$-평면 선형 천수방정식에서 $v'=0$ 조건을 적용해 적도 켈빈파의 분산관계식과 남북 진폭 분포를 유도하고, 켈빈파가 동진($c>0$)만 가능한 이유와 QBO에서의 역할을 서술하시오.",
        answer: "1) $v'=0$ 대입 → $\\partial u'/\\partial t = -g\\partial\\eta'/\\partial x$, $\\beta y u' = -g\\partial\\eta'/\\partial y$, $\\partial\\eta'/\\partial t + H_e\\partial u'/\\partial x = 0$.\n2) $\\eta'$ 파동방정식 → $c = \\pm\\sqrt{gH_e}$, $u'=(g/c)\\eta'$. 남북 지균식에 대입·적분 → $\\eta'(y) = \\eta_0\\exp(-\\beta y^2/(2c))$.\n3) $|y|\\to\\infty$에서 유계(적도 포획) 조건은 $c = +\\sqrt{gH_e} > 0$(동진)만 허용.\n4) QBO 역할: 대류권에서 상향 전파된 켈빈파가 서풍 시어층 하단에서 선택 흡수되며 동향 운동량을 전달해 서풍 위상을 하향 전파시킨다.",
        exp: "2011·2015·2024년 5급 기출을 하나로 관통하는 최핵심 유도입니다.",
        rubric: [
          "적도 $\\beta$-평면 천수방정식에 $v'=0$을 대입해 3개 지배식을 정확히 제시했는가?",
          "$c=\\pm\\sqrt{gH_e}$와 $\\eta'(y)=\\eta_0\\exp(-\\beta y^2/(2c))$를 생략 없이 유도했는가?",
          "$|y|\\to\\infty$ 유계 조건으로 동진($c>0$) 유일성을 증명했는가?",
          "QBO에서 서풍 위상 하향 전파 메커니즘과 연결했는가?"
        ]
      }
    ]
  }
];
