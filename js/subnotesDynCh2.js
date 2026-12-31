/**
 * HSPC Corp. 5급 기상직 2차 기상역학 서브노트 — 제2장: 소용돌이도와 순환 역학 (2.1 ~ 2.2)
 * 규격: [5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트
 * 출처: Holton 4판 Ch.4, 7.3.2 + 중급예보관훈련용기술서(대기역학) Ch.8, 10
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_DYN_CH2 = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 2.1 소용돌이도
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-21",
    track: "dyn",
    chapterNo: 2,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "II. 소용돌이도와 순환 역학 — 2.1 소용돌이도",
    title: "2.1 소용돌이도",
    subtitle: "켈빈·비에르크네스 순환정리 · 자연/직각/지균 소용돌이도 · 완전 소용돌이도 방정식 유도 · PVA와 풍하저기압",
    unitWeight: 12,
    planMatchKeywords: ["2.1", "소용돌이도", "순환정리"],
    pastExams: [
      { grade: "5급", year: "'20", label: "해풍 순환정리·1시간 후 풍속", examId: "dyn-ex-21-5a" },
      { grade: "5급", year: "'14", label: "소용돌이도 방정식 항별 의미·근사", examId: "dyn-ex-21-5b" },
      { grade: "임용", year: "'21", label: "자연좌표계 곡률·시어 와도 분해", examId: "dyn-ex-21-im" },
      { grade: "7급", year: "'23", label: "십자판 지균와도·솔레노이드 항", examId: "dyn-ex-21-7a" }
    ],
    topics: [
      {
        id: "t-d21-1",
        title: "2.1.1 순환(Circulation)과 소용돌이도(Vorticity)",
        items: [
          {
            id: "ref-d21-circ",
            heading: "① 켈빈(Kelvin) 순환정리 · 비에르크네스(Bjerknes) 순환정리 · 스토크스 정리",
            definition: "폐곡선 $C$를 따른 유체 속도의 선적분인 {{순환($C = \\oint\\mathbf{V}\\cdot d\\mathbf{l}$)}}은 거시적 회전량이며, 단위면적당 순환인 {{소용돌이도($\\boldsymbol{\\omega} = \\nabla\\times\\mathbf{V}$)}}는 미시적 회전량으로 스토크스 정리에 의해 연결된다.",
            equations: [
              {
                latex: "C = \\oint \\mathbf{V}\\cdot d\\mathbf{l} = \\iint_A (\\nabla\\times\\mathbf{V})\\cdot \\mathbf{n}\\,dA, \\qquad C_a = C + 2\\Omega A_e",
                variables: "C: 상대순환, C_a: 절대순환, A_e = A\\sin\\phi: 적도면 투영면적"
              },
              {
                latex: "\\frac{DC_a}{Dt} = -\\oint \\frac{dp}{\\rho} = -\\oint R_d T\\,d\\ln p \\quad (\\text{Bjerknes 순환정리, 마찰 무시})",
                variables: "-\\oint dp/\\rho = -\\iint (\\nabla\\alpha\\times\\nabla p)\\cdot\\mathbf{n}\\,dA: 솔레노이드(경압) 생성항"
              }
            ],
            mechanisms: [
              "▶ **순압대기($\\rho = \\rho(p)$)에서의 켈빈 정리**: 등압면과 등밀도면이 평행하여 $\\nabla\\alpha\\times\\nabla p = 0$이므로 절대순환 $C_a$가 보존된다($DC_a/Dt = 0$).",
              "▶ **해륙풍(열적 직접순환) 적용 (5급 '20 기출)**: 낮에 육지($T_1$)가 바다($T_2 < T_1$)보다 따뜻하면 등압면($p_0, p_1$) 사이의 순환 변화율은 $\\frac{DC}{Dt} = R_d\\ln(p_0/p_1)(T_1 - T_2) > 0$ (육지 상승·바다 하강·지상 해풍)."
            ],
            derivations: [
              {
                num: "①",
                title: "비에르크네스(Bjerknes) 순환정리 및 해풍 가속도 완전 유도 (5급 '20 기출)",
                steps: [
                  "Step 1. 절대순환 $C_a = \\oint \\mathbf{V}_a\\cdot d\\mathbf{l}$의 물질미분을 취하면 $\\mathbf{V}_a\\cdot d\\mathbf{V}_a = d(\\frac{1}{2}V_a^2)$의 폐곡선 적분은 0이므로:",
                  "$$\\frac{DC_a}{Dt} = \\oint \\frac{D_a\\mathbf{V}_a}{Dt}\\cdot d\\mathbf{l}$$",
                  "Step 2. 관성좌표계 마찰 없는 운동방정식 $\\frac{D_a\\mathbf{V}_a}{Dt} = -\\frac{1}{\\rho}\\nabla p + \\mathbf{g}^*$를 대입한다. 중력 $\\mathbf{g}^* = -\\nabla\\Phi^*$는 보존력이므로 $\\oint \\mathbf{g}^*\\cdot d\\mathbf{l} = 0$:",
                  "$$\\frac{DC_a}{Dt} = -\\oint \\frac{1}{\\rho}\\nabla p\\cdot d\\mathbf{l} = -\\oint \\frac{dp}{\\rho}$$",
                  "Step 3. 이상기체 상태방정식 $1/\\rho = R_d T/p$를 대입해 육지($\\bar{T}_1$)·바다($\\bar{T}_2$) 연직 폐경로($p_0\\to p_1$)를 따라 적분하면:",
                  "$$\\frac{DC}{Dt} = -\\oint R_d T\\,d\\ln p = R_d(\\bar{T}_1 - \\bar{T}_2)\\ln\\left(\\frac{p_0}{p_1}\\right)$$",
                  "Step 4. 폐경로 총길이 $L_{\\text{loop}}$에 대한 평균풍속 $\\bar{V} = C/L_{\\text{loop}}$의 시간변화율은 $\\frac{D\\bar{V}}{Dt} = \\frac{R_d(\\bar{T}_1-\\bar{T}_2)}{L_{\\text{loop}}}\\ln\\left(\\frac{p_0}{p_1}\\right)$."
                ],
                note: "해풍 문제에서 경로 총길이 $L_{\\text{loop}} = 2(L_x + H)$로 나누는 것과 $\\ln(p_0/p_1)$의 부호 방향을 정확히 잡는 것이 5급 계산 문항 만점의 핵심이다."
              }
            ]
          },
          {
            id: "ref-d21-vortdef",
            heading: "② 직각·자연·지균 소용돌이도 및 십자판 유한차분",
            definition: "연직축 중심 회전인 상대소용돌이도 $\\zeta$는 직각좌표계($\\partial v/\\partial x - \\partial u/\\partial y$), 자연좌표계({{곡률항 $V/R_s$ + 시어항 $-\\partial V/\\partial n$}}), 등압 지균근사({{$\\zeta_g = \\frac{1}{f_0}\\nabla_p^2\\Phi$}})로 표현된다.",
            equations: [
              {
                latex: "\\zeta = \\frac{\\partial v}{\\partial x} - \\frac{\\partial u}{\\partial y} = \\frac{V}{R_s} - \\frac{\\partial V}{\\partial n}, \\qquad \\eta = \\zeta + f",
                variables: "V/R_s: 곡률 소용돌이도(기압골 반시계 >0), -\\partial V/\\partial n: 시어 소용돌이도(제트 좌측 >0, 우측 <0), \\eta: 절대소용돌이도"
              },
              {
                latex: "\\zeta_g = \\frac{1}{f_0}\\nabla_p^2\\Phi \\approx \\frac{4}{f_0 d^2}(\\bar{\\Phi} - \\Phi_0), \\qquad \\bar{\\Phi} = \\frac{\\Phi_1+\\Phi_2+\\Phi_3+\\Phi_4}{4}",
                variables: "\\Phi_0: 중심 격자점 지위, \\bar{\\Phi}: 거리 d만큼 떨어진 4방향(동서남북) 평균 지위. 저기압(\\Phi_0 < \\bar{\\Phi})이면 \\zeta_g > 0"
              }
            ],
            mechanisms: [
              "▶ **제트스트림 주변 시어 와도**: 북반구 제트 중심축의 **북쪽(좌측)**은 $\\partial V/\\partial n < 0 \\implies -\\partial V/\\partial n > 0$(양의 저기압성 와도), **남쪽(우측)**은 음의 고기압성 와도이다.",
              "▶ **곡률과 시어의 상쇄**: 제트 우측의 기압골에서는 곡률(+)과 시어(-)가 서로 상쇄되어 실제 와도가 작을 수 있으며, 제트 좌측 기압골에서는 둘이 더해져 극대화된다."
            ]
          }
        ]
      },
      {
        id: "t-d21-2",
        title: "2.1.2 완전 소용돌이도 방정식과 종관규모 근사",
        items: [
          {
            id: "ref-d21-vorteq",
            heading: "① 완전 소용돌이도 방정식 유도, 항별 물리적 의미 및 규모분석",
            definition: "수평 운동방정식의 회전($\\mathbf{k}\\cdot\\nabla\\times$)을 취해 압력경도력을 소거하면 공기덩이의 절대소용돌이도 변화를 지배하는 {{완전 소용돌이도 방정식}}을 얻는다.",
            equations: [
              {
                latex: "\\frac{D(\\zeta + f)}{Dt} = -(\\zeta + f)\\left(\\frac{\\partial u}{\\partial x} + \\frac{\\partial v}{\\partial y}\\right) - \\left(\\frac{\\partial w}{\\partial x}\\frac{\\partial v}{\\partial z} - \\frac{\\partial w}{\\partial y}\\frac{\\partial u}{\\partial z}\\right) + \\frac{1}{\\rho^2}\\left(\\frac{\\partial\\rho}{\\partial x}\\frac{\\partial p}{\\partial y} - \\frac{\\partial\\rho}{\\partial y}\\frac{\\partial p}{\\partial x}\\right)",
                variables: "\\text{우변 제1항: 발산(신장)항},\\; \\text{제2항: 경사(Tilting/Twisting)항},\\; \\text{제3항: 솔레노이드항}"
              },
              {
                latex: "\\frac{\\partial\\zeta}{\\partial t} = -\\mathbf{V}_h\\cdot\\nabla(\\zeta+f) - f\\left(\\frac{\\partial u}{\\partial x}+\\frac{\\partial v}{\\partial y}\\right) \\quad (\\text{종관규모 근사, } \\beta = \\frac{df}{dy})",
                variables: "500\\,\\mathrm{hPa}\\;\\text{무발산 고도}(\\nabla\\cdot\\mathbf{V}_h\\approx 0)\\text{에서는 순압 소용돌이도 보존식 } \\frac{D_h(\\zeta+f)}{Dt} = 0"
              }
            ],
            mechanisms: [
              "▶ **발산(신장)항 $-(\\zeta+f)(\\nabla_h\\cdot\\mathbf{V}_h)$**: 수평 수렴($\\nabla_h\\cdot\\mathbf{V}_h < 0$) 시 공기 기둥이 연직으로 늘어나며 각운동량 보존(피겨스케이터 효과)에 의해 절대소용돌이도가 증가한다. 종관규모 지배 생성항($\\sim 10^{-10}\\,\\mathrm{s^{-2}}$).",
              "▶ **경사(Tilting)항**: 수평 소용돌이도($\\partial u/\\partial z, \\partial v/\\partial z$, 연직 바람시어)가 수평적으로 불균일한 연직속도($\\partial w/\\partial x, \\partial w/\\partial y$)에 의해 연직축으로 기울어져 연직 와도를 생성. 종관규모($\\sim 10^{-11}$)에서는 작으나 **슈퍼셀 토네이도·중규모 대류계에서는 주 생성항**.",
              "▶ **솔레노이드항**: 등압면과 등밀도면이 교차(경압)할 때 생성. 등압좌표계($p$-system)에서는 압력항이 $-\\nabla_p\\Phi$이므로 $\\nabla_p\\times(-\\nabla_p\\Phi) \\equiv 0$이 되어 솔레노이드항이 자동 소거된다!"
            ],
            tables: [
              {
                title: "완전 소용돌이도 방정식 항별 종관규모 분석 (5급 '14 기출)",
                headers: ["항", "수식", "종관규모 크기 ($\\mathrm{s^{-2}}$)", "물리적 역할 및 근사"],
                rows: [
                  ["국지변화 · 수평이류", "$\\partial\\zeta/\\partial t,\\; \\mathbf{V}_h\\cdot\\nabla\\zeta$", "$U^2/L^2 \\sim 10^{-10}$", "1차 지배항 (유지)"],
                  ["행성와도 이류 ($\\beta$-항)", "$v\\beta$", "$U\\beta \\sim 10^{-10}$", "1차 지배항 (로스비파 서진 원인)"],
                  ["연직이류", "$w\\,\\partial\\zeta/\\partial z$", "$WU/(LH) \\sim 10^{-11}$", "종관규모 무시 (전선·대류 유지)"],
                  ["발산항 ($-f\\nabla\\cdot\\mathbf{V}_h$)", "$-f(\\partial u/\\partial x + \\partial v/\\partial y)$", "$f_0 D \\sim 10^{-10}$", "{{종관규모 주 생성항 (유지)}}"],
                  ["상대와도 발산항", "$-\\zeta(\\nabla_h\\cdot\\mathbf{V}_h)$", "$\\sim 10^{-11}$", "종관규모 무시 ($|\\zeta|\\ll f_0$)"],
                  ["경사항 (Tilting)", "$-(\\frac{\\partial w}{\\partial x}\\frac{\\partial v}{\\partial z}-\\frac{\\partial w}{\\partial y}\\frac{\\partial u}{\\partial z})$", "$WU/(LH) \\sim 10^{-11}$", "종관규모 무시 (슈퍼셀 핵심)"],
                  ["솔레노이드항", "$\\rho^{-2}(\\nabla\\rho\\times\\nabla p)_z$", "$\\sim 10^{-11}$", "종관규모 무시 ($p$-좌표계에서 0)"]
                ]
              }
            ],
            derivations: [
              {
                num: "②",
                title: "수평 운동방정식으로부터 완전 소용돌이도 방정식 유도 (5급 '14 기출)",
                steps: [
                  "Step 1. 마찰 없는 $x, y$ 운동방정식을 준비한다:",
                  "$$\\frac{\\partial u}{\\partial t} + u\\frac{\\partial u}{\\partial x} + v\\frac{\\partial u}{\\partial y} + w\\frac{\\partial u}{\\partial z} - fv = -\\frac{1}{\\rho}\\frac{\\partial p}{\\partial x}$$",
                  "$$\\frac{\\partial v}{\\partial t} + u\\frac{\\partial v}{\\partial x} + v\\frac{\\partial v}{\\partial y} + w\\frac{\\partial v}{\\partial z} + fu = -\\frac{1}{\\rho}\\frac{\\partial p}{\\partial y}$$",
                  "Step 2. $\\frac{\\partial}{\\partial x}(y\\text{-식}) - \\frac{\\partial}{\\partial y}(x\\text{-식})$을 취하고 $\\zeta = \\partial v/\\partial x - \\partial u/\\partial y$, $\\frac{Df}{Dt} = v\\frac{\\partial f}{\\partial y}$로 묶는다:",
                  "$$\\frac{\\partial\\zeta}{\\partial t} + u\\frac{\\partial\\zeta}{\\partial x} + v\\frac{\\partial\\zeta}{\\partial y} + w\\frac{\\partial\\zeta}{\\partial z} + v\\frac{\\partial f}{\\partial y} + (\\zeta+f)\\left(\\frac{\\partial u}{\\partial x}+\\frac{\\partial v}{\\partial y}\\right) + \\left(\\frac{\\partial w}{\\partial x}\\frac{\\partial v}{\\partial z}-\\frac{\\partial w}{\\partial y}\\frac{\\partial u}{\\partial z}\\right) = \\frac{1}{\\rho^2}\\left(\\frac{\\partial\\rho}{\\partial x}\\frac{\\partial p}{\\partial y}-\\frac{\\partial\\rho}{\\partial y}\\frac{\\partial p}{\\partial x}\\right)$$",
                  "Step 3. 좌변 앞 5개 항을 $\\frac{D(\\zeta+f)}{Dt}$로 정리하면 완전 소용돌이도 방정식이 완성된다."
                ],
                note: "등압좌표계($p$-system)에서는 기압경도력이 $-\\nabla_p\\Phi$이므로 우변 솔레노이드항이 정확히 0이 되고, 발산항은 $+(\\zeta+f)\\frac{\\partial\\omega}{\\partial p}$로 표현된다."
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d21-1",
        type: "mcq",
        noteRef: "ref-d21-vorteq",
        q: "등압($p$) 좌표계에서 소용돌이도 방정식을 유도할 때 솔레노이드항이 사라지는 수학적 이유는?",
        choices: [
          "등압면 수평 기압경도력이 $-\\nabla_p\\Phi$의 순수 경도 벡터이므로 회전($\\nabla_p\\times\\nabla_p\\Phi$)이 항등적으로 0이기 때문이다.",
          "등압좌표계에서는 밀도가 항상 일정하다고 가정하기 때문이다.",
          "등압좌표계에서는 수평발산이 항상 0이기 때문이다.",
          "정역학 근사에서는 연직속도 $\\omega$가 0이기 때문이다."
        ],
        answer: 0,
        exp: "임의의 스칼라장 $\\Phi$의 경도에 대한 회전($\\nabla\\times\\nabla\\Phi$)은 항등적으로 0입니다."
      },
      {
        id: "q-d21-2",
        type: "essay",
        noteRef: "ref-d21-circ",
        q: "[5급 기출 유형] 비에르크네스(Bjerknes) 순환정리를 유도하고, 이를 낮 동안의 해풍 순환(육지 평균기온 $T_1$, 바다 평균기온 $T_2$, $p_0\\to p_1$)에 적용하여 평균풍속 가속도 식을 도출하시오.",
        answer: "1) $DC_a/Dt = \\oint (D_a\\mathbf{V}_a/Dt)\\cdot d\\mathbf{l} = -\\oint dp/\\rho = -\\oint R_d T\\,d\\ln p$ (중력은 보존력이므로 폐적분 0).\n2) 육지 상승·바다 하강 폐경로 적분 시 $DC/Dt = R_d(\\bar{T}_1 - \\bar{T}_2)\\ln(p_0/p_1) > 0$.\n3) 폐경로 총길이 $L$에 대해 평균풍속 가속도 $D\\bar{V}/Dt = \\frac{R_d(\\bar{T}_1-\\bar{T}_2)}{L}\\ln(p_0/p_1)$.",
        exp: "2020년 5급 기출(20-5D-01)의 핵심 유도입니다.",
        rubric: [
          "절대순환의 물질미분에서 $\\oint \\mathbf{g}^*\\cdot d\\mathbf{l}=0$ 소거 과정을 명시했는가?",
          "솔레노이드항 $-\\oint dp/\\rho = -\\oint R_d T d\\ln p$를 정확히 도출했는가?",
          "육지·바다 온도차($\\bar{T}_1-\\bar{T}_2$)와 기압비 $\\ln(p_0/p_1)$로 순환변화율을 유도했는가?",
          "경로 총길이 $L$로 나누어 평균풍속 변화율을 정확히 표현했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2.2 위치 소용돌이도와 천수방정식
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-22",
    track: "dyn",
    chapterNo: 2,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "II. 소용돌이도와 순환 역학 — 2.2 위치 소용돌이도와 천수방정식",
    title: "2.2 위치와도·천수방정식",
    subtitle: "천수방정식 & Rossby PV(산맥 서풍/동풍 궤적) · Ertel PV 보존 유도 · 비단열 PV 재분포 · Hoskins PV 모델",
    unitWeight: 12,
    planMatchKeywords: ["2.2", "위치 소용돌이도", "천수방정식", "PV", "Ertel"],
    pastExams: [
      { grade: "5급", year: "'25", label: "Ertel PV 규모분석·권계면 접힘", examId: "dyn-ex-22-5a" },
      { grade: "5급", year: "'23", label: "천수 PV 유도·지형 로스비파", examId: "dyn-ex-22-5b" },
      { grade: "5급", year: "'08", label: "PV 보존 산맥 위 동풍·서풍 궤적", examId: "dyn-ex-22-5c" },
      { grade: "임용", year: "'22", label: "잠열 방출에 따른 연직 PV 재분포", examId: "dyn-ex-22-im" }
    ],
    topics: [
      {
        id: "t-d22-1",
        title: "2.2.1 천수방정식과 천수 위치소용돌이도 (Rossby PV)",
        items: [
          {
            id: "ref-d22-swpv",
            heading: "① 천수방정식계, 천수 PV 보존 유도 및 산맥 위 서풍 vs 동풍 궤적",
            definition: "수평규모가 유체 깊이보다 훨씬 크고($L\\gg H$) 밀도가 균일한 비압축성·정역학 유체층을 기술하는 {{천수방정식(Shallow Water Equations)}}에서 절대소용돌이도와 유체 깊이의 비인 {{천수 위치소용돌이도($(\\zeta+f)/H$)}}가 보존된다.",
            equations: [
              {
                latex: "\\frac{D\\mathbf{V}_h}{Dt} + f\\mathbf{k}\\times\\mathbf{V}_h = -g\\nabla_h(h + h_B), \\qquad \\frac{DH}{Dt} + H\\left(\\frac{\\partial u}{\\partial x}+\\frac{\\partial v}{\\partial y}\\right) = 0",
                variables: "H = h(x,y,t) - h_B(x,y): 유체 기둥 두께, h_B: 바닥 지형 고도"
              },
              {
                latex: "\\frac{D}{Dt}\\left(\\frac{\\zeta + f}{H}\\right) = 0 \\quad (\\text{천수 위치소용돌이도 보존칙})",
                variables: "\\text{산맥 상승}(H\\downarrow) \\implies \\zeta+f\\downarrow\\;(\\text{고기압성 곡률}), \\quad \\text{풍하측 하강}(H\\uparrow) \\implies \\zeta+f\\uparrow\\;(\\text{저기압성 곡률})"
              }
            ],
            mechanisms: [
              "▶ **서풍이 남북 산맥(로키·티베트)을 넘을 때 (5급 '08, '09, '23 기출)**: 산맥 진입 시 $H\\downarrow \\implies \\zeta$ 감소(시계방향 편향, 남하) → 남하로 $f\\downarrow$되므로 산맥 정상 통과 후 $H\\uparrow$와 맞물려 $\\zeta$ 급증 → 풍하측에 **풍하 기압골(Lee Trough)** 형성 후 북상·남하를 반복하는 **정상 지형성 로스비파** 형성.",
              "▶ **동풍이 산맥을 넘을 때**: 산맥 진입 시 $H\\downarrow \\implies$ 시계방향 편향(**북상**) → $f\\uparrow$로 $\\zeta$가 더욱 급감해 다시 남하하여 원래 위도로 복귀 → **파동이 형성되지 않고 국지적 고기압성 마루만 형성** 후 직진(비대칭성!)."
            ],
            derivations: [
              {
                num: "①",
                title: "천수방정식계로부터 천수 위치소용돌이도 보존칙 유도 (5급 '23 기출)",
                steps: [
                  "Step 1. 천수 운동방정식의 회전을 취해 천수 소용돌이도 방정식을 얻는다(밀도 균일·수평풍 연직균일이므로 경사항·솔레노이드항 = 0):",
                  "$$\\frac{D(\\zeta+f)}{Dt} = -(\\zeta+f)(\\nabla_h\\cdot\\mathbf{V}_h)$$",
                  "Step 2. 천수 연속방정식 $\\frac{DH}{Dt} + H(\\nabla_h\\cdot\\mathbf{V}_h) = 0$에서 발산항을 정리한다:",
                  "$$-(\\nabla_h\\cdot\\mathbf{V}_h) = \\frac{1}{H}\\frac{DH}{Dt}$$",
                  "Step 3. Step 2를 Step 1에 대입한다:",
                  "$$\\frac{D(\\zeta+f)}{Dt} = \\frac{\\zeta+f}{H}\\frac{DH}{Dt} \\implies \\frac{1}{H}\\frac{D(\\zeta+f)}{Dt} - \\frac{\\zeta+f}{H^2}\\frac{DH}{Dt} = 0$$",
                  "Step 4. 몫의 미분법으로 묶으면:",
                  "$$\\frac{D}{Dt}\\left(\\frac{\\zeta+f}{H}\\right) = 0$$"
                ],
                note: "5급 '09 기출(티베트 고원 공기 기둥 상대와도 계산)에서는 $(\\zeta_1+f_1)/H_1 = (\\zeta_2+f_2)/H_2$에 초기 $\\zeta_1, f_1, H_1$과 이동 후 $f_2, H_2$를 대입해 $\\zeta_2$를 직접 산출한다."
              }
            ]
          }
        ]
      },
      {
        id: "t-d22-2",
        title: "2.2.2 에르텔 위치소용돌이도(Ertel PV)와 PV 사고법(Hoskins 모델)",
        items: [
          {
            id: "ref-d22-ertel",
            heading: "① Ertel PV 정의·보존성·역산성 · 비단열 PV 재분포 · 역학적 권계면",
            definition: "연속 성층 대기에서 단열·비마찰 운동 시 보존되는 {{에르텔 위치소용돌이도(Ertel PV)}}는 등온위면($\\theta$) 좌표계에서 절대소용돌이도와 정적안정도의 곱으로 표현되며, 역산성(Invertibility)을 통해 전 대기장($\\mathbf{V}, T, p$)을 복원할 수 있다.",
            equations: [
              {
                latex: "P = \\frac{1}{\\rho}(\\boldsymbol{\\omega}_a\\cdot\\nabla\\theta) \\approx -g(\\zeta_\\theta + f)\\frac{\\partial\\theta}{\\partial p} \\quad [\\text{단위: } 1\\,\\mathrm{PVU} = 10^{-6}\\,\\mathrm{K\\,m^2\\,kg^{-1}\\,s^{-1}}]",
                variables: "\\zeta_\\theta: 등온위면 상대소용돌이도, -g\\partial\\theta/\\partial p > 0: 정적안정도. \\text{대류권 } P \\sim 0.3\\text{--}1\\,\\mathrm{PVU}, \\text{ 성층권 } P \\ge 2\\,\\mathrm{PVU}"
              },
              {
                latex: "\\frac{DP}{Dt} = -g(\\zeta_\\theta+f)\\frac{\\partial\\dot{\\theta}}{\\partial p} + g\\mathbf{k}\\cdot\\left(\\frac{\\partial\\mathbf{V}}{\\partial p}\\times\\nabla_\\theta\\dot{\\theta}\\right) - g\\frac{\\partial\\theta}{\\partial p}(\\mathbf{k}\\cdot\\nabla_\\theta\\times\\mathbf{F}_r)",
                variables: "\\dot{\\theta} = D\\theta/Dt: 비단열 가열률. \\text{제1항: 연직 비단열 가열 경도에 의한 PV 생성/소멸}"
              }
            ],
            mechanisms: [
              "▶ **역학적 권계면(Dynamical Tropopause)과 권계면 접힘 (5급 '25 기출)**: 성층권은 정적안정도($-\\partial\\theta/\\partial p$)가 매우 커서 **1.5~2.0 PVU** 등치면을 역학적 권계면으로 정의한다. 상층 제트 전면에서 성층권 고PV·건조 공기가 대류권 중층까지 침투(Dry Intrusion / Tropopause Folding)하면 수증기 영상에서 **암역(Dark Band)**으로 포착된다.",
              "▶ **잠열 방출($\\dot{\\theta}>0$)에 의한 연직 PV 재분포**: 구름 중층에서 최대 잠열 가열($\\dot{\\theta}_{\\max}$)이 발생하면, 최대 가열 고도 **하층**에서는 $\\partial\\dot{\\theta}/\\partial p < 0 \\implies DP/Dt > 0$ (**양의 PV 생성 → 하층 저기압성 순환 강화**), **상층**에서는 $\\partial\\dot{\\theta}/\\partial p > 0 \\implies DP/Dt < 0$ (**음의 PV 생성 → 상층 고기압성 발산 강화**).",
              "▶ **Hoskins PV 개념모델 (상·하층 PV 위상결합)**: 상층 양의 PV 아노말리(권계면 하강)가 하층 온난 아노말리(지표 저기압성 순환 유도)의 **서쪽**에 위치할 때, 서로의 유도 순환이 상대를 증폭(상호 위상고정, Phase Locking)시키며 온대저기압이 폭발적으로 발달한다.",
              "▶ **선형 천수 지균조절(댐 붕괴)** [11-5D-03][20-5D-02]: 섭동 PV 보존 $\\frac{\\partial}{\\partial t}(\\zeta-f\\frac{\\eta}{H})=0 \\Rightarrow \\frac{\\partial^2\\eta}{\\partial x^2}-\\frac{\\eta}{L_R^2}=0$ (로스비 변형반경 $L_R=\\sqrt{gH}/f$). 계단 수위 $\\eta_0$ 붕괴 후 $\\eta(x)=\\pm\\eta_0(1-e^{-|x|/L_R})$, 방출 PE 중 $1/3$은 지균류 KE, $2/3$는 관성중력파 전파.",
              "▶ **장애물 통과 순압유체·경사면 폭풍** [26-5D-02]: 선형화 천수방정식 외부중력파($c=\\sqrt{gH}$)와 $Fr=U/\\sqrt{gH}$ 기준 아임계/초임계 천이 및 풍하측 수력도약으로 경사면 폭풍 발생."
            ],
            tables: [
              {
                title: "양의 PV 아노말리 vs 음의 PV 아노말리 유도 대기 구조 (역산성 원리)",
                headers: ["구분", "순환 (바람장)", "등온위면($\\theta$) 변형", "내부 온도 및 정적안정도"],
                rows: [
                  ["양의 PV 아노말리 ($P'>0$)", "{{저기압성(반시계) 순환}}", "아노말리 내부로 등온위면 **압축**(하층 융기·상층 침강)", "내부 정적안정도 증가 / 하층 한랭·상층 온난"],
                  ["음의 PV 아노말리 ($P'<0$)", "{{고기압성(시계) 순환}}", "아노말리 내부로 등온위면 **팽창**(하층 침강·상층 융기)", "내부 정적안정도 감소 / 하층 온난·상층 한랭"]
                ]
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d22-1",
        type: "mcq",
        noteRef: "ref-d22-ertel",
        q: "대류권 중층(500hPa)에서 응결 잠열 방출이 최대($\\dot{\\theta}_{\\max} > 0$)일 때, 비단열 PV 경향식에 따른 하층(850hPa)과 상층(250hPa)의 PV 변화로 옳은 것은?",
        choices: [
          "하층(850hPa)은 양(+)의 PV가 생성되고, 상층(250hPa)은 음(-)의 PV가 생성된다.",
          "하층과 상층 모두 양(+)의 PV가 생성된다.",
          "하층은 음(-)의 PV가 생성되고, 상층은 양(+)의 PV가 생성된다.",
          "잠열 방출은 정적안정도만 바꾸므로 PV는 보존된다."
        ],
        answer: 0,
        exp: "$DP/Dt \\approx -g(\\zeta_\\theta+f)(\\partial\\dot{\\theta}/\\partial p)$. 가열 최대 고도 아래(하층)에서는 기압 증가(하향) 시 $\\dot{\\theta}$가 감소하므로 $\\partial\\dot{\\theta}/\\partial p < 0 \\implies DP/Dt > 0$, 상층에서는 $\\partial\\dot{\\theta}/\\partial p > 0 \\implies DP/Dt < 0$입니다."
      },
      {
        id: "q-d22-2",
        type: "essay",
        noteRef: "ref-d22-swpv",
        q: "[5급 기출 유형] 천수 위치소용돌이도 보존식을 유도하고, 북반구에서 서풍과 동풍이 각각 남북으로 뻗은 산맥을 통과할 때의 궤적 차이를 $\\beta$-효과와 연결하여 설명하시오.",
        answer: "1) 천수 와도식 $D(\\zeta+f)/Dt = -(\\zeta+f)\\nabla\\cdot\\mathbf{V}_h$와 연속식 $\\nabla\\cdot\\mathbf{V}_h = -(1/H)DH/Dt$ 결합 → $D/Dt[(\\zeta+f)/H] = 0$.\n2) 서풍: 산맥 상승($H\\downarrow$) → $\\zeta\\downarrow$(시계 편향, 남하) → $f\\downarrow$ → 풍하 하강($H\\uparrow$) 시 $\\zeta$ 크게 양(+)으로 전환(풍하저기압골) → 북상·남하 반복(지형성 로스비파).\n3) 동풍: 산맥 상승($H\\downarrow$) → $\\zeta\\downarrow$(시계 편향, 북상) → $f\\uparrow$로 $\\zeta$ 더욱 감소 → 다시 남하하여 원래 위도 복귀(파동 미발생, 국지 마루만 형성).",
        exp: "2008·2009·2023년 5급 기출의 정석 답안 구조입니다.",
        rubric: [
          "천수 와도방정식과 연속방정식을 결합해 $D/Dt[(\\zeta+f)/H]=0$을 유도했는가?",
          "서풍 통과 시 $H\\downarrow \\to$ 남하($f\\downarrow$) $\\to$ 풍하측 저기압골 및 로스비파 형성을 설명했는가?",
          "동풍 통과 시 $H\\downarrow \\to$ 북상($f\\uparrow$) $\\to$ 국지 마루 후 직진(비대칭성)을 대비했는가?",
          "행성와도 남북경도($\\beta$-효과)의 복원력/비복원력 차이를 명확히 서술했는가?"
        ]
      }
    ]
  }
];
