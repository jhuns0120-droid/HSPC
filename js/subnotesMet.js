/**
 * HSPC Corp. 5급 공채 2차 기상직 고밀도 서브노트
 * 규격: [5급 공개경쟁채용시험 과학기술직군 - 기상직] 서브노트
 * 위계: ■ 대단원 → 1) 소주제 → ① 세부개념 → (1) 개념/정의 · (2) 지배방정식($$...$$)+변수 · (3) 메커니즘 ▶ · (4) 비교표/한계점
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_MET = [
  // ── 기상역학 3.2 로스비 파동과 지균조절 ────────────────────────────────────
  {
    id: "sn-dyn-32",
    track: "dyn",
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 - 기상직] 서브노트",
    chapterTitle: "■ 3.2 로스비 파동과 지균조절 (Holton Ch.5)",
    title: "3.2 로스비 파동 · 지균조절",
    subtitle: "순압 로스비파 분산관계 · 군속도 · 단파/장파 비교 · 로스비 변형반경",
    unitWeight: 12,
    planMatchKeywords: ["3.2", "로스비", "지균조절", "기상역학"],
    pastDbFilter: { cats: ["5D", "7D", "9D"], keywords: ["로스비", "지균조절", "변형반경", "군속도"] },
    topics: [
      {
        id: "t-d32-1",
        title: "1) 순압 로스비 파동 (Barotropic Rossby Wave)",
        items: [
          {
            id: "ref-d32-disp",
            heading: "① 복원 메커니즘과 분산관계식 · 군속도",
            definition: "중위도 행성와도의 남북 경도({{$\\beta$-효과}})를 복원력으로 하여 절대와도 보존 법칙에 따라 평균류에 대해 항상 서쪽으로 전파하는 대규모 저주파 횡파.",
            equations: [
              {
                latex: "\\left(\\frac{\\partial}{\\partial t} + \\bar{u}\\frac{\\partial}{\\partial x}\\right)\\nabla^2 \\psi' + \\beta \\frac{\\partial \\psi'}{\\partial x} = 0",
                variables: "\\psi': 섭동 유선함수, \\bar{u}: 일정한 기본 동서류, \\beta = \\frac{\\partial f}{\\partial y} = \\frac{2\\Omega \\cos\\phi}{a}: 행성와도 남북경도, \\nabla^2\\psi' = \\zeta': 상대와도 섭동"
              },
              {
                latex: "c = \\frac{\\omega}{k} = \\bar{u} - \\frac{\\beta}{k^2 + l^2}, \\qquad c_{gx} = \\frac{\\partial \\omega}{\\partial k} = \\bar{u} + \\frac{\\beta(k^2 - l^2)}{(k^2 + l^2)^2}",
                variables: "c: 동서 위상속도, \\omega: 각진동수, k=\\frac{2\\pi}{L_x}: 동서 파수, l=\\frac{2\\pi}{L_y}: 남북 파수, c_{gx}: 동서 군속도(에너지 전파속도)"
              }
            ],
            mechanisms: [
              "▶ 복원 메커니즘: 공기덩이가 북상($\\delta y > 0$)하면 행성와도 $f$ 증가 → 절대와도($\\zeta + f$) 보존을 위해 상대와도 $\\zeta$ 감소(고기압성 회전) → 서쪽 구간에서 남풍, 동쪽 구간에서 북풍 유도 → 파동의 위상선이 항상 평균류 대비 {{서진}}($c - \\bar{u} < 0$).",
              "▶ 분산성: 위상속도 $c$가 파수 $(k, l)$에 의존하므로 {{분산파}}이며, 파장이 길수록($k, l$ 작을수록) 서진 속도가 커져 서풍($\\bar{u} > 0$)과 상쇄 시 {{정체파}}($c = 0$, $K_s = \\sqrt{\\beta / \\bar{u}}$) 형성."
            ],
            comparisonTable: {
              caption: "로스비 단파 vs 장파의 위상·에너지 전파 비교",
              headers: ["구분", "파수 조건", "위상속도 (c - ū)", "군속도 (c_gx - ū)", "종관 기상학적 의미"],
              rows: [
                ["단파 (Short wave)", "{{k > l}} (동서 파장 짧음)", "약한 서진 (전체적으로 동진)", "{{동진 (> 0)}}", "하류 발달(Downstream development) 에너지 전달"],
                ["장파 (Long wave)", "{{k < l}} (동서 파장 김)", "강한 서진", "{{서진 (< 0)}}", "서풍과 상쇄 시 정체성 행성파·블로킹 형성"]
              ]
            },
            limitations: [
              "▶ 순압·수평비발산 가정에 기반하므로 연직 바람시어와 수평 온도경도에 의한 경압 불안정(온대저기압의 자발적 발달)은 설명할 수 없다."
            ]
          }
        ]
      },
      {
        id: "t-d32-2",
        title: "2) 지균조절 (Geostrophic Adjustment)과 로스비 변형반경",
        items: [
          {
            id: "ref-d32-adj",
            heading: "① 천수 방정식 기반 지균조절과 로스비 변형반경 ($L_R$)",
            definition: "초기 질량장(기압장) 또는 운동량장(바람장)의 불균형이 {{관성중력파}}를 방출하며 에너지를 분산시킨 뒤 새로운 지균균형 상태에 도달하는 과정.",
            equations: [
              {
                latex: "L_R = \\frac{\\sqrt{gH}}{f_0} \\quad (\\text{순압}), \\qquad L_D = \\frac{NH}{f_0} \\quad (\\text{경압/성층 대기})",
                variables: "L_R: 외부(순압) 로스비 변형반경(\\approx 2000\\sim3000\\,\\text{km}), L_D: 내부(경압) 로스비 변형반경(\\approx 1000\\,\\text{km}), g: 중력가속도, H: 등가깊이/규모고도, N: 부력진동수(Brunt-Väisälä frequency), f_0: 코리올리 파라미터"
              }
            ],
            comparisonTable: {
              caption: "수평 규모(L)와 로스비 변형반경(L_R) 비교에 따른 조절 양상",
              headers: ["규모 조건", "지배적 물리 과정", "조절 방향", "최종 균형장 특징"],
              rows: [
                ["{{L ≪ L_R}} (소규모)", "발산·중력파 전파 우세", "{{질량장(기압장)이 바람장에 적응}}", "초기 바람장(와도)이 거의 보존됨"],
                ["{{L ≫ L_R}} (대규모)", "회전(코리올리) 효과 우세", "{{바람장이 질량장(기압장)에 적응}}", "초기 기압장(질량)이 거의 보존됨"]
              ]
            }
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d32-1",
        type: "essay",
        noteRef: "ref-d32-disp",
        q: "[5급 기상역학 서술형] 순압 로스비 파동의 분산관계식과 동서 군속도 식을 유도·제시하고, 단파(k>l)와 장파(k<l)의 에너지 전파 방향 및 정체파 조건을 물리적 메커니즘과 함께 서술하시오.",
        answer: "1) 분산관계식: c = ū - β/(k²+l²), 군속도 c_gx = ū + β(k²-l²)/(k²+l²)².\n2) 복원력: β-효과(행성와도 남북경도)와 절대와도(ζ+f) 보존으로 인해 평균류 대비 항상 서진.\n3) 단파(k>l)는 군속도가 동진(하류발달), 장파(k<l)는 군속도가 서진하며 c=0일 때 정체파(K_s = √(β/ū)) 형성.",
        rubric: [
          "분산관계식 c = ū - β/(k²+l²) 및 동서 군속도 c_gx 식을 정확히 기술했는가?",
          "변수(ū, β, k, l, ψ')의 물리적 정의를 누락 없이 밝혔는가?",
          "공기덩이 북상/남하 시 절대와도(ζ+f) 보존에 의한 서진 메커니즘을 인과적으로 서술했는가?",
          "단파(k>l) vs 장파(k<l) 에너지 전파 비교 및 정체파 조건(c=0)을 명시했는가?"
        ]
      },
      {
        id: "q-d32-2",
        type: "essay",
        noteRef: "ref-d32-adj",
        q: "[5급 기상역학 서술형] 지균조절 과정에서 순압·경압 로스비 변형반경(L_R, L_D)을 정의하고, 수평 규모 L이 L_R보다 훨씬 작을 때와 클 때 질량장과 바람장의 조절 양상을 비교 서술하시오.",
        answer: "1) L_R = √(gH)/f₀ (순압), L_D = NH/f₀ (경압).\n2) 관성중력파 방출을 통해 불균형 에너지를 분산하며 지균균형 도달.\n3) L ≪ L_R: 질량장이 바람장에 적응(초기 바람 보존) / L ≫ L_R: 바람장이 질량장에 적응(초기 기압장 보존).",
        rubric: [
          "순압(L_R=√(gH)/f₀)과 경압(L_D=NH/f₀) 변형반경 수식을 정확히 기술했는가?",
          "g, H, N, f₀ 변수의 물리적 의미를 정의했는가?",
          "관성중력파 방출에 의한 에너지 분산 메커니즘을 서술했는가?",
          "L ≪ L_R vs L ≫ L_R 조절 방향과 보존장을 명확히 대조했는가?"
        ]
      }
    ]
  },

  // ── 기상역학 3.3 대기 불안정 ───────────────────────────────────────────────
  {
    id: "sn-dyn-33",
    track: "dyn",
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 - 기상직] 서브노트",
    chapterTitle: "■ 3.3 대기 불안정 (순압 · 경압 불안정)",
    title: "3.3 순압 · 경압 불안정",
    subtitle: "Rayleigh-Kuo 조건 · Eady 모델 · APE→EKE 변환 · 기압골 서경 구조",
    unitWeight: 12,
    planMatchKeywords: ["3.3", "불안정", "경압", "순압"],
    pastDbFilter: { cats: ["5D", "7D", "9D"], keywords: ["순압", "경압", "불안정", "유효위치에너지"] },
    topics: [
      {
        id: "t-d33-1",
        title: "1) 순압 불안정 vs 경압 불안정 체계 비교",
        items: [
          {
            id: "ref-d33-instab",
            heading: "① 지배 조건 · 에너지 변환 경로 · 연직 위상 구조",
            definition: "기본류의 수평 바람시어({{순압 불안정}}) 또는 연직 바람시어·수평 온도경도({{경압 불안정}})로부터 섭동이 에너지를 추출하여 지수적으로 성장하는 역학적 불안정.",
            equations: [
              {
                latex: "\\beta - \\frac{\\partial^2 \\bar{u}}{\\partial y^2} = 0 \\quad (\\text{Rayleigh-Kuo 순압 불안정 필요조건})",
                variables: "\\beta = \\partial f/\\partial y: 행성와도 남북경도, \\bar{u}(y): 남북으로 변하는 기본 동서류, \\beta - \\bar{u}_{yy}: 기본류 절대와도의 남북경도"
              },
              {
                latex: "\\frac{\\partial \\bar{q}}{\\partial y} = \\beta - \\frac{\\partial^2 \\bar{u}}{\\partial y^2} - \\frac{f_0^2}{\\rho_0}\\frac{\\partial}{\\partial z}\\left(\\frac{\\rho_0}{N^2}\\frac{\\partial \\bar{u}}{\\partial z}\\right) \\quad (\\text{Charney-Stern 경압 불안정 필요조건})",
                variables: "\\bar{q}: 기본류 준지균 위치와도(QGPV), \\rho_0(z): 기준 밀도, N^2: 정적안정도(부력진동수 제곱), \\partial \\bar{u}/\\partial z: 연직 바람시어(온도풍 관계로 남북 온도경도와 직결)"
              }
            ],
            mechanisms: [
              "▶ 경압 불안정(중위도 온대저기압 발달)의 핵심 구조: {{기압골(지위고도 골)은 고도에 따라 서쪽으로 기울어짐(서경)}}하고, {{온도골은 기압골보다 서쪽}}에 위치하여 기압골 동쪽에서 {{온난공기 북상(극향 열수송)}} 및 상승, 서쪽에서 한랭공기 남하 및 하강 발생.",
              "▶ 에너지 변환: 기본류의 수평 온도경도에 저장된 {{평균 유효위치에너지(ZAPE) → 와동 유효위치에너지(EAPE) → 와동 운동에너지(EKE)}}로 전환."
            ],
            comparisonTable: {
              caption: "순압 불안정 vs 경압 불안정 대조",
              headers: ["구분", "순압 불안정 (Barotropic)", "경압 불안정 (Baroclinic)"],
              rows: [
                ["에너지원", "기본류 수평 시어의 {{평균 운동에너지(ZKE)}}", "남북 온도경도의 {{유효위치에너지(APE)}}"],
                ["필요조건", "영역 내 $\\beta - \\partial^2\\bar{u}/\\partial y^2$ 부호 변화", "영역 내 $\\partial\\bar{q}/\\partial y$ 부호 변화 (또는 상하 경계 온도경도)"],
                ["위상 기울기", "수평면에서 기본류 시어와 반대 방향 기울어짐", "연직면에서 고도에 따라 {{서경(Westward tilt)}}"],
                ["대표 현상", "열대 편동풍 제트 파동, 제트기류 수평 사행", "중위도 {{온대저기압}}의 발달"]
              ]
            }
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d33-1",
        type: "essay",
        noteRef: "ref-d33-instab",
        q: "[5급 기상역학 서술형] 순압 불안정과 경압 불안정의 필요조건(Rayleigh-Kuo / Charney-Stern), 에너지 변환 경로, 그리고 경압 불안정 발달 시 기압골과 온도골의 연직 위상 구조를 비교 서술하시오.",
        answer: "1) 순압: β - ∂²ū/∂y² 부호 변화(ZKE→EKE).\n2) 경압: ∂q̄/∂y 부호 변화(ZAPE→EAPE→EKE), 기압골은 고도에 따라 서경, 온도골은 기압골 서쪽에 위치하여 극향 열수송 및 상승/하강 유발.",
        rubric: [
          "Rayleigh-Kuo 및 Charney-Stern 수식을 정확히 기술했는가?",
          "q̄, β, N², ∂ū/∂z 등 변수 정의를 명시했는가?",
          "ZAPE → EAPE → EKE 에너지 변환과 기압골 서경·극향 열수송 메커니즘을 연결했는가?",
          "순압 vs 경압 불안정의 에너지원·위상구조·대표현상을 대조했는가?"
        ]
      }
    ]
  },

  // ── 기상역학 4.1~4.2 준지균(QG) 방정식계 · 오메가 방정식 · Q-벡터 ──────────
  {
    id: "sn-dyn-41",
    track: "dyn",
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 - 기상직] 서브노트",
    chapterTitle: "■ 4.1~4.2 준지균(QG) 이론 · 오메가 방정식 · Q-벡터",
    title: "4.1~4.2 준지균 · 오메가 · Q-벡터",
    subtitle: "QG 4대 가정 · 전통적 오메가 방정식 · Q-벡터 수렴과 상승운동",
    unitWeight: 14,
    planMatchKeywords: ["4.1", "4.2", "준지균", "오메가", "Q-벡터"],
    pastDbFilter: { cats: ["5D", "7D", "9D"], keywords: ["준지균", "오메가", "Q-벡터", "와도이류"] },
    topics: [
      {
        id: "t-d41-1",
        title: "1) 준지균(QG) 근사의 4대 가정 및 오메가 방정식",
        items: [
          {
            id: "ref-d41-qg",
            heading: "① 준지균 근사 가정과 전통적 오메가 방정식 vs Q-벡터 형태",
            definition: "중위도 종관규모 운동($Ro \\ll 1$)에서 음파·중력파를 여과하고 지균풍과 2차 비지균 순환(연직운동)의 상호작용을 진단·예측하는 핵심 방정식계.",
            equations: [
              {
                latex: "\\left(\\nabla^2 + \\frac{f_0^2}{\\sigma}\\frac{\\partial^2}{\\partial p^2}\\right)\\omega = \\underbrace{\\frac{f_0}{\\sigma}\\frac{\\partial}{\\partial p}\\left[\\mathbf{V}_g \\cdot \\nabla(\\zeta_g + f)\\right]}_{\\text{차등 와도이류항 (A)}} + \\underbrace{\\frac{R}{\\sigma p}\\nabla^2\\left(\\mathbf{V}_g \\cdot \\nabla T\\right)}_{\\text{온도이류 라플라시안항 (B)}}",
                variables: "\\omega = dp/dt: 등압면 연직속도(\\omega<0\\text{ 상승}), \\sigma = -\\frac{RT}{p\\theta}\\frac{\\partial \\theta}{\\partial p}: 정적안정도 파라미터, \\mathbf{V}_g: 지균풍, \\zeta_g: 지균 상대와도, R: 건조공기 기체상수"
              },
              {
                latex: "\\left(\\sigma\\nabla^2 + f_0^2\\frac{\\partial^2}{\\partial p^2}\\right)\\omega = -2\\nabla \\cdot \\mathbf{Q}, \\qquad \\mathbf{Q} = \\left(-\\frac{R}{p}\\frac{\\partial \\mathbf{V}_g}{\\partial x}\\cdot\\nabla T,\\; -\\frac{R}{p}\\frac{\\partial \\mathbf{V}_g}{\\partial y}\\cdot\\nabla T\\right)",
                variables: "\\mathbf{Q}: 준지균 강제력 벡터(지균풍에 의한 수평 온도경도 변화율). \\nabla\\cdot\\mathbf{Q} < 0 (Q\\text{-벡터 수렴}) \\Rightarrow \\omega < 0 (\\text{상승운동})"
              }
            ],
            mechanisms: [
              "▶ QG 4대 가정: ① 작은 로스비 수({{$Ro \\ll 1$}}), ② $\\beta$-평면 근사($f = f_0 + \\beta y$, $|\\beta y| \\ll f_0$), ③ 정적안정도 {{$\\sigma = \\sigma(p)$}}만 의존, ④ 수평 이류는 지균풍($\\mathbf{V}_g$)만 사용하되 {{수평 발산항}}에만 비지균풍($\\mathbf{V}_a$) 포함.",
              "▶ 상승운동($\\omega < 0$) 강제 조건: 좌변은 $-\\omega$에 비례하므로 ① {{고도에 따라 증가하는 양의 와도이류(상층 PVA)}} + ② {{하층 온난이류(WAA)}} 구역에서 강한 상승운동 발생."
            ],
            comparisonTable: {
              caption: "전통적 오메가 방정식 vs Q-벡터 오메가 방정식 비교",
              headers: ["구분", "전통적 오메가 방정식", "Q-벡터 오메가 방정식"],
              rows: [
                ["강제력 항", "차등 와도이류(A) + 온도이류 라플라시안(B)", "{{단일 강제력 항 ($-2\\nabla\\cdot\\mathbf{Q}$)}}"],
                ["부분 상쇄 문제", "A항과 B항이 서로 반대 부호로 {{부분 상쇄}} 발생", "부분 상쇄 문제 완전 제거 (단일 등압면 진단 가능)"],
                ["전선발생 연계", "직접 표현 어려움", "$\\mathbf{Q}$가 등온선에 수직으로 향하면 {{전선발생(Frontogenesis)}} 진단"]
              ]
            },
            limitations: [
              "▶ 적도(낮은 $f$), 전선면·태풍 중심($Ro \\sim 1$), 강한 비단열 가열(잠열 방출) 및 지형 강제력이 지배적인 중규모 대류계에서는 QG 근사 정확도가 급격히 저하된다."
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d41-1",
        type: "essay",
        noteRef: "ref-d41-qg",
        q: "[5급 기상역학 서술형] 준지균(QG) 근사의 4가지 가정을 제시하고, 전통적 오메가 방정식과 Q-벡터 오메가 방정식의 수식·상승운동 강제 조건 및 Q-벡터 도입의 장점을 비교 서술하시오.",
        answer: "1) QG 4가정: Ro≪1, β-평면, σ=σ(p), 이류는 V_g·발산항만 V_a.\n2) 전통적 오메가: 상층 PVA + 하층 WAA → ω<0(상승), 단 두 항의 부분 상쇄 문제 존재.\n3) Q-벡터: (σ∇²+f₀²∂²/∂p²)ω = -2∇·Q → Q-벡터 수렴(∇·Q<0) 구역 상승, 부분 상쇄 제거 및 단일 등압면·전선발생 진단 가능.",
        rubric: [
          "QG 근사의 4대 가정을 정확히 열거했는가?",
          "전통적 오메가 방정식과 Q-벡터 오메가 방정식 수식·변수를 정확히 기술했는가?",
          "상층 PVA + 하층 WAA 및 ∇·Q < 0 → ω < 0(상승) 부호 관계를 정확히 설명했는가?",
          "전통적 형태 대비 Q-벡터의 장점(부분 상쇄 제거, 단일 고도 진단, 전선발생)을 제시했는가?"
        ]
      }
    ]
  },

  // ── 기상역학 5.1 행성경계층과 에크만 층 ────────────────────────────────────
  {
    id: "sn-dyn-51",
    track: "dyn",
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 - 기상직] 서브노트",
    chapterTitle: "■ 5.1 행성경계층과 에크만 층 (Ekman Layer)",
    title: "5.1 에크만 층 · 에크만 펌핑",
    subtitle: "에크만 나선 해 · 45° 편향 · 에크만 펌핑 연직속도 · 스핀다운",
    unitWeight: 10,
    planMatchKeywords: ["5.1", "에크만", "경계층"],
    pastDbFilter: { cats: ["5D", "7D", "9D"], keywords: ["에크만", "경계층", "펌핑", "스핀다운"] },
    topics: [
      {
        id: "t-d51-1",
        title: "1) 에크만 나선과 에크만 펌핑 (Ekman Pumping)",
        items: [
          {
            id: "ref-d51-ekman",
            heading: "① 3힘 균형(기압경도력·코리올리력·마찰력)과 에크만 펌핑",
            definition: "자유대기와 지표면 사이의 행성경계층에서 {{기압경도력·코리올리력·난류마찰력}}이 3힘 균형을 이루어 바람이 등압선을 가로질러 저기압 중심으로 수렴하고 상승운동(에크만 펌핑)을 유도하는 역학.",
            equations: [
              {
                latex: "u = u_g\\left(1 - e^{-\\gamma z}\\cos\\gamma z\\right), \\quad v = u_g e^{-\\gamma z}\\sin\\gamma z, \\qquad \\gamma = \\sqrt{\\frac{f}{2K_m}}, \\quad D_E = \\frac{\\pi}{\\gamma} = \\pi\\sqrt{\\frac{2K_m}{f}}",
                variables: "u_g: 자유대기 지균풍, K_m: 일정한 와동점성계수, D_E: 에크만 층 두께(\\approx 1\\,\\text{km}), z: 지표면으로부터의 고도"
              },
              {
                latex: "w_E = \\frac{1}{2\\gamma}\\zeta_g = \\sqrt{\\frac{K_m}{2f}}\\,\\zeta_g, \\qquad \\tau_E = \\frac{H}{w_E / (\\zeta_g/f)} = \\frac{H}{\\sqrt{K_m f / 2}}",
                variables: "w_E: 에크만 층 상단 연직속도(저기압 \\zeta_g>0\\text{ 시 상승}), \\tau_E: 스핀다운 시간규모(마찰에 의한 종관 저기압 감쇠 시간 \\approx 3\\sim5\\text{일})"
              }
            ],
            mechanisms: [
              "▶ 에크만 나선: 지표 부근($z \\to 0$)에서 바람은 지균풍 방향보다 저기압 쪽으로 {{45°}} 편향되며, 고도가 올라갈수록 시계방향으로 회전(북반구)하며 풍속 증가.",
              "▶ 에크만 펌핑과 스핀다운: 저기압($\\zeta_g > 0$) 경계층 내 수렴 → 상단에서 상승($w_E > 0$) → 자유대기 내 {{수평 발산}} 유도 → 와도 신장항 감소로 저기압 약화(스핀다운)."
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d51-1",
        type: "essay",
        noteRef: "ref-d51-ekman",
        q: "[5급 기상역학 서술형] 에크만 층의 수평바람 해와 에크만 펌핑 속도(w_E) 식을 제시하고, 마찰에 의한 종관 저기압의 스핀다운(Spin-down) 메커니즘을 서술하시오.",
        answer: "1) u=u_g(1-e^-γz cosγz), v=u_g e^-γz sinγz (γ=√(f/2K_m), D_E=π/γ).\n2) w_E = √(K_m/2f) ζ_g.\n3) 저기압 경계층 수렴→상승(w_E>0)→자유대기 수평 발산→절대와도 감소로 저기압 감쇠(스핀다운 시간규모 τ_E ≈ 수일).",
        rubric: [
          "에크만 나선 해(u, v)와 에크만 두께 D_E를 정확히 기술했는가?",
          "에크만 펌핑 속도 w_E = √(K_m/2f)·ζ_g 식과 변수를 명시했는가?",
          "지표 45° 편향 및 고도에 따른 시계방향 회전(북반구)을 설명했는가?",
          "경계층 수렴 → 상승 → 자유대기 발산 → 와도 감소(스핀다운) 인과를 연결했는가?"
        ]
      }
    ]
  },

  // ── 물리기상학 2장 구름물리학 (Bulk vs Bin) ─────────────────────────────────
  {
    id: "sn-phys-2",
    track: "phys",
    subject: "물리기상학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 - 기상직] 서브노트",
    chapterTitle: "■ 2장 구름물리학 · 강수 과정 및 미세물리 모수화",
    title: "물리 2장 구름물리 · Bulk vs Bin",
    subtitle: "퀠러 곡선 · 충돌병합 vs 빙정과정 · 미세물리 모수화(Bulk vs Bin)",
    unitWeight: 12,
    planMatchKeywords: ["구름물리", "강수", "물리기상학", "Bulk", "Bin"],
    pastDbFilter: { cats: ["5P", "7P"], keywords: ["구름", "퀠러", "빙정", "충돌병합", "모수화"] },
    topics: [
      {
        id: "t-p2-1",
        title: "1) 구름방울 활성화(퀠러 곡선) 및 강수 형성 메커니즘",
        items: [
          {
            id: "ref-p2-kohler",
            heading: "① 퀠러 방정식(곡률효과 vs 용질효과)과 수치모델 Bulk vs Bin 비교",
            definition: "대기 중 흡습성 응결핵(CCN)이 수증기를 흡수해 구름방울로 활성화되는 임계 과포화 조건({{퀠러 곡선}})과, 구름입자가 빗방울로 성장하는 {{충돌병합}}·{{빙정과정}}.",
            equations: [
              {
                latex: "\\frac{e_r}{e_s(\\infty)} = 1 + \\frac{a}{r} - \\frac{b}{r^3}, \\qquad a = \\frac{2\\sigma_w}{\\rho_l R_v T}, \\quad b = \\frac{3 i m_s M_w}{4\\pi \\rho_l M_s}",
                variables: "e_r/e_s(\\infty): 반경 r인 용액방울의 포화비, a/r: 곡률효과(켈빈 효과, 포화증기압 증가), -b/r^3: 용질효과(라울의 법칙, 포화증기압 감소), \\sigma_w: 표면장력, m_s: 용질 질량"
              }
            ],
            mechanisms: [
              "▶ 베르게론-핀다이젠(빙정과정): $0^\\circ\\text{C} \\sim -40^\\circ\\text{C}$ 과냉각 수적과 빙정이 공존할 때, 동일 온도에서 {{과냉각 수적의 포화수증기압($e_{sw}$) > 빙정의 포화수증기압($e_{si}$)}} → 수적 증발·빙정 승화 성장(약 $-12 \\sim -15^\\circ\\text{C}$에서 $e_{sw}-e_{si}$ 최대).",
              "▶ 온난구름(충돌병합): 응결 성장만으로는 $r \\approx 20\\,\\mu\\text{m}$ 부근에서 성장 둔화 → 입자 크기 차이에 따른 종단낙하속도 차이로 충돌·병합 성장."
            ],
            comparisonTable: {
              caption: "수치예보 미세물리 모수화: Bulk vs Bin 비교",
              headers: ["구분", "Bulk 모수화 (1-Moment / 2-Moment)", "Bin (Spectral) 모수화"],
              rows: [
                ["입자크기분포(PSD)", "감마·지수분포 등 {{사전 가정된 해석적 함수}} 사용", "크기 구간(Bin)을 수십 개로 나누어 {{직접 예단}}"],
                ["계산 비용", "{{매우 낮음}} (현업 수치예보 모델 표준)", "{{매우 높음}} (연구용·구름분해 모델 중심)"],
                ["물리적 정밀도", "혼합비(1M)·수농도(2M)만 예단 → 분포 왜곡 한계", "에어로졸-구름 상호작용 및 충돌병합 정밀 모의"]
              ]
            }
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-p2-1",
        type: "essay",
        noteRef: "ref-p2-kohler",
        q: "[5급 물리기상학 서술형] 퀠러 방정식의 두 항(곡률효과·용질효과)의 물리적 의미를 설명하고, 수치모델 구름 미세물리 모수화에서 Bulk 방식과 Bin 방식을 비교 서술하시오.",
        answer: "1) e_r/e_s = 1 + a/r - b/r³: a/r은 표면장력에 의한 곡률효과(증발 촉진), -b/r³은 용질효과(증기압 하강).\n2) Bulk는 PSD를 해석적 분포로 가정해 계산 효율적(현업 표준), Bin은 크기 구간별 직접 예단으로 정밀하나 계산비용 극심.",
        rubric: [
          "퀠러 방정식 e_r/e_s(∞) = 1 + a/r - b/r³ 수식을 정확히 기술했는가?",
          "곡률효과(a/r)와 용질효과(-b/r³)의 물리적 원리 및 임계반경/임계과포화를 설명했는가?",
          "Bulk(1M/2M)와 Bin 모수화의 PSD 처리 방식 차이를 명확히 서술했는가?",
          "계산 비용·현업 적용성·물리적 정밀도 측면의 비교표를 완성했는가?"
        ]
      }
    ]
  },

  // ── 물리기상학 3장 레이더 및 위성 기상학 ───────────────────────────────────
  {
    id: "sn-phys-3",
    track: "phys",
    subject: "물리기상학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 - 기상직] 서브노트",
    chapterTitle: "■ 3장 레이더 및 위성 기상학",
    title: "물리 3장 레이더 · 위성 기상학",
    subtitle: "기상레이더 방정식 · 도플러 딜레마 · 이중편파 · 위성 채널 비교",
    unitWeight: 12,
    planMatchKeywords: ["레이더", "위성", "도플러", "물리기상학"],
    pastDbFilter: { cats: ["5P", "7P"], keywords: ["레이더", "도플러", "위성", "이중편파", "적외"] },
    topics: [
      {
        id: "t-p3-1",
        title: "1) 도플러 기상레이더 원리와 도플러 딜레마",
        items: [
          {
            id: "ref-p3-radar",
            heading: "① 레이더 방정식 · 반사도 인자($Z$) · 도플러 딜레마",
            definition: "전자기파를 강수 입자에 송신해 후방산란된 수신전력으로부터 강수강도($Z$-$R$ 관계)를 추정하고, 위상변화로 시선속도를 관측하는 원격탐사 장비.",
            equations: [
              {
                latex: "P_r = \\frac{C |K|^2 Z}{r^2}, \\qquad Z = \\sum_{i} D_i^6, \\qquad \\text{dBZ} = 10\\log_{10} Z",
                variables: "P_r: 평균 수신전력, C: 레이더 상수, |K|^2: 유전율 인자(물\\approx 0.93, 얼음\\approx 0.197), Z: 레이더 반사도 인자(\\text{mm}^6/\\text{m}^3), D_i: 강수입자 직경, r: 레이더로부터 거리"
              },
              {
                latex: "r_{\\max} = \\frac{c}{2\\,\\text{PRF}}, \\quad v_{\\max} = \\frac{\\lambda\\,\\text{PRF}}{4} \\quad \\Longrightarrow \\quad r_{\\max} \\cdot v_{\\max} = \\frac{c\\lambda}{8}",
                variables: "r_{\\max}: 최대 탐지거리(거리접힘 한계), v_{\\max}: 나이퀴스트 속도(속도접힘 한계), \\text{PRF}: 펄스반복주파수, c: 광속, \\lambda: 레이더 파장"
              }
            ],
            mechanisms: [
              "▶ 도플러 딜레마: $r_{\\max} \\cdot v_{\\max} = c\\lambda/8$ 상충관계로 인해 PRF를 높이면 $v_{\\max}$는 커지나 $r_{\\max}$가 줄어들고, PRF를 낮추면 반대 현상 발생 → 해결책: {{이중 PRF (Dual-PRF)}}, {{파장 확대(S-밴드 활용)}}.",
              "▶ 밝은 띠(Bright Band): $0^\\circ\\text{C}$ 융해층에서 눈송이 표면이 녹아 수막 형성($|K|^2$ 급증: $0.197 \\to 0.93$) + 큰 직경($D^6$ 효과)으로 반사도 급증."
            ],
            comparisonTable: {
              caption: "기상위성 주요 관측 채널(가시 · 적외 · 수증기) 비교",
              headers: ["채널", "파장대", "관측 물리량", "주·야간 관측", "핵심 종관 활용"],
              rows: [
                ["가시 (VIS)", "0.4~0.7 μm", "태양광 반사도(알베도)", "{{주간 전용}}", "구름 두께·하층운·안개·적란운 오버슈팅 탑"],
                ["적외창 (IR)", "10.5~12.5 μm", "운정/지표 방출 휘도온도", "주·야간 상시", "운정고도 추정(밝을수록 높고 차가운 구름)"],
                ["수증기 (WV)", "6.3~7.3 μm", "중·상층 대류권 수증기 방출", "주·야간 상시", "상층 기압골·제트기류·{{건조관입(Dry slot)}} 진단"]
              ]
            }
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-p3-1",
        type: "essay",
        noteRef: "ref-p3-radar",
        q: "[5급 물리기상학 서술형] 도플러 레이더의 최대탐지거리(r_max)와 나이퀴스트 속도(v_max) 관계식으로부터 도플러 딜레마를 설명하고, 해결 방안 및 밝은 띠(Bright Band) 발생 원인을 서술하시오.",
        answer: "1) r_max·v_max = cλ/8: PRF 증가 시 v_max↑·r_max↓ 상충(도플러 딜레마). Dual-PRF, 긴 파장(S-밴드)으로 완화.\n2) 밝은 띠: 0℃ 융해층에서 빙정 표면 수막 형성(|K|² 0.197→0.93 급증) + 큰 입자경(D⁶) + 응집으로 반사도 극대화.",
        rubric: [
          "r_max = c/(2·PRF), v_max = λ·PRF/4 및 r_max·v_max = cλ/8 수식을 정확히 기술했는가?",
          "PRF 변화에 따른 거리접힘·속도접힘 상충관계와 Dual-PRF 해결책을 제시했는가?",
          "레이더 방정식(P_r ∝ |K|²Z/r², Z=ΣD⁶)을 연결했는가?",
          "융해층 밝은 띠의 3대 원인(|K|² 증가, D⁶, 낙하속도 증가에 따른 하부 농도 감소)을 서술했는가?"
        ]
      }
    ]
  },

  // ── 일기분석 및 예보법 2장 수치예보 (3D-Var vs 4D-Var · MOS vs PPM) ────────
  {
    id: "sn-fcst-2",
    track: "fcst",
    subject: "일기분석및예보법",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 - 기상직] 서브노트",
    chapterTitle: "■ 2장 수치예보 자료동화 및 통계후처리",
    title: "예보 2장 자료동화 · MOS/PPM",
    subtitle: "3D-Var vs 4D-Var · 비용함수 J(x) · MOS vs PPM 비교",
    unitWeight: 12,
    planMatchKeywords: ["수치예보", "자료동화", "MOS", "PPM", "일기분석"],
    pastDbFilter: { cats: ["5W", "7W", "9W"], keywords: ["자료동화", "4D-Var", "3D-Var", "MOS", "PPM", "앙상블"] },
    topics: [
      {
        id: "t-f2-1",
        title: "1) 변분 자료동화 (3D-Var vs 4D-Var)",
        items: [
          {
            id: "ref-f2-da",
            heading: "① 비용함수 $J(\\mathbf{x})$ 최소화 원리 및 3D-Var vs 4D-Var 비교",
            definition: "수치모델의 배경장(단기예측치, $\\mathbf{x}_b$)과 관측자료($\\mathbf{y}_o$)를 각각의 오차 공분산($\\mathbf{B}, \\mathbf{R}$)으로 가중 결합하여 {{비용함수 $J(\\mathbf{x})$를 최소화}}하는 최적 초기장($\\mathbf{x}_a$)을 산출하는 과정.",
            equations: [
              {
                latex: "J(\\mathbf{x}) = \\frac{1}{2}(\\mathbf{x} - \\mathbf{x}_b)^T \\mathbf{B}^{-1} (\\mathbf{x} - \\mathbf{x}_b) + \\frac{1}{2}\\sum_{i=0}^{n} \\left[\\mathbf{y}_i - H_i(M_{0\\to i}(\\mathbf{x}))\\right]^T \\mathbf{R}_i^{-1} \\left[\\mathbf{y}_i - H_i(M_{0\\to i}(\\mathbf{x}))\\right]",
                variables: "\\mathbf{x}: 초기 상태벡터, \\mathbf{x}_b: 배경장(Background), \\mathbf{B}: 배경오차 공분산 행렬, \\mathbf{R}_i: 관측오차 공분산 행렬, H_i: 관측연산자, M_{0\\to i}: 비선형 수치예보 모델(4D-Var에서 시간창 내 전파)"
              }
            ],
            comparisonTable: {
              caption: "3D-Var vs 4D-Var 자료동화 비교",
              headers: ["구분", "3D-Var", "4D-Var"],
              rows: [
                ["시간 차원", "단일 분석시각에 관측을 집중(정적)", "동화 시간창(예: 6시간) 내 {{시공간 비동기 관측}} 동시 반영"],
                ["배경오차(B)", "{{정적(Static)·등방성}} 배경오차", "접선선형/수반모델($M, M^T$)로 {{흐름 의존적(Flow-dependent)}} 진화"],
                ["계산 비용", "낮음", "{{매우 높음}} (수반모델 개발·유지 부담 큼)"],
                ["예측 정확도", "중간", "역학적 균형 유지 및 초기장 정확도 {{우수}}"]
              ]
            }
          },
          {
            id: "ref-f2-stat",
            heading: "② 수치모델 통계후처리: MOS vs PPM 비교",
            definition: "수치예보 모델의 격자 출력값을 지점별 국지 기상요소(기온·강수확률 등)로 변환하고 모델의 계통적 오차를 보정하는 통계적 후처리 기법.",
            comparisonTable: {
              caption: "MOS (Model Output Statistics) vs PPM (Perfect Prog Method) 비교",
              headers: ["구분", "MOS (모델출력통계)", "PPM (완전예보법)"],
              rows: [
                ["회귀식 개발 자료", "{{과거 수치모델 예측치}} vs 관측치", "{{과거 관측(분석)치}} vs 관측치"],
                ["계통적 오차 보정", "{{가능}} (모델 고유 편향 자동 보정)", "{{불가능}} (모델이 완벽하다고 가정)"],
                ["예측시간 의존성", "예측시간별(12h, 24h...) 별도 회귀식 구축", "예측시간과 무관하게 단일 식 적용"],
                ["모델 변경 시 대응", "모델 업그레이드 시 {{최소 2년 이상 재축적 필요}}", "모델 변경 시에도 {{즉시 적용 가능}}"]
              ]
            }
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-f2-1",
        type: "essay",
        noteRef: "ref-f2-da",
        q: "[5급 일기분석및예보법 서술형] 4D-Var 자료동화의 비용함수 J(x)를 제시하고, 3D-Var 대비 4D-Var의 역학적 장점과 한계, 그리고 수치예보 후처리에서 MOS와 PPM의 차이점을 비교 서술하시오.",
        answer: "1) J(x) = 1/2(x-x_b)^T B^-1(x-x_b) + 1/2 Σ[y_i-H_i(M(x))]^T R_i^-1[...].\n2) 4D-Var는 동화시간창 내 비동기 관측 반영 및 흐름의존적 오차 진화가 장점이나 수반모델 유지·계산비용이 큼.\n3) MOS는 모델 예측치로 회귀식 구축(계통오차 보정 가능·모델 변경 시 재구축 필요), PPM은 관측치로 구축(모델 변경 즉시 적용·계통오차 보정 불가).",
        rubric: [
          "4D-Var 비용함수 J(x)와 행렬 변수(x_b, B, R, H, M)를 정확히 기술했는가?",
          "3D-Var vs 4D-Var의 시간창·흐름의존성·계산비용 차이를 명확히 대조했는가?",
          "MOS와 PPM의 회귀식 개발 자료 차이를 정확히 구분했는가?",
          "계통적 오차 보정 여부 및 모델 업그레이드 시 대응성 비교를 포함했는가?"
        ]
      }
    ]
  }
];
