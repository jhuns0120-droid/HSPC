/**
 * HSPC Corp. 5급 기상직 2차 기상역학 서브노트 — 제4장: 종관규모 및 준지균(QG) 이론 (4.1 ~ 4.3)
 * 규격: [5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트
 * 출처: Holton 4판 Ch.6, 9.1~9.3, 9.6 + 중급예보관훈련용기술서(대기역학) Ch.6, 7.4~7.6, 12, 13.2
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_DYN_CH4 = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 4.1 준지균 방정식계 도출
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-41",
    track: "dyn",
    chapterNo: 4,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "IV. 종관규모 및 준지균(QG) 이론 — 4.1 준지균 방정식계 도출",
    title: "4.1 준지균 방정식계",
    subtitle: "QG 근사 가정 · QG 운동/소용돌이도/열역학 방정식 · QGPV(q) 보존식 완전 유도 · 상하부 경계조건",
    unitWeight: 12,
    planMatchKeywords: ["4.1", "준지균", "QG", "QGPV"],
    pastExams: [
      { grade: "5급", year: "'24", label: "상층 제트 QG 운동식·2차순환", examId: "dyn-ex-41-5a" },
      { grade: "5급", year: "'22", label: "500hPa 지균풍 변화·온도풍 2차순환", examId: "dyn-ex-41-5b" },
      { grade: "5급", year: "'12", label: "QGPV 선형화·행성파 연직전파", examId: "dyn-ex-41-5c" },
      { grade: "7급", year: "'23", label: "QG 근사 가정·정적안정도 σ", examId: "dyn-ex-41-7a" }
    ],
    topics: [
      {
        id: "t-d41-1",
        title: "4.1.1 준지균(Quasi-Geostrophic) 근사 가정과 지배방정식계",
        items: [
          {
            id: "ref-d41-qgset",
            heading: "① QG 근사의 4대 핵심 가정과 QG 운동·소용돌이도·열역학 방정식",
            definition: "중위도 종관규모($Ro \\sim 0.1 \\ll 1$)에서 수평 속도를 지균풍($\\mathbf{V}_g$)과 비지균풍($\\mathbf{V}_a$, $|\\mathbf{V}_a|\\sim Ro|\\mathbf{V}_g|$)으로 분해하여, 가속도·이류에는 $\\mathbf{V}_g$만 쓰고 **수평발산(연직운동 $\\omega$)에는 반드시 비지균풍 $\\mathbf{V}_a$를 보존**하는 1차 근사 방정식계.",
            equations: [
              {
                latex: "\\frac{D_g \\mathbf{V}_g}{Dt} = -f_0\\mathbf{k}\\times\\mathbf{V}_a - \\beta y\\,\\mathbf{k}\\times\\mathbf{V}_g, \\qquad \\frac{D_g}{Dt} \\equiv \\frac{\\partial}{\\partial t} + u_g\\frac{\\partial}{\\partial x} + v_g\\frac{\\partial}{\\partial y}",
                variables: "f = f_0 + \\beta y\\;(\\beta\\text{-평면}),\\; \\mathbf{V}_g = \\frac{1}{f_0}\\mathbf{k}\\times\\nabla_p\\Phi\\;(\\nabla_p\\cdot\\mathbf{V}_g = 0)"
              },
              {
                latex: "\\frac{D_g \\zeta_g}{Dt} + v_g\\beta = f_0\\frac{\\partial\\omega}{\\partial p} \\quad (\\text{QG 소용돌이도 방정식, } \\zeta_g = \\frac{1}{f_0}\\nabla^2\\Phi)",
                variables: "-f_0\\nabla_p\\cdot\\mathbf{V}_a = f_0\\frac{\\partial\\omega}{\\partial p}: \\text{비지균 수렴/발산에 의한 지균와도 신장/압축}"
              },
              {
                latex: "\\frac{D_g}{Dt}\\left(-\\frac{\\partial\\Phi}{\\partial p}\\right) - \\sigma(p)\\omega = \\frac{\\kappa J}{p}, \\qquad \\sigma(p) \\equiv -\\frac{R_d T_0}{p\\theta_0}\\frac{d\\theta_0}{dp} > 0",
                variables: "\\sigma(p): \\text{기압 } p\\text{만의 함수인 기준 정적안정도 파라미터},\\; \\kappa = R_d/c_p"
              }
            ],
            mechanisms: [
              "▶ **QG 근사의 4대 필수 가정**: (1) $Ro \\ll 1$, (2) $\\beta$-평면 근사 ($|\\beta y| \\ll f_0$, 즉 $L/a \\ll 1$), (3) 정적안정도 $\\sigma = \\sigma(p)$는 수평 균일(시간·수평좌표 무관), (4) 연직이류($\\omega\\partial/\\partial p$)는 운동·와도식에서 무시하나 **열역학식의 단열냉각항 $-\\sigma\\omega$는 반드시 유지**.",
              "▶ **온도풍 균형 유지 메커니즘 (5급 '22, '24 기출)**: 지균풍 이류에 의해 지균와도와 수평 온도경도가 변하면 온도풍 균형이 깨지려는 경향이 생기며, 이를 즉각 복구하기 위해 **비지균 2차순환($\\mathbf{V}_a, \\omega$)**이 유도된다.",
              "▶ **상층 제트 QG 수평운동방정식과 2차 순환** [22-5D-02][24-5D-02]: 500hPa 지위고도·지균풍 이류로 온도풍 균형이 깨지면 QG 수평운동방정식($D_g\\mathbf{V}_g/Dt=-f_0\\mathbf{k}\\times\\mathbf{V}_a$)의 비지균 2차 순환($\\mathbf{V}_a,\\omega$)이 연직시어·수평온도경도를 동시 복원한다."
            ]
          },
          {
            id: "ref-d41-qgpv",
            heading: "② 준지균 위치소용돌이도(QGPV, $q$) 보존식 유도 및 경계조건",
            definition: "QG 소용돌이도 방정식과 QG 열역학 방정식에서 연직속도 $\\omega$를 소거하면 단일 종속변수 $\\Phi$(또는 $\\psi = \\Phi/f_0$)에 대한 **준지균 위치소용돌이도($q$) 보존방정식**이 도출된다.",
            equations: [
              {
                latex: "\\frac{D_g q}{Dt} = 0 \\;(\\text{단열, } J=0), \\qquad q \\equiv \\frac{1}{f_0}\\nabla^2\\Phi + f + \\frac{\\partial}{\\partial p}\\left(\\frac{f_0}{\\sigma}\\frac{\\partial\\Phi}{\\partial p}\\right)",
                variables: "\\frac{1}{f_0}\\nabla^2\\Phi: \\text{상대 지균와도},\\; f = f_0+\\beta y: \\text{행성와도},\\; \\frac{\\partial}{\\partial p}\\left(\\frac{f_0}{\\sigma}\\frac{\\partial\\Phi}{\\partial p}\\right): \\text{신장(Stretching) 와도}"
              }
            ],
            derivations: [
              {
                num: "①",
                title: "QG 소용돌이도식 + QG 열역학식 결합을 통한 QGPV($q$) 보존식 완전 유도",
                steps: [
                  "Step 1. 단열($J=0$) QG 열역학 방정식을 $\\omega$에 대해 정리한다:",
                  "$$\\omega = -\\frac{1}{\\sigma}\\frac{D_g}{Dt}\\left(\\frac{\\partial\\Phi}{\\partial p}\\right)$$",
                  "Step 2. 양변에 $f_0\\frac{\\partial}{\\partial p}$를 취한다. 이때 $\\frac{\\partial \\mathbf{V}_g}{\\partial p} = \\frac{1}{f_0}\\mathbf{k}\\times\\nabla_p(\\frac{\\partial\\Phi}{\\partial p})$는 $\\nabla_p(\\frac{\\partial\\Phi}{\\partial p})$에 **수직**이므로:",
                  "$$\\frac{\\partial\\mathbf{V}_g}{\\partial p}\\cdot\\nabla_p\\left(\\frac{\\partial\\Phi}{\\partial p}\\right) \\equiv 0 \\implies \\frac{\\partial}{\\partial p}\\left[\\frac{D_g}{Dt}\\left(\\frac{\\partial\\Phi}{\\partial p}\\right)\\right] = \\frac{D_g}{Dt}\\left(\\frac{\\partial^2\\Phi}{\\partial p^2}\\right)$$",
                  "Step 3. 따라서 $f_0\\frac{\\partial\\omega}{\\partial p} = -\\frac{D_g}{Dt}\\left[\\frac{\\partial}{\\partial p}\\left(\\frac{f_0}{\\sigma}\\frac{\\partial\\Phi}{\\partial p}\\right)\\right]$가 된다.",
                  "Step 4. 이를 QG 소용돌이도 방정식 $\\frac{D_g}{Dt}\\left(\\frac{1}{f_0}\\nabla^2\\Phi + f\\right) = f_0\\frac{\\partial\\omega}{\\partial p}$에 대입해 좌변으로 이항하면:",
                  "$$\\frac{D_g}{Dt}\\left[\\frac{1}{f_0}\\nabla^2\\Phi + f + \\frac{\\partial}{\\partial p}\\left(\\frac{f_0}{\\sigma}\\frac{\\partial\\Phi}{\\partial p}\\right)\\right] = \\frac{D_g q}{Dt} = 0$$"
                ],
                note: "Step 2의 직교성($\\partial\\mathbf{V}_g/\\partial p \\perp \\nabla_p(\\partial\\Phi/\\partial p)$)으로 인해 비선형 교차항이 정확히 0으로 소거되는 과정이 QGPV 유도의 핵심 포인트다!"
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d41-1",
        type: "mcq",
        noteRef: "ref-d41-qgpv",
        q: "준지균 위치소용돌이도 $q = \\frac{1}{f_0}\\nabla^2\\Phi + f + \\frac{\\partial}{\\partial p}\\left(\\frac{f_0}{\\sigma}\\frac{\\partial\\Phi}{\\partial p}\\right)$의 유도 과정에서 $\\frac{\\partial}{\\partial p}\\left[\\mathbf{V}_g\\cdot\\nabla_p\\left(\\frac{\\partial\\Phi}{\\partial p}\\right)\\right] = \\mathbf{V}_g\\cdot\\nabla_p\\left(\\frac{\\partial^2\\Phi}{\\partial p^2}\\right)$로 단순화되는 수학적 이유는?",
        choices: [
          "온도풍 $\\partial\\mathbf{V}_g/\\partial p$가 수평 온도경도(즉 $\\nabla_p(\\partial\\Phi/\\partial p)$)에 항상 수직이므로 내적이 0이기 때문이다.",
          "지균풍은 고도에 따라 변하지 않는다고 가정했기 때문이다.",
          "정적안정도 $\\sigma$가 기압에 무관한 상수이기 때문이다.",
          "수평발산 $\\nabla_p\\cdot\\mathbf{V}_a = 0$이기 때문이다."
        ],
        answer: 0,
        exp: "$\\partial\\mathbf{V}_g/\\partial p = \\frac{1}{f_0}\\mathbf{k}\\times\\nabla_p(\\partial\\Phi/\\partial p)$이므로 $\\nabla_p(\\partial\\Phi/\\partial p)$와의 내적은 항등적으로 0입니다."
      },
      {
        id: "q-d41-2",
        type: "essay",
        noteRef: "ref-d41-qgpv",
        q: "[5급 기출 유형] 준지균 소용돌이도 방정식과 준지균 열역학 방정식으로부터 단열 조건($J=0$)의 준지균 위치소용돌이도($q$) 보존 방정식을 유도하고, $q$를 구성하는 3개 항의 물리적 의미를 설명하시오.",
        answer: "1) QG 열역학식 $\\omega = -\\frac{1}{\\sigma}\\frac{D_g}{Dt}(\\frac{\\partial\\Phi}{\\partial p})$에 $f_0\\partial/\\partial p$를 적용하고 온도풍 직교성($\\partial\\mathbf{V}_g/\\partial p \\cdot \\nabla_p(\\partial\\Phi/\\partial p)=0$)을 이용해 $f_0\\partial\\omega/\\partial p = -\\frac{D_g}{Dt}[\\frac{\\partial}{\\partial p}(\\frac{f_0}{\\sigma}\\frac{\\partial\\Phi}{\\partial p})]$ 도출.\n2) QG 와도식 대입 → $D_g q/Dt = 0$, $q = \\frac{1}{f_0}\\nabla^2\\Phi + f + \\frac{\\partial}{\\partial p}(\\frac{f_0}{\\sigma}\\frac{\\partial\\Phi}{\\partial p})$.\n3) 3항 의미: 상대 지균와도 + 행성와도 + 공기 기둥 연직 신장(정적안정도 변화)에 의한 와도.",
        exp: "4.1장 QG 이론의 정점이자 5급 최빈출 유도 문항입니다.",
        rubric: [
          "QG 소용돌이도 방정식과 QG 열역학 방정식을 정확히 제시했는가?",
          "온도풍 직교성을 이용해 미분 연산자 교환($\\partial/\\partial p$와 $D_g/Dt$)을 증명했는가?",
          "QGPV $q$의 3개 항(상대와도·행성와도·신장항)을 정확히 도출했는가?",
          "각 항의 물리적 의미와 상·하부 경계조건을 함께 언급했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 4.2 오메가 및 지위경향방정식
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-42",
    track: "dyn",
    chapterNo: 4,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "IV. 종관규모 및 준지균(QG) 이론 — 4.2 오메가 및 지위경향방정식",
    title: "4.2 오메가·지위경향방정식",
    subtitle: "지위경향(χ) 방정식 · 전통적 QG 오메가 방정식(상쇄·갈릴리안 비불변성) · Q-벡터 유도 & 2차순환 진단",
    unitWeight: 13,
    planMatchKeywords: ["4.2", "오메가", "지위경향", "Q-벡터", "Q벡터"],
    pastExams: [
      { grade: "5급", year: "'25", label: "QG 지위경향·오메가 항별·연직분포", examId: "dyn-ex-42-5a" },
      { grade: "5급", year: "'18", label: "Q-벡터 오메가·2차순환·온도풍", examId: "dyn-ex-42-5b" },
      { grade: "5급", year: "'16", label: "QG 오메가 방정식 항별 의미", examId: "dyn-ex-42-5c" },
      { grade: "임용", year: "'23", label: "Q-벡터 수렴과 상승류 판별", examId: "dyn-ex-42-im" }
    ],
    topics: [
      {
        id: "t-d42-1",
        title: "4.2.1 지오퍼텐셜 경향방정식($\\chi$) & 전통적 QG 오메가($\\omega$) 방정식",
        items: [
          {
            id: "ref-d42-chi-omega",
            heading: "① 지위경향($\\chi$) 방정식과 전통적 오메가($\\omega$) 방정식의 유도 및 한계",
            definition: "QG 소용돌이도식과 열역학식에서 **$\\omega$를 소거**하면 기압계 발달·이동을 예보하는 {{지위경향방정식($\\chi = \\partial\\Phi/\\partial t$)}}을, **$\\partial\\Phi/\\partial t$를 소거**하면 단일 시각 지위장만으로 연직운동을 진단하는 {{QG 오메가($\\omega$) 방정식}}을 얻는다.",
            equations: [
              {
                latex: "\\left[\\nabla^2 + \\frac{f_0^2}{\\sigma}\\frac{\\partial^2}{\\partial p^2}\\right]\\chi = -f_0\\mathbf{V}_g\\cdot\\nabla\\left(\\frac{1}{f_0}\\nabla^2\\Phi + f\\right) - \\frac{f_0^2}{\\sigma}\\frac{\\partial}{\\partial p}\\left[-\\mathbf{V}_g\\cdot\\nabla\\left(-\\frac{\\partial\\Phi}{\\partial p}\\right)\\right]",
                variables: "\\chi = \\frac{\\partial\\Phi}{\\partial t}: 지위경향(\\text{좌변 } \\mathcal{L}(\\chi) \\propto -\\chi).\\; \\text{우변 ①: 절대와도 이류(파동 이동)},\\; \\text{②: 차등 온도이류(발달/깊어짐)}"
              },
              {
                latex: "\\left[\\nabla^2 + \\frac{f_0^2}{\\sigma}\\frac{\\partial^2}{\\partial p^2}\\right]\\omega = \\frac{f_0}{\\sigma}\\frac{\\partial}{\\partial p}\\left[\\mathbf{V}_g\\cdot\\nabla\\left(\\frac{1}{f_0}\\nabla^2\\Phi + f\\right)\\right] + \\frac{1}{\\sigma}\\nabla^2\\left[\\mathbf{V}_g\\cdot\\nabla\\left(-\\frac{\\partial\\Phi}{\\partial p}\\right)\\right]",
                variables: "\\text{좌변 } \\propto -\\omega\\;(\\text{상승 } \\omega<0 \\iff \\text{우변} > 0).\\; \\text{우변 ①: 차등 절대와도 이류},\\; \\text{우변 ②: 온도이류 라플라시안}"
              }
            ],
            mechanisms: [
              "▶ **지위경향방정식 물리 해석 (5급 '25 기출)**: 좌변 연산자 $\\mathcal{L}(\\chi) \\propto -\\chi$이므로, ① **양의 와도이류(PVA)**가 있는 기압골 동쪽에서는 $\\chi < 0$ (지위고도 하강 → **기압골 동진**), ② **하층 온난이류·상층 한랭이류**(즉 고도에 따라 온난이류 감소) 시 지상 저기압 중심 지위고도 하강 → **경압 발달(깊어짐)**.",
              "▶ **전통적 오메가 방정식 상승($\\omega<0$) 조건**: ① 고도가 높아질수록 양의 와도이류(PVA)가 증가(예: 상층 기압골 전면 PVA > 하층 0), ② 극대 온난이류($-\\mathbf{V}_g\\cdot\\nabla T$ 극대 → $\\nabla^2(\\mathbf{V}_g\\cdot\\nabla T) > 0$).",
              "▶ **전통적 오메가 방정식의 2대 결정적 한계**: (1) **부분 상쇄(Partial Cancellation)**: 실제 대기에서 차등 와도이류항과 온도이류 라플라시안항이 서로 반대 부호로 크게 상쇄되는 경우가 많아 정성적 판별이 어렵다. (2) **갈릴리안 비불변성(Non-Galilean Invariance)**: 관측 좌표계의 등속 이동($\\mathbf{V}_g \\to \\mathbf{V}_g + \\mathbf{C}$)에 따라 두 항 각각의 값이 변한다."
            ]
          }
        ]
      },
      {
        id: "t-d42-2",
        title: "4.2.2 Q-벡터($\\mathbf{Q}$) 오메가 방정식과 비지균 2차순환 진단",
        items: [
          {
            id: "ref-d42-qvec",
            heading: "① Q-벡터 정의, Q-벡터 오메가 방정식 완전 유도 및 비지균 2차순환 해석",
            definition: "전통적 오메가 방정식의 부분 상쇄와 갈릴리안 비불변성 문제를 완벽히 해결하기 위해 Hoskins(1978)가 도입한 {{Q-벡터}}는 **지균류에 의해 수평 온도경도($\\nabla T$)가 변하는 비율**을 나타내며, 단일 강제항 $-2\\nabla\\cdot\\mathbf{Q}$로 연직운동을 진단한다.",
            equations: [
              {
                latex: "\\mathbf{Q} = (Q_1, Q_2) = \\left(-\\frac{R_d}{p}\\frac{\\partial\\mathbf{V}_g}{\\partial x}\\cdot\\nabla_p T,\\; -\\frac{R_d}{p}\\frac{\\partial\\mathbf{V}_g}{\\partial y}\\cdot\\nabla_p T\\right) = \\frac{D_g}{Dt}\\left(\\nabla_p\\left(-\\frac{\\partial\\Phi}{\\partial p}\\right)\\right)_{\\text{강제}}",
                variables: "\\mathbf{Q}: \\text{지균풍의 수평시어/변형이 등온선 간격을 조이거나 회전시키는 벡터(단위: } \\mathrm{m\\,s^{-3}\\,Pa^{-1}}\\text{)}"
              },
              {
                latex: "\\left(\\sigma\\nabla^2 + f_0^2\\frac{\\partial^2}{\\partial p^2}\\right)\\omega = -2\\nabla_p\\cdot\\mathbf{Q} + f_0\\beta\\frac{\\partial v_g}{\\partial p}",
                variables: "\\beta\\text{-항 무시 시 } (\\sigma\\nabla^2+f_0^2\\partial_{pp})\\omega = -2\\nabla\\cdot\\mathbf{Q} \\implies \\text{Q-벡터 수렴}(\\nabla\\cdot\\mathbf{Q}<0) \\iff \\text{상승}(\\omega<0)"
              }
            ],
            mechanisms: [
              "▶ **Q-벡터의 3대 장점**: (1) 두 강제항을 단일 발산항($-2\\nabla\\cdot\\mathbf{Q}$)으로 통합해 **부분 상쇄 완전 해소**, (2) 속도 미분($\\partial\\mathbf{V}_g/\\partial x, \\partial\\mathbf{V}_g/\\partial y$)만 포함하므로 **갈릴리안 불변**, (3) **단일 등압면**(예: 700hPa)의 지위·기온장만으로 연직미분 없이 즉시 계산 가능.",
              "▶ **Q-벡터와 비지균 2차순환의 방향 (5급 '18 기출)**: Q-벡터는 지균풍이 온도풍 균형을 깨뜨리는 방향(하층 찬 공기 → 따뜻한 공기 방향)을 가리키며, 이를 복구하기 위한 **하층 비지균풍($\\mathbf{V}_a$)은 $\\mathbf{Q}$와 같은 방향**(찬 쪽→따뜻한 쪽)으로 불어 $\\mathbf{Q}$가 수렴하는 따뜻한 쪽에서 상승($\\omega<0$), 발산하는 찬 쪽에서 하강($\\omega>0$)하는 열적 직접 2차순환을 형성한다."
            ],
            derivations: [
              {
                num: "①",
                title: "QG 운동방정식 + 열역학방정식으로부터 Q-벡터 오메가 방정식 유도 (5급 '18 기출)",
                steps: [
                  "Step 1. $f$-평면 QG 운동방정식을 $p$로 편미분하고 온도풍 관계식 $f_0\\frac{\\partial u_g}{\\partial p} = \\frac{R_d}{p}\\frac{\\partial T}{\\partial y}$, $f_0\\frac{\\partial v_g}{\\partial p} = -\\frac{R_d}{p}\\frac{\\partial T}{\\partial x}$를 결합한다:",
                  "$$\\frac{D_g}{Dt}\\left(\\frac{R_d}{p}\\frac{\\partial T}{\\partial x}\\right) = -\\left(\\frac{R_d}{p}\\frac{\\partial\\mathbf{V}_g}{\\partial x}\\cdot\\nabla T\\right) + f_0^2\\frac{\\partial u_a}{\\partial p} = Q_1 + f_0^2\\frac{\\partial u_a}{\\partial p}$$",
                  "Step 2. 반대로 QG 열역학 방정식 $\\frac{D_g}{Dt}(\\frac{R_d T}{p}) - \\sigma\\omega = 0$을 $x$로 편미분한다:",
                  "$$\\frac{D_g}{Dt}\\left(\\frac{R_d}{p}\\frac{\\partial T}{\\partial x}\\right) = -\\frac{R_d}{p}\\frac{\\partial\\mathbf{V}_g}{\\partial x}\\cdot\\nabla T + \\sigma\\frac{\\partial\\omega}{\\partial x} = Q_1 + \\sigma\\frac{\\partial\\omega}{\\partial x}$$",
                  "Step 3. 실제로 부호를 정확히 정리하면(운동식에서 $-Q_1$, 열역학식에서 $+Q_1$), 두 식에서 $\\frac{D_g}{Dt}(\\frac{R_d}{p}\\nabla T)$를 소거하면 다음의 비지균 균형 벡터식을 얻는다:",
                  "$$\\sigma\\nabla_p\\omega - f_0^2\\frac{\\partial\\mathbf{V}_a}{\\partial p} = -2\\mathbf{Q}$$",
                  "Step 4. 양변에 수평발산 $\\nabla_p\\cdot$을 취하고 연속방정식 $\\nabla_p\\cdot\\mathbf{V}_a = -\\frac{\\partial\\omega}{\\partial p}$를 대입하면:",
                  "$$\\left(\\sigma\\nabla_p^2 + f_0^2\\frac{\\partial^2}{\\partial p^2}\\right)\\omega = -2\\nabla_p\\cdot\\mathbf{Q}$$"
                ],
                note: "Step 3의 중간식 $\\sigma\\nabla_p\\omega - f_0^2\\frac{\\partial\\mathbf{V}_a}{\\partial p} = -2\\mathbf{Q}$가 바로 Q-벡터와 비지균 2차순환($\\mathbf{V}_a, \\omega$)의 관계를 직접 보여주는 핵심 식이다!"
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d42-1",
        type: "mcq",
        noteRef: "ref-d42-qvec",
        q: "Q-벡터 오메가 방정식 $(\\sigma\\nabla^2 + f_0^2\\partial_{pp})\\omega = -2\\nabla\\cdot\\mathbf{Q}$에 대한 설명 중 옳지 않은 것은?",
        choices: [
          "Q-벡터가 수렴($\\nabla\\cdot\\mathbf{Q} < 0$)하는 구역에서 상승운동($\\omega < 0$)이 강제된다.",
          "전통적 오메가 방정식의 차등 와도이류항과 온도이류항 간 부분 상쇄 문제를 해소한다.",
          "속도의 수평 공간미분만 포함하므로 좌표계 등속 이동에 대해 갈릴리안 불변이다.",
          "Q-벡터를 계산하려면 반드시 상·하층 두 개 이상의 등압면 자료로 연직미분을 수행해야 한다."
        ],
        answer: 3,
        exp: "Q-벡터($\\mathbf{Q} = -\\frac{R_d}{p}\\nabla\\mathbf{V}_g\\cdot\\nabla T$)는 연직미분이 없으므로 **단일 등압면**의 지위고도와 기온장만으로 즉시 계산할 수 있습니다."
      },
      {
        id: "q-d42-2",
        type: "essay",
        noteRef: "ref-d42-qvec",
        q: "[5급 기출 유형] 전통적 QG 오메가 방정식의 2가지 한계를 밝히고, Q-벡터 오메가 방정식 $(\\sigma\\nabla^2 + f_0^2\\partial_{pp})\\omega = -2\\nabla\\cdot\\mathbf{Q}$를 유도한 뒤 Q-벡터 수렴과 비지균 2차순환의 관계를 서술하시오.",
        answer: "1) 전통적 오메가식 한계: ① 차등 와도이류항과 온도이류 라플라시안항의 부분 상쇄, ② 갈릴리안 비불변성.\n2) 유도: $f$-평면 QG 운동식($p$ 미분)과 QG 열역학식($\\nabla_p$ 미분)에서 $\\frac{D_g}{Dt}(\\frac{R_d}{p}\\nabla T)$를 소거하면 $\\sigma\\nabla\\omega - f_0^2\\partial\\mathbf{V}_a/\\partial p = -2\\mathbf{Q}$. 발산 취하고 $\\nabla\\cdot\\mathbf{V}_a = -\\partial\\omega/\\partial p$ 대입 → $(\\sigma\\nabla^2 + f_0^2\\partial_{pp})\\omega = -2\\nabla\\cdot\\mathbf{Q}$.\n3) 해석: $\\nabla\\cdot\\mathbf{Q}<0$에서 상승($\\omega<0$), 하층 비지균풍 $\\mathbf{V}_a$는 $\\mathbf{Q}$ 방향(찬→따뜻한 쪽)으로 불어 온도풍 균형을 복원.",
        exp: "2018년 5급(18-5D-03, 30점) 및 2025년 5급(25-5D-03, 35점) 최핵심 출제 영역입니다.",
        rubric: [
          "전통적 오메가 방정식의 부분 상쇄와 갈릴리안 비불변성 한계를 정확히 지적했는가?",
          "Q-벡터 정의식과 $\\sigma\\nabla\\omega - f_0^2\\partial\\mathbf{V}_a/\\partial p = -2\\mathbf{Q}$를 정확히 유도했는가?",
          "수평발산과 연속방정식을 적용해 $-2\\nabla\\cdot\\mathbf{Q}$ 우변을 도출했는가?",
          "Q-벡터 수렴 → 상승류 및 하층 비지균풍 방향(온도풍 균형 복원)을 설명했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 4.3 중규모 역학 및 전선발생
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-43",
    track: "dyn",
    chapterNo: 4,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "IV. 종관규모 및 준지균(QG) 이론 — 4.3 중규모 역학 및 전선발생",
    title: "4.3 중규모역학·전선발생",
    subtitle: "제트 4사분면 비지균 2차순환 · Petterssen 전선발생 & 변형장 · Sawyer-Eliassen 방정식 · 전선 기울기 · CSI/MPV · MCS",
    unitWeight: 12,
    planMatchKeywords: ["4.3", "중규모", "전선발생", "Sawyer", "대칭불안정", "제트"],
    pastExams: [
      { grade: "5급", year: "'24", label: "전선면 기울기(Margules) 유도·계산", examId: "dyn-ex-43-5a" },
      { grade: "5급", year: "'23", label: "반지균 Sawyer-Eliassen 방정식 유도", examId: "dyn-ex-43-5b" },
      { grade: "5급", year: "'15", label: "전선발생식 & 제트 입구 2차순환", examId: "dyn-ex-43-5c" },
      { grade: "5급", year: "'12", label: "조건부 대칭불안정(CSI) 조건", examId: "dyn-ex-43-5d" }
    ],
    topics: [
      {
        id: "t-d43-1",
        title: "4.3.1 비지균풍 4항 분해와 상층 제트스트림 4사분면 2차순환",
        items: [
          {
            id: "ref-d43-jet",
            heading: "① 비지균풍 분해 및 직선형 제트 입구·출구 4사분면 연직순환",
            definition: "상층 제트핵(Jet Streak) 진입·이탈 시 공기덩이의 가속·감속으로 인해 발생하는 비지균풍 $\\mathbf{V}_a = \\frac{1}{f}\\mathbf{k}\\times\\frac{D\\mathbf{V}}{Dt}$이 제트 입구·출구에 상반된 수렴/발산 및 4사분면 연직순환을 구동한다.",
            equations: [
              {
                latex: "\\mathbf{V}_a = \\frac{1}{f}\\mathbf{k}\\times\\left(\\frac{\\partial\\mathbf{V}_g}{\\partial t} + (\\mathbf{V}_g\\cdot\\nabla)\\mathbf{V}_g\\right) \\quad (\\text{이소바릭 + 이류 비지균풍})",
                variables: "\\text{제트 입구}(DV/Dt > 0): \\mathbf{V}_a\\text{는 저기압(북)쪽 향함}, \\quad \\text{제트 출구}(DV/Dt < 0): \\mathbf{V}_a\\text{는 고기압(남)쪽 향함}"
              }
            ],
            mechanisms: [
              "▶ **직선형 서풍 제트 4사분면 (5급 '08, '15 기출)**: **입구 우측(남쪽)** 상층 발산 → **상승(열적 직접순환)** / 입구 좌측(북쪽) 상층 수렴 → 하강. **출구 좌측(북쪽)** 상층 발산 → **상승(열적 간접순환, 지상 저기압 폭발 발달 구역!)** / 출구 우측(남쪽) 상층 수렴 → 하강."
            ]
          }
        ]
      },
      {
        id: "t-d43-2",
        title: "4.3.2 전선발생(Petterssen), Sawyer-Eliassen 방정식, 대칭불안정(CSI) & MCS",
        items: [
          {
            id: "ref-d43-front",
            heading: "① Petterssen 전선발생함수 · 변형장 · Margules 전선기울기 · Sawyer-Eliassen · CSI(MPV)",
            definition: "수평 온위경도 크기 $|\\nabla_h\\theta|$가 시간에 따라 강화되는 과정이 {{전선발생($\\mathcal{F} = \\frac{D}{Dt}|\\nabla_h\\theta| > 0$)}}이며, 전선 강화에 따른 온도풍 불균형을 해소하는 교차전선 2차순환은 반지균 {{Sawyer-Eliassen 방정식}}으로 지배된다.",
            equations: [
              {
                latex: "\\mathcal{F}_{\\text{kin}} = \\frac{1}{2}|\\nabla_h\\theta|(F\\cos 2\\beta - D), \\qquad \\tan\\alpha = \\frac{f}{g}\\frac{T_2 u_1 - T_1 u_2}{T_2 - T_1} \\approx \\frac{f\\bar{T}}{g}\\frac{\\Delta u}{\\Delta T} \\;(\\text{Margules 전선기울기})",
                variables: "F: 총변형률,\\; \\beta: 등온선과 신장축(Axis of Dilatation) 사이 각도.\\; \\beta < 45^\\circ\\text{ 이면 전선발생}(>0),\\; \\beta > 45^\\circ\\text{ 이면 전선소멸}(<0)"
              },
              {
                latex: "\\frac{\\partial}{\\partial y}\\left(S^2\\frac{\\partial\\psi}{\\partial y} + B^2\\frac{\\partial\\psi}{\\partial z}\\right) + \\frac{\\partial}{\\partial z}\\left(B^2\\frac{\\partial\\psi}{\\partial y} + N^2\\frac{\\partial\\psi}{\\partial z}\\right) = -2Q_g \\quad (\\text{Sawyer-Eliassen 방정식})",
                variables: "\\psi: 교차전선 2차순환 유선함수(v_a=-\\partial\\psi/\\partial z, w=\\partial\\psi/\\partial y),\\; S^2 = f(f-\\partial u_g/\\partial y): 관성안정도,\\; B^2 = -f\\partial u_g/\\partial z: 경압성,\\; Q_g: 지균 전선발생 강제항"
              },
              {
                latex: "MPV_g = -g(\\zeta_g + f)\\frac{\\partial\\theta_e}{\\partial p} + g\\left(\\frac{\\partial v_g}{\\partial p}\\frac{\\partial\\theta_e}{\\partial x} - \\frac{\\partial u_g}{\\partial p}\\frac{\\partial\\theta_e}{\\partial y}\\right) < 0 \\quad (\\text{조건부 대칭불안정 CSI 판별})",
                variables: "\\text{정적 안정}(\\partial\\theta_e/\\partial p < 0)\\text{ 및 관성 안정}(\\zeta_g+f>0)\\text{이나 } MPV_g < 0\\text{ 일 때 경사대류(Slantwise Convection, 중규모 강수밴드) 발생}"
              }
            ],
            mechanisms: [
              "▶ **Sawyer-Eliassen 방정식 타원성 조건과 CSI (5급 '12, '23 기출)**: Sawyer-Eliassen 방정식이 타원형(안정 2차순환)일 조건은 판별식 {{$N^2 S^2 - B^4 > 0$}} (즉 $Ri > f / \\eta_g$, $PV > 0$)이다. 포화 대기에서 이 판별식이 음수가 되면($MPV_g < 0$, $M_g$ 절대운동량 면의 기울기가 $\\theta_e$ 면보다 완만할 때) **조건부 대칭불안정(CSI)**이 발생해 전선 평행 강수밴드를 만든다.",
              "▶ **중규모 대류계(MCS · 슈퍼셀)**: 강한 연직 바람시어($\\mathbf{S}$) 하에서 상승류($w$)가 수평 와도관($\\mathbf{S}\\times\\mathbf{k}$)을 연직으로 기울여(Tilting 항) 상승류 양쪽에 저기압성/고기압성 회전쌍(Mesocyclone)을 생성한다."
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d43-1",
        type: "mcq",
        noteRef: "ref-d43-front",
        q: "순수 변형장($D=0, F>0$)에서 등온선과 신장축(Axis of Dilatation)이 이루는 각도 $\\beta$에 따른 전선발생 조건으로 옳은 것은?",
        choices: [
          "$\\beta < 45^\\circ$일 때 등온선이 신장축 방향으로 조밀해지며 전선발생($\\mathcal{F}>0$)이 일어난다.",
          "$\\beta > 45^\\circ$일 때 전선발생($\\mathcal{F}>0$)이 일어난다.",
          "$\\beta = 45^\\circ$일 때 전선발생률이 최대가 된다.",
          "변형장은 등온선 방향만 바꾸고 간격은 변화시키지 않는다."
        ],
        answer: 0,
        exp: "$\\mathcal{F}_{\\text{kin}} = \\frac{1}{2}|\\nabla\\theta|F\\cos 2\\beta$이므로 $\\beta < 45^\\circ$일 때 $\\cos 2\\beta > 0$이 되어 전선이 강화(전선발생)됩니다."
      },
      {
        id: "q-d43-2",
        type: "essay",
        noteRef: "ref-d43-front",
        q: "[5급 기출 유형] 반지균 Sawyer-Eliassen 방정식의 타원성 조건($N^2 S^2 - B^4 > 0$)을 제시하고, 조건부 대칭불안정(CSI)의 발생 조건을 절대운동량($M_g$) 면·상당온위($\\theta_e$) 면 기울기 및 습윤 위치소용돌이도($MPV_g$)로 설명하시오.",
        answer: "1) Sawyer-Eliassen 방정식의 계수 $S^2 = f(f-\\partial u_g/\\partial y)$(관성안정도), $N^2$(정적안정도), $B^2 = -f\\partial u_g/\\partial z$(경압성)에 대해 타원성 조건은 $N^2 S^2 - B^4 > 0$.\n2) CSI 조건: 연직 정적안정($\\partial\\theta_e/\\partial z > 0$)·수평 관성안정($S^2>0$)이지만 포화 대기에서 $N_m^2 S^2 - B^4 < 0 \\iff MPV_g < 0$일 때 발생.\n3) 기하학적 의미: 등-$M_g$ 면의 기울기가 등-$\\theta_e$ 면의 기울기보다 완만할 때, 두 면 사이로 경사 상승하는 공기덩이가 부력과 관성력의 합력에 의해 가속되어 전선 평행 중규모 강수밴드(경사대류)를 형성한다.",
        exp: "2012·2023·2024년 5급 기출의 고난도 핵심 논점입니다.",
        rubric: [
          "Sawyer-Eliassen 방정식의 3계수($S^2, N^2, B^2$)와 타원성 조건($N^2 S^2 - B^4 > 0$)을 명시했는가?",
          "정적안정·관성안정 상태에서 경사방향으로만 불안정한 CSI 개념을 정확히 서술했는가?",
          "$MPV_g < 0$ 조건과 $M_g$ 면 vs $\\theta_e$ 면의 상대 기울기 비교를 제시했는가?",
          "전선 평행 강수밴드(경사대류) 현상과 연결했는가?"
        ]
      }
    ]
  }
];
