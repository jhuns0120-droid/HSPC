/**
 * HSPC Corp. 5급 기상직 2차 물리기상학 서브노트 — 제1장: 대기 열역학 및 단열선도 분석 (1.1 ~ 1.3)
 * 규격: [5급 공개경쟁채용시험 과학기술직군 – 기상직] 물리기상학 서브노트
 * 출처: 서브노트 합본 1.1~1.3 + 5급 기출 핵심 보강 추록(5.1) + 정오표 #2(1.2.4 상당온위 분모 T_LCL) 교정 완료
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_PHYS_CH1 = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 1.1 열역학 기초 및 건조공기 열역학
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-phys-11",
    track: "phys",
    chapterNo: 1,
    subject: "물리기상학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 물리기상학 서브노트",
    chapterTitle: "■ 제1장 대기 열역학 및 단열선도 분석 — 1.1 열역학 기초 및 건조공기 열역학",
    title: "1.1 건조공기 열역학 기초",
    subtitle: "상태방정식 · 정역학·척도고도 · 제1법칙·비열·포아송 · 온위·건조단열감률 · 제2법칙·카르노·엔트로피",
    unitWeight: 11,
    planMatchKeywords: ["물리기상학", "열역학", "건조공기", "척도고도", "엔트로피"],
    pastExams: [
      { grade: "5급", year: "'22", label: "정역학 평형·척도고도·일정감률 대기", examId: "phys-ex-11-5a" },
      { grade: "5급", year: "'13", label: "등온대기 기압식·e-folding depth", examId: "phys-ex-11-5b" },
      { grade: "7급", year: "'22", label: "온위·엔트로피·마이어 관계식", examId: "phys-ex-11-7a" },
      { grade: "9급", year: "'21", label: "건조단열감률·카르노 효율", examId: "phys-ex-11-9a" }
    ],
    topics: [
      {
        id: "t-p11-1",
        title: "1.1.1 기체의 상태방정식, 혼합기체 및 정역학·척도고도 [5급 기출 보강]",
        items: [
          {
            id: "ref-p11-eos",
            heading: "① 열역학적 계, 이상기체 상태방정식 및 혼합기체(건조공기·수증기)",
            definition: "열역학적 계(System)는 주위 환경인 외계(Surroundings)와 물질·일·에너지를 교환하는 대상(기상학에서는 공기덩이)이며, 계+외계를 열역학적 우주라 한다. 대기의 주성분($\\mathrm{N_2},\\,\\mathrm{O_2}$)은 삼중점·끓는점에서 멀리 떨어져 분자 간 상호작용이 미미하고 수증기는 미량이므로 {{이상기체 상태방정식}}을 적용한다.",
            equations: [
              {
                latex: "pV = Nk_B T = nR^* T, \\qquad p\\alpha = RT \\iff p = \\rho RT, \\qquad R^* = N_A k_B \\approx 8.3145\\,\\mathrm{J\\,mol^{-1}\\,K^{-1}}",
                variables: "p: 압력, V: 부피, \\alpha=V/m=1/\\rho: 비부피(비체적), N_A=6.02\\times 10^{23}\\,\\mathrm{mol^{-1}}, k_B=1.38\\times 10^{-23}\\,\\mathrm{J\\,K^{-1}}, R=R^*/M: 비기체상수"
              },
              {
                latex: "p = \\sum_i p_i = \\overline{R}\\rho T, \\qquad \\overline{M} = \\frac{\\sum_i m_i}{\\sum_i (m_i/M_i)}, \\qquad \\overline{R} = \\frac{R^*}{\\overline{M}}",
                variables: "\\overline{M}: 혼합기체 평균 분자량, \\overline{R}: 혼합기체 비기체상수 (돌턴의 분압 법칙 결합)"
              }
            ],
            mechanisms: [
              "▶ **보일–샤를의 법칙**: 등온($pV=C_1$)과 등압($V/T=C_2$)을 결합해 중간 부피를 소거하면 $pV/T = C$ (일정).",
              "▶ **클라페이롱 다이어그램**: 주어진 온도에서 $p$와 비부피 $\\alpha$의 관계를 도시한 열역학 선도.",
              "▶ **[기출 핵심 포인트]**: 부피가 일정한 지표 공기에서 질소($M=28$)를 빼고 같은 양의 수증기($M=18$)를 채우면 평균 분자량이 감소해 {{공기가 가벼워진다(밀도 감소)}}."
            ],
            tables: [
              {
                title: "역학적 계 vs 열역학적 계 & 건조공기 vs 수증기 상수",
                headers: ["기체 / 구분", "조성 / 대상", "평균 분자량 ($M$)", "비기체상수 ($R$) / 상태방정식"],
                rows: [
                  ["건조공기", "N₂ 78%, O₂ 21%, Ar 1%", "$28.96\\times 10^{-3}\\,\\mathrm{kg\\,mol^{-1}}$", "$R_d = 287\\,\\mathrm{J\\,kg^{-1}\\,K^{-1}}$, $p_d=\\rho_d R_d T$"],
                  ["수증기", "H₂O", "$18.0\\times 10^{-3}\\,\\mathrm{kg\\,mol^{-1}}$", "$R_v = 461\\,\\mathrm{J\\,kg^{-1}\\,K^{-1}}$, $e=\\rho_v R_v T$"],
                  ["역학적 계 vs 열역학적 계", "단일 물체 vs 다수 분자", "변수: 위치·속도 vs $p,V,T$", "지배식: 운동방정식 vs 상태방정식"]
                ]
              }
            ]
          },
          {
            id: "ref-p11-hydro",
            heading: "② [추록 5.1 보강] 정역학 평형, 기압의 연직 분포 및 척도고도 (2013·2022 기출)",
            definition: "단위면적·두께 $\\Delta z$인 공기 기둥에 작용하는 상향 연직 기압경도력과 하향 중력이 평형을 이루는 상태가 {{정역학 평형}}이며, 등온대기에서 기압(및 밀도)이 지표값의 {{$1/e$ (약 36.8%)}}로 감소하는 고도를 {{척도고도(Scale Height, $H$)}}라 한다.",
            equations: [
              {
                latex: "\\frac{dp}{dz} = -\\rho g = -\\frac{pg}{R_d T_v}",
                variables: "p: 기압, z: 고도, \\rho: 대기 밀도, g: 중력가속도, T_v: 가온도"
              },
              {
                latex: "p(z) = p_0 \\exp\\!\\left(-\\frac{z}{H}\\right), \\quad H \\equiv \\frac{R_d T_0}{g} \\approx 7.5\\sim 8.0\\,\\mathrm{km}\\;(T_0\\approx 255\\sim 273\\,\\mathrm{K})",
                variables: "등온대기(T=T_0=\\text{const.}) 기압식 및 e-folding depth(H)"
              },
              {
                latex: "p(z) = p_0\\left(1 - \\frac{\\Gamma z}{T_0}\\right)^{g/(R_d\\Gamma)} = p_0\\left(\\frac{T}{T_0}\\right)^{g/(R_d\\Gamma)}",
                variables: "일정 감률 대기(T(z)=T_0-\\Gamma z) 기압식, \\Gamma: 환경 기온감률"
              }
            ],
            derivations: [
              {
                num: "(유도 1)",
                title: "등온대기 기압식 및 일정 감률 대기 기압식 유도 (2013·2022 기출)",
                steps: [
                  "정역학 방정식에 건조(또는 가온도) 이상기체 상태방정식 $\\rho = p/(R_d T)$를 대입: $dp/p = -[g/(R_d T)]\\,dz$.",
                  "**등온대기($T=T_0$)**: $0\\to z$, $p_0\\to p$로 적분하면 $\\ln(p/p_0) = -gz/(R_d T_0) = -z/H \\implies p(z) = p_0 e^{-z/H}$.",
                  "**일정 감률($T=T_0-\\Gamma z$)**: $dz = -dT/\\Gamma$를 대입하면 $dp/p = [g/(R_d\\Gamma)]\\,(dT/T)$. 적분 시 $p(z) = p_0 (T/T_0)^{g/(R_d\\Gamma)}$."
                ],
                note: "기온이 높은 열대 대류권은 척도고도 $H$가 커서 동일 고도에서 상층 기압이 높고, 한대에서는 $H$가 작아 기압이 급감한다."
              }
            ]
          }
        ]
      },
      {
        id: "t-p11-2",
        title: "1.1.2 열역학 제1법칙, 비열·등분배법칙, 포아송 식 및 온위",
        items: [
          {
            id: "ref-p11-first",
            heading: "① 열역학 제1법칙, 마이어 관계식 및 에너지 등분배법칙 [추록 5.1 보강]",
            definition: "에너지 보존 법칙으로서 기상학에서는 계가 외부에 행한 단위질량당 준정적 팽창 일($dw = p\\,d\\alpha$)을 기준으로 내부에너지형과 엔탈피형 2가지로 표현한다.",
            equations: [
              {
                latex: "dq = du + p\\,d\\alpha = c_v\\,dT + p\\,d\\alpha, \\qquad dq = dh - \\alpha\\,dp = c_p\\,dT - \\alpha\\,dp",
                variables: "u: 비내부에너지(이상기체는 T만의 함수), h=u+p\\alpha: 비엔탈피, c_v: 정적비열, c_p: 정압비열"
              },
              {
                latex: "c_p = c_v + R \\quad (c_{vd}=718,\\;c_{pd}=1005,\\;R_d=287\\,\\mathrm{J\\,kg^{-1}\\,K^{-1}})",
                variables: "마이어(Mayer) 관계식 — 정압과정에서는 공급열 일부가 팽창일에 소모되어 c_p > c_v"
              },
              {
                latex: "c_v = \\frac{f}{2}R, \\qquad c_p = \\frac{f+2}{2}R, \\qquad \\gamma = \\frac{c_p}{c_v} = \\frac{f+2}{f}",
                variables: "에너지 등분배법칙 — 자유도 f: 단원자(Ar, He) f=3(c_v=3R/2, c_p=5R/2, \\gamma=5/3\\approx 1.67) / 이원자(N_2, O_2) 상온 f=5(c_v=5R/2, c_p=7R/2, \\gamma=7/5=1.40)"
              }
            ],
            tables: [
              {
                title: "대기의 4가지 기본 열역학적 과정",
                headers: ["과정", "조건", "열역학 제1법칙 및 주요 관계식"],
                rows: [
                  ["등압과정 (Isobaric)", "$dp=0$", "$dq = c_p\\,dT = dh = (c_p/c_v)\\,du$"],
                  ["등온과정 (Isothermal)", "$dT=0$", "$du=0,\\;dq=p\\,d\\alpha=-\\alpha\\,dp=dw,\\;W=RT\\ln(\\alpha_f/\\alpha_i)$"],
                  ["등체적과정 (Isochoric)", "$d\\alpha=0$", "$dw=0,\\;dq=c_v\\,dT=du$"],
                  ["단열과정 (Adiabatic)", "$dq=0$", "$c_v\\,dT=-p\\,d\\alpha,\\;c_p\\,dT=\\alpha\\,dp,\\;p\\alpha^\\gamma=\\text{const.}$"]
                ]
              }
            ]
          },
          {
            id: "ref-p11-theta",
            heading: "② 포아송 방정식, 온위(θ) 및 건조단열감률(Γ_d)",
            definition: "온위($\\theta$)는 $(T,p)$인 공기덩이를 단열적으로 기준기압 $p_0=1000\\,\\mathrm{hPa}$까지 이동시켰을 때의 온도이며, 건조단열감률($\\Gamma_d$)은 불포화 공기가 단열 상승할 때 고도에 따른 온도 감소율이다.",
            equations: [
              {
                latex: "p\\alpha^\\gamma = \\text{const.}, \\qquad T p^{-R_d/c_{pd}} = \\text{const.}, \\qquad T\\alpha^{R_d/c_{vd}} = \\text{const.}",
                variables: "\\gamma = c_p/c_v \\approx 1.40 (건조공기)"
              },
              {
                latex: "\\theta = T\\left(\\frac{p_0}{p}\\right)^{R_d/c_{pd}} = T\\left(\\frac{1000}{p}\\right)^{0.286}, \\qquad \\Gamma_d = \\left(-\\frac{dT}{dz}\\right)_{\\mathrm{ad}} = \\frac{g}{c_{pd}} \\approx 9.8\\,\\mathrm{K\\,km^{-1}}",
                variables: "p_0 = 1000\\,\\mathrm{hPa}, R_d/c_{pd} = \\kappa_d \\approx 0.286, g=9.8\\,\\mathrm{m\\,s^{-2}}, c_{pd}=1005\\,\\mathrm{J\\,kg^{-1}\\,K^{-1}}"
              }
            ],
            derivations: [
              {
                num: "(유도 2)",
                title: "포아송 방정식 · 온위(θ) · 건조단열감률(Γ_d) 유도",
                steps: [
                  "단열과정($dq=0$)에서 $c_p dT = \\alpha dp$와 $c_v dT = -p d\\alpha$의 비를 취하면 $\\gamma = -(\\alpha/p)(dp/d\\alpha) \\implies dp/p + \\gamma d\\alpha/\\alpha = 0 \\implies p\\alpha^\\gamma = \\text{const.}$",
                  "온위: $c_{pd} dT = (R_d T/p) dp \\implies dT/T = (R_d/c_{pd})(dp/p)$. $(T,p)\\to(\\theta,p_0)$ 적분 시 $\\theta = T(p_0/p)^{R_d/c_{pd}}$.",
                  "건조단열감률: $c_{pd}(dT/dz) - \\alpha(dp/dz)=0$에 정역학($dp/dz=-\\rho g,\\;-\\alpha\\,dp/dz=g$) 대입 → $\\Gamma_d = g/c_{pd} \\approx 9.8\\,\\mathrm{K\\,km^{-1}}$."
                ]
              }
            ]
          }
        ]
      },
      {
        id: "t-p11-3",
        title: "1.1.3 열역학 제2법칙, 카르노 기관 및 엔트로피",
        items: [
          {
            id: "ref-p11-second",
            heading: "① 카르노 기관, 제1·2법칙 결합 부등식 및 온위-엔트로피 관계",
            definition: "열역학 제1법칙은 자연과정의 방향성과 에너지 전환 효율의 한계를 설명하지 못한다. 엔트로피($S$)는 계의 무질서도를 나타내는 상태함수이며 고립계에서 항상 감소하지 않는다($\\Delta S \\ge 0$).",
            equations: [
              {
                latex: "e = \\frac{W}{Q_H} = 1 - \\frac{Q_C}{Q_H} = 1 - \\frac{T_C}{T_H}, \\qquad dS \\equiv \\frac{dQ_{\\mathrm{rev}}}{T}, \\qquad \\oint \\frac{dQ_{\\mathrm{rev}}}{T} = 0",
                variables: "e: 카르노 열효율, T_H/T_C: 고열원·저열원 절대온도(K). 제1종 영구기관(에너지 보존 위배), 제2종 영구기관(e=1, 제2법칙 위배)"
              },
              {
                latex: "dq \\le T\\,ds \\implies T\\,ds \\ge c_v\\,dT + p\\,d\\alpha = c_p\\,dT - \\alpha\\,dp",
                variables: "[추록 5.1 보강] 열역학 제1·2법칙 결합 부등식 (등호는 가역과정, 부등호는 비가역과정)"
              },
              {
                latex: "ds = \\frac{dq}{T} = c_{pd}\\frac{dT}{T} - R_d\\frac{dp}{p} = c_{pd}\\,d\\ln\\theta",
                variables: "건조단열과정(dq=0 \\implies ds=0)에서는 d\\ln\\theta=0, 즉 {{건조단열과정 = 등엔트로피 과정}}"
              }
            ],
            mechanisms: [
              "▶ **카르노 4단계 순환**: ① 등온팽창($dU=0, Q_H=RT_H\\ln(\\alpha_2/\\alpha_1)>0$) → ② 단열팽창($dQ=0, p_2\\alpha_2^\\gamma=p_3\\alpha_3^\\gamma$) → ③ 등온압축($Q_C=-RT_C\\ln(\\alpha_4/\\alpha_3)>0$) → ④ 단열압축($dQ=0$).",
              "▶ **비가역 엔트로피 증가**: $T_1>T_2$에서 열 $Q$가 자발 이동 시 $\\Delta S = Q(1/T_2 - 1/T_1) > 0$.",
              "▶ **태풍 카르노 순환 열효율** [20-5P-03]: 해수면 등온팽창($T_s$, 잠열 유입)→눈벽 단열상승→상층 등온압축($T_o$, 복사냉각)→외곽 단열하강; 최대 효율 $\\eta=(T_s-T_o)/T_s$ ($T$는 절대온도 K).",
              "▶ **대기 조성·연직층·전리권** [9D·7D·TP]: 건조공기 $\\mathrm{N_2}(78.08\\%)\\cdot\\mathrm{O_2}(20.95\\%)\\cdot\\mathrm{Ar}(0.93\\%)\\cdot\\mathrm{CO_2}(0.04\\%)$; 대류권(감률)·성층권(오존 역전)·중간권(최저기온)·열권(자외선 이온화→전리권 D/E/F층)."
            ]
          }
        ]
      }
    ],
    questions: [
      { id: "q-p11-1", type: "mcq", noteRef: "ref-p11-eos", q: "일정한 부피의 건조공기에서 질소(M=28) 일부를 같은 몰수의 수증기(M=18)로 치환했을 때 공기 밀도는?", choices: ["감소한다(가벼워진다)", "증가한다(무거워진다)", "변화 없다", "기온에 따라 달라진다"], answer: 0, exp: "수증기 분자량(18) < 질소 분자량(28)이므로 평균 분자량이 작아져 동일 T·p에서 밀도가 감소합니다." },
      { id: "q-p11-2", type: "ox", noteRef: "ref-p11-second", q: "가역 건조단열과정(dq=0)은 엔트로피가 일정한 등엔트로피 과정이며 온위(θ)가 보존된다.", answer: "O", exp: "ds = dq/T = c_pd dlnθ 이므로 가역 단열과정에서는 ds=0 → θ=const. 입니다." },
      { id: "q-p11-3", type: "mcq", noteRef: "ref-p11-hydro", q: "등온대기에서 기압이 지표값의 1/e(약 36.8%)로 감소하는 척도고도(H = R_d T_0/g)의 대류권 평균 크기는?", choices: ["약 7.5~8.0 km", "약 1.5~2.0 km", "약 15~18 km", "약 25~30 km"], answer: 0, exp: "T_0≈255~273 K일 때 H = 287×T_0/9.8 ≈ 7.5~8.0 km입니다." },
      {
        id: "q-p11-4", type: "essay", noteRef: "ref-p11-hydro",
        q: "[5급 기출 서술형] 정역학 방정식으로부터 등온대기 기압식과 척도고도(H)를 유도하고, 일정 감률 대기(T=T_0-Γz)의 기압식을 유도하시오.",
        answer: "1) dp/dz = -pg/(R_d T). 등온대기(T=T_0) 적분: p(z)=p_0 exp(-z/H), H≡R_d T_0/g.\n2) 일정감률(dz=-dT/Γ) 적분: p(z)=p_0(1-Γz/T_0)^(g/(R_dΓ)) = p_0(T/T_0)^(g/(R_dΓ)).",
        rubric: [
          "정역학 방정식 dp/dz=-ρg=-pg/(R_d T_v)를 정확히 기술했는가?",
          "등온대기 적분 및 척도고도 H=R_d T_0/g(1/e 감소 고도, 7.5~8.0km)를 명시했는가?",
          "일정감률 치환(dz=-dT/Γ)과 거듭제곱 지수 g/(R_dΓ)를 정확히 유도했는가?",
          "기온과 척도고도의 물리적 관계(열대↑, 한대↓)를 언급했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 1.2 수증기 및 습윤공기 열역학 (정오표 #2 교정 포함)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-phys-12",
    track: "phys",
    chapterNo: 1,
    subject: "물리기상학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 물리기상학 서브노트",
    chapterTitle: "■ 제1장 대기 열역학 및 단열선도 분석 — 1.2 수증기 및 습윤공기 열역학",
    title: "1.2 수증기·습윤공기 열역학",
    subtitle: "잠열·C-C 식 · 수분 변수·건습구 공식 · 과냉각 vs 과가열 · 가온도 · 포화단열감률 · 상당온위(T_LCL 정오교정)",
    unitWeight: 12,
    planMatchKeywords: ["물리기상학", "습윤공기", "클라우시우스", "가온도", "상당온위"],
    pastExams: [
      { grade: "5급", year: "'23", label: "클라우시우스-클라페이롱·빙정과정 원인", examId: "phys-ex-12-5a" },
      { grade: "7급", year: "'22", label: "건습구 공식·과냉각 vs 과가열", examId: "phys-ex-12-7a" },
      { grade: "9급", year: "'20", label: "열역학적 과정별 보존성 총정리", examId: "phys-ex-12-9a" }
    ],
    topics: [
      {
        id: "t-p12-1",
        title: "1.2.1 상변화, 잠열 및 클라우시우스–클라페이롱 방정식",
        items: [
          {
            id: "ref-p12-cc",
            heading: "① 잠열(키르히호프 식), 클라우시우스–클라페이롱(C–C) 식 및 라울의 법칙",
            definition: "잠열($L$)은 등온·등압($dp=0$) 상태에서 단위질량이 상변화할 때 흡수·방출하는 열량으로 두 상의 비엔탈피 차이와 같다($L_{12}=h_2-h_1$). 기화열 $L_{wv}\\approx 2.50\\times 10^6$, 융해열 $L_{iw}\\approx 0.33\\times 10^6$, 승화열 $L_{iv}=L_{iw}+L_{wv}\\approx 2.83\\times 10^6\\,\\mathrm{J\\,kg^{-1}}$.",
            equations: [
              {
                latex: "\\frac{dL_{wv}}{dT} = c_{pv} - c_w \\approx (1850 - 4186) = -2336\\,\\mathrm{J\\,kg^{-1}\\,K^{-1}} < 0",
                variables: "키르히호프 관계식: 온도가 높아질수록 기화열(L_{wv}) 감소"
              },
              {
                latex: "\\frac{de_s}{dT} = \\frac{L}{T(\\alpha_2 - \\alpha_1)} \\implies e_{sw}(T) = e_{s0}\\exp\\!\\left[\\frac{L_{wv}}{R_v}\\left(\\frac{1}{T_0}-\\frac{1}{T}\\right)\\right]",
                variables: "T_0=273.16\\,\\mathrm{K},\\;e_{s0}=6.112\\,\\mathrm{hPa} (\\alpha_v \\gg \\alpha_w \\implies \\alpha_v-\\alpha_w\\approx R_v T/e_{sw})"
              },
              {
                latex: "e_{sw}(T) = 6.112\\exp\\!\\left(\\frac{17.67\\,T}{T+243.5}\\right)\\;[\\mathrm{hPa}], \\qquad \\frac{e_{sw}(T)}{e_{si}(T)} = \\exp\\!\\left[\\frac{L_{iw}}{R_v T_0}\\left(\\frac{T_0}{T}-1\\right)\\right] > 1\\;(T<T_0)",
                variables: "Bolton(1980) 경험식(T: ^\\circ\\mathrm{C}, -30\\sim 35^\\circ\\mathrm{C}) 및 영하에서 {{e_{sw} > e_{si}}} 증명 (빙정과정의 열역학적 원인)"
              }
            ],
            mechanisms: [
              "▶ **융해곡선 음의 기울기**: 얼음은 물보다 밀도가 작아 비부피가 크므로($\\alpha_w < \\alpha_i$) $dp/dT = L_{iw}/[T(\\alpha_w-\\alpha_i)] < 0$ → 압력 증가 시 어는점 하강.",
              "▶ **라울의 법칙(용질효과)**: $e_a = X_w e_s = \\frac{n_w}{n_a+n_w}e_s \\approx (1 - n_a/n_w)e_s$. 수용액 수증기압은 순수 물보다 항상 낮음.",
              "▶ **삼중점 & 임계점**: 삼중점 $(273.16\\,\\mathrm{K},\\,6.112\\,\\mathrm{hPa})$, 임계점 $(647\\,\\mathrm{K},\\,221\\,\\mathrm{bar})$. 고도 상승 시 대기압 $p$ 감소로 끓는점 하강.",
              "▶ **[추록 5.1 보강] 과냉각은 가능하나 과가열(Superheating)은 불가능한 이유**: $0^\\circ\\mathrm{C}$ 이하 액체 물이 얼 때는 결정핵 형성의 {{에너지 장벽}}이 있어 빙정핵 부재 시 $-40^\\circ\\mathrm{C}$까지 과냉각 유지. 반면 $0^\\circ\\mathrm{C}$ 이상 얼음 융해는 결정 표면 무질서화로 에너지 장벽이 거의 없어 대기압에서 즉시 융해된다."
            ]
          }
        ]
      },
      {
        id: "t-p12-2",
        title: "1.2.2 대기 수분 변수, 건습구 공식 [추록 5.1] 및 1.2.3 가온도(T_v)",
        items: [
          {
            id: "ref-p12-moist",
            heading: "① 습도 변수 대소관계, 건습구 온도계 공식 및 가온도(T_v)",
            definition: "불포화 공기($RH<100\\%$)에서는 항상 {{$T_d < T_w < T$}}이며(증발 잠열 냉각으로 $T_w<T$, 수증기 추가로 $T_d<T_w$), 영하의 서리점($T_f$)은 $e_{sw}>e_{si}$ 때문에 $T_f > T_d$이다.",
            equations: [
              {
                latex: "e = e_{sw}(T_w) - Ap(T - T_w) \\qquad (A \\approx 6.6\\times 10^{-4}\\,\\mathrm{K^{-1}})",
                variables: "[추록 5.1 보강] 건습구 온도계 공식(Psychrometric Equation) — 불포화 공기의 현열 손실과 증발 잠열 평형"
              },
              {
                latex: "T_v = \\frac{T}{1 - (1-\\varepsilon)(e/p)} = T\\frac{1+w/\\varepsilon}{1+w} \\approx T(1 + 0.61\\,w) \\approx T(1 + 0.61\\,q)",
                variables: "\\varepsilon=R_d/R_v=0.622, T_v: 가온도(동일 p·\\rho를 갖는 건조공기의 온도, 항상 T_v \\ge T)"
              },
              {
                latex: "c_{pm} \\approx c_{pd}(1 + 0.84\\,q), \\quad c_{vm} \\approx c_{vd}(1 + 0.94\\,q), \\quad \\kappa_m = \\frac{R_m}{c_{pm}} \\approx \\kappa_d(1 - 0.23\\,q)",
                variables: "습윤공기 비열 및 포아송 지수 (q \\ll 1이므로 불포화 습윤공기 온위는 건조온위 \\kappa_m \\approx \\kappa_d 근사)"
              }
            ],
            tables: [
              {
                title: "대기 수분 변수 총정리",
                headers: ["수분 변수", "정의 및 관계식", "특징 / 단위"],
                rows: [
                  ["수증기압 ($e$)", "$e = \\rho_v R_v T$", "수증기 분압 [hPa]"],
                  ["절대습도 ($\\rho_v$)", "$\\rho_v = m_v/V = e/(R_v T)$", "팽창·압축 시 변화(비보존) [$\\mathrm{g\\,m^{-3}}$]"],
                  ["상대습도 ($RH$)", "$e/e_s(T)\\times 100 \\approx w/w_s\\times 100$", "기온 변화에 매우 민감 [%]"],
                  ["혼합비 ($w$)", "$m_v/m_d = \\varepsilon e/(p-e) \\approx \\varepsilon e/p$", "무응결 단열과정 보존 [$\\mathrm{g\\,kg^{-1}}$]"],
                  ["비습 ($q$)", "$m_v/(m_d+m_v) = w/(1+w) \\approx \\varepsilon e/p$", "$w\\ll 1$이므로 $q\\approx w$ [$\\mathrm{g\\,kg^{-1}}$]"]
                ]
              }
            ]
          }
        ]
      },
      {
        id: "t-p12-3",
        title: "1.2.4 습윤공기 단열상승, 상당온위(정오표 #2 교정) 및 보존성 총정리",
        items: [
          {
            id: "ref-p12-thetae",
            heading: "① 포화단열감률(Γ_s), 상당온위(θ_e)·습구온위(θ_w) 및 보존성",
            definition: "포화된 공기덩이가 상승하며 응결 잠열을 방출하므로 항상 {{$\\Gamma_s < \\Gamma_d$}}이며, 상층(저온)으로 갈수록 $w_s\\to 0$이 되어 $\\Gamma_s\\to\\Gamma_d$에 수렴한다.",
            equations: [
              {
                latex: "\\Gamma_s = \\left(-\\frac{dT}{dz}\\right)_s = \\Gamma_d \\left(\\frac{1 + \\dfrac{L_{wv} w_s}{R_d T}}{1 + \\dfrac{\\varepsilon L_{wv}^2 w_s}{c_{pd} R_d T^2}}\\right)",
                variables: "하층 고온다습 시 \\Gamma_s \\approx 4\\sim 6\\,\\mathrm{K\\,km^{-1}}, 상층 극저온 시 \\Gamma_s \\to \\Gamma_d \\approx 9.8\\,\\mathrm{K\\,km^{-1}}"
              },
              {
                latex: "\\theta_e = \\theta \\exp\\!\\left(\\frac{L_{wv}\\,w}{c_{pd}\\,T_{\\mathrm{LCL}}}\\right)",
                variables: "[정오표 #2 교정] 불포화 공기덩이에 적용 시 분모 온도는 현재 기온(T)이 아닌 반드시 상승응결고도 온도(T_{\\mathrm{LCL}})이다. (포화 시 w=w_s, T_{\\mathrm{LCL}}=T)"
              }
            ],
            mechanisms: [
              "▶ **포화단열 vs 위단열**: 포화단열은 응결수 잔류(가역, 열량·수분 보존), 위단열은 응결수 강수 즉시 이탈(비가역, 실제 대기 단열선도 습윤단열선).",
              "▶ **$\\theta_e$ vs $\\theta_w$**: 둘 다 건조·포화단열에서 보존. $\\theta_e$는 모든 잠열을 현열로 전환 후 건조단열 하강({{$\\theta_e > \\theta > \\theta_w$}}), $\\theta_w$는 1000 hPa까지 포화 유지 하강(실제 기온과 직관 비교 용이)."
            ],
            tables: [
              {
                title: "열역학적 과정별 물리량 보존성 총정리 (필수 암기)",
                headers: ["열역학적 과정", "$T$", "$T_d$", "$T_w$", "$w(q)$", "$\\theta$", "$\\theta_w$", "$\\theta_e$"],
                rows: [
                  ["등압 가열/냉각 (응결 없음)", "×", "○", "×", "○", "×", "×", "×"],
                  ["건조단열 상승/하강", "×", "×", "×", "○", "○", "○", "○"],
                  ["포화(위)단열 상승", "×", "×", "×", "×", "×", "○", "○"],
                  ["강수 증발 (등압 단열)", "×", "×", "○", "×", "×", "○", "○"]
                ]
              }
            ],
            limitations: [
              "▶ **[정오표 #2 주의]**: 불포화 공기의 $\\theta_e$를 계산할 때 현재 기온 $T$를 분모에 대입하면 과소/왜곡 오차가 발생한다. 반드시 LCL 온도 $T_{\\mathrm{LCL}}$을 먼저 구해 대입해야 한다."
            ]
          }
        ]
      }
    ],
    questions: [
      { id: "q-p12-1", type: "mcq", noteRef: "ref-p12-thetae", q: "[정오표 #2 핵심] 불포화 공기덩이의 상당온위(θ_e)를 θ_e = θ exp(L_wv·w / (c_pd·T_*))로 계산할 때 분모 온도 T_*는?", choices: ["상승응결고도 온도(T_LCL)", "현재 기온(T)", "이슬점온도(T_d)", "습구온도(T_w)"], answer: 0, exp: "수증기가 응결하기 시작하는 온도가 T_LCL이므로 분모에는 반드시 T_LCL을 사용합니다." },
      { id: "q-p12-2", type: "ox", noteRef: "ref-p12-cc", q: "0℃ 이하에서 얼음의 포화수증기압(e_si)이 과냉각수의 포화수증기압(e_sw)보다 크다.", answer: "X", exp: "승화열이 기화열보다 크므로 영하에서는 항상 과냉각수 e_sw > 얼음 e_si 입니다." },
      { id: "q-p12-3", type: "mcq", noteRef: "ref-p12-thetae", q: "강수 증발(등압 단열과정)에서 보존되는 물리량 조합은?", choices: ["T_w, θ_w, θ_e", "T_d, w, θ", "T, T_w, θ", "w, θ, θ_e"], answer: 0, exp: "강수 증발은 등압 단열과정이므로 습구온도(T_w), 습구온위(θ_w), 상당온위(θ_e)가 보존됩니다." },
      { id: "q-p12-4", type: "essay", noteRef: "ref-p12-cc", q: "[5급 핵심] 과냉각(Supercooling)은 대기 중에서 흔히 발생하지만 과가열(Superheating)은 대기압에서 불가능한 이유와 영하에서 e_sw > e_si인 열역학적 원인을 서술하시오.", answer: "1) 과냉각은 얼음 결정핵 형성의 에너지 장벽을 넘어야 하므로 빙정핵 없으면 -40℃까지 유지되나, 융해는 표면 무질서화로 에너지 장벽이 없어 즉시 녹는다.\n2) L_iv > L_wv 이므로 C-C식 적분 결과 e_sw/e_si = exp[(L_iw/(R_v T_0))(T_0/T - 1)] > 1 (T<T_0).", rubric: ["과냉각 결정핵 에너지 장벽(-40℃)을 설명했는가?", "얼음 융해 시 표면 무질서화로 장벽 부재(과가열 불가)를 제시했는가?", "C-C 식 기반 e_sw/e_si 수식 또는 승화열>기화열 논거를 들었는가?", "빙정과정(Bergeron-Findeisen)과 연결했는가?"] }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 1.3 단열선도(Skew T–log p)와 대기안정도
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-phys-13",
    track: "phys",
    chapterNo: 1,
    subject: "물리기상학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 물리기상학 서브노트",
    chapterTitle: "■ 제1장 대기 열역학 및 단열선도 분석 — 1.3 단열선도와 대기안정도",
    title: "1.3 단열선도·대기안정도",
    subtitle: "면적보존 · 6대 고도 · 측고방정식 · CAPE/CIN·SWEAT·SRH · 부력·N · 대류불안정 · 비국지적 안정도 · 역전층",
    unitWeight: 13,
    planMatchKeywords: ["물리기상학", "단열선도", "CAPE", "대기안정도", "역전층", "SRH"],
    pastExams: [
      { grade: "5급", year: "'24", label: "CAPE/CIN·브런트-바이살라·대류불안정", examId: "phys-ex-13-5a" },
      { grade: "7급", year: "'23", label: "SWEAT·SRH·비국지적 안정도", examId: "phys-ex-13-7a" },
      { grade: "9급", year: "'22", label: "Skew T 6대 고도·역전층 5유형", examId: "phys-ex-13-9a" }
    ],
    topics: [
      {
        id: "t-p13-1",
        title: "1.3.1 열역학선도 원리 및 1.3.2 매개변수·응결고도·측고방정식",
        items: [
          {
            id: "ref-p13-skewt",
            heading: "① 면적보존성, Skew T–log p 5대 등치선 및 6대 응결·평형고도",
            definition: "순환과정에서 외부에 한 알짜 일 $w = R_d\\oint T(-d\\ln p)$이므로 $(T,-\\ln p)$ 평면에서 폐곡선 면적은 일에 비례한다({{면적보존 조건}}). Skew T–log p는 등온선을 우상향 $45^\\circ$ 기울여 등온선-건조단열선 교각을 약 $90^\\circ$로 만들어 안정도 판별을 극대화한다.",
            equations: [
              {
                latex: "Z = \\frac{\\Phi}{g_0} = \\frac{1}{g_0}\\int_0^z g\\,dz, \\qquad \\mathrm{PWAT} = \\frac{1}{\\rho_w g}\\int_{p_{\\mathrm{top}}}^{p_{\\mathrm{sfc}}} q\\,dp, \\qquad \\Delta Z = \\frac{R_d\\overline{T_v}}{g_0}\\ln\\!\\left(\\frac{p_1}{p_2}\\right)",
                variables: "Z: 지오포텐셜 고도(g_0=9.80665), \\mathrm{PWAT}: 가강수량, \\Delta Z: 측고방정식(Hypsometric Eq.) 층후 — 기층 평균 가온도 \\overline{T_v}에 정비례"
              }
            ],
            tables: [
              {
                title: "Skew T–log p 6대 주요 고도 산출법",
                headers: ["고도 명칭", "물리적 정의 및 Skew T–log p 작도법"],
                rows: [
                  ["상승응결고도 (LCL)", "강제 상승 포화 고도 — $T$의 건조단열선 × $T_d$의 포화혼합비선 교점"],
                  ["대류응결고도 (CCL)", "지표 가열 자유대류 포화 고도(적운 운저) — $T_d$ 포화혼합비선 × 환경기온선 교점"],
                  ["대류온도 ($T_c$)", "대류운 형성 시작 지표 기온 — CCL에서 건조단열선을 따라 지표 기압까지 하강한 온도"],
                  ["자유대류고도 (LFC)", "양의 부력($T_p>T_e$) 시작 고도 — LCL에서 포화단열선 상승 시 환경기온선과 첫 교점"],
                  ["평형고도 (EL)", "부력=0 도달(적란운 운정 추정) — LFC 위에서 포화단열선과 환경기온선 재교점"],
                  ["혼합응결고도 (MCL)", "난류 혼합층 포화 고도 — 평균 혼합비($\\overline{w}$)선 × 평균 온위($\\overline{\\theta}$)선 교점"]
                ]
              }
            ],
            mechanisms: [
              "▶ **5대 기본 등치선**: 등압선(수평, $-\\ln p$ 간격) · 등온선(우상향 $45^\\circ$) · 건조단열선(좌상향 완만, $\\theta$ 일정) · 포화단열선(좌상향 곡선, 상층에서 건조단열선과 평행) · 포화혼합비선(우상향 약 $40^\\circ$ 점선).",
              "▶ **[추록 5.1 보강] 발원지 역추적 및 대표 단열도 수정**: 관측 시각(00/12 UTC)과 예보 시점·지점의 시공간 차이를 보정하기 위해 하층은 일사 가열·지표 혼합을, 상층은 기압계 이동에 따른 온도·습도 이류를 반영해 상태곡선을 수정한다."
            ]
          }
        ]
      },
      {
        id: "t-p13-2",
        title: "1.3.3 불안정 지수 (CAPE · CIN · SWEAT · SRH [추록 5.1])",
        items: [
          {
            id: "ref-p13-cape",
            heading: "① CAPE·CIN, 5대 경험 지수 및 SWEAT·폭풍상대 나선도(SRH)",
            definition: "CAPE는 LFC~EL 사이 양의 면적(대류 가용 잠재에너지), CIN은 지표~LFC 사이 음의 면적(대류 억제 에너지, Cap)이다. 적절한 CIN은 하층 에너지를 축적시켜 Cap 붕괴 시 폭발적 악기상을 유발한다.",
            equations: [
              {
                latex: "\\mathrm{CAPE} = \\int_{\\mathrm{LFC}}^{\\mathrm{EL}} g\\frac{T_{vp}-T_{ve}}{T_{ve}}\\,dz = R_d\\int_{p_{\\mathrm{EL}}}^{p_{\\mathrm{LFC}}}(T_{vp}-T_{ve})\\,d\\ln p, \\qquad w_{\\max} = \\sqrt{2\\cdot\\mathrm{CAPE}}",
                variables: "CAPE: [J/kg], w_{\\max}: 유입·강수부하 무시 시 이론적 최대 상승속도"
              },
              {
                latex: "\\mathrm{SWEAT} = 20(TT-49) + 12D_{850} + 2V_{850} + V_{500} + 125[\\sin(\\Delta V_{500-850}) + 0.2]",
                variables: "[추록 5.1] 악기상·토네이도 지수 (>300 심한 뇌우, >400 토네이도 가능)"
              },
              {
                latex: "\\mathrm{SRH} = -\\int_0^h \\hat{k}\\cdot\\left[(\\vec{V}_h - \\vec{c})\\times \\frac{\\partial\\vec{V}_h}{\\partial z}\\right]dz",
                variables: "[추록 5.1] 폭풍상대 나선도 [m^2 s^{-2}], 0~3 km(또는 0~1 km) 적분 (>150 약한 토네이도, >300 강한 토네이도)"
              }
            ],
            tables: [
              {
                title: "주요 경험적 불안정 지수 요약",
                headers: ["지수", "정의식", "판별 임계값 및 특징"],
                rows: [
                  ["SSI (Showalter)", "$T_{500}-T_{p,850\\to 500}$", "$<0$ 불안정($<-3$ 뇌우). 하층 역전 시 지표 효과 미반영"],
                  ["LI (Lifted Index)", "$T_{500}-T_{p,\\mathrm{sfc}\\to 500}$", "$<0$ 불안정($<-6$ 강한 악기상). 최하층 50 hPa 평균"],
                  ["KI (K-Index)", "$(T_{850}-T_{500})+T_{d850}-(T_{700}-T_{d700})$", "$>30$ 뇌우 가능(기단성 뇌우·집중호우)"],
                  ["TT (Total Totals)", "$(T_{850}-T_{500})+(T_{d850}-T_{500})$", "$>44$ 뇌우, $>55$ 강한 악기상 (VT+CT)"],
                  ["BRN", "$\\mathrm{CAPE} / [\\frac{1}{2}(\\Delta V)^2]$", "$10<\\mathrm{BRN}<45$: 슈퍼셀 최적 / $>45$: 다중세포"]
                ]
              }
            ]
          }
        ]
      },
      {
        id: "t-p13-3",
        title: "1.3.4 정적·대류·비국지적 안정도 및 1.3.5 역전층",
        items: [
          {
            id: "ref-p13-stab",
            heading: "① 부력방정식·브런트-바이살라 진동수(N), 대류불안정, 조각법 및 역전층 5유형",
            definition: "공기덩이법은 단열·기압평형($p_p=p_e$)·보상류 무시를 가정하며, 평형고도에서 미소 변위 시 부력 진동수 $N$으로 정적 안정도를 판별한다.",
            equations: [
              {
                latex: "\\frac{d^2 z}{dt^2} = g\\frac{T_{vp}-T_{ve}}{T_{ve}}, \\qquad \\frac{d^2(\\Delta z)}{dt^2} = -N^2\\Delta z, \\qquad N^2 = \\frac{g}{T_e}(\\Gamma_d - \\Gamma) = \\frac{g}{\\theta}\\frac{\\partial\\theta}{\\partial z}",
                variables: "N^2>0: 안정(주기 \\tau=2\\pi/N 부력진동), N^2=0: 중립, N^2<0: 불안정(지수 증폭)"
              },
              {
                latex: "\\frac{\\partial\\theta_e}{\\partial z} < 0 \\quad \\text{또는} \\quad \\frac{\\partial\\theta_w}{\\partial z} < 0",
                variables: "대류불안정(잠재불안정): 하층 온난습윤·상층 한랭건조 → 기층 강제 상승 시 하층은 \\Gamma_s, 상층은 \\Gamma_d로 냉각되어 불안정화"
              }
            ],
            mechanisms: [
              "▶ **조각법(Slice Method)**: 주위 공기의 보상 하강(단열승온)을 고려해 공기덩이법보다 **더 안정하게(까다롭게)** 판정.",
              "▶ **수렴·발산과 안정도**: 기층 상·하단 $\\Delta\\theta$ 보존 → 수평 수렴·연직 신장($\\Delta z\\uparrow$) 시 불안정화 / 수평 발산·연직 수축($\\Delta z\\downarrow$) 시 안정화(침강역전).",
              "▶ **[추록 5.1 보강] 국지적 vs 비국지적 안정도 (Stull, 1991)**: 국지적 안정도는 특정 고도의 $\\partial\\theta/\\partial z$만 보므로 역전층 뚜껑이나 열기포 상승을 못 본다. 비국지적 안정도는 실제 공기덩이가 기층 전체를 통과할 때의 경로(양·음 면적)를 추적해 대류를 진단한다."
            ],
            tables: [
              {
                title: "역전층 5대 유형 및 기상학적 특징",
                headers: ["역전층 유형", "형성 메커니즘", "기상 특징 및 영향"],
                rows: [
                  ["복사역전 (지표)", "야간 맑고 약풍 시 지표 장파 복사냉각", "일출 직전 최대 · 복사안개·스모그"],
                  ["침강역전", "고기압 중심 대규모 하강·단열압축", "1~3 km 광범위 지속 · 대류 뚜껑(Cap)"],
                  ["전선역전", "전선면 따라 찬 공기 위 따뜻한 공기 상승", "전선 통과 시 소멸 · 어는비(착빙)"],
                  ["이류역전", "따뜻한 공기가 찬 지면/해수면 위 이류", "봄·여름 한류 해역 해무(이류안개)"],
                  ["난류역전", "기계적 난류 혼합(상부 냉각·하부 가열)", "강풍 야간·지형 마찰 큰 혼합층 상단"]
                ]
              }
            ]
          }
        ]
      }
    ],
    questions: [
      { id: "q-p13-1", type: "mcq", noteRef: "ref-p13-cape", q: "거대세포(슈퍼셀) 뇌우 발달에 최적인 총체 리차드슨 수(BRN) 범위는?", choices: ["10 < BRN < 45", "BRN > 100", "BRN < 1", "BRN = 0"], answer: 0, exp: "부력과 연직 바람시어의 균형이 맞는 10 < BRN < 45에서 슈퍼셀이, BRN > 45에서 다중세포가 우세합니다." },
      { id: "q-p13-2", type: "ox", noteRef: "ref-p13-stab", q: "주위 공기의 보상 하강을 고려하는 조각법(Slice Method)은 공기덩이법보다 대기를 더 불안정하게 판정한다.", answer: "X", exp: "하강하는 주위 공기가 단열승온하므로 공기덩이법보다 더 안정하게(불안정 조건이 까다롭게) 판정됩니다." },
      { id: "q-p13-3", type: "mcq", noteRef: "ref-p13-stab", q: "기층 전체가 강제 상승할 때 하층이 빠르게 포화되어 불안정화되는 대류불안정의 조건은?", choices: ["∂θ_e/∂z < 0", "∂θ/∂z > 0", "∂T_d/∂z > 0", "∂θ_e/∂z > 0"], answer: 0, exp: "하층 온난습윤·상층 한랭건조하여 고도에 따라 θ_e(또는 θ_w)가 감소해야 합니다." },
      { id: "q-p13-4", type: "essay", noteRef: "ref-p13-skewt", q: "[5급 핵심] Stull(1991)의 국지적 안정도와 비국지적 안정도의 차이를 설명하고, Skew T-log p에서 CAPE/CIN 및 SWEAT·SRH가 악기상 예보에 활용되는 방식을 서술하시오.", answer: "1) 국지적 안정도는 ∂θ/∂z 국지 기울기만 봐 뚜껑·열기포 경로를 무시하나, 비국지적 안정도는 공기덩이의 전 기층 경로(양·음 면적)를 추적한다.\n2) CAPE(부력 에너지, w_max=√2CAPE)·CIN(억제 뚜껑), SWEAT(>300 뇌우/>400 토네이도), SRH(>150/>300 거대세포 회전 잠재력)를 종합 진단한다.", rubric: ["국지적 vs 비국지적 안정도 차이를 명확히 대비했는가?", "CAPE/CIN 적분식과 w_max=√2CAPE를 제시했는가?", "SWEAT와 SRH의 물리적 의미 및 임계값을 기술했는가?", "LCL/CCL/LFC/EL 작도 원리와 연계했는가?"] }
    ]
  }
];
