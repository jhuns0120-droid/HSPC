/**
 * HSPC Corp. 5급 기상직 2차 기상역학 서브노트 — 제1장: 대기 지배방정식과 역학적 균형 (1.1 ~ 1.4)
 * 규격: [5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트
 * 출처: Holton 4판 Ch.1~3, 5.1.1 + 중급예보관훈련용기술서(대기역학) Ch.1~5, 7, 13.1 + 사용자 1.1 원본 12p
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_DYN_CH1 = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 1.1 기상역학 및 벡터 기초
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-11",
    track: "dyn",
    chapterNo: 1,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "I. 대기 지배방정식과 역학적 균형 — 1.1 기상역학 및 벡터 기초",
    title: "1.1 기상역학·벡터 기초",
    subtitle: "SI 단위·좌표계·벡터 연산자·물질미분 · 대기운동 5대 힘(전향력 유도) · 선형 운동학",
    unitWeight: 11,
    planMatchKeywords: ["1.1", "기상역학 및 벡터", "벡터 기초"],
    pastExams: [
      { grade: "5급", year: "'22", label: "정역학·등온/감률층 두께", examId: "dyn-ex-11-5a" },
      { grade: "7급", year: "'21", label: "물질미분·전향력 방향", examId: "dyn-ex-11-7a" },
      { grade: "9급", year: "'19", label: "기압단위·전향력 인자", examId: "dyn-ex-11-9a" },
      { grade: "임용", year: "'20", label: "전향력 2Ω×V 성분 분해", examId: "dyn-ex-11-im" }
    ],
    topics: [
      {
        id: "t-d11-1",
        title: "1.1.1 기상역학 개요 및 수학적 도구 (SI 단위 · 좌표계 · 벡터 · 물질미분)",
        items: [
          {
            id: "ref-d11-math",
            heading: "① SI 기본·유도단위, 좌표계(직교·자연·구면) 및 벡터 미분 연산자",
            definition: "기상역학은 대기를 {{연속체(Continuum)}}로 가정하고 뉴턴 운동법칙·질량보존·열역학 법칙을 적용해 대기운동의 원인과 진화를 기술하는 학문이다. 모든 지배방정식은 {{차원 동차성(Dimensional Homogeneity)}}을 만족해야 한다.",
            equations: [
              {
                latex: "\\nabla \\phi = \\frac{\\partial \\phi}{\\partial x}\\mathbf{i} + \\frac{\\partial \\phi}{\\partial y}\\mathbf{j} + \\frac{\\partial \\phi}{\\partial z}\\mathbf{k}, \\quad \\nabla \\cdot \\mathbf{V} = \\frac{\\partial u}{\\partial x} + \\frac{\\partial v}{\\partial y} + \\frac{\\partial w}{\\partial z}",
                variables: "\\nabla\\phi: 스칼라장 경도(최대 증가 방향·크기), \\nabla\\cdot\\mathbf{V}: 3차원 발산(단위체적당 체적팽창률, \\mathrm{s^{-1}})"
              },
              {
                latex: "\\nabla \\times \\mathbf{V} = \\left(\\frac{\\partial w}{\\partial y}-\\frac{\\partial v}{\\partial z}\\right)\\mathbf{i} + \\left(\\frac{\\partial u}{\\partial z}-\\frac{\\partial w}{\\partial x}\\right)\\mathbf{j} + \\left(\\frac{\\partial v}{\\partial x}-\\frac{\\partial u}{\\partial y}\\right)\\mathbf{k}, \\quad \\nabla^2\\phi = \\nabla\\cdot(\\nabla\\phi)",
                variables: "\\nabla\\times\\mathbf{V}: 회전(연직성분 \\zeta = \\partial v/\\partial x - \\partial u/\\partial y가 상대소용돌이도), \\nabla^2: 라플라시안(주변 평균 대비 국지 편차의 음수 비례)"
              }
            ],
            mechanisms: [
              "▶ 좌표계 선택 기준: (1) {{직교좌표계(x,y,z)}}는 동·북·연직 국지 평면, (2) {{자연좌표계(s,n,k)}}는 유선 접선($\\mathbf{t}$)·좌측법선($\\mathbf{n}$)으로 곡률/경도풍 분석에 최적, (3) {{구면좌표계($\\lambda,\\phi,r$)}}는 지구 곡률·행성규모 해석에 필수.",
              "▶ 등압면($p$)·등온위면($\\theta$)·시그마($\\sigma$) 연직좌표계: 정역학 근사가 성립하는 종관규모에서 $p$는 고도에 따라 단조감소하므로 연직좌표로 변환 가능."
            ],
            tables: [
              {
                title: "기상역학 필수 SI 기본·유도단위 및 핵심 물리상수",
                headers: ["물리량", "기호", "SI 단위 / 차원", "기상역학 표준값 및 비고"],
                rows: [
                  ["기압 / 지위", "$p, \\Phi$", "$\\mathrm{Pa = kg\\,m^{-1}\\,s^{-2}}$, $\\mathrm{m^2\\,s^{-2}}$", "$1\\,\\mathrm{hPa} = 100\\,\\mathrm{Pa}$, $d\\Phi = g\\,dz$"],
                  ["지구 자전각속도", "$\\Omega$", "$\\mathrm{rad\\,s^{-1}}$", "$7.292 \\times 10^{-5}\\,\\mathrm{s^{-1}}$ ($2\\pi/86164\\,\\mathrm{s}$, 항성일 기준)"],
                  ["지구 평균반경", "$a$", "$\\mathrm{m}$", "$6.371 \\times 10^{6}\\,\\mathrm{m}$"],
                  ["건조공기 기체상수", "$R_d$", "$\\mathrm{J\\,kg^{-1}\\,K^{-1}}$", "$287\\,\\mathrm{J\\,kg^{-1}\\,K^{-1}}$ ($c_p = 1004, c_v = 717$)"],
                  ["표준 중력가속도", "$g_0$", "$\\mathrm{m\\,s^{-2}}$", "$9.80665\\,\\mathrm{m\\,s^{-2}}$ (지위고도 $Z = \\Phi/g_0$)"]
                ]
              }
            ]
          },
          {
            id: "ref-d11-matderiv",
            heading: "② 라그랑주 관점 vs 오일러 관점과 물질미분(전미분, $D/Dt$)",
            definition: "유체 덩어리를 따라가며 측정하는 {{라그랑주(Lagrangian) 시간변화율($D/Dt$)}}과 고정 지점에서 관측하는 {{오일러(Eulerian) 국지변화율($\\partial/\\partial t$)}}은 이류항($\\mathbf{V}\\cdot\\nabla$)으로 연결된다.",
            equations: [
              {
                latex: "\\frac{D A}{Dt} = \\frac{\\partial A}{\\partial t} + \\mathbf{V} \\cdot \\nabla A = \\frac{\\partial A}{\\partial t} + u\\frac{\\partial A}{\\partial x} + v\\frac{\\partial A}{\\partial y} + w\\frac{\\partial A}{\\partial z}",
                variables: "\\frac{DA}{Dt}: 개별(물질) 변화율, \\frac{\\partial A}{\\partial t}: 국지 변화율, -\\mathbf{V}\\cdot\\nabla A: 물리량 A의 이류(Advection)"
              }
            ],
            mechanisms: [
              "▶ 부호 함정 주의: 국지변화율 형태 $\\frac{\\partial T}{\\partial t} = \\frac{DT}{Dt} - \\mathbf{V}\\cdot\\nabla T$에서 **온난이류**는 바람이 고온에서 저온으로 불어 $\\mathbf{V}\\cdot\\nabla T < 0$, 즉 {{$-\\mathbf{V}\\cdot\\nabla T > 0$}}일 때 국지 기온이 상승한다.",
              "▶ 보존량($DA/Dt = 0$, 예: 단열과정의 온위 $\\theta$)은 고정점의 국지변화가 순수하게 이류($-\\mathbf{V}\\cdot\\nabla\\theta$)로만 결정된다."
            ],
            derivations: [
              {
                num: "①",
                title: "다변수 연쇄법칙(Chain Rule)을 이용한 물질미분 $DA/Dt$ 유도",
                steps: [
                  "Step 1. 임의의 스칼라장 $A(x,y,z,t)$를 따라 이동하는 공기덩이의 위치 $(x(t), y(t), z(t))$에 대해 미소시간 $\\delta t$ 동안의 전미분을 전개한다:",
                  "$$\\delta A = \\frac{\\partial A}{\\partial t}\\delta t + \\frac{\\partial A}{\\partial x}\\delta x + \\frac{\\partial A}{\\partial y}\\delta y + \\frac{\\partial A}{\\partial z}\\delta z$$",
                  "Step 2. 양변을 $\\delta t$로 나누고 $\\delta t \\to 0$ 극한을 취하면, $\\lim_{\\delta t\\to 0}\\frac{\\delta x}{\\delta t}=u, \\frac{\\delta y}{\\delta t}=v, \\frac{\\delta z}{\\delta t}=w$이므로:",
                  "$$\\frac{DA}{Dt} = \\frac{\\partial A}{\\partial t} + u\\frac{\\partial A}{\\partial x} + v\\frac{\\partial A}{\\partial y} + w\\frac{\\partial A}{\\partial z} = \\frac{\\partial A}{\\partial t} + \\mathbf{V}\\cdot\\nabla A$$"
                ],
                note: "운동방정식 $D\\mathbf{V}/Dt$의 비선형 이류항 $(\\mathbf{V}\\cdot\\nabla)\\mathbf{V}$이 대기역학의 비선형성·카오스·난류의 수학적 근원이다."
              }
            ]
          }
        ]
      },
      {
        id: "t-d11-2",
        title: "1.1.2 대기운동에 작용하는 힘 (기본력 3종 + 겉보기 힘 2종)",
        items: [
          {
            id: "ref-d11-forces",
            heading: "① 기압경도력 · 중력(유효중력) · 마찰력 · 원심력 · 전향력",
            definition: "회전하는 지구 좌표계에서 단위질량 공기덩이에 작용하는 힘은 {{기본력(기압경도력·중력·마찰력)}}과 지구 자전에 의한 {{겉보기 힘(원심력·전향력)}}의 합으로 구성된다.",
            equations: [
              {
                latex: "\\mathbf{F}_P = -\\frac{1}{\\rho}\\nabla p, \\qquad \\mathbf{g} = \\mathbf{g}^* + \\Omega^2 \\mathbf{R}, \\qquad \\mathbf{F}_C = -2\\mathbf{\\Omega} \\times \\mathbf{V}",
                variables: "\\mathbf{F}_P: 단위질량당 기압경도력, \\mathbf{g}^*: 만유인력, \\Omega^2\\mathbf{R}: 원심력(\\mathbf{R}은 자전축에서 수직 외향 위치벡터), \\mathbf{g}: 유효중력, \\mathbf{F}_C: 전향력"
              },
              {
                latex: "\\mathbf{F}_{\\text{fric}} = \\frac{1}{\\rho}\\frac{\\partial \\boldsymbol{\\tau}}{\\partial z} \\approx \\nu \\nabla^2 \\mathbf{V} \\quad (\\text{분자점성}), \\qquad \\mathbf{F}_{\\text{turb}} = \\frac{1}{\\rho}\\frac{\\partial}{\\partial z}\\left(\\rho K_m \\frac{\\partial \\mathbf{V}}{\\partial z}\\right)",
                variables: "\\boldsymbol{\\tau}: 전단응력 텐서, \\nu \\approx 1.5\\times 10^{-5}\\,\\mathrm{m^2\\,s^{-1}}: 동점성계수, K_m \\sim 1\\text{--}10^2\\,\\mathrm{m^2\\,s^{-1}}: 난류와동점성계수"
              }
            ],
            mechanisms: [
              "▶ **기압경도력**: 밀도 $\\rho$에 반비례하므로 동일한 기압경도($\\nabla p$)라도 상층(저밀도)에서 단위질량당 기압경도력이 더 크다.",
              "▶ **유효중력($\\mathbf{g}$)**: 지구는 자전으로 인해 적도가 부푼 회전타원체(지오이드)이므로, 지오이드 등퍼텐셜면에 정확히 수직인 유효중력 $\\mathbf{g} = \\mathbf{g}^* + \\Omega^2\\mathbf{R}$에 원심력을 흡수시킨다. 따라서 운동방정식에 원심력을 별도 표기하지 않는다.",
              "▶ **전향력($-2\\mathbf{\\Omega}\\times\\mathbf{V}$)**: 운동 속도 $\\mathbf{V}$에 항상 수직이므로 **일을 하지 않으며(운동에너지 보존)**, 풍향만 편향시킨다(북반구 오른쪽, 남반구 왼쪽). 수평·연직 성분 전개: $-2\\mathbf{\\Omega}\\times\\mathbf{V} = (2\\Omega v\\sin\\phi - 2\\Omega w\\cos\\phi)\\mathbf{i} - 2\\Omega u\\sin\\phi\\,\\mathbf{j} + 2\\Omega u\\cos\\phi\\,\\mathbf{k}$."
            ],
            tables: [
              {
                title: "대기운동에 작용하는 5대 힘의 특성 비교",
                headers: ["힘의 구분", "단위질량 수식", "운동에너지 변화(일)", "종관규모 중요도"],
                rows: [
                  ["기압경도력 (기본력)", "$-\\frac{1}{\\rho}\\nabla p$", "일 함 (바람 생성 원동력)", "1차 지배항 ($\\sim 10^{-3}\\,\\mathrm{m\\,s^{-2}}$)"],
                  ["유효중력 (기본+원심)", "$-g\\mathbf{k}$", "연직 위치에너지 ↔ 운동에너지", "연직 정역학 균형 ($\\sim 10\\,\\mathrm{m\\,s^{-2}}$)"],
                  ["전향력 (겉보기 힘)", "$-2\\mathbf{\\Omega}\\times\\mathbf{V}$", "{{일 안 함 ($\\mathbf{F}_C\\cdot\\mathbf{V}=0$)}}", "1차 지배항 (지균균형 핵심)"],
                  ["마찰력 (기본력)", "$\\frac{1}{\\rho}\\partial\\boldsymbol{\\tau}/\\partial z$", "항상 운동에너지 소산(열 전환)", "행성경계층($z<1\\,\\mathrm{km}$) 핵심, 자유대기 무시"]
                ]
              }
            ],
            derivations: [
              {
                num: "②",
                title: "전향력($-2\\mathbf{\\Omega}\\times\\mathbf{V}$) 3차원 성분 전개 (구면 국지좌표계)",
                steps: [
                  "Step 1. 위도 $\\phi$에서 지구 자전각속도 벡터 $\\mathbf{\\Omega}$를 국지 직교좌표계(동 $\\mathbf{i}$, 북 $\\mathbf{j}$, 연직상향 $\\mathbf{k}$)로 분해한다:",
                  "$$\\mathbf{\\Omega} = 0\\,\\mathbf{i} + (\\Omega\\cos\\phi)\\mathbf{j} + (\\Omega\\sin\\phi)\\mathbf{k}$$",
                  "Step 2. 속도 벡터 $\\mathbf{V} = u\\mathbf{i} + v\\mathbf{j} + w\\mathbf{k}$와의 외적 $-2\\mathbf{\\Omega}\\times\\mathbf{V}$를 행렬식으로 계산한다:",
                  "$$-2\\mathbf{\\Omega}\\times\\mathbf{V} = -2\\begin{vmatrix}\\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ 0 & \\Omega\\cos\\phi & \\Omega\\sin\\phi \\\\ u & v & w\\end{vmatrix}$$",
                  "Step 3. 각 성분을 정리하면 ($f = 2\\Omega\\sin\\phi$, $\\hat{f} = 2\\Omega\\cos\\phi$):",
                  "$$-2\\mathbf{\\Omega}\\times\\mathbf{V} = (fv - \\hat{f}w)\\mathbf{i} - fu\\mathbf{j} + \\hat{f}u\\mathbf{k}$$"
                ],
                note: "종관규모에서는 $w \\ll u,v$이므로 $-\\hat{f}w$는 무시하고, 연직 $\\hat{f}u$도 중력 $g$에 비해 $10^{-4}$배 이하이므로 무시하여 수평 전향력 $-f\\mathbf{k}\\times\\mathbf{V}_h = (fv, -fu)$만 남긴다(전통적 근사)."
              }
            ]
          }
        ]
      },
      {
        id: "t-d11-3",
        title: "1.1.3 대기운동학 (선형 운동 4요소 · 유선 vs 궤적)",
        items: [
          {
            id: "ref-d11-kinematics",
            heading: "① 2차원 수평 바람장의 테일러 전개와 4대 기본 운동",
            definition: "임의의 기준점 근방 2차원 수평 속도장 $(u,v)$를 1차 테일러 전개하면 모든 국지적 유체 운동은 {{병진(Translation) · 발산(Divergence) · 회전(Vorticity) · 변형(Deformation)}}의 4가지 선형 합으로 분해된다.",
            equations: [
              {
                latex: "D = \\frac{\\partial u}{\\partial x} + \\frac{\\partial v}{\\partial y}, \\quad \\zeta = \\frac{\\partial v}{\\partial x} - \\frac{\\partial u}{\\partial y}, \\quad F_1 = \\frac{\\partial u}{\\partial x} - \\frac{\\partial v}{\\partial y}, \\quad F_2 = \\frac{\\partial v}{\\partial x} + \\frac{\\partial u}{\\partial y}",
                variables: "D: 수평발산(면적 팽창률), \\zeta: 상대소용돌이도(반시계 회전 2배), F_1: 신장변형(Stretching), F_2: 시어변형(Shearing), F = \\sqrt{F_1^2+F_2^2}: 총변형률"
              }
            ],
            mechanisms: [
              "▶ **좌표 회전 불변성**: 발산 $D$, 소용돌이도 $\\zeta$, 총변형률 $F = \\sqrt{F_1^2+F_2^2}$은 좌표축 회전에 대해 **불변(Invariant)**이나, $F_1$과 $F_2$는 좌표축 회전 시 서로 변환된다.",
              "▶ **유선(Streamline) vs 궤적(Trajectory)**: 유선은 특정 시각의 순간 속도장에 접하는 곡선($dx/u = dy/v$)이고, 궤적은 단일 공기덩이가 시간 경과에 따라 이동한 경로이다. {{정상류($\\partial\\mathbf{V}/\\partial t = 0$)}}일 때만 유선과 궤적이 일치한다.",
              "▶ **가온위($\\theta_v$)와 정적안정도** [13-5D-01]: $\\theta_v = T_v(p_0/p)^\\kappa \\approx \\theta(1+0.61q)$. 하층 습윤·상층 건조 기층이 강제 상승하면 하층 포화($\\Gamma_m<\\Gamma_d$)로 $\\partial\\theta_v/\\partial z$가 감소해 정적안정도가 급감한다.",
              "▶ **등온·일정감률 층후 적분** [22-5D-01]: 등온대기 $\\Delta z = H\\ln(p_1/p_2)$, 일정감률($\\gamma$)층 $p_2/p_1=(T_2/T_1)^{g/(R_d\\gamma)}$에서 $\\Delta z=(T_1/\\gamma)[1-(p_2/p_1)^{R_d\\gamma/g}]$."
            ],
            limitations: [
              "이동하는 기압계(비정상류)에서는 유선 곡률반경 $R_s$와 궤적 곡률반경 $R_t$가 다르며(Blaton 식: $\\frac{1}{R_t} = \\frac{1}{R_s}\\left(1 - \\frac{C}{V}\\cos\\gamma\\right)$), 경도풍의 원심력은 **궤적 곡률반경 $R_t$**를 사용해야 한다(5급 '23 기출)."
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d11-1",
        type: "mcq",
        noteRef: "ref-d11-forces",
        q: "전향력 $\\mathbf{F}_C = -2\\mathbf{\\Omega}\\times\\mathbf{V}$에 관한 설명 중 옳지 않은 것은?",
        choices: [
          "전향력은 항상 속도 벡터 $\\mathbf{V}$에 수직이므로 공기덩이의 운동에너지를 변화시키지 않는다.",
          "적도($\\phi=0^\\circ$)에서 수평 바람에 작용하는 수평 전향력 성분($f=2\\Omega\\sin\\phi$)은 0이다.",
          "동서풍 $u>0$에 대해 연직 방향 전향력 성분 $+2\\Omega u\\cos\\phi\\,\\mathbf{k}$가 존재하나, 종관규모에서는 중력 $g$에 비해 매우 작아 무시한다.",
          "지구 자전에 의한 원심력은 전향력 항에 포함되어 수평 운동방정식에 반영된다."
        ],
        answer: 3,
        exp: "원심력 $\\Omega^2\\mathbf{R}$은 전향력이 아니라 만유인력 $\\mathbf{g}^*$과 합쳐져 유효중력 $\\mathbf{g}$에 흡수됩니다."
      },
      {
        id: "q-d11-2",
        type: "mcq",
        noteRef: "ref-d11-matderiv",
        q: "단열과정($D\\theta/Dt=0$)에서 남풍($v>0, u=0, w=0$)이 불고 남쪽이 북쪽보다 따뜻할 때($\\partial\\theta/\\partial y < 0$), 고정 지점의 국지 온위 변화율 $\\partial\\theta/\\partial t$의 부호는?",
        choices: [
          "양(+) — 온난이류로 국지 온위가 상승한다.",
          "음(-) — 한랭이류로 국지 온위가 하강한다.",
          "0 — 단열과정이므로 국지 변화도 없다.",
          "부호를 결정할 수 없다."
        ],
        answer: 0,
        exp: "$\\partial\\theta/\\partial t = -v(\\partial\\theta/\\partial y) > 0$이므로 온난이류에 의해 국지 온위가 상승합니다."
      },
      {
        id: "q-d11-3",
        type: "essay",
        noteRef: "ref-d11-kinematics",
        q: "[서술형 인출] 2차원 수평 바람장의 4가지 기본 운동 성분($D, \\zeta, F_1, F_2$)을 정의하고, 좌표축 회전에 대한 불변량과 유선·궤적의 차이를 서술하시오.",
        answer: "1) $D = \\partial u/\\partial x + \\partial v/\\partial y$ (발산: 면적 변화율), $\\zeta = \\partial v/\\partial x - \\partial u/\\partial y$ (상대소용돌이도: 회전), $F_1 = \\partial u/\\partial x - \\partial v/\\partial y$ (신장변형), $F_2 = \\partial v/\\partial x + \\partial u/\\partial y$ (시어변형).\n2) $D, \\zeta, F=\\sqrt{F_1^2+F_2^2}$은 좌표 회전에 불변이나 $F_1, F_2$는 축 회전에 따라 변한다.\n3) 유선은 순간 속도장의 접선, 궤적은 공기덩이의 시간 경로이며 정상류에서만 일치한다(비정상류 시 Blaton 식 적용).",
        exp: "1.1.3 선형 운동학 및 4.3 전선발생(변형장)의 기초가 되는 핵심 개념입니다.",
        rubric: [
          "발산(D), 소용돌이도(ζ), 신장변형(F1), 시어변형(F2)의 편미분 식을 정확히 기술했는가?",
          "좌표축 회전 불변량(D, ζ, F)과 비불변량(F1, F2)을 구분했는가?",
          "유선과 궤적의 물리적 정의와 일치 조건(정상류)을 명시했는가?",
          "비정상류에서 경도풍 곡률반경에 궤적 곡률반경(Blaton 식)이 쓰임을 연결했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 1.2 대기운동 지배방정식과 규모분석
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-12",
    track: "dyn",
    chapterNo: 1,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "I. 대기 지배방정식과 역학적 균형 — 1.2 대기운동 지배방정식과 규모분석",
    title: "1.2 지배방정식·규모분석",
    subtitle: "회전·구면좌표계 운동방정식 · 종관규모분석 & 정역학 · 연속/열역학 방정식 · 부시네스크 & 등압좌표계",
    unitWeight: 14,
    planMatchKeywords: ["1.2", "지배방정식", "규모분석", "등압좌표계", "부시네스크"],
    pastExams: [
      { grade: "5급", year: "'14", label: "p-좌표계 열역학 에너지식 유도", examId: "dyn-ex-12-5a" },
      { grade: "5급", year: "'22", label: "습윤 열역학·정적안정도", examId: "dyn-ex-12-5b" },
      { grade: "임용", year: "'19", label: "종관 규모분석·정역학 근사", examId: "dyn-ex-12-im" },
      { grade: "7급", year: "'22", label: "등압 연속방정식·곡률항", examId: "dyn-ex-12-7a" }
    ],
    topics: [
      {
        id: "t-d12-1",
        title: "1.2.1 회전·구면좌표계 운동방정식과 중위도 종관규모 분석",
        items: [
          {
            id: "ref-d12-eom",
            heading: "① 회전좌표계 변환 및 구면좌표계 완전 운동방정식",
            definition: "관성좌표계(절대좌표계)에서의 뉴턴 제2법칙 $\\frac{D_a\\mathbf{V}_a}{Dt} = \\sum\\mathbf{F}$을 각속도 $\\mathbf{\\Omega}$로 회전하는 지구 좌표계 및 구면좌표계($\\lambda, \\phi, r$)로 변환하면 전향력·원심력과 함께 지구 곡률에 의한 {{계량항(Metric/Curvature terms)}}이 나타난다.",
            equations: [
              {
                latex: "\\frac{D\\mathbf{V}}{Dt} = -\\frac{1}{\\rho}\\nabla p - 2\\mathbf{\\Omega}\\times\\mathbf{V} + \\mathbf{g} + \\mathbf{F}_r",
                variables: "\\mathbf{V}: 상대속도, -2\\mathbf{\\Omega}\\times\\mathbf{V}: 전향력, \\mathbf{g}: 유효중력(만유인력+원심력), \\mathbf{F}_r: 단위질량당 마찰력"
              },
              {
                latex: "\\frac{Du}{Dt} - \\frac{uv\\tan\\phi}{a} + \\frac{uw}{a} = -\\frac{1}{\\rho}\\frac{\\partial p}{\\partial x} + 2\\Omega v\\sin\\phi - 2\\Omega w\\cos\\phi + F_{rx}",
                variables: "u = a\\cos\\phi\\frac{D\\lambda}{Dt},\\; v = a\\frac{D\\phi}{Dt},\\; w = \\frac{Dz}{Dt},\\; -\\frac{uv\\tan\\phi}{a},\\frac{uw}{a}: 구면좌표계 단위벡터 회전에 의한 곡률항"
              },
              {
                latex: "\\frac{Dv}{Dt} + \\frac{u^2\\tan\\phi}{a} + \\frac{vw}{a} = -\\frac{1}{\\rho}\\frac{\\partial p}{\\partial y} - 2\\Omega u\\sin\\phi + F_{ry}, \\quad \\frac{Dw}{Dt} - \\frac{u^2+v^2}{a} = -\\frac{1}{\\rho}\\frac{\\partial p}{\\partial z} - g + 2\\Omega u\\cos\\phi + F_{rz}",
                variables: "a: 지구 평균반경(r \\approx a, 얇은 대기 근사), \\phi: 위도"
              }
            ],
            mechanisms: [
              "▶ **로스비 수($Ro = U / f_0 L$)**: 수평 가속도($U^2/L$)와 전향력($f_0 U$)의 크기 비. 중위도 종관규모($U\\sim 10\\,\\mathrm{m/s}, L\\sim 10^6\\,\\mathrm{m}, f_0\\sim 10^{-4}\\,\\mathrm{s^{-1}}$)에서 {{$Ro \\sim 0.1 \\ll 1$}}이므로 0차 근사로 **지균균형**이 성립한다.",
              "▶ **연직 규모분석과 정역학 근사**: 종관규모에서 연직 가속도($DW/Dt \\sim 10^{-7}$), 곡률항($10^{-5}$), 연직 전향력($10^{-3}$)은 모두 중력($g \\sim 10$)과 연직 기압경도력($\\frac{1}{\\rho}\\frac{\\partial p}{\\partial z} \\sim 10$)에 비해 $10^{-4}$배 이하이므로 {{$\\frac{\\partial p}{\\partial z} = -\\rho g$}} (정역학 평형)이 0.01% 오차 이내로 성립한다."
            ],
            tables: [
              {
                title: "중위도 종관규모(L~10⁶m, H~10⁴m, U~10m/s, W~10⁻²m/s, ΔP~10³Pa) 수평·연직 규모분석",
                headers: ["항 (Term)", "수평 x-방정식 크기 ($\\mathrm{m\\,s^{-2}}$)", "연직 z-방정식 크기 ($\\mathrm{m\\,s^{-2}}$)", "근사 처리"],
                rows: [
                  ["가속도 ($Du/Dt, Dw/Dt$)", "$U^2/L \\sim 10^{-4}$", "$UW/L \\sim 10^{-7}$", "수평: 1차 보정(비지균) / 연직: 무시"],
                  ["기압경도력 ($-\\frac{1}{\\rho}\\nabla p$)", "$\\Delta P/(\\rho L) \\sim 10^{-3}$", "$P_0/(\\rho H) \\sim 10^{1}$", "{{수평·연직 모두 0차 지배항}}"],
                  ["전향력 ($2\\Omega v\\sin\\phi, 2\\Omega u\\cos\\phi$)", "$f_0 U \\sim 10^{-3}$", "$f_0 U \\sim 10^{-3}$", "수평: 0차 지배항 / 연직: 무시"],
                  ["곡률항 ($uv\\tan\\phi/a, u^2/a$)", "$U^2/a \\sim 10^{-5}$", "$U^2/a \\sim 10^{-5}$", "수평·연직 모두 무시 (적도·극지 제외)"],
                  ["연직 전향력 ($2\\Omega w\\cos\\phi$)", "$f_0 W \\sim 10^{-6}$", "—", "무시 (전통적 근사)"],
                  ["중력 ($-g$)", "—", "$g \\sim 10^{1}$", "{{연직 0차 지배항 (정역학 평형)}}"]
                ]
              }
            ],
            derivations: [
              {
                num: "①",
                title: "회전좌표계 총미분 연산자 및 운동방정식 완전 유도",
                steps: [
                  "Step 1. 각속도 $\\mathbf{\\Omega}$로 회전하는 좌표계에서 임의의 벡터 $\\mathbf{A}$의 절대시간변화율과 상대시간변화율의 관계:",
                  "$$\\frac{D_a \\mathbf{A}}{Dt} = \\frac{D\\mathbf{A}}{Dt} + \\mathbf{\\Omega} \\times \\mathbf{A}$$",
                  "Step 2. 위치벡터 $\\mathbf{r}$에 적용하면 절대속도 $\\mathbf{V}_a = \\mathbf{V} + \\mathbf{\\Omega}\\times\\mathbf{r}$를 얻는다.",
                  "Step 3. $\\mathbf{A} = \\mathbf{V}_a$로 다시 연산자를 적용한다 ($D\\mathbf{\\Omega}/Dt = 0$):",
                  "$$\\frac{D_a \\mathbf{V}_a}{Dt} = \\frac{D(\\mathbf{V}+\\mathbf{\\Omega}\\times\\mathbf{r})}{Dt} + \\mathbf{\\Omega}\\times(\\mathbf{V}+\\mathbf{\\Omega}\\times\\mathbf{r})$$",
                  "$$= \\frac{D\\mathbf{V}}{Dt} + 2\\mathbf{\\Omega}\\times\\mathbf{V} + \\mathbf{\\Omega}\\times(\\mathbf{\\Omega}\\times\\mathbf{r})$$",
                  "Step 4. $\\mathbf{\\Omega}\\times(\\mathbf{\\Omega}\\times\\mathbf{r}) = -\\Omega^2\\mathbf{R}$이므로, 뉴턴 제2법칙 $\\frac{D_a\\mathbf{V}_a}{Dt} = -\\frac{1}{\\rho}\\nabla p + \\mathbf{g}^* + \\mathbf{F}_r$에 대입하고 $\\mathbf{g} = \\mathbf{g}^* + \\Omega^2\\mathbf{R}$로 정리하면:",
                  "$$\\frac{D\\mathbf{V}}{Dt} = -\\frac{1}{\\rho}\\nabla p - 2\\mathbf{\\Omega}\\times\\mathbf{V} + \\mathbf{g} + \\mathbf{F}_r$$"
                ],
                note: "전향력의 계수 '2'는 (1) 상대속도 $\\mathbf{V}$의 방향 회전($\\mathbf{\\Omega}\\times\\mathbf{V}$)과 (2) 위치 이동에 따른 자전선속도 변화($\\mathbf{\\Omega}\\times\\frac{D\\mathbf{r}}{Dt}$)가 동일하게 합쳐져 발생한다."
              },
              {
                num: "②",
                title: "구면좌표계 단위벡터 시간미분과 곡률항 유도",
                steps: [
                  "Step 1. 구면좌표계 국지 단위벡터 $(\\mathbf{i}, \\mathbf{j}, \\mathbf{k})$는 공기덩이가 구면 위를 이동함에 따라 방향이 변한다:",
                  "$$\\frac{D\\mathbf{i}}{Dt} = \\frac{u}{r\\cos\\phi}(\\sin\\phi\\,\\mathbf{j} - \\cos\\phi\\,\\mathbf{k}), \\quad \\frac{D\\mathbf{j}}{Dt} = -\\frac{u\\tan\\phi}{r}\\mathbf{i} - \\frac{v}{r}\\mathbf{k}, \\quad \\frac{D\\mathbf{k}}{Dt} = \\frac{u}{r}\\mathbf{i} + \\frac{v}{r}\\mathbf{j}$$",
                  "Step 2. $\\frac{D\\mathbf{V}}{Dt} = \\frac{Du}{Dt}\\mathbf{i} + \\frac{Dv}{Dt}\\mathbf{j} + \\frac{Dw}{Dt}\\mathbf{k} + u\\frac{D\\mathbf{i}}{Dt} + v\\frac{D\\mathbf{j}}{Dt} + w\\frac{D\\mathbf{k}}{Dt}$에 대입하고 $r\\approx a$로 정리하면:",
                  "$$\\left(\\frac{D\\mathbf{V}}{Dt}\\right)_x = \\frac{Du}{Dt} - \\frac{uv\\tan\\phi}{a} + \\frac{uw}{a}, \\quad \\left(\\frac{D\\mathbf{V}}{Dt}\\right)_y = \\frac{Dv}{Dt} + \\frac{u^2\\tan\\phi}{a} + \\frac{vw}{a}, \\quad \\left(\\frac{D\\mathbf{V}}{Dt}\\right)_z = \\frac{Dw}{Dt} - \\frac{u^2+v^2}{a}$$"
                ],
                note: "동서방향 바람 $u$가 강할 때 남쪽으로 향하는 구면 곡률항 $+u^2\\tan\\phi/a$는 위도원을 따라 도는 상대 원심력의 수평 성분이다."
              }
            ]
          }
        ]
      },
      {
        id: "t-d12-2",
        title: "1.2.2 연속방정식 & 1.2.3 열역학적 에너지 방정식",
        items: [
          {
            id: "ref-d12-cont-thermo",
            heading: "① 질량보존(연속방정식)과 에너지보존(열역학 방정식 · 온위 보존)",
            definition: "연속방정식은 유체 내 질량 보존을, 열역학적 에너지 방정식은 열역학 제1법칙($\\delta q = c_v dT + p d\\alpha$)을 유체 덩어리에 적용한 보존 법칙이다.",
            equations: [
              {
                latex: "\\frac{\\partial \\rho}{\\partial t} + \\nabla\\cdot(\\rho\\mathbf{V}) = 0 \\iff \\frac{1}{\\rho}\\frac{D\\rho}{Dt} + \\nabla\\cdot\\mathbf{V} = 0",
                variables: "\\text{좌변: 오일러(플럭스) 형태}, \\quad \\text{우변: 라그랑주(발산) 형태 (비압축성 시 } \\nabla\\cdot\\mathbf{V}=0\\text{)}"
              },
              {
                latex: "c_v\\frac{DT}{Dt} + p\\frac{D\\alpha}{Dt} = J \\iff c_p\\frac{DT}{Dt} - \\alpha\\frac{Dp}{Dt} = J \\iff c_p\\frac{T}{\\theta}\\frac{D\\theta}{Dt} = J",
                variables: "J: 단위질량·단위시간당 비단열 가열률(\\mathrm{W\\,kg^{-1}}), \\alpha = 1/\\rho: 비체적, \\theta = T(p_0/p)^{\\kappa}: 온위(\\kappa = R_d/c_p \\approx 0.286)"
              }
            ],
            mechanisms: [
              "▶ **비단열 과정과 온위**: 단열과정($J=0$)에서 공기덩이의 온위 $\\theta$는 완벽히 보존된다($D\\theta/Dt = 0$). 수증기 응결(잠열방출)이나 복사 가열($J>0$) 시 온위가 증가한다.",
              "▶ **정적안정도 파라미터와의 연결**: 열역학 식을 국지 변화율로 쓰면 $\\frac{\\partial T}{\\partial t} = -\\mathbf{V}_h\\cdot\\nabla_h T + w(\\Gamma - \\Gamma_d) + \\frac{J}{c_p}$가 되어, 국지 기온 변화가 ① 수평 온도이류, ② 연직운동×정적안정도, ③ 비단열 가열의 3항으로 분해된다."
            ]
          }
        ]
      },
      {
        id: "t-d12-3",
        title: "1.2.4 지배방정식의 응용 (부시네스크 근사 & 등압좌표계 $p$-System)",
        items: [
          {
            id: "ref-d12-bouss-p",
            heading: "① 부시네스크 근사(Boussinesq Approximation)와 등압좌표계 기본방정식",
            definition: "깊이가 얕은 대류·내부중력파 해석에는 밀도 변동을 부력항에만 남기는 {{부시네스크 근사}}를, 종관규모 정역학 대기 해석에는 밀도 $\\rho$를 제거해 연속방정식을 선형화하는 {{등압($p$) 좌표계}}를 사용한다.",
            equations: [
              {
                latex: "\\rho(x,y,z,t) = \\rho_0 + \\rho'(x,y,z,t)\\;(|\\rho'|\\ll\\rho_0) \\implies \\frac{D\\mathbf{V}}{Dt} = -\\frac{1}{\\rho_0}\\nabla p' - \\frac{\\rho'}{\\rho_0}g\\mathbf{k} - 2\\mathbf{\\Omega}\\times\\mathbf{V}, \\quad \\nabla\\cdot\\mathbf{V} = 0",
                variables: "\\rho_0: 일정 기준밀도, -\\frac{\\rho'}{\\rho_0}g = g\\frac{\\theta'}{\\theta_0}: 부력가속도(얕은 대류·내부중력파 지배)"
              },
              {
                latex: "\\frac{D\\mathbf{V}_h}{Dt} + f\\mathbf{k}\\times\\mathbf{V}_h = -\\nabla_p\\Phi + \\mathbf{F}_r, \\qquad \\frac{\\partial\\Phi}{\\partial p} = -\\frac{R_d T}{p}, \\qquad \\frac{\\partial u}{\\partial x} + \\frac{\\partial v}{\\partial y} + \\frac{\\partial \\omega}{\\partial p} = 0",
                variables: "\\Phi = gz: 지오퍼텐셜, \\omega = Dp/Dt: 연직 p-속도(\\mathrm{Pa\\,s^{-1}}, 상승 시 \\omega<0), \\nabla_p: 등압면 수평경도"
              },
              {
                latex: "\\frac{\\partial T}{\\partial t} + \\mathbf{V}_h\\cdot\\nabla_p T - S_p\\omega = \\frac{J}{c_p}, \\qquad S_p = \\frac{R_d T}{c_p p} - \\frac{\\partial T}{\\partial p} = -\\frac{T}{\\theta}\\frac{\\partial\\theta}{\\partial p}",
                variables: "S_p: 등압좌표계 정적안정도 파라미터(안정 대기에서 S_p > 0)"
              }
            ],
            mechanisms: [
              "▶ **등압좌표계의 3대 장점**: (1) 수평 기압경도력에서 밀도 $\\rho$가 소거되어 선형($-\\nabla_p\\Phi$)이 됨, (2) **연속방정식에 밀도와 시간미분이 사라져** 비압축성 형태($\\nabla_p\\cdot\\mathbf{V}_h + \\partial\\omega/\\partial p = 0$)로 단순화됨, (3) 지균풍 식에서 $\\rho$가 사라져 등압면 등고선 간격만으로 풍속 직독 가능.",
              "▶ **등압좌표계의 단점**: 지표면 기압 $p_s(x,y,t)$가 시공간에 따라 변하므로 하부경계조건($\\omega_s = Dp_s/Dt$) 처리가 까다롭다(수치모델에서는 $\\sigma$-좌표계·하이브리드 좌표계로 보완)."
            ],
            derivations: [
              {
                num: "③",
                title: "고도($z$) 좌표계 → 등압($p$) 좌표계 수평 기압경도력 및 연속방정식 변환 유도",
                steps: [
                  "Step 1. 임의의 변수 $A(x,y,z)$에 대해 연쇄법칙으로 등압면 미분과 등고도면 미분을 연결한다:",
                  "$$\\left(\\frac{\\partial A}{\\partial x}\\right)_p = \\left(\\frac{\\partial A}{\\partial x}\\right)_z + \\frac{\\partial A}{\\partial z}\\left(\\frac{\\partial z}{\\partial x}\\right)_p$$",
                  "Step 2. $A = p$를 대입하면 $(\\partial p/\\partial x)_p = 0$이고 정역학 $\\partial p/\\partial z = -\\rho g$이므로:",
                  "$$0 = \\left(\\frac{\\partial p}{\\partial x}\\right)_z - \\rho g\\left(\\frac{\\partial z}{\\partial x}\\right)_p \\implies -\\frac{1}{\\rho}\\left(\\frac{\\partial p}{\\partial x}\\right)_z = -g\\left(\\frac{\\partial z}{\\partial x}\\right)_p = -\\left(\\frac{\\partial \\Phi}{\\partial x}\\right)_p$$",
                  "Step 3. 질량요소 $\\delta M = \\rho\\,\\delta x\\,\\delta y\\,\\delta z = -\\frac{1}{g}\\delta x\\,\\delta y\\,\\delta p$의 보존($\\frac{1}{\\delta M}\\frac{D(\\delta M)}{Dt} = 0$)을 취하면 $g$가 상수이므로:",
                  "$$\\frac{1}{\\delta x}\\frac{D(\\delta x)}{Dt} + \\frac{1}{\\delta y}\\frac{D(\\delta y)}{Dt} + \\frac{1}{\\delta p}\\frac{D(\\delta p)}{Dt} = \\left(\\frac{\\partial u}{\\partial x}\\right)_p + \\left(\\frac{\\partial v}{\\partial y}\\right)_p + \\frac{\\partial\\omega}{\\partial p} = 0$$"
                ],
                note: "등압좌표계 연속방정식은 '정역학 근사'가 전제되어 있으므로, 비정역학 중규모 대류(적란운)에는 적용할 수 없다."
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d12-1",
        type: "mcq",
        noteRef: "ref-d12-eom",
        q: "중위도 종관규모 규모분석에서 로스비 수 $Ro = U/(f_0 L)$의 크기와 물리적 의미로 옳은 것은?",
        choices: [
          "$Ro \\sim 0.1 \\ll 1$이며, 수평 가속도가 전향력보다 약 10배 작아 지균근사가 성립한다.",
          "$Ro \\sim 10 \\gg 1$이며, 관성력이 전향력을 압도하여 선회풍 균형이 성립한다.",
          "$Ro \\sim 1$이며, 연직 가속도와 중력이 균형을 이룬다.",
          "$Ro \\sim 10^{-4}$이며, 구면 곡률항이 기압경도력과 균형을 이룬다."
        ],
        answer: 0,
        exp: "중위도 종관규모($U\\sim 10, f_0\\sim 10^{-4}, L\\sim 10^6$)에서 $Ro \\sim 0.1 \\ll 1$이므로 지균균형이 0차 근사로 성립합니다."
      },
      {
        id: "q-d12-2",
        type: "essay",
        noteRef: "ref-d12-bouss-p",
        q: "[5급 기출 유형] 등압좌표계에서의 수평 기압경도력($-\\nabla_p\\Phi$)과 연속방정식($\\nabla_p\\cdot\\mathbf{V}_h + \\partial\\omega/\\partial p = 0$)을 유도하고, 등압좌표계 사용의 장단점을 서술하시오.",
        answer: "1) 연쇄법칙 $(\\partial p/\\partial x)_p = (\\partial p/\\partial x)_z + (\\partial p/\\partial z)(\\partial z/\\partial x)_p = 0$에 정역학 $\\partial p/\\partial z = -\\rho g$를 대입하면 $-\\frac{1}{\\rho}(\\partial p/\\partial x)_z = -(\\partial\\Phi/\\partial x)_p$.\n2) 정역학 질량요소 $\\delta M = -(\\delta x\\delta y\\delta p)/g$ 보존으로부터 $(\\partial u/\\partial x)_p + (\\partial v/\\partial y)_p + \\partial\\omega/\\partial p = 0$.\n3) 장점: 밀도 소거, 연속방정식 선형화(시간미분 제거), 등고선으로 지균풍 직독. 단점: 정역학 근사 필수, 지표면 기압 $p_s(x,y,t)$ 변동으로 하부경계조건 복잡.",
        exp: "2014년 5급 기출 및 종관역학 전 단원의 출발점이 되는 필수 유도입니다.",
        rubric: [
          "연쇄법칙과 정역학 평형을 결합해 $-\\frac{1}{\\rho}\\nabla_z p = -\\nabla_p\\Phi$를 정확히 유도했는가?",
          "질량요소 $\\delta M = -\\delta x\\delta y\\delta p/g$ 보존으로 등압 연속방정식을 유도했는가?",
          "등압좌표계의 3대 장점(밀도 소거, 연속식 선형화, 지균풍 직독)을 서술했는가?",
          "하부경계조건의 복잡성 및 비정역학 대류 적용 한계를 명시했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 1.3 균형류와 온도풍
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-13",
    track: "dyn",
    chapterNo: 1,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "I. 대기 지배방정식과 역학적 균형 — 1.3 균형류와 온도풍",
    title: "1.3 균형류·온도풍",
    subtitle: "자연좌표계 균형류(지균·관성·선회·경도풍 4근) · 비지균풍 · 측고방정식과 온도풍 · 순전/반전",
    unitWeight: 12,
    planMatchKeywords: ["1.3", "균형류", "온도풍", "경도풍", "비지균풍"],
    pastExams: [
      { grade: "5급", year: "'26", label: "토네이도 선형풍·중심기압", examId: "dyn-ex-13-5a" },
      { grade: "5급", year: "'25", label: "온도풍 유도·온도이류 계산", examId: "dyn-ex-13-5b" },
      { grade: "5급", year: "'20", label: "고기압 경도풍 최대풍속", examId: "dyn-ex-13-5c" },
      { grade: "7급", year: "'23", label: "경도풍·순전/반전 판별", examId: "dyn-ex-13-7a" }
    ],
    topics: [
      {
        id: "t-d13-1",
        title: "1.3.1 자연좌표계 균형류 (지균풍 · 관성류 · 선회풍 · 경도풍)",
        items: [
          {
            id: "ref-d13-balanced",
            heading: "① 자연좌표계 운동방정식과 4대 균형류 및 경도풍 4개 근",
            definition: "유선 접선($\\mathbf{t}$)과 좌측 법선($\\mathbf{n}$)으로 이루어진 자연좌표계에서 마찰 없는 정상 수평류($DV/Dt = 0$)의 법선방향 힘 균형은 원심력·전향력·기압경도력의 3자 균형인 {{경도풍(Gradient Wind)}} 방정식으로 통합된다.",
            equations: [
              {
                latex: "\\frac{DV}{Dt} = -\\frac{\\partial\\Phi}{\\partial s}, \\qquad \\frac{V^2}{R} + fV = -\\frac{\\partial\\Phi}{\\partial n} = fV_g",
                variables: "V \\ge 0: 풍속, R: 궤적 곡률반경(반시계 R>0, 시계 R<0), fV_g = -\\partial\\Phi/\\partial n: 기압경도력"
              },
              {
                latex: "V = -\\frac{fR}{2} \\pm \\sqrt{\\frac{f^2 R^2}{4} - R\\frac{\\partial\\Phi}{\\partial n}} = -\\frac{fR}{2} \\pm \\sqrt{\\frac{f^2 R^2}{4} + fR V_g}",
                variables: "실근 존재 조건(고기압 R<0): \\frac{f^2 R^2}{4} + f R V_g \\ge 0 \\iff \\left|\\frac{\\partial\\Phi}{\\partial n}\\right| \\le \\frac{f^2 |R|}{4}"
              }
            ],
            mechanisms: [
              "▶ **지균풍 ($R\\to\\infty$)**: $fV_g = -\\partial\\Phi/\\partial n$. 북반구 저기압을 왼쪽에 두고 등압선에 평행하게 분다. ($Ro \\ll 1$).",
              "▶ **관성류 ($\\nabla\\Phi=0$)**: $V/R + f = 0 \\implies R = -V/f$ (북반구 시계방향 원운동), 관성주기 $T_I = \\frac{2\\pi}{f} = \\frac{12\\text{시간}}{\\sin\\phi}$ (5급 '22 기출).",
              "▶ **선회풍 (Cyclostrophic, $Ro \\gg 1$)**: $V^2/R = -\\partial\\Phi/\\partial n$. 토네이도·용오름·태풍 눈벽 근방에서 원심력과 기압경도력이 균형(저기압만 가능, 시계/반시계 모두 가능, 5급 '26 기출).",
              "▶ **경도풍 크기 비교**: 동일 기압경도에서 **저기압성 경도풍은 아지균($V < V_g$)**, **정상 고기압성 경도풍은 초지균($V_g < V \\le 2V_g$)**이다."
            ],
            tables: [
              {
                title: "경도풍 방정식 4개 근의 물리적 분류 (북반구 $f>0$)",
                headers: ["유형", "부호 조건", "근호 부호", "속력 관계 및 실제 대기 존재 여부"],
                rows: [
                  ["정상 저기압 (Regular Low)", "$R>0,\\; \\partial\\Phi/\\partial n < 0$", "$+$", "{{$0 < V < V_g$}} (아지균) — 실제 저기압·기압골"],
                  ["정상 고기압 (Regular High)", "$R<0,\\; \\partial\\Phi/\\partial n > 0$", "$+$", "{{$V_g < V \\le 2V_g$}} (초지균) — 실제 고기압·기압마루"],
                  ["이상 고기압 (Anomalous High)", "$R<0,\\; \\partial\\Phi/\\partial n > 0$", "$-$", "$V > 2V_g$ — 물리적 가능하나 초기조건상 극히 드묾"],
                  ["이상 저기압 (Antibaric Low)", "$R<0,\\; \\partial\\Phi/\\partial n < 0$", "$-$", "기압경도력과 원심력이 같은 방향(전향력과 반대) — 실제 부재"]
                ]
              }
            ],
            derivations: [
              {
                num: "①",
                title: "고기압 중심 부근 최대 기압경도 및 최대풍속($V_{\\max} = 2V_g$) 증명 (5급 '18, '20 기출)",
                steps: [
                  "Step 1. 북반구 고기압($R = -|R| < 0, f>0, V_g > 0$)에 대해 경도풍 근을 쓰면:",
                  "$$V = \\frac{f|R|}{2} - \\sqrt{\\frac{f^2|R|^2}{4} - f|R|V_g}$$",
                  "Step 2. 실수 풍속 $V$가 존재하려면 근호 안이 0 이상이어야 한다:",
                  "$$\\frac{f^2|R|^2}{4} - f|R|V_g \\ge 0 \\implies V_g \\le \\frac{f|R|}{4} \\iff \\left|\\frac{\\partial\\Phi}{\\partial n}\\right|_{\\max} = \\frac{f^2|R|}{4}$$",
                  "Step 3. 등호 성립 시(임계 최대 기압경도) $V_g = f|R|/4$를 대입하면 최대 경도풍은:",
                  "$$V_{\\max} = \\frac{f|R|}{2} = 2V_g$$"
                ],
                note: "고기압 중심($|R|\\to 0$)으로 갈수록 허용되는 최대 기압경도가 0으로 수렴하므로, 고기압 중심은 저기압 중심과 달리 등압선 간격이 넓고 바람이 약하다."
              }
            ]
          }
        ]
      },
      {
        id: "t-d13-2",
        title: "1.3.2 비지균풍 & 1.3.3 층후(측고방정식)와 온도풍",
        items: [
          {
            id: "ref-d13-ageo-thermal",
            heading: "① 비지균풍($\\mathbf{V}_a$) · 측고방정식 · 온도풍($\\mathbf{V}_T$)과 순전/반전",
            definition: "실제 수평풍에서 지균풍을 뺀 {{비지균풍($\\mathbf{V}_a = \\mathbf{V} - \\mathbf{V}_g$)}}은 종관규모 수렴·발산 및 연직운동의 유일한 구동원이며, {{온도풍($\\mathbf{V}_T$)}}은 두 등압면 사이 지균풍의 연직 시어(차이)로 수평 온도경도에 비례한다.",
            equations: [
              {
                latex: "\\mathbf{V}_a = \\mathbf{V} - \\mathbf{V}_g = \\frac{1}{f}\\mathbf{k}\\times\\frac{D\\mathbf{V}}{Dt} - \\frac{1}{f}\\mathbf{k}\\times\\mathbf{F}_r",
                variables: "\\mathbf{V}_a: 비지균풍(가속·곡률·마찰에 의해 발생, 자유대기에서 \\mathbf{V}_a \\perp D\\mathbf{V}/Dt)"
              },
              {
                latex: "\\Delta Z = Z_2 - Z_1 = \\frac{R_d \\bar{T}_v}{g_0}\\ln\\left(\\frac{p_1}{p_2}\\right), \\qquad \\mathbf{V}_T \\equiv \\mathbf{V}_g(p_2) - \\mathbf{V}_g(p_1) = \\frac{R_d}{f}\\ln\\left(\\frac{p_1}{p_2}\\right)\\mathbf{k}\\times\\nabla_p \\bar{T}_v",
                variables: "\\Delta Z: 두 등압면(p_1>p_2) 사이 층후(Thickness), \\bar{T}_v: 층평균 가온도, \\mathbf{V}_T: 온도풍 벡터(찬 공기를 왼쪽에 두고 등온선에 평행)"
              },
              {
                latex: "\\frac{\\partial \\mathbf{V}_g}{\\partial p} = -\\frac{R_d}{fp}\\mathbf{k}\\times\\nabla_p T \\iff \\frac{\\partial u_g}{\\partial \\ln p} = \\frac{R_d}{f}\\frac{\\partial T}{\\partial y}, \\quad \\frac{\\partial v_g}{\\partial \\ln p} = -\\frac{R_d}{f}\\frac{\\partial T}{\\partial x}",
                variables: "온도풍 미분형: 북반구 남→북 온도감소(\\partial T/\\partial y < 0) 시 고도에 따라 서풍 증가(\\partial u_g/\\partial z > 0)"
              }
            ],
            mechanisms: [
              "▶ **지균풍의 순전(Veering)과 반전(Backing)**: 북반구에서 고도가 높아짐에 따라 지균풍이 **시계방향으로 회전(순전)**하면 {{온난이류($-\\mathbf{V}_g\\cdot\\nabla T > 0$)}}, **반시계방향으로 회전(반전)**하면 {{한랭이류($-\\mathbf{V}_g\\cdot\\nabla T < 0$)}}가 발생한다(5급 '19, '25 기출).",
              "▶ **기압계의 연직 구조**: 한랭핵 저기압(온대저기압)은 상층으로 갈수록 층후가 얇아져 저기압이 강화되고, 온난핵 저기압(태풍)은 상층으로 갈수록 약화되어 상층 고기압으로 전환된다(5급 '16 기출).",
              "▶ **제트 스트리크 4사분면 2차 순환** [08-5D-01]: $\\mathbf{V}_a=\\frac{1}{f}\\mathbf{k}\\times\\frac{d\\mathbf{V}_g}{dt}$. 입구(가속)는 북향 $\\mathbf{V}_a$→우측 발산(상승·지상저기압 발달)·좌측 수렴(하강), 출구(감속)는 남향 $\\mathbf{V}_a$→좌측 발산(상승)·우측 수렴(하강).",
              "▶ **이동 저기압 곡률반경 & 토네이도 선회풍** [21/23/26-5D]: Blaton 식 $\\frac{1}{R_t}=\\frac{1}{R_s}(1-\\frac{C}{V}\\cos\\gamma)$ (동일 방향 $C<V$ 시 $R_t>R_s$로 원심력↓·경도풍↑). 토네이도는 $Ro\\gg 1$ 선회풍($V^2/r=\\frac{1}{\\rho}\\frac{\\partial p}{\\partial r}$) 적분(Rankine 내핵 $V\\propto r$·외핵 $V\\propto r^{-1}$); 일정감률 대기는 기압분포 유도 후 지균풍 산출."
            ],
            derivations: [
              {
                num: "②",
                title: "정역학 + 지균풍 결합을 통한 온도풍 방정식 및 온도이류 관계 유도 (5급 '13, '16, '25 기출)",
                steps: [
                  "Step 1. 등압좌표계 지균풍 $\\mathbf{V}_g = \\frac{1}{f}\\mathbf{k}\\times\\nabla_p\\Phi$을 기압 $p$에 대해 편미분한다:",
                  "$$\\frac{\\partial \\mathbf{V}_g}{\\partial p} = \\frac{1}{f}\\mathbf{k}\\times\\nabla_p\\left(\\frac{\\partial\\Phi}{\\partial p}\\right)$$",
                  "Step 2. 등압 정역학 방정식 $\\frac{\\partial\\Phi}{\\partial p} = -\\frac{R_d T}{p}$를 대입한다:",
                  "$$\\frac{\\partial \\mathbf{V}_g}{\\partial p} = -\\frac{R_d}{fp}\\mathbf{k}\\times\\nabla_p T$$",
                  "Step 3. $p_1$에서 $p_2$($p_1>p_2$)까지 적분하면 층평균 온도 $\\bar{T}$에 대해:",
                  "$$\\mathbf{V}_T = \\mathbf{V}_g(p_2) - \\mathbf{V}_g(p_1) = \\frac{R_d}{f}\\ln\\left(\\frac{p_1}{p_2}\\right)\\mathbf{k}\\times\\nabla_p\\bar{T}$$",
                  "Step 4. 온도이류와 풍향 회전의 관계: $\\mathbf{V}_g\\cdot\\nabla_p T = \\frac{fp}{R_d}\\mathbf{k}\\cdot\\left(\\mathbf{V}_g\\times\\frac{\\partial\\mathbf{V}_g}{\\partial p}\\right) = -\\frac{fp}{R_d}V_g^2\\frac{\\partial\\alpha}{\\partial p}$ (단, $\\alpha$는 수학적 방위각). 따라서 $-\\mathbf{V}_g\\cdot\\nabla_p T = -\\frac{f}{R_d}V_g^2\\frac{\\partial\\alpha}{\\partial \\ln p} > 0 \\iff$ 고도 증가 시 시계방향 회전(순전)."
                ],
                note: "중위도 상층 제트스트림이 300~200hPa 권계면 부근에서 최대가 되는 이유: 대류권에서는 극쪽이 차가워($\\partial T/\\partial y<0$) 서풍이 계속 증가하다가, 성층권에서는 극쪽이 따뜻해져($\\partial T/\\partial y>0$) 서풍이 다시 약화되기 때문이다(5급 '08 기출)."
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d13-1",
        type: "mcq",
        noteRef: "ref-d13-balanced",
        q: "북반구 동일한 기압경도력($V_g$) 하에서 정상 저기압 경도풍($V_L$), 지균풍($V_g$), 정상 고기압 경도풍($V_H$)의 크기 비교로 옳은 것은?",
        choices: [
          "$V_L < V_g < V_H \\le 2V_g$",
          "$V_H < V_g < V_L$",
          "$V_g < V_L < V_H$",
          "$V_L = V_g = V_H$"
        ],
        answer: 0,
        exp: "저기압에서는 원심력이 전향력과 같은 방향(외향)이라 아지균($V_L<V_g$), 고기압에서는 원심력이 기압경도력과 같은 방향(외향)이라 초지균($V_g<V_H\\le 2V_g$)이 됩니다."
      },
      {
        id: "q-d13-2",
        type: "essay",
        noteRef: "ref-d13-ageo-thermal",
        q: "[5급 기출 유형] 온도풍 관계식을 유도하고, 북반구에서 고도에 따른 지균풍의 순전(Veering)과 반전(Backing)이 각각 어떤 온도이류에 대응하는지 수식으로 증명하시오.",
        answer: "1) $\\mathbf{V}_g = \\frac{1}{f}\\mathbf{k}\\times\\nabla_p\\Phi$를 $p$로 편미분 후 정역학 $\\partial\\Phi/\\partial p = -R_d T/p$ 대입 → $\\partial\\mathbf{V}_g/\\partial p = -\\frac{R_d}{fp}\\mathbf{k}\\times\\nabla_p T$, 적분 시 $\\mathbf{V}_T = \\frac{R_d}{f}\\ln(p_1/p_2)\\mathbf{k}\\times\\nabla_p\\bar{T}$.\n2) 온도이류 $-\\mathbf{V}_g\\cdot\\nabla_p T = \\frac{fp}{R_d}V_g^2\\frac{\\partial\\alpha}{\\partial p}$에서 고도 증가(p 감소) 시 시계방향 회전(순전)이면 온난이류(+), 반시계방향 회전(반전)이면 한랭이류(-).",
        exp: "2013·2016·2019·2025년 5급에서 반복 출제된 최빈출 유도 테마입니다.",
        rubric: [
          "등압 지균풍과 정역학 방정식을 결합해 온도풍 미분형·적분형을 정확히 유도했는가?",
          "찬 공기를 왼쪽에 두고 등온선에 평행한 온도풍 방향을 명시했는가?",
          "순전(시계방향)→온난이류, 반전(반시계방향)→한랭이류를 수식/벡터로 증명했는가?",
          "권계면 부근 제트 최대풍속 또는 한랭핵/온난핵 저기압 구조와 연결했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 1.4 연직운동과 지상 기압 경향
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-14",
    track: "dyn",
    chapterNo: 1,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "I. 대기 지배방정식과 역학적 균형 — 1.4 연직운동과 지상 기압 경향",
    title: "1.4 연직운동·지상기압경향",
    subtitle: "연직속도 ω 진단 3방법(운동학·단열·지형) · 지상 기압 경향방정식 · Dines 보상원리 · 열적 순환",
    unitWeight: 9,
    planMatchKeywords: ["1.4", "연직운동", "기압 경향", "Dines"],
    pastExams: [
      { grade: "5급", year: "'14", label: "등압 연속식·기압경향 유도", examId: "dyn-ex-14-5a" },
      { grade: "5급", year: "'09", label: "종관 연직속도 추정 3방법 비교", examId: "dyn-ex-14-5b" },
      { grade: "5급", year: "'21", label: "가열 시 층후·지상 기압계 발달", examId: "dyn-ex-14-5c" },
      { grade: "7급", year: "'20", label: "O'Brien 보정·Dines 보상", examId: "dyn-ex-14-7a" }
    ],
    topics: [
      {
        id: "t-d14-1",
        title: "1.4.1 종관규모 연직운동($\\omega$) 진단 방법",
        items: [
          {
            id: "ref-d14-omega",
            heading: "① $w$와 $\\omega$의 관계 및 연직속도 추정 3대 방법(운동학적 · 단열적 · 지형강제)",
            definition: "종관규모 연직속도($w \\sim 1\\text{--}5\\,\\mathrm{cm\\,s^{-1}}$)는 수평풍보다 $10^{-3}$배 작아 직접 관측이 불가능하므로, 지배방정식을 통해 간접 진단한다.",
            equations: [
              {
                latex: "\\omega = \\frac{Dp}{Dt} = \\frac{\\partial p}{\\partial t} + \\mathbf{V}_h\\cdot\\nabla_h p + w\\frac{\\partial p}{\\partial z} \\approx -\\rho g w",
                variables: "\\omega: 연직 p-속도(\\mathrm{Pa\\,s^{-1}}). \\text{종관규모에서 } \\partial p/\\partial t, \\mathbf{V}_h\\cdot\\nabla p \\ll \\rho g w \\text{이므로 상승 시 } \\omega < 0"
              },
              {
                latex: "\\omega(p) = \\omega(p_s) + \\int_{p}^{p_s} \\left(\\frac{\\partial u}{\\partial x} + \\frac{\\partial v}{\\partial y}\\right)_p dp \\quad (\\text{운동학적 방법})",
                variables: "하층 수렴(\\nabla\\cdot\\mathbf{V}_h < 0) \\implies 상공으로 갈수록 \\omega 감소(상승 강화)"
              },
              {
                latex: "\\omega = \\frac{1}{S_p}\\left(\\frac{\\partial T}{\\partial t} + \\mathbf{V}_h\\cdot\\nabla_p T - \\frac{J}{c_p}\\right) \\quad (\\text{단열적 방법, } J=0)",
                variables: "S_p = \\frac{R_d T}{c_p p} - \\frac{\\partial T}{\\partial p} > 0, \\quad w_{\\text{topo}} = \\mathbf{V}_s\\cdot\\nabla h \\text{ (지형강제)}"
              }
            ],
            mechanisms: [
              "▶ **운동학적 방법 오차 누적과 O'Brien 보정**: 실제 바람의 수평발산은 지균풍(비발산) 성분과 거의 상쇄되는 소차(small residual)이므로 풍속 관측 오차(10%)가 발산 오차(100%+)로 증폭되어 상층 적분 시 누적된다 → 대기상단 $\\omega(p_T)=0$ 경계조건을 강제하는 **O'Brien 선형 보정** 적용.",
              "▶ **단열적 방법의 한계**: $J=0$(건조단열)을 가정하므로 강수·응결 잠열 방출 구역 및 경계층 난류 가열 구역에서 오차가 크고, $S_p \\to 0$(중립성층) 시 발산한다."
            ],
            tables: [
              {
                title: "종관규모 연직속도($\\omega$) 추정 방법 비교 (5급 '09 기출 핵심)",
                headers: ["방법", "기반 방정식", "장점", "단점 및 보완"],
                rows: [
                  ["운동학적 방법", "등압 연속방정식 연직적분", "비단열($J$) 무관, 계산 단순", "{{수평발산 관측오차 연직 누적}} → O'Brien 보정"],
                  ["단열적 방법", "열역학 에너지 방정식($J=0$)", "수평발산 불필요, 기온/바람 자료 활용", "잠열 방출·경계층 비단열 시 큰 오차, $S_p\\to 0$ 민감"],
                  ["준지균 오메가 방정식", "QG 와도식 + QG 열역학식 (4.2장)", "시간미분 불필요, 지위장만으로 단일시각 진단", "QG 근사(중위도·종관규모·$Ro\\ll 1$) 한계"]
                ]
              }
            ]
          }
        ]
      },
      {
        id: "t-d14-2",
        title: "1.4.2 지상 기압 경향방정식과 Dines 보상원리",
        items: [
          {
            id: "ref-d14-tendency",
            heading: "① 지상 기압 경향방정식 · Dines 2층 보상 모델 · 열적 직접순환",
            definition: "정역학 평형에서 지상 기압 $p_s$는 단위면적 위 전체 공기 기둥의 무게($p_s = \\int_0^\\infty \\rho g\\,dz$)와 같으므로, 지상 기압의 시간변화율은 연직 전층의 {{순 질량 수렴/발산}}에 의해 결정된다.",
            equations: [
              {
                latex: "\\frac{\\partial p_s}{\\partial t} = -g\\int_{0}^{\\infty} \\nabla_h\\cdot(\\rho\\mathbf{V}_h)\\,dz = -g\\int_{0}^{\\infty} \\rho(\\nabla_h\\cdot\\mathbf{V}_h)\\,dz - g\\int_{0}^{\\infty} \\mathbf{V}_h\\cdot\\nabla_h\\rho\\,dz",
                variables: "\\text{제1항: 연직 적분 수평발산(질량 유출입)}, \\quad \\text{제2항: 수평 밀도이류(온도이류)}"
              }
            ],
            mechanisms: [
              "▶ **Dines 보상원리(Dines' Compensation)**: 지상 저기압이 발달하려면 하층 수렴($\\nabla\\cdot\\mathbf{V}_h<0$)보다 **상층 발산($\\nabla\\cdot\\mathbf{V}_h>0$)의 절대값이 더 커야** 기둥 전체 순 질량이 감소하여 $\\partial p_s/\\partial t < 0$이 된다. 상층 발산과 하층 수렴은 서로 거의 상쇄되며, 그 작은 잔차가 지상 기압 변화를 만든다.",
              "▶ **무발산 고도(Level of Non-Divergence, LND)**: 대류권 중층 약 **500~600hPa** 부근에 위치하며, 이 고도에서 수평발산이 0이고 연직속도 $|\\omega|$가 최대가 된다.",
              "▶ **열적 직접순환(해륙풍·몬순)**: 지표 가열 → 층후 팽창 → 상층 등압면 융기 → 상층 발산 → 지상 기압 하강 → 하층 수렴 → 상승류 완성.",
              "▶ **등압면 가열과 기압계 발달** [21-5D-02]: 하층 가열→층후($\\Delta\\Phi$) 팽창→상층 등압면 상승·발산→연속방정식상 기주 질량 감소→지상 기압 하강(열적 저기압 형성)."
            ],
            derivations: [
              {
                num: "①",
                title: "정역학 + 연속방정식을 이용한 지상 기압 경향방정식 유도 (5급 '14 기출)",
                steps: [
                  "Step 1. 정역학 방정식 $\\partial p/\\partial z = -\\rho g$를 $z=0$부터 $z=\\infty$($p(\\infty)=0$)까지 적분한다:",
                  "$$p_s = g\\int_0^\\infty \\rho\\,dz$$",
                  "Step 2. 양변을 시간 $t$에 대해 편미분하고 연속방정식 $\\frac{\\partial\\rho}{\\partial t} = -\\nabla_h\\cdot(\\rho\\mathbf{V}_h) - \\frac{\\partial(\\rho w)}{\\partial z}$를 대입한다:",
                  "$$\\frac{\\partial p_s}{\\partial t} = -g\\int_0^\\infty \\nabla_h\\cdot(\\rho\\mathbf{V}_h)\\,dz - g\\Big[\\rho w\\Big]_0^\\infty$$",
                  "Step 3. 평탄 지표($w(0)=0$) 및 대기상단($\\rho(\\infty)=0$) 경계조건으로 마지막 항이 0이 되어:",
                  "$$\\frac{\\partial p_s}{\\partial t} = -g\\int_0^\\infty \\nabla_h\\cdot(\\rho\\mathbf{V}_h)\\,dz$$"
                ],
                note: "상층 발산과 하층 수렴이 거의 상쇄되므로, 이 식을 관측 바람으로 직접 적분해 지상 기압 변화를 예보하면 오차가 매우 크다(Richardson 수치예보 실패의 핵심 원인 중 하나)."
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d14-1",
        type: "mcq",
        noteRef: "ref-d14-tendency",
        q: "Dines 보상원리에 따라 지상 저기압이 발달($\\partial p_s/\\partial t < 0$)하기 위한 상·하층 수렴·발산 조건으로 옳은 것은?",
        choices: [
          "상층 발산의 크기가 하층 수렴의 크기보다 커서 기둥 전체 순 발산이 발생해야 한다.",
          "하층 수렴의 크기가 상층 발산의 크기보다 커야 한다.",
          "전층에서 수렴이 발생해야 한다.",
          "500hPa 무발산 고도에서 연직속도 $\\omega$가 0이어야 한다."
        ],
        answer: 0,
        exp: "기둥 전체의 질량이 줄어들어야 지상 기압이 하강하므로 상층 발산 > 하층 수렴이어야 합니다. 500hPa LND에서는 수평발산이 0이고 $|\\omega|$가 최대입니다."
      },
      {
        id: "q-d14-2",
        type: "essay",
        noteRef: "ref-d14-omega",
        q: "[5급 기출 유형] 종관규모 연직속도($\\omega$)를 추정하는 운동학적 방법과 단열적 방법의 수식을 제시하고, 각각의 장단점과 보완책을 서술하시오.",
        answer: "1) 운동학적 방법: $\\omega(p)=\\omega(p_s)+\\int_p^{p_s}\\nabla_p\\cdot\\mathbf{V}_h\\,dp$. 비단열 무관하나 발산 관측오차가 연직 적분 시 누적되므로 O'Brien 보정($\\omega(p_T)=0$) 적용.\n2) 단열적 방법: $\\omega = \\frac{1}{S_p}(\\partial T/\\partial t + \\mathbf{V}_h\\cdot\\nabla_p T)$ ($J=0$). 발산 계산 불필요하나 잠열방출·경계층 가열 시 오차가 크고 중립성층($S_p\\to 0$)에 취약.\n3) 대안: 단일 시각 지위장만으로 진단 가능한 준지균 오메가/Q-벡터 방정식 활용.",
        exp: "2009·2014년 5급 기출 핵심 논점입니다.",
        rubric: [
          "운동학적 방법의 적분식과 단열적 방법의 수식을 정확히 기술했는가?",
          "운동학적 방법의 발산 오차 누적 원인과 O'Brien 보정을 설명했는가?",
          "단열적 방법의 비단열(잠열) 및 중립성층($S_p\\to 0$) 한계를 명시했는가?",
          "준지균 오메가 방정식과의 비교 관점을 제시했는가?"
        ]
      }
    ]
  }
];
