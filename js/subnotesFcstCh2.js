/**
 * HSPC Corp. 5급 기상직 2차 일기분석및예보법 서브노트 — 제2장: 수치예보 원리 및 현업 시스템 (2.1 ~ 2.5)
 * 규격: [5급 공개경쟁채용시험 과학기술직군 – 기상직] 일기분석및예보법 서브노트
 * 출처: 서브노트 합본 2.1~2.5 + 5급 기출 핵심 보강 추록(Part 4) + 정오표(2.2.2~3, 2.5.1) 교정 완료
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_FCST_CH2 = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 2.1 대기역학 지배방정식 및 수치해법
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-fcst-21",
    track: "fcst",
    chapterNo: 2,
    subject: "일기분석및예보법",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 일기분석및예보법 서브노트",
    chapterTitle: "II. 수치예보 원리 및 현업 시스템 — 2.1 대기역학 지배방정식 및 수치해법",
    title: "2.1 지배방정식·수치해법",
    subtitle: "Bjerknes·Richardson·Charney · 6대 방정식 · 연직좌표계 · FDM vs Spectral · CFL · 랙스·앨리어싱·LBC",
    unitWeight: 10,
    planMatchKeywords: ["일기분석", "1~2장", "수치예보", "수치해법", "CFL", "격자"],
    pastExams: [
      { grade: "5급", year: "'19", label: "Richardson 실패 원인 · FDM vs 분광 모델", examId: "fcst-ex-21-5a" },
      { grade: "5급", year: "'22", label: "연직좌표계(σ vs η) · Arakawa-C & 변형반경", examId: "fcst-ex-21-5b" },
      { grade: "7급", year: "'21", label: "CFL 조건 · 랙스 동치정리 · 앨리어싱", examId: "fcst-ex-21-7a" }
    ],
    topics: [
      {
        id: "t-f21-1",
        title: "2.1.1~2.1.2 수치예보 발전사, 6대 지배방정식, 연직 좌표계 및 지도 투영",
        items: [
          {
            id: "ref-f21-basics",
            heading: "① 수치예보 발전사 (Bjerknes·Richardson·Charney) & 6대 닫힌 계",
            definition: "수치예보(NWP)는 대기 편미분 방정식계를 초기조건·경계조건 하에서 수치 시간 적분하는 초기값·경계값 문제다.",
            mechanisms: [
              "▶ **발전사 핵심 (5급 기출)**: ① **Bjerknes(1904)**: 초기상태 파악 + 물리법칙 이해의 2대 조건 정립. ② **Richardson(1922) 실패 2대 원인**: {{초기장 불균형(초기화 부재)으로 인한 고속 중력파 증폭}} + {{CFL 수치안정성 조건 위배(긴 $\\Delta t$)}}. ③ **Charney 등(1950) 최초 성공**: ENIAC으로 500 hPa 순압 와도방정식 적분(고속 중력파 여과 + CFL 준수).",
              "▶ **6대 지배방정식**: 상태방정식($p=\\rho R T$), 연속방정식($\\frac{1}{\\rho}\\frac{d\\rho}{dt}=-\\nabla\\cdot\\mathbf{V}$), 운동방정식, 열역학 방정식($c_v dT/dt + p d\\alpha/dt = Q$), 수분 방정식, 화학물질 방정식.",
              "▶ **정역학 vs 비정역학**: 수평격자 10 km 이하 고해상도 모델(UM, KIM 등)은 연직가속도($dw/dt$)와 전향력 연직성분($2\\Omega u\\cos\\phi, -2\\Omega w\\cos\\phi$)을 유지하는 비정역학 원시방정식 사용.",
              "▶ **지도 투영(정각도법)**: 극평사(고위도), 람베르트 정각원추(중위도·한반도), 메르카토르(저위도), {{회전 위·경도 좌표계(Rotated Lat-Lon: UM RDAPS/LDAPS 채택, 격자 균일성 확보)}}."
            ],
            tables: [
              {
                title: "5대 연직 좌표계 장단점 비교 (5급 기출 빈출)",
                headers: ["좌표계", "장점", "단점 및 현업 대응"],
                rows: [
                  ["고도 ($z$)", "직관적, 비정역학 표현 유리", "산악 지형이 좌표면 교차 → 하부 경계 복잡"],
                  ["기압 ($p$)", "연속식 선형, 기압경도력에서 밀도($\\rho$) 소거", "등압면이 지표·지형과 교차"],
                  ["시그마 ($\\sigma = p/p_s$)", "지형 추적 → 하부 경계조건($\\dot{\\sigma}=0$) 극히 단순", "{{급경사 산악에서 기압경도력 오차}} 심각"],
                  ["혼합 ($\\eta$, Hybrid)", "하층 $\\sigma$ + 상층 $p$(또는 $z$) → 상층 기압경도력 오차 제거", "{{현업 모델 표준}} (UM·KIM·ECMWF)"],
                  ["등온위 ($\\theta$)", "단열 준2차원 흐름·전선대 고해상도 모의", "지표 초단열층에서 좌표면 접힘·교차"]
                ]
              }
            ]
          }
        ]
      },
      {
        id: "t-f21-2",
        title: "2.1.3~2.1.4 편미분 분류, FDM vs 분광, 격자계, CFL·랙스·앨리어싱·LBC (추록 보강)",
        items: [
          {
            id: "ref-f21-num",
            heading: "① 2계 PDE 3분류, 격자점(FDM) vs 분광(Spectral), Arakawa 격자 & CFL·랙스·앨리어싱",
            definition: "유효 해상도는 단순 격자 간격($\\Delta x$)이 아니라 수치확산·절단오차를 고려해 실제 분해 가능한 최소 규모인 {{$4\\Delta x \\sim 8\\Delta x$}}이다.",
            equations: [
              {
                latex: "C = \\frac{c\\,\\Delta t}{\\Delta x} \\le 1 \\implies \\Delta t \\le \\frac{\\Delta x}{c}, \\qquad \\lambda_R = \\frac{\\sqrt{\\Phi_0}}{f_0}",
                variables: "C: 쿠랑 수(CFL 조건: 수치적 의존영역 \\supset 물리적 의존영역), \\lambda_R: 로스비 변형반경(\\Delta x/\\lambda_R < 1 대기모델은 Arakawa-C, >1 해양모델은 Arakawa-B 우수)"
              }
            ],
            mechanisms: [
              "▶ **2계 PDE ($B^2-4AC$)**: 쌍곡선형($>0$, 파동 전파·원시방정식), 포물선형($=0$, 확산·경계층 난류), 타원형($<0$, 평형 진단·QG-$\\omega$·포아송·PV 역산).",
              "▶ **수평·연직 격자**: Arakawa-A(정규, $2\\Delta x$ 체커보드 노이즈), {{Arakawa-C}}(현업 표준, 기압경도·발산 유효간격 $\\Delta x$로 축소), 연직 {{Charney-Phillips}}($\\theta, w$ 동일 경계층 → Lorenz 격자의 연직 계산모드 제거).",
              "▶ **시간 차분**: 명시적(CFL 엄격, Leapfrog은 Asselin-Robert 필터로 $2\\Delta t$ 계산모드 억제), 암시적(무조건 안정·위상 지연), {{반암시-반라그랑지안(SISL)}}(C>1 허용, UM/ECMWF 표준), 분리-명시적(Split-Explicit, 고속 음파만 짧은 $\\Delta t$).",
              "▶ **[추록 보강] 랙스의 동치정리 (Lax Equivalence Theorem)**: 선형 초기값 문제에서 일관성(Consistency) 만족 시, {{안정성(Stability) $\\iff$ 수렴성(Convergence)}}.",
              "▶ **[추록 보강] 폰노이만 안정도 & 비선형 앨리어싱(Aliasing)**: 푸리에 모드 $A^n e^{ikm\\Delta x}$ 증폭인자 $|\\lambda|\\le 1$ 판정(FTCS 무조건 불안정). 비선형 이류항($u\\partial u/\\partial x$)이 $2\\Delta x$ 미만 단파 생성 → 격자계에서 장파로 오해석·에너지 축적 폭발 → 해결: Arakawa 에너지·엔스트로피 보존 차분, 수치확산/필터링.",
              "▶ **[추록 보강] 단방향 측면경계조건(LBC) 3대 기법**: ① 준복사 경계조건(반사파 최소화), ② 확산 감쇄(Sponge Layer), ③ 흐름 완화(Flow Relaxation, Davies)."
            ],
            comparisonTable: {
              caption: "격자점 모델(FDM) vs 분광 모델(Spectral) 비교 (5급 기출)",
              headers: ["항목", "격자점 모델 (FDM)", "분광 모델 (Spectral)"],
              rows: [
                ["표현 방식", "이산 격자점 차분 근사", "구면조화함수 직교 기저 전개(파수 공간)"],
                ["장점", "국지 물리과정 직관적 · LAM 적용 용이 · 병렬화 우수", "수평 미분 해석적 정확 · 극점 특이성 없음 · 저해상도 종관파 효율적"],
                ["단점", "절단오차·수치분산(위상 지연) · 극점 필터링 필요", "초고해상도 Legendre/FFT 비용 급증 · {{Gibbs 진동}} · LAM 부적합"]
              ]
            }
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-f21-1", type: "essay", noteRef: "ref-f21-num",
        q: "[5급 일기분석및예보법 서술형] 랙스의 동치정리와 CFL 수치안정성 조건의 물리적 의미를 설명하고, 비선형 계산불안정(앨리어싱)의 발생 원인과 해결 방안을 서술하시오.",
        answer: "1) 랙스 동치정리: 선형 초기값 문제에서 일관성 만족 시 안정성 ⇔ 수렴성. CFL(cΔt/Δx≤1): 수치적 의존영역이 물리적 의존영역을 포함해야 함.\n2) 앨리어싱: 비선형 이류항(u∂u/∂x)의 곱셈으로 2Δx 미만 단파가 생성되어 격자계에서 장파로 오해석·에너지 누적 폭발 → Arakawa 에너지·엔스트로피 보존 차분 및 수치확산/필터링으로 해결.",
        rubric: [
          "랙스 동치정리(일관성 전제 하 안정성 ⇔ 수렴성)를 정확히 서술했는가?",
          "CFL 수식(cΔt/Δx ≤ 1)과 의존영역 관점의 물리적 의미를 설명했는가?",
          "앨리어싱(2Δx 미만 단파 → 장파 오해석)의 비선형 발생 메커니즘을 기술했는가?",
          "Arakawa 보존 차분·수치필터링 등 해결 방안을 제시했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2.2 대기 물리과정 및 모수화 (정오표 2.2.2~3 교정 + 추록 수식 보강)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-fcst-22",
    track: "fcst",
    chapterNo: 2,
    subject: "일기분석및예보법",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 일기분석및예보법 서브노트",
    chapterTitle: "II. 수치예보 원리 및 현업 시스템 — 2.2 대기 물리과정 및 모수화",
    title: "2.2 대기물리·모수화",
    subtitle: "모수화 한계 · 복사/구름중첩 · Bulk/MOST/UCM · 1차 비국소 경계층 · Bulk vs Bin · 적운스킴 · GWD",
    unitWeight: 10,
    planMatchKeywords: ["일기분석", "1~2장", "모수화", "물리과정", "GWD", "경계층"],
    pastExams: [
      { grade: "5급", year: "'23", label: "산악 중력파 항력(GWD) 도입 배경·파동 붕괴", examId: "fcst-ex-22-5a" },
      { grade: "5급", year: "'20", label: "적운 대류 모수화 스킴 비교 & 모수화 한계", examId: "fcst-ex-22-5b" },
      { grade: "7급", year: "'22", label: "경계층 비국소 종결(역경도항 γ_T) & Bulk/Bin", examId: "fcst-ex-22-7a" }
    ],
    topics: [
      {
        id: "t-f22-1",
        title: "2.2.1~2.2.2 모수화 한계, 복사·구름중첩(정오표 교정) 및 지표-대기 플럭스(Bulk·MOST)",
        items: [
          {
            id: "ref-f22-rad-sfc",
            heading: "① 모수화 3대 한계, 복사/무작위 중첩식 및 Bulk·MOST 수식 (추록 보강)",
            definition: "유한 격자($\\Delta x$)보다 작은 아격자(Subgrid) 현상의 통계적 효과를 격자 예단변수 함수로 표현하는 조절(Adjustment) 과정이다.",
            equations: [
              {
                latex: "\\frac{\\partial T}{\\partial t} = \\frac{g}{c_p}\\frac{dF_s}{dp}, \\qquad C_F = C_h + (1-C_h)C_m + (1-C_h)(1-C_m)C_l",
                variables: "F_s: 순 단파 복사속, C_F: 무작위 구름 중첩(Random Overlapping) 총 운량(C_h, C_m, C_l: 상·중·하층 운량)"
              },
              {
                latex: "F_m = -\\rho C_m|\\mathbf{V}|\\mathbf{V}, \\quad F_h = -\\rho c_p C_h|\\mathbf{V}|(\\theta-\\theta_s), \\quad F_q = -\\rho L_v C_q|\\mathbf{V}|(q-q_s)",
                variables: "C_m, C_h, C_q: Bulk 무차원 교환계수, \\theta_s, q_s: 지표 온위·포화비습"
              },
              {
                latex: "u(z) = \\frac{u_*}{k}\\left[\\ln\\left(\\frac{z}{z_0}\\right) - \\psi_m\\left(\\frac{z}{L}\\right) + \\psi_m\\left(\\frac{z_0}{L}\\right)\\right], \\qquad L = -\\frac{u_*^3\\bar{\\theta}}{k g (\\overline{w'\\theta'})_s}",
                variables: "MOST 연직 프로파일: u_*: 마찰속도, k\\approx 0.4: 폰 카르만 상수, z_0: 거칠기 길이, L: 모닌-오부호프 길이"
              }
            ],
            mechanisms: [
              "▶ **모수화 현업 오차 3대 영역**: ① **대류성 강수**: 소나기 이류 부재, 낮 조기 개시·저녁 조기 종결(Kill off), 약한 강수 과대/강한 호우 과소. ② **대규모 강수**: 전선 경계 평활화, 해상 1.5 km / 육상 4 km 임계 구름두께 차이로 해안선 인위적 강수 불연속. ③ **복사**: 수분 예측성 저하가 최대 오차 원인, 계산 주기 지연(전구 3h, 지역 1h).",
              "▶ **장파 복사 모수화**: 파장별 적분(Line-by-Line) 불가 → 밴드 모델 및 {{Correlated-k 분포 기법}} (UM: Edwards-Slingo 2-stream).",
              "▶ **지면·도시 모형**: 다층 토양 모형(UM MOSES-II 4층), 도시 경계층(UCL→RSL→ISL→ML) 단일층 UCM(Masson) 및 다층 UCM(Martilli)."
            ]
          }
        ]
      },
      {
        id: "t-f22-2",
        title: "2.2.3 대기 경계층(ABL) 비국소 종결, 구름 미세물리/적운 모수화 및 중력파 항력(GWD)",
        items: [
          {
            id: "ref-f22-abl-gwd",
            heading: "① 비국소 1차 종결(역경도항 γ_T), Bulk vs Bin, 5대 적운 스킴 & 산악 GWD (정오표 교정)",
            definition: "난류 종결 문제 해결을 위해 비국소 경계층 스킴은 역경도항($\\gamma_T$)을 도입하며, 중력파 항력(GWD)은 겨울철 북반구 상층 편서풍 과대모의 편차를 제거한다.",
            equations: [
              {
                latex: "\\overline{w'T'} = -K_T\\left(\\frac{\\partial\\bar{T}}{\\partial z} - \\gamma_T\\right), \\quad K_T = l^2\\left|\\frac{\\partial\\mathbf{V}}{\\partial z}\\right|F(Ri), \\qquad N(D) = N_0 D^\\mu e^{-\\lambda D}",
                variables: "\\gamma_T: 역경도항(대형 에디 연직 혼합 모의), N(D): Bulk 감마 입자분포(\\mu=0이면 Marshall\\text{-}Palmer 지수분포)"
              }
            ],
            mechanisms: [
              "▶ **미세물리(격자 규모)**: 자동전환(구름입자→비입자), 응집(비입자가 구름입자 포획). **Bulk**(감마분포 가정, 1M/2M 현업 표준) vs **Bin**(크기 구간 직접 예단, 정밀·고비용 연구용).",
              "▶ **5대 적운 모수화 스킴**: Manabe(습윤단열 강제 조절) · Kuo(수증기 수렴량 $F$를 $bF$ 습윤화 + $(1-b)F$ 강수 배분) · Betts-Miller(준평형 기준 프로파일 이완) · Arakawa-Schubert(운정별 적운 앙상블 질량속 $M_c$) · {{CAPE 종결 질량속(UM 현업)}}.",
              "▶ **산악 중력파 항력(GWD, 5급 기출)**: ① **도입 배경**: 1980년대 전지구 모델의 북반구 겨울 상층 편서풍·극제트 과대모의 및 지상 저기압 과도 심화 편차 해소. ② **메커니즘**: 안정 성층 대기가 아격자 산악 통과 시 중력파 연직 전파 → 고도 상승·밀도 감소로 진폭 증대 → 임계 조건({{$Ri < 0.25$}})에서 등온위면 역전·{{파동 붕괴(Wave Breaking)}} → 운동량 속 연직 발산($-\\rho^{-1}\\partial\\tau/\\partial z$)이 상층 제트 감속 항력으로 작용."
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-f22-1", type: "essay", noteRef: "ref-f22-abl-gwd",
        q: "[5급 일기분석및예보법 서술형] 전지구 수치예보 모델에서 산악 중력파 항력(GWD) 모수화가 도입된 배경과 상층 제트 약화 메커니즘을 설명하고, 국지적 vs 비국지적 1차 경계층 종결 기법의 차이를 서술하시오.",
        answer: "1) GWD 배경: 겨울철 북반구 상층 편서풍·극제트 과대모의 및 종관 저기압 과도 심화 편차 해소. 메커니즘: 아격자 산악 중력파가 상층 전파→밀도 감소로 진폭 증대→Ri<0.25 파동 붕괴→운동량속 발산(-ρ⁻¹∂τ/∂z)으로 제트 감속.\n2) 국지적 1차 종결(w'T'=-K_T ∂T/∂z)은 CBL 대형 에디 혼합을 과소평가하나, 비국지적 기법은 역경도항(γ_T)을 추가해 혼합층 전체의 상향 열수송을 모의.",
        rubric: [
          "GWD 도입 배경(겨울철 상층 편서풍 과대모의·저기압 과도 심화)을 명시했는가?",
          "밀도 감소에 따른 진폭 증대, Ri<0.25 파동 붕괴, -ρ⁻¹∂τ/∂z 항력 작용을 연결했는가?",
          "비국지적 1차 종결 수식 w'T' = -K_T(∂T/∂z - γ_T)과 역경도항의 물리적 의미를 제시했는가?",
          "K_T = l²|∂V/∂z|F(Ri) 또는 유입(Entrainment) 과정을 보완 서술했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2.3 자료동화 및 초기화 (+ 추록 OI·NMC·EKF 수식 보강)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-fcst-23",
    track: "fcst",
    chapterNo: 2,
    subject: "일기분석및예보법",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 일기분석및예보법 서브노트",
    chapterTitle: "II. 수치예보 원리 및 현업 시스템 — 2.3 자료동화 및 초기화",
    title: "2.3 자료동화·초기화",
    subtitle: "관측 QC·연산자 H · OI/NMC · 6대 초기화(DFI·NNMI·IAU) · 3D/4D-Var · EKF/EnKF · 너징",
    unitWeight: 10,
    planMatchKeywords: ["일기분석", "1~2장", "자료동화", "초기화", "4D-Var", "EnKF"],
    pastExams: [
      { grade: "5급", year: "'22", label: "3D-Var vs 4D-Var 비용함수 · EnKF 하이브리드", examId: "fcst-ex-23-5a" },
      { grade: "5급", year: "'19", label: "초기화 필요성(관성중력파) & 6대 초기화 기법", examId: "fcst-ex-23-5b" },
      { grade: "7급", year: "'23", label: "OI 3식 · NMC 방법 · 관측연산자 H", examId: "fcst-ex-23-7a" }
    ],
    topics: [
      {
        id: "t-f23-1",
        title: "2.3.1~2.3.2 관측자료 QC, 관측연산자(H), 고전 객관분석(OI·NMC) 및 6대 초기화 기법",
        items: [
          {
            id: "ref-f23-oi-init",
            heading: "① 최적 내삽법(OI) 3식·NMC 방법, 초기화 필요성 & 6대 초기화 기법",
            definition: "자료동화는 불규칙 관측과 배경장($\\mathbf{X}^b$)을 결합해 최적 초기장($\\mathbf{X}^a$)을 산출하는 {{객관 분석}}과 역학적 불균형(고속 관성중력파)을 제거하는 {{초기화}}로 구성된다.",
            equations: [
              {
                latex: "\\mathbf{X}^a = \\mathbf{X}^b + \\mathbf{W}(\\mathbf{y}^o - H\\mathbf{X}^b), \\quad \\mathbf{W} = \\mathbf{B}H^T[H\\mathbf{B}H^T + \\mathbf{R}]^{-1}, \\quad \\mathbf{P}^a = (\\mathbf{I}-\\mathbf{W}H)\\mathbf{B}",
                variables: "\\mathbf{B}: 배경오차 공분산(NMC 방법: 동일 유효시각 24h vs 48h 예측장 차이 통계 추정), \\mathbf{R}: 관측오차(측기+대표성) 공분산, H: 관측연산자(위성 복사량은 복사전달 전방모델로 직접 동화)"
              }
            ],
            mechanisms: [
              "▶ **초기화 필요성**: 종관 수평 가속도($d\\mathbf{V}/dt$)는 전향력과 기압경도력의 약 $1/10$ 크기 → 바람 관측의 10% 오차가 가속도의 100% 오차로 증폭되어 거대한 {{관성중력파 잡음}}을 유발.",
              "▶ **6대 초기화 기법**: ① 감쇄 기법(발산 감쇄항 $\\nu\\nabla(\\nabla\\cdot\\mathbf{V})$), ② 정적 초기화(비선형 항으로 중력파 재발생 한계), ③ 역학 초기화(전·후진 반복, 로스비파도 감쇄), ④ {{디지털 필터 초기화(DFI)}}(고주파 중력파만 선택 컷오프), ⑤ {{정상 모드 초기화(LNMI/NNMI)}}(비선형 NNMI는 $\\partial c_F/\\partial t = 0$), ⑥ {{증분 분석 갱신(IAU)}}(동화창 $n$스텝에 걸쳐 분석 증분 $1/n$씩 점진 가산, UM 채택)."
            ]
          }
        ]
      },
      {
        id: "t-f23-2",
        title: "2.3.3 고급 자료동화: 3D-Var vs 4D-Var, EKF/EnKF, 하이브리드 및 너징",
        items: [
          {
            id: "ref-f23-var-enkf",
            heading: "① 변분 자료동화(3D/4D-Var) 비용함수, EKF/EnKF 오차 공분산 전파 & 너징",
            definition: "베이즈 정리에 기반해 배경장·관측 차이를 오차 공분산 역행렬로 가중 합산한 비용함수 $J$를 최소화($\\nabla J=0$)하거나, 앙상블 통계로 흐름 의존적 오차 공분산을 순차 갱신한다.",
            equations: [
              {
                latex: "J(\\mathbf{X}_0) = \\frac{1}{2}(\\mathbf{X}_0-\\mathbf{X}_0^b)^T \\mathbf{B}_0^{-1}(\\mathbf{X}_0-\\mathbf{X}_0^b) + \\frac{1}{2}\\sum_{i=0}^{N}(H_i M_{0\\to i}(\\mathbf{X}_0)-\\mathbf{y}_i^o)^T \\mathbf{R}_i^{-1}(H_i M_{0\\to i}(\\mathbf{X}_0)-\\mathbf{y}_i^o)",
                variables: "4\\text{D-Var 비용함수}: M_{0\\to i}\\text{로 동화창 내 비동기 관측 시점 일치 및 흐름의존적 오차 진화 암시적 반영}"
              },
              {
                latex: "[\\text{EKF}]\\; \\mathbf{P}_k^f = \\mathbf{L}_{k-1}\\mathbf{P}_{k-1}^a\\mathbf{L}_{k-1}^T + \\mathbf{Q}_{k-1}, \\qquad [\\text{EnKF}]\\; \\mathbf{P}^f \\approx \\frac{1}{M-1}\\sum_{m=1}^{M}(\\mathbf{X}_m^f-\\bar{\\mathbf{X}}^f)(\\mathbf{X}_m^f-\\bar{\\mathbf{X}}^f)^T",
                variables: "\\mathbf{L}: 선형접선모델, \\mathbf{Q}: 모델오차 공분산, M: 앙상블 멤버 수(10\\sim 100개, TLM/수반모델 불필요)"
              },
              {
                latex: "[\\text{너징(Nudging)}]\\; \\frac{Dx_i}{Dt} = F_i + \\frac{x_i^o - x_i}{\\tau_x}",
                variables: "\\tau_x: 너징 시간 계수(경험적 설정 필요, 간접 원격관측 직접 동화 불가)"
              }
            ],
            comparisonTable: {
              caption: "3D-Var vs 4D-Var vs EnKF 비교 (5급 최빈출)",
              headers: ["구분", "3D-Var", "4D-Var", "EnKF"],
              rows: [
                ["시간 차원", "단일 분석시각 가정", "동화창(6h) 내 비동기 관측 동시 평활(Smoothing)", "순차적 여과(Filtering)"],
                ["배경오차(B)", "정적(Static)·기후학적 고정", "동화창 내 암시적 흐름의존(TLM·Adjoint 필요)", "앙상블 멤버 분산으로 {{명시적 흐름의존}} (TLM 불필요)"],
                ["현업 활용", "고해상도 국지(LDAPS)", "전구·지역(GDAPS·RDAPS·ECMWF)", "Hybrid 4D-EnVar 결합 추세"]
              ]
            }
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-f23-1", type: "essay", noteRef: "ref-f23-var-enkf",
        q: "[5급 일기분석및예보법 서술형] 4D-Var의 비용함수 J(X_0)를 제시하고, 3D-Var 및 EnKF와 비교하여 배경오차 공분산(B) 처리 방식과 계산적 장단점을 서술하시오.",
        answer: "1) J(X_0) = 1/2(X_0-X_0^b)^T B_0^-1(X_0-X_0^b) + 1/2 Σ(H_i M(X_0)-y_i^o)^T R_i^-1(...).\n2) 3D-Var는 정적 B·단일시각 가정(경량, LDAPS), 4D-Var는 동화창 내 비동기 관측 및 암시적 흐름의존 진화(TLM/수반모델 고비용), EnKF는 앙상블 멤버 분산으로 명시적 흐름의존 P^f 근사(TLM 불필요, 비선형 물리 그대로 반영).",
        rubric: [
          "4D-Var 비용함수 J(X_0)와 행렬(B_0, R_i, H_i, M_{0→i})을 정확히 기술했는가?",
          "3D-Var와 4D-Var의 시간창 처리·정적 vs 흐름의존성 차이를 대조했는가?",
          "EnKF의 P^f 앙상블 근사식과 TLM/수반모델 불필요 장점을 서술했는가?",
          "4D-Var(평활) vs KF(여과) 및 하이브리드(4D-EnVar) 동향을 포함했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2.4 수치예보 모델의 한계, 카오스 이론과 앙상블 예보
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-fcst-24",
    track: "fcst",
    chapterNo: 2,
    subject: "일기분석및예보법",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 일기분석및예보법 서브노트",
    chapterTitle: "II. 수치예보 원리 및 현업 시스템 — 2.4 모델의 한계, 카오스 이론과 앙상블 예보",
    title: "2.4 모델한계·카오스·앙상블",
    subtitle: "해상도/지형 평활화 · 로렌쯔 역학계·오차성장식 · 4대 초기섭동(MCF/LAF/Breeding/SV) · 앙상블 산출물",
    unitWeight: 8,
    planMatchKeywords: ["일기분석", "1~2장", "카오스", "앙상블", "Breeding", "SV"],
    pastExams: [
      { grade: "5급", year: "'21", label: "초기섭동 4대 기법(MCF·LAF·Breeding·SV) 비교", examId: "fcst-ex-24-5a" },
      { grade: "5급", year: "'15", label: "앙상블 산출물(Spread·EFI·Plume·Cluster·Stamp)", examId: "fcst-ex-24-5b" },
      { grade: "7급", year: "'22", label: "로렌쯔 오차 성장 방정식 & 2주 예측 한계", examId: "fcst-ex-24-7a" }
    ],
    topics: [
      {
        id: "t-f24-1",
        title: "2.4.1~2.4.2 모델의 구조적 한계, 로렌쯔 카오스 역학계 및 오차 성장 방정식",
        items: [
          {
            id: "ref-f24-chaos",
            heading: "① 해상도·지형 평활화 한계, 기상학적 암 & 로렌쯔 오차 성장식",
            definition: "수치예보 오차는 ① 초기조건 오차, ② 모델 구조적·물리적 오차, ③ 카오스계의 내재적 예측 한계에서 비롯되며, 종관 규모 대기의 이론적 예측 한계는 약 {{2주}}로 유한하다(Lorenz, 1982).",
            equations: [
              {
                latex: "\\frac{dx}{dt}=\\sigma(y-x),\\; \\frac{dy}{dt}=rx-y-xz,\\; \\frac{dz}{dt}=xy-bz \\quad (\\sigma=10,\\,r=28,\\,b=8/3)",
                variables: "로렌쯔 3변수 카오스 역학계(위상공간 내 두 날개 끌개 Attractor 위 비주기 궤적)"
              },
              {
                latex: "\\frac{d\\varepsilon}{dt} = \\alpha\\,\\varepsilon(1-\\varepsilon) \\implies \\varepsilon(t) = \\frac{\\varepsilon_0 e^{\\alpha t}}{1 + \\varepsilon_0(e^{\\alpha t}-1)}",
                variables: "\\varepsilon: 상대 RMS 예보오차(\\mathrm{RMS}/(\\sigma_{\\mathrm{clim}}\\sqrt{2})), \\alpha\\approx 0.35\\,\\mathrm{day^{-1}}: 초기 지수성장 후 \\varepsilon\\to 1 포화"
              }
            ],
            mechanisms: [
              "▶ **해상도·지형 한계**: 수평 유효해상도 $4\\sim 8\\Delta x$, 연직 해상도 한계로 어는 비 융해층·역전층 약화, 지형 평활화로 비그늘·산악 강수·Seeder-Feeder·푄·깔때기 효과 과소모의. 모델을 맹신하는 {{'기상학적 암(Meteorological Cancer, Snellman)'}} 경계 필수.",
              "▶ **위도별 예측성 차이**: 중위도(약 7일, 경압불안정 지배) > 적도(3~5일, 순압·대류불안정 및 모수화 오차 큼)."
            ]
          }
        ]
      },
      {
        id: "t-f24-2",
        title: "2.4.3 앙상블 예측 시스템(EPS): 4대 초기섭동 기법 및 현업 산출물 (추록 보강)",
        items: [
          {
            id: "ref-f24-eps",
            heading: "① 4대 초기섭동 생성 기법 비교 & 주요 앙상블 산출물 (Plume·Cluster 보강)",
            definition: "초기장·물리과정·다중모델에 섭동을 부여한 다수 멤버를 동시 적분해 ① 앙상블 평균 숙련도 향상, ② 예측 신뢰도 정량화(Spread), ③ 즉각적 확률 예보, ④ 목표 관측(Targeted Obs)을 지원한다.",
            comparisonTable: {
              caption: "4대 앙상블 초기섭동 생성 기법 비교 (5급 최빈출)",
              headers: ["기법", "물리적·수학적 원리", "장단점 및 현업 기관"],
              rows: [
                ["무작위법 (MCF)", "분석 오차 범위 내 무작위 섭동 부여", "구현 단순 / 비성장 모드에 연산 낭비"],
                ["시간 지연 평균법 (LAF)", "과거 다른 초기시각($t=0,-\\tau,-2\\tau$) 예측장 결합", "추가 연산 없음 / 멤버 수 제한·긴 선행시간 숙련도 저하"],
                ["증식법 (Breeding)", "섭동-규준 차이를 주기적 재조정(Rescaling) 반복 → 국지 랴프노프 벡터(LLV) 증식", "비선형 모델 그대로 사용·저비용 (NCEP, JMA)"],
                ["특성 벡터법 (SV)", "TLM·수반모델로 최적화 시간(48h) 내 최대 성장 초기 섭동 방향 탐색", "최대 성장 모드 명시적 포착 / TLM·수반모델 고비용 (ECMWF)"]
              ]
            },
            mechanisms: [
              "▶ **주요 앙상블 산출물 (2015 기출 보강)**: ① **Spread(편차장)**: 표준편차(작으면 신뢰도↑, 크면 최악 시나리오 대비). ② **EPSgram**: 지점별 최솟~최댓값 백분위 Box-and-Whisker. ③ **EFI(극값 예측지수)**: 모델 기후 분포 대비 이탈도($-100\\%\\sim +100\\%$, 위험기상 경보). ④ **스파게티 차트**: 특정 등치선(500 hPa) 중첩. ⑤ **스탬프 맵**: 개별 멤버 우표 나열. ⑥ **[추록] Plume/Trend**: 지점별 모든 멤버 시계열 선 중첩. ⑦ **[추록] Cluster**: 유사 종관 패턴 멤버 군집화→대표 시나리오·발생확률 제시.",
              "▶ **나쁜 앙상블 한계**: 공통 계통 오차 또는 큰 초기 분석 실패 시 실제 대기가 앙상블 포락선(Envelope) 바깥으로 이탈(정밀도↑·정확도↓).",
              "▶ **초기섭동 3기법(무작위·SV·BV) & 중규모 예측한계** [14/15/26-5W]: 무작위(비성장모드 낭비) · 특이벡터(SV, 유한시간 최대성장·TLM/수반모델) · 성장벡터(BV, 비선형 순환 재배양·저비용). 중규모 악기상은 소규모·단수명·비선형 오차 급성장·대류모수화 한계로 예측성 급감."
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-f24-1", type: "essay", noteRef: "ref-f24-eps",
        q: "[5급 일기분석및예보법 서술형] 앙상블 예보의 초기섭동 생성 기법 중 증식법(Breeding)과 특성 벡터법(SV)의 원리·장단점을 비교하고, 현업 앙상블 산출물(Spread, EFI, Plume, Cluster, Stamp Map)의 활용법을 서술하시오.",
        answer: "1) 증식법: 섭동-규준 차이를 주기적으로 재조정해 국지 랴프노프 벡터(LLV) 증식(비선형 모델 사용·저비용, NCEP/JMA). SV법: TLM·수반모델로 48h 등 최적화 시간 내 선형 최대성장 섭동 탐색(고정밀·고비용, ECMWF).\n2) Spread(불확실성 정량화), EFI(기후 분포 이탈 위험기상 경보), Plume(지점 시계열 중첩), Cluster(유사 종관 패턴 군집화·확률), Stamp Map(개별 멤버 나열·소수 극한 시나리오 검토).",
        rubric: [
          "증식법(재조정·LLV·비선형·저비용)과 SV법(TLM/수반모델·최적화 시간·고비용)을 정확히 비교했는가?",
          "앙상블 예보의 4대 장점 중 2가지 이상을 언급했는가?",
          "Spread·EFI의 해석 기준을 정확히 설명했는가?",
          "Plume, Cluster, Stamp Map의 표출 차이를 구분해 서술했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 2.5 현업 기상청 수치예보 시스템, 후처리 및 검증 (정오표 2.5.1 교정 + 추록 보강)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-fcst-25",
    track: "fcst",
    chapterNo: 2,
    subject: "일기분석및예보법",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 일기분석및예보법 서브노트",
    chapterTitle: "II. 수치예보 원리 및 현업 시스템 — 2.5 현업 수치예보 시스템, 후처리 및 검증",
    title: "2.5 현업모델·후처리·검증",
    subtitle: "UM/KIM/RDAPS/LDAPS/KLAPS · PPM/MOS/KF · RMSE/ACC/S1 · 2×2 분할표(CSI/POD/FAR/HSS) · Brier 3항 분해",
    unitWeight: 10,
    planMatchKeywords: ["일기분석", "1~2장", "MOS", "PPM", "검증", "Brier", "HSS"],
    pastExams: [
      { grade: "5급", year: "'23", label: "2×2 분할표 검증(CSI·POD·FAR·HSS) & Brier 3항 분해", examId: "fcst-ex-25-5a" },
      { grade: "5급", year: "'20", label: "PPM vs MOS vs 칼만필터(KF) 비교 & 동네예보 병합", examId: "fcst-ex-25-5b" },
      { grade: "7급", year: "'22", label: "UM 역학코어·이른/늦은 분석 체계", examId: "fcst-ex-25-7a" }
    ],
    topics: [
      {
        id: "t-f25-1",
        title: "2.5.1 기상청 현업 수치예보 시스템 (UM·KIM·RDAPS·LDAPS·KLAPS) (정오표 교정)",
        items: [
          {
            id: "ref-f25-kma",
            heading: "① 통합모델(UM) 역학·물리 구조 및 기상청 현업 모델·이른/늦은 분석 체계",
            definition: "기상청 현업 시스템은 GTS 수집 → ODB → OPS(품질검사) → VAR(자료동화) → 전구(GDAPS/KIM)·지역(RDAPS)·국지(LDAPS)·초단기(KLAPS)·응용모델 순으로 운영된다.",
            mechanisms: [
              "▶ **UM 핵심 구조 (정오표 2.5.1 교정)**: 비정역학 원시방정식(연직가속도 $dw/dt$ + 전향력 연직성분 {{$2\\Omega u\\cos\\phi, -2\\Omega w\\cos\\phi$}}, 천수대기 근사 배제), 회전 위·경도 좌표계(ELF)·가변 격자(1.5→4 km), 혼합 고도 좌표계($\\eta$, 17.5 km 이상 등고도면), Arakawa-C / Charney-Phillips 격자, SISL + Split-Explicit.",
              "▶ **이른 분석(Early) vs 늦은 분석(Late)**: 전구모델 일 8회(이른 4 + 늦은 4). 이른 분석은 신속한 예보 가이던스 제공, 늦은 분석은 관측 수집 대기시간을 늘려 다음 주기(6h 뒤) 최상 배경장 생성.",
              "▶ **초단기 KLAPS/KLFS**: 5 km(40층), 매시 10분 분석·일 24회 12h 예측. 3차원 구름분석(물리적 초기화)으로 스핀업 완화, 적운 모수화 미사용 + WDM6 이중모멘트 미세물리."
            ]
          }
        ]
      },
      {
        id: "t-f25-2",
        title: "2.5.2 통계적 후처리(PPM·MOS·KF) 및 연속·이진·확률 검증 지수 (추록 보강)",
        items: [
          {
            id: "ref-f25-verif",
            heading: "① PPM vs MOS vs KF, 동네예보 알고리즘, 2×2 분할표 & 브라이어 지수(BS) 3항 분해",
            definition: "격자 예단변수를 지점 예보로 보정하는 통계 후처리와, 관측-예측 일치도를 정량 평가하는 연속·이진·확률 검증 체계이다.",
            equations: [
              {
                latex: "\\mathrm{CSI} = \\frac{H}{H+M+F}, \\quad \\mathrm{POD} = \\frac{H}{H+M}, \\quad \\mathrm{FAR} = \\frac{F}{H+F}, \\quad B = \\frac{H+F}{H+M}, \\quad \\mathrm{HSS} = \\frac{(H+C)-R}{N-R}",
                variables: "H: Hit, M: Miss, F: False Alarm, C: Correct Negative, N=H+M+F+C, R=[(H+M)(H+F)+(M+C)(F+C)]/N"
              },
              {
                latex: "\\mathrm{BS} = \\frac{1}{N}\\sum_{i=1}^{N}(P_i-O_i)^2 = \\underbrace{\\frac{1}{N}\\sum_{k=1}^{K}n_k(P_k-\\bar{O}_k)^2}_{\\text{신뢰도 (}\\downarrow\\text{좋음)}} - \\underbrace{\\frac{1}{N}\\sum_{k=1}^{K}n_k(\\bar{O}_k-\\bar{O})^2}_{\\text{분해능 (}\\uparrow\\text{좋음)}} + \\underbrace{\\bar{O}(1-\\bar{O})}_{\\text{불확실도}}",
                variables: "Murphy(1973) 브라이어 지수 3항 분해: 0 완벽, 항상 50\\% 예보 시 0.25. \\mathrm{BSS} = [1 - \\sum(F_i-O_i)^2/\\sum(C_i-O_i)^2]\\times 100"
              }
            ],
            comparisonTable: {
              caption: "통계 후처리 3대 기법(PPM · MOS · KF) 비교 및 동네예보 병합 순위 (추록 보강)",
              headers: ["기법", "구축 원리", "계통오차 보정 / 모델 변경 대응"],
              rows: [
                ["PPM (완전예단법)", "과거 관측(기후) 자료로 회귀식 구축 후 모델값 대입", "계통오차 보정 {{불가}} / 모델 변경 시 {{즉시 적용}} (안정성 최상)"],
                ["MOS (모델출력통계)", "과거 수치모델 예측치와 관측 간 회귀식 직접 구축", "계통오차 보정 {{가능}} (정확도 최상) / 모델 변경 시 전면 재구축 필요"],
                ["KF (칼만필터)", "예보-분석 반복으로 매 시점 회귀계수 동적 갱신", "최근 오차 즉각 반영 → 계절·모델 업그레이드 실시간 적응"]
              ]
            },
            mechanisms: [
              "▶ **[추록 보강] 동네예보 병합 및 알고리즘**: 정확도 순위 {{MOS > MSOA > PPM}}, 안정성 순위 {{PPM > MOS > MSOA}}. 기온 고도 보정은 {{$0.0067^\\circ\\mathrm{C/m}$}}, 이태영 신적설 기법은 {{$snf = (q_{sn}+q_{gr})/q_{pr}$}}.",
              "▶ **연속 변수 검증**: MBE(양·음 상쇄 주의), RMSE($\\mathrm{RMSE}^2=\\mathrm{RMSE}_s^2+\\mathrm{RMSE}_u^2$), ACC(500 hPa 고도장 패턴, $\\ge 0.6$ 유용), S1(수평 경도 오차 비율, 0 완벽).",
              "▶ **이진 검증 함정**: 정확도($A$)는 $C\\gg H$ 희귀 현상에서 과대평가, POD는 오보($F$) 미반영, FAR은 미예보($M$) 미반영 → 종합 평가 시 CSI·HSS 병행 필수.",
              "▶ **2×2 강수 검증지수(H·F·M·C)** [16/18/19-5W]: $\\mathrm{Bias}=(H+F)/(H+M)$($>1$ 과대예보), $\\mathrm{ACC}=(H+C)/N$(희소사상 $C$ 과대 왜곡), $\\mathrm{POD}=H/(H+M)$, $\\mathrm{FAR}=F/(H+F)$, 임계성공지수 $\\mathrm{CSI}=H/(H+F+M)$($C$ 제외 악기상 핵심 척도).",
              "▶ **일기예보 생산 6단계** [11-9W-19][25-9W-16]: 관측 → 자료수집·통신 → 분석(일기도·단열선도) → 수치예보 → 예보생산(가이던스·토의) → 통보."
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-f25-1", type: "essay", noteRef: "ref-f25-verif",
        q: "[5급 일기분석및예보법 서술형] 2×2 분할표에서 정확도(A), POD, FAR 각각의 한계점을 설명하고 CSI와 HSS의 의의를 제시하시오. 또한 브라이어 지수(BS)의 Murphy 3항 분해식과 각 항의 의미를 서술하시오.",
        answer: "1) A는 C≫H 희귀 현상에서 왜곡, POD는 F 미반영(남발 가능), FAR은 M 미반영. CSI=H/(H+M+F)는 C를 제외해 발생 현상에 집중, HSS=((H+C)-R)/(N-R)는 우연 적중 R을 제거한 순수 숙련도.\n2) BS = 신뢰도(↓좋음, 예보확률과 조건부 관측빈도 일치) - 분해능(↑좋음, 구간별 관측빈도가 기후평균에서 분리) + 불확실도(관측 자체 변동성).",
        rubric: [
          "정확도(C≫H), POD(F 미반영), FAR(M 미반영)의 한계를 정확히 지적했는가?",
          "CSI와 HSS(우연 적중 R 제거) 수식과 의의를 기술했는가?",
          "BS = 신뢰도 - 분해능 + 불확실도 3항 분해식을 정확히 표기했는가?",
          "신뢰도(↓), 분해능(↑), 불확실도(모델 무관)의 해석을 명확히 서술했는가?"
        ]
      }
    ]
  }
];
