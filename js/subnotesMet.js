/**
 * HSPC Corp. 5급 공채 2차 기상직 고밀도 서브노트
 * 규격: [5급 공개경쟁채용시험 과학기술직군 - 기상직] 서브노트
 * 위계: ■ 대단원 → 1) 소주제 → ① 세부개념 → (1) 개념/정의 · (2) 지배방정식($$...$$)+변수 · (3) 메커니즘 ▶ · (4) 비교표/한계점
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_MET = [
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
