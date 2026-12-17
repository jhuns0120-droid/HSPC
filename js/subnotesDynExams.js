/**
 * HSPC Corp. 5급 기상직 2차 기상역학 원본 대조 검수 기출 풀 (5급 · 7급 · 9급 · 임용)
 * - 전 15단원(sn-dyn-11 ~ sn-dyn-53)의 검증된 직렬별 기출 문항 수록
 * - 9급·7급: 객관식(mcq) 즉시 채점 + 해설 + noteRef
 * - 임용·5급: 서술형(essay) 답안 골자 작성 + 4항목 채점 루브릭 + 모범답안 + sourceRef
 */
window.HSPC = window.HSPC || {};

window.HSPC.DYN_VERIFIED_EXAMS = {
  "sn-dyn-11": [
    {
      id: "dyn-ex-11-9a", grade: "9급", year: "2019", type: "mcq", noteRef: "ref-d11-forces",
      sourceRef: "9급 기상학개론 기출 (전향력 결정 인자)",
      q: "수평으로 운동하는 공기덩이에 작용하는 수평 전향력($fV = 2\\Omega V\\sin\\phi$)의 크기에 직접 영향을 주는 요소만으로 묶인 것은?",
      choices: ["위도($\\phi$)와 풍속($V$)", "기압경도와 공기 밀도($\\rho$)", "고도($z$)와 기온($T$)", "곡률반경($R$)과 마찰계수"],
      answer: 0,
      exp: "수평 전향력 크기는 $2\\Omega V\\sin\\phi$이므로 지구 자전각속도($\\Omega$), 위도($\\phi$), 풍속($V$)에 의해 결정됩니다."
    },
    {
      id: "dyn-ex-11-7a", grade: "7급", year: "2021", type: "mcq", noteRef: "ref-d11-matderiv",
      sourceRef: "7급 기상역학 기출 (물질미분과 이류)",
      q: "공기덩이의 온도 국지변화율이 $+2\\,\\mathrm{K/day}$이고, 동쪽에서 서쪽으로 부는 바람에 의한 한랭이류($-\\mathbf{V}\\cdot\\nabla T$)가 $-3\\,\\mathrm{K/day}$일 때, 공기덩이의 개별(물질) 온도변화율 $DT/Dt$는?",
      choices: ["$+5\\,\\mathrm{K/day}$", "$-1\\,\\mathrm{K/day}$", "$+1\\,\\mathrm{K/day}$", "$-5\\,\\mathrm{K/day}$"],
      answer: 0,
      exp: "$\\frac{\\partial T}{\\partial t} = \\frac{DT}{Dt} - \\mathbf{V}\\cdot\\nabla T$이므로 $+2 = DT/Dt + (-3) \\implies DT/Dt = +5\\,\\mathrm{K/day}$."
    },
    {
      id: "dyn-ex-11-im", grade: "임용", year: "2020", type: "essay", noteRef: "ref-d11-forces",
      sourceRef: "지구과학 임용고시 대기역학 기출 (전향력 3차원 성분)",
      q: "위도 $\\phi$에서 3차원 속도 $\\mathbf{V}=(u,v,w)$를 갖는 공기덩이에 작용하는 전향력 $-2\\mathbf{\\Omega}\\times\\mathbf{V}$의 $x, y, z$ 성분을 유도하고, 종관규모에서 연직 성분 $2\\Omega u\\cos\\phi$를 무시할 수 있는 이유를 서술하시오.",
      answer: "1) $\\mathbf{\\Omega} = (0, \\Omega\\cos\\phi, \\Omega\\sin\\phi)$와의 외적 전개 → $-2\\mathbf{\\Omega}\\times\\mathbf{V} = (fv - \\hat{f}w)\\mathbf{i} - fu\\mathbf{j} + \\hat{f}u\\mathbf{k}$ ($f=2\\Omega\\sin\\phi, \\hat{f}=2\\Omega\\cos\\phi$).\n2) 종관규모($u\\sim 10\\,\\mathrm{m/s}$)에서 연직 전향력 $\\hat{f}u \\sim 10^{-3}\\,\\mathrm{m\\,s^{-2}}$은 중력가속도 $g\\sim 10\\,\\mathrm{m\\,s^{-2}}$의 $10^{-4}$배에 불과하므로 무시한다.",
      exp: "전향력 3차원 성분 전개와 전통적 근사의 근거를 묻는 전형적 임용/5급 문항입니다."
    },
    {
      id: "dyn-ex-11-5a", grade: "5급", year: "2022", type: "essay", noteRef: "ref-d11-math",
      sourceRef: "2022년 5급 기상직 기상역학 1문 (22-5D-01, 25점)",
      q: "정역학 평형과 이상기체 상태방정식을 이용하여 ① 등온대기($T=T_0$)와 ② 일정 기온감률 대기($T(z)=T_0-\\Gamma z$)에서 두 기압면 $p_1, p_2$ 사이의 두께($\\Delta z$) 관계식을 각각 유도하시오.",
      answer: "1) 등온대기: $dp/p = -(g/R_d T_0)dz$ 적분 → $\\Delta z = \\frac{R_d T_0}{g}\\ln(p_1/p_2) = H\\ln(p_1/p_2)$.\n2) 일정 감률층: $dp/p = -\\frac{g}{R_d(T_0-\\Gamma z)}dz$ 적분 → $\\ln(p_2/p_1) = \\frac{g}{R_d\\Gamma}\\ln\\left(\\frac{T_0-\\Gamma z_2}{T_0-\\Gamma z_1}\\right) \\implies \\Delta z = \\frac{T_1}{\\Gamma}\\left[1 - \\left(\\frac{p_2}{p_1}\\right)^{R_d\\Gamma/g}\\right]$.",
      exp: "2022년 5급 기출(22-5D-01)의 정역학 적분 유도입니다."
    }
  ],

  "sn-dyn-12": [
    {
      id: "dyn-ex-12-7a", grade: "7급", year: "2022", type: "mcq", noteRef: "ref-d12-bouss-p",
      sourceRef: "7급 기상역학 기출 (등압좌표계 연속방정식)",
      q: "등압($p$) 좌표계에서 연속방정식이 $\\left(\\frac{\\partial u}{\\partial x}\\right)_p + \\left(\\frac{\\partial v}{\\partial y}\\right)_p + \\frac{\\partial\\omega}{\\partial p} = 0$으로 밀도와 시간미분이 사라지는 근본 전제 조건은?",
      choices: ["정역학 평형($\\partial p/\\partial z = -\\rho g$)", "지균균형($Ro\\ll 1$)", "단열과정($J=0$)", "순압대기($\\rho=\\rho(p)$)"],
      answer: 0,
      exp: "정역학 평형으로 질량요소 $\\delta M = \\rho\\delta x\\delta y\\delta z = -(\\delta x\\delta y\\delta p)/g$에서 밀도 $\\rho$가 소거되기 때문입니다."
    },
    {
      id: "dyn-ex-12-im", grade: "임용", year: "2019", type: "essay", noteRef: "ref-d12-eom",
      sourceRef: "지구과학 임용고시 대기역학 기출 (종관 규모분석)",
      q: "중위도 종관규모($U\\sim 10\\,\\mathrm{m/s}, L\\sim 10^6\\,\\mathrm{m}, H\\sim 10^4\\,\\mathrm{m}, W\\sim 10^{-2}\\,\\mathrm{m/s}$)에서 수평 운동방정식과 연직 운동방정식의 각 항 크기를 비교하고, 지균근사와 정역학 근사가 성립함을 보이시오.",
      answer: "1) 수평: 기압경도력·전향력 $\\sim 10^{-3}\\,\\mathrm{m/s^2}$, 가속도 $U^2/L\\sim 10^{-4}$($Ro\\sim 0.1$), 곡률항 $U^2/a\\sim 10^{-5}$, 연직전향력 $f_0 W\\sim 10^{-6}$ → 0차 지균근사 성립.\n2) 연직: 중력 $g\\sim 10$, 연직기압경도력 $\\sim 10$, 연직전향력 $\\sim 10^{-3}$, 곡률항 $\\sim 10^{-5}$, 연직가속도 $UW/L\\sim 10^{-7}$ → 0.01% 이내 정역학 근사 성립.",
      exp: "규모분석 수치를 정확히 암기해 표로 제시하면 5급·임용 모두 만점을 받을 수 있습니다."
    },
    {
      id: "dyn-ex-12-5a", grade: "5급", year: "2014", type: "essay", noteRef: "ref-d12-bouss-p",
      sourceRef: "2014년 5급 기상직 기상역학 1문 (14-5D-01, 25점)",
      q: "열역학 제1법칙으로부터 등압좌표계 열역학적 에너지 방정식 $\\frac{\\partial T}{\\partial t} + \\mathbf{V}_h\\cdot\\nabla_p T - S_p\\omega = \\frac{J}{c_p}$를 유도하고, 각 항의 물리적 의미와 안정 대기에서 $S_p$의 부호를 설명하시오.",
      answer: "1) $c_p DT/Dt - \\alpha Dp/Dt = J$에 $\\alpha = R_d T/p$, $Dp/Dt = \\omega$와 등압 물질미분 $DT/Dt = \\partial T/\\partial t + \\mathbf{V}_h\\cdot\\nabla_p T + \\omega\\partial T/\\partial p$ 대입.\n2) 정리하면 $\\partial T/\\partial t + \\mathbf{V}_h\\cdot\\nabla_p T - (\\frac{R_d T}{c_p p} - \\frac{\\partial T}{\\partial p})\\omega = J/c_p$, 여기서 $S_p = \\frac{R_d T}{c_p p} - \\frac{\\partial T}{\\partial p} = -\\frac{T}{\\theta}\\frac{\\partial\\theta}{\\partial p}$.\n3) 정적 안정 대기($\\partial\\theta/\\partial z > 0 \\iff \\partial\\theta/\\partial p < 0$)에서 $S_p > 0$이며, 상승($\\omega<0$) 시 단열팽창 냉각($S_p\\omega < 0$)을 일으킨다.",
      exp: "2014년 5급 기출(14-5D-01) 정석 유도입니다."
    },
    {
      id: "dyn-ex-12-5b", grade: "5급", year: "2022", type: "essay", noteRef: "ref-d12-cont-thermo",
      sourceRef: "2022년 5급 기상직 기상역학 4문 (22-5D-04, 30점)",
      q: "건조공기 온위($\\theta$) 보존식을 열역학 제1법칙에서 유도하고, 포화공기 상승 시 잠열 방출($J = -L_v Dq_s/Dt$)에 의해 온위가 증가하면서 상당온위($\\theta_e$)가 보존되는 물리적 원리를 서술하시오.",
      answer: "1) $c_p dT/T - R_d dp/p = \\delta q/T \\implies c_p d\\ln\\theta = J/T$ → 단열($J=0$) 시 $D\\theta/Dt=0$.\n2) 포화 상승 시 수증기 응결로 $J = -L_v Dq_s/Dt > 0$이므로 $\\theta$는 증가하나, 잠열 에너지를 포함한 상당온위 $\\theta_e \\approx \\theta\\exp(L_v q_s/(c_p T))$는 위단열 과정에서 근사 보존된다.",
      exp: "2022년 5급 기출(22-5D-04) 핵심 논점입니다."
    }
  ],

  "sn-dyn-13": [
    {
      id: "dyn-ex-13-7a", grade: "7급", year: "2023", type: "mcq", noteRef: "ref-d13-ageo-thermal",
      sourceRef: "7급 기상역학 기출 (온도풍과 순전·반전)",
      q: "북반구 중위도에서 하층(850hPa) 지균풍은 남풍이고 상층(500hPa) 지균풍은 서풍일 때, 이 기층의 온도풍 방향과 온도이류로 옳은 것은?",
      choices: ["북서풍 방향의 온도풍, 온난이류(순전)", "남동풍 방향의 온도풍, 한랭이류(반전)", "북동풍 방향의 온도풍, 온난이류(순전)", "남서풍 방향의 온도풍, 한랭이류(반전)"],
      answer: 0,
      exp: "고도 증가에 따라 남풍→서풍(시계방향 회전 = 순전)이므로 **온난이류**이며, $\\mathbf{V}_T = \\mathbf{V}_{500}-\\mathbf{V}_{850} = (\\text{동}) - (\\text{북}) = \\text{남동향(북서풍)}$입니다."
    },
    {
      id: "dyn-ex-13-5c", grade: "5급", year: "2020", type: "essay", noteRef: "ref-d13-balanced",
      sourceRef: "2020년 5급 기상직 기상역학 4문 (20-5D-04, 20점)",
      q: "자연좌표계 법선방향 경도풍 방정식으로부터 북반구 고기압성 경도풍의 실근 존재 조건(최대 기압경도 한계)과 최대풍속($V_{\\max}=2V_g$)을 유도하고, 실제 고기압 중심 부근에서 바람이 약한 이유를 설명하시오.",
      answer: "1) $V^2/R + fV = fV_g$에서 고기압($R=-|R|<0$) 정상근 $V = \\frac{f|R|}{2} - \\sqrt{\\frac{f^2|R|^2}{4} - f|R|V_g}$.\n2) 실근 조건: $f^2|R|^2/4 \\ge f|R|V_g \\implies |\\partial\\Phi/\\partial n|_{\\max} = f^2|R|/4$, 이때 $V_{\\max} = f|R|/2 = 2V_g$.\n3) 고기압 중심($|R|\\to 0$)으로 갈수록 최대 허용 기압경도가 0으로 수렴하므로 등압선 간격이 넓고 바람이 약하다.",
      exp: "2018년(18-5D-02)과 2020년(20-5D-04) 5급에 연속 출제된 핵심 증명입니다."
    },
    {
      id: "dyn-ex-13-5b", grade: "5급", year: "2025", type: "essay", noteRef: "ref-d13-ageo-thermal",
      sourceRef: "2025년 5급 기상직 기상역학 2문 (25-5D-02, 30점)",
      q: "등압좌표계에서 온도풍 방정식을 유도하고, 두 등압면 사이의 지균풍 관측값으로부터 층평균 수평 온도경도와 지균풍에 의한 온도이류($-\\mathbf{V}_g\\cdot\\nabla_p T$)를 구하는 관계식을 제시하시오.",
      answer: "1) $\\partial\\mathbf{V}_g/\\partial p = -\\frac{R_d}{fp}\\mathbf{k}\\times\\nabla_p T$, 적분형 $\\mathbf{V}_T = \\frac{R_d}{f}\\ln(p_1/p_2)\\mathbf{k}\\times\\nabla_p\\bar{T}$.\n2) 양변에 $\\mathbf{k}\\times$를 취하면 $\\nabla_p\\bar{T} = -\\frac{f}{R_d\\ln(p_1/p_2)}\\mathbf{k}\\times\\mathbf{V}_T$.\n3) 온도이류: $-\\mathbf{V}_g\\cdot\\nabla_p\\bar{T} = \\frac{f}{R_d\\ln(p_1/p_2)}\\mathbf{k}\\cdot(\\mathbf{V}_1\\times\\mathbf{V}_2)$ → 고도에 따라 시계방향(순전)이면 양(+)의 온난이류.",
      exp: "2025년 최신 5급 기출(25-5D-02) 30점 만점 핵심 구조입니다."
    },
    {
      id: "dyn-ex-13-5a", grade: "5급", year: "2026", type: "essay", noteRef: "ref-d13-balanced",
      sourceRef: "2026년 5급 기상직 기상역학 1문 (26-5D-01, 25점)",
      q: "토네이도에서 로스비 수($Ro$)를 계산해 선회풍(Cyclostrophic) 근사가 성립함을 보이고, 강체회전 핵($r\\le R_0: V=\\omega r$)과 자유소용돌이 외곽($r>R_0: V=\\omega R_0^2/r$)의 중심기압 강하량 $\\Delta p$를 유도하시오.",
      answer: "1) $U\\sim 50\\,\\mathrm{m/s}, L\\sim 100\\,\\mathrm{m}, f\\sim 10^{-4}$에서 $Ro = U/(fL) \\sim 5000 \\gg 1$ → 전향력 무시, $V^2/r = (1/\\rho)dp/dr$.\n2) 내핵($0\\to R_0$): $\\Delta p_1 = \\frac{1}{2}\\rho V_{\\max}^2$. 외곽($R_0\\to\\infty$): $\\Delta p_2 = \\int_{R_0}^\\infty \\rho\\frac{V_{\\max}^2 R_0^2}{r^3}dr = \\frac{1}{2}\\rho V_{\\max}^2$.\n3) 총 중심기압 강하량 $\\Delta p = \\Delta p_1 + \\Delta p_2 = \\rho V_{\\max}^2$.",
      exp: "2026년 5급 기출(26-5D-01) 랜킨 소용돌이(Rankine Vortex) 정석 유도입니다."
    }
  ],

  "sn-dyn-14": [
    {
      id: "dyn-ex-14-7a", grade: "7급", year: "2020", type: "mcq", noteRef: "ref-d14-omega",
      sourceRef: "7급 기상역학 기출 (O'Brien 보정 및 Dines 보상)",
      q: "운동학적 방법으로 연직속도 $\\omega$를 산출할 때 O'Brien 보정이 필요한 주된 이유는?",
      choices: [
        "수평풍 관측 오차가 수평발산 계산과 연직 적분 과정에서 누적되어 대기상단 $\\omega(p_T)=0$ 경계조건을 위배하기 때문이다.",
        "잠열 방출로 인한 비단열 가열항을 제거하기 위해서이다.",
        "등압좌표계에서 밀도 변화를 보정하기 위해서이다.",
        "전향력 계수 $f$의 위도 변화를 보정하기 위해서이다."
      ],
      answer: 0,
      exp: "실제 발산은 지균풍 상쇄 후 남은 작은 잔차이므로 풍속 오차가 연직 적분 시 크게 누적되어 O'Brien 선형 보정으로 $\\omega(p_T)=0$을 강제합니다."
    },
    {
      id: "dyn-ex-14-5a", grade: "5급", year: "2014", type: "essay", noteRef: "ref-d14-tendency",
      sourceRef: "2014년 5급 기상직 기상역학 2문 (14-5D-02, 25점)",
      q: "정역학 방정식과 연속방정식으로부터 지상 기압 경향방정식 $\\frac{\\partial p_s}{\\partial t} = -g\\int_0^\\infty \\nabla_h\\cdot(\\rho\\mathbf{V}_h)\\,dz$를 유도하고, Dines 보상원리 관점에서 지상 저기압 발달 조건을 서술하시오.",
      answer: "1) $p_s = g\\int_0^\\infty \\rho\\,dz$를 시간 편미분 후 연속식 대입, $w(0)=0, \\rho(\\infty)=0$ 경계조건으로 연직 플럭스항 소거 → $\\partial p_s/\\partial t = -g\\int_0^\\infty \\nabla_h\\cdot(\\rho\\mathbf{V}_h)\\,dz$.\n2) Dines 보상: 하층 수렴과 상층 발산이 거의 상쇄되므로, 지상 저기압이 발달($\\partial p_s/\\partial t < 0$)하려면 상층 발산의 크기가 하층 수렴보다 커서 기둥 전체 순 질량 발산이 일어나야 한다.",
      exp: "2014년 5급 기출(14-5D-02) 정석 답안입니다."
    },
    {
      id: "dyn-ex-14-5b", grade: "5급", year: "2009", type: "essay", noteRef: "ref-d14-omega",
      sourceRef: "2009년 5급 기상직 기상역학 3문 (09-5D-03, 30점)",
      q: "종관규모 연직속도($\\omega$)를 추정하는 3가지 방법(운동학적·단열적·준지균 오메가 방정식)의 원리와 각각의 장단점을 비교 서술하시오.",
      answer: "1) 운동학적 방법: 등압 연속식 연직적분. 비단열 무관하나 발산 오차 누적(O'Brien 보정 필요).\n2) 단열적 방법: $J=0$ 열역학식 활용. 발산 불필요하나 잠열·경계층 비단열 및 중립성층($S_p\\to 0$) 시 오차 큼.\n3) 준지균 오메가 방정식: 단일 시각 지위장만으로 시간미분 없이 진단 가능하나 QG 근사($Ro\\ll 1$, 중위도 종관규모) 한계.",
      exp: "2009년 5급 기출(09-5D-03, 30점) 비교 서술형입니다."
    },
    {
      id: "dyn-ex-14-5c", grade: "5급", year: "2021", type: "essay", noteRef: "ref-d14-tendency",
      sourceRef: "2021년 5급 기상직 기상역학 2문 (21-5D-02, 20점)",
      q: "국지적 지표 가열이 발생할 때 측고방정식(층후 변화)과 지상 기압 경향방정식을 결합하여 열적 저기압과 해풍 순환이 발달하는 역학적 과정을 단계별로 서술하시오.",
      answer: "1) 지표 가열 → 기층 평균기온 $\\bar{T}$ 상승 → 측고방정식($\\Delta Z = \\frac{R_d\\bar{T}}{g_0}\\ln(p_1/p_2)$)에 의해 층후 팽창 → 상층 등압면 융기(상층 고기압 형성).\n2) 상층 수평 기압경도력 발생 → 상층 발산 → 기압 경향방정식($\\partial p_s/\\partial t < 0$)에 의해 지상 기압 하강(열적 저기압 형성).\n3) 지상 수렴 및 상승류로 열적 직접순환 완성.",
      exp: "2021년 5급 기출(21-5D-02) 인과 전개입니다."
    }
  ],

  "sn-dyn-21": [
    {
      id: "dyn-ex-21-7a", grade: "7급", year: "2023", type: "mcq", noteRef: "ref-d21-vortdef",
      sourceRef: "7급 기상역학 기출 (지균 소용돌이도 십자판)",
      q: "500hPa 등압면에서 중심점 지위고도가 $5520\\,\\mathrm{gpm}$이고 동·서·남·북으로 동일 거리 $d$ 떨어진 4점의 평균 지위고도가 $5580\\,\\mathrm{gpm}$일 때, 중심점의 지균 상대소용돌이도 $\\zeta_g$의 부호와 기압계 유형은?",
      choices: ["양(+) — 저기압(기압골)", "음(-) — 고기압(기압마루)", "0 — 균일장", "남반구/북반구 무관하게 항상 음(-)"],
      answer: 0,
      exp: "$\\zeta_g \\approx \\frac{4g_0}{f_0 d^2}(\\bar{Z} - Z_0)$. $\\bar{Z} > Z_0$이므로 북반구에서 $\\zeta_g > 0$(저기압성 기압골)입니다."
    },
    {
      id: "dyn-ex-21-im", grade: "임용", year: "2021", type: "essay", noteRef: "ref-d21-vortdef",
      sourceRef: "지구과학 임용고시 대기역학 기출 (자연좌표계 와도 분해)",
      q: "자연좌표계 상대소용돌이도 $\\zeta = \\frac{V}{R_s} - \\frac{\\partial V}{\\partial n}$의 두 항의 물리적 의미를 설명하고, 북반구 서풍 제트스트림의 남쪽(우측)과 북쪽(좌측)에서 시어 소용돌이도의 부호가 어떻게 달라지는지 서술하시오.",
      answer: "1) $V/R_s$: 유선 곡률에 의한 곡률와도(반시계 기압골 >0). $-\\partial V/\\partial n$: 유선 수직방향 풍속시어에 의한 시어와도.\n2) 북반구 서풍 제트에서 $\\mathbf{n}$은 북쪽(좌측)을 향하므로, 제트 북쪽에서는 $\\partial V/\\partial n < 0 \\implies -\\partial V/\\partial n > 0$(저기압성), 제트 남쪽에서는 $\\partial V/\\partial n > 0 \\implies -\\partial V/\\partial n < 0$(고기압성).",
      exp: "제트 좌측 기압골에서 와도가 극대화되는 원리와 직결됩니다."
    },
    {
      id: "dyn-ex-21-5a", grade: "5급", year: "2020", type: "essay", noteRef: "ref-d21-circ",
      sourceRef: "2020년 5급 기상직 기상역학 1문 (20-5D-01, 20점)",
      q: "비에르크네스(Bjerknes) 순환정리를 유도하고, 육지($\\bar{T}_1$)와 바다($\\bar{T}_2$) 사이 해풍 순환의 순환 변화율 $DC/Dt$와 1시간 후 평균풍속 계산식을 도출하시오.",
      answer: "1) $DC_a/Dt = -\\oint dp/\\rho = -\\oint R_d T d\\ln p$.\n2) 폐경로 적분: $DC/Dt = R_d(\\bar{T}_1 - \\bar{T}_2)\\ln(p_0/p_1)$.\n3) 평균풍속 $\\bar{V}(t) = \\frac{R_d(\\bar{T}_1-\\bar{T}_2)\\ln(p_0/p_1)}{L_{\\text{loop}}}\\cdot t$ ($t=3600\\,\\mathrm{s}$ 대입).",
      exp: "2020년 5급 기출(20-5D-01) 실전 계산+유도 문항입니다."
    },
    {
      id: "dyn-ex-21-5b", grade: "5급", year: "2014", type: "essay", noteRef: "ref-d21-vorteq",
      sourceRef: "2014년 5급 기상직 기상역학 3문 (14-5D-03, 20점)",
      q: "완전 소용돌이도 방정식의 우변 3개 생성항(발산항·경사항·솔레노이드항)의 물리적 의미를 설명하고, 중위도 종관규모 근사식을 도출하시오.",
      answer: "1) 발산항 $-(\\zeta+f)\\nabla_h\\cdot\\mathbf{V}_h$: 수렴 시 기둥 신장으로 와도 증가(종관규모 주항 $\\sim 10^{-10}$).\n2) 경사항(Tilting): 수평와도가 불균일 연직운동으로 기울어져 연직와도 생성(종관 $\\sim 10^{-11}$ 무시, 슈퍼셀 핵심).\n3) 솔레노이드항: 경압성으로 생성(종관 $\\sim 10^{-11}$ 무시, $p$-좌표계에서 0).\n4) 종관근사: $\\partial\\zeta/\\partial t + \\mathbf{V}_h\\cdot\\nabla(\\zeta+f) = -f\\nabla_h\\cdot\\mathbf{V}_h$.",
      exp: "2014년 5급 기출(14-5D-03) 정석 답안입니다."
    }
  ],

  "sn-dyn-22": [
    {
      id: "dyn-ex-22-im", grade: "임용", year: "2022", type: "essay", noteRef: "ref-d22-ertel",
      sourceRef: "지구과학 임용고시 대기역학 기출 (비단열 PV 재분포)",
      q: "대류권 중층에서 응결 잠열 방출이 최대일 때, 에르텔 위치소용돌이도(PV) 경향식을 이용하여 하층과 상층의 PV 변화 및 유도되는 순환 변화를 설명하시오.",
      answer: "1) $DP/Dt \\approx -g(\\zeta_\\theta+f)\\frac{\\partial\\dot{\\theta}}{\\partial p}$.\n2) 최대 가열 고도 하층: $\\partial\\dot{\\theta}/\\partial p < 0 \\implies DP/Dt > 0$ (양의 PV 생성 → 하층 저기압성 순환 강화).\n3) 최대 가열 고도 상층: $\\partial\\dot{\\theta}/\\partial p > 0 \\implies DP/Dt < 0$ (음의 PV 생성 → 상층 고기압성 발산 강화).",
      exp: "온대저기압 폭발 발달과 태풍 상층 고기압 형성의 핵심 원리입니다."
    },
    {
      id: "dyn-ex-22-5c", grade: "5급", year: "2008", type: "essay", noteRef: "ref-d22-swpv",
      sourceRef: "2008년 5급 기상직 기상역학 3문 (08-5D-03, 20점)",
      q: "천수 위치소용돌이도 보존칙을 이용하여 북반구 중위도에서 동풍과 서풍이 남북 산맥을 통과할 때의 궤적 차이를 설명하시오.",
      answer: "서풍은 산맥 상승($H\\downarrow$)→남하($f\\downarrow$)→풍하 하강($H\\uparrow$) 시 양의 $\\zeta$ 급증으로 풍하 기압골 및 정상 지형성 로스비파를 형성한다. 반면 동풍은 상승 시 북상($f\\uparrow$)해 $\\zeta$가 더욱 음수가 되어 남하 복귀하므로 파동이 생기지 않고 국지적 고기압성 마루만 형성된다.",
      exp: "2008·2009·2023년 5급 최빈출 테마입니다."
    },
    {
      id: "dyn-ex-22-5b", grade: "5급", year: "2023", type: "essay", noteRef: "ref-d22-swpv",
      sourceRef: "2023년 5급 기상직 기상역학 3문 (23-5D-03, 20점)",
      q: "천수방정식계로부터 천수 위치소용돌이도 보존식 $\\frac{D}{Dt}(\\frac{\\zeta+f}{H})=0$을 유도하고, 지형에 의한 로스비파 생성 메커니즘을 서술하시오.",
      answer: "천수 와도식 $D(\\zeta+f)/Dt = -(\\zeta+f)\\nabla\\cdot\\mathbf{V}_h$와 연속식 $\\nabla\\cdot\\mathbf{V}_h = -(1/H)DH/Dt$를 결합해 $D/Dt[(\\zeta+f)/H]=0$ 유도. 서풍이 산맥 통과 시 풍하측 기둥 신장($H\\uparrow$)과 남하($f\\downarrow$)가 겹쳐 양의 상대와도 생성 → $\\beta$-복원력으로 풍하 로스비파 열차 형성.",
      exp: "2023년 5급 기출(23-5D-03) 핵심입니다."
    },
    {
      id: "dyn-ex-22-5a", grade: "5급", year: "2025", type: "essay", noteRef: "ref-d22-ertel",
      sourceRef: "2025년 5급 기상직 기상역학 1문 (25-5D-01, 35점)",
      q: "에르텔 위치소용돌이도($P = -g(\\zeta_\\theta+f)\\partial\\theta/\\partial p$)의 규모분석을 통해 대류권과 성층권의 전형적 PV 값(PVU)을 비교하고, 대류권계면 접힘(Tropopause Folding) 시 하층 저기압 발달과의 관계를 Hoskins PV 관점으로 서술하시오.",
      answer: "1) 대류권($\\zeta_\\theta+f\\sim 10^{-4}, -\\partial\\theta/\\partial p\\sim 5\\times 10^{-4}\\,\\mathrm{K/Pa}$): $P\\sim 0.5\\,\\mathrm{PVU}$. 성층권($-\\partial\\theta/\\partial p$가 대류권의 5~10배): $P\\ge 2\\,\\mathrm{PVU}$ → 1.5~2 PVU를 역학적 권계면으로 정의.\n2) 권계면 접힘: 성층권 고PV 공기가 대류권 중층으로 침투(양의 PV 아노말리) → 역산성에 의해 저기압성 순환 유도 → 하층 온난 아노말리 서쪽에 위치 시 상호 위상결합으로 지상 저기압 폭발 발달.",
      exp: "2025년 5급 기출(25-5D-01, 35점) 최핵심 출제 문항입니다."
    }
  ],

  "sn-dyn-31": [
    {
      id: "dyn-ex-31-im", grade: "임용", year: "2020", type: "essay", noteRef: "ref-d31-igw",
      sourceRef: "지구과학 임용고시 대기역학 기출 (부력진동수 및 관성불안정)",
      q: "부력진동수 $N^2 = \\frac{g}{\\theta_0}\\frac{d\\theta_0}{dz}$를 공기덩이의 연직 변위 운동방정식에서 유도하고, 관성중력파의 고유진동수 범위($|f| < |\\hat{\\nu}| < N$)의 물리적 의미를 설명하시오.",
      answer: "1) 단열 변위 $\\delta z$ 시 부력가속도 $\\frac{d^2(\\delta z)}{dt^2} = g\\frac{\\theta_{\\text{parcel}}-\\theta_{\\text{env}}}{\\theta_0} = -\\frac{g}{\\theta_0}\\frac{d\\theta_0}{dz}\\delta z = -N^2\\delta z$ → 단조화 진동수 $N$.\n2) 관성중력파 분산관계 $\\hat{\\nu}^2 = f^2 + N^2 k^2/m^2$에서 수평 규모가 매우 크면($k/m\\to 0$) 순수 관성진동 $|\\hat{\\nu}|\\to |f|$, 수평 규모가 작으면($k/m\\to\\infty$) 순수 부력진동 $|\\hat{\\nu}|\\to N$으로 수렴.",
      exp: "5급 '11 기출(11-5D-01) 및 임용 기출 공통 핵심입니다."
    },
    {
      id: "dyn-ex-31-5c", grade: "5급", year: "2009", type: "essay", noteRef: "ref-d31-igw",
      sourceRef: "2009년 5급 기상직 기상역학 1문 (09-5D-01, 30점)",
      q: "2차원 부시네스크 방정식계에서 내부중력파의 분산관계식과 군속도를 유도하고, 산을 넘는 정상 지형파($\\nu=0$)가 연직으로 전파하기 위한 파수 조건을 서술하시오.",
      answer: "1) $\\hat{\\nu}^2 = N^2 k^2/(k^2+m^2)$, $\\mathbf{c}_g = \\frac{Nm}{(k^2+m^2)^{3/2}}(m, -k)$ → $\\mathbf{c}_p\\perp\\mathbf{c}_g$.\n2) 정상 산악파($\\nu=0$): $m^2 = N^2/\\bar{u}^2 - k^2 > 0 \\iff k < N/\\bar{u}$일 때 연직 전파파(넓은 산), $k > N/\\bar{u}$일 때 고도에 따라 지수 감쇄(좁은 산).",
      exp: "2009년 5급 기출(09-5D-01, 30점)입니다."
    },
    {
      id: "dyn-ex-31-5b", grade: "5급", year: "2014", type: "essay", noteRef: "ref-d31-igw",
      sourceRef: "2014년 5급 기상직 기상역학 4문 (14-5D-04, 30점)",
      q: "내부중력파에서 에너지가 상향 전파($c_{gz} > 0$)할 때의 파수 부호($m<0$), 위상 전파 방향($c_{pz}<0$), 그리고 $x$-$z$ 단면상 섭동 변수($u', w', p', \\theta'$)의 위상 관계와 기압골 기울기를 설명하시오.",
      answer: "1) $\\hat{\\nu}>0, k>0$에서 $c_{gz} = -Nkm/(k^2+m^2)^{3/2} > 0$이려면 $m < 0$. 따라서 연직 위상속도 $c_{pz} = \\hat{\\nu}/m < 0$ (위상 하향 전파).\n2) 등위상선 $kx + mz = \\text{const}$의 기울기 $dz/dx = -k/m > 0$ (또는 산악파 $\\bar{u}>0$에서 풍상측 서쪽 기울임)이며, $p'$과 $w'$가 동위상($\\overline{p'w'}>0$)으로 상향 에너지 플럭스를 수송한다.",
      exp: "2014년 5급 기출(14-5D-04, 30점) 정석 해석입니다."
    },
    {
      id: "dyn-ex-31-5a", grade: "5급", year: "2021", type: "essay", noteRef: "ref-d31-igw",
      sourceRef: "2021년 5급 기상직 기상역학 3문 (21-5D-03, 35점)",
      q: "부력진동수 $N$ 유도, 2차원 내부중력파 분산관계 유도, 지형성 정체파($\\nu=0$)의 연직 전파 조건 및 군속도 방향을 일괄 서술하시오.",
      answer: "부력진동수 $N^2 = (g/\\theta_0)d\\theta_0/dz$ 유도 → 부시네스크 선형 4식 결합으로 $\\hat{\\nu}^2 = N^2 k^2/(k^2+m^2)$ 도출 → 정체파 $m^2 = N^2/\\bar{u}^2 - k^2 > 0$ 조건($L_x > 2\\pi\\bar{u}/N$) → 에너지 상향 전파 시 위상 하향·풍상측 기울임.",
      exp: "2021년 5급 기출(21-5D-03, 35점) 종합 문항입니다."
    }
  ],

  "sn-dyn-32": [
    {
      id: "dyn-ex-32-im", grade: "임용", year: "2022", type: "essay", noteRef: "ref-d32-rossby",
      sourceRef: "지구과학 임용고시 대기역학 기출 (로스비 정체파장 및 군속도)",
      q: "중위도($\\beta = 1.6\\times 10^{-11}\\,\\mathrm{m^{-1}s^{-1}}$)에서 동서 평균서풍 $\\bar{u}=16\\,\\mathrm{m/s}$, $l=0$일 때 정체 로스비파의 파장 $L_s$를 구하고, 파장이 $L_s$보다 짧은 파와 긴 파의 이동 방향을 설명하시오.",
      answer: "1) $c = \\bar{u} - \\beta/k^2 = 0 \\implies k_s = \\sqrt{\\beta/\\bar{u}} = 10^{-6}\\,\\mathrm{m^{-1}} \\implies L_s = 2\\pi/k_s \\approx 6283\\,\\mathrm{km}$.\n2) $L < L_s$(단파)는 $c > 0$(동진), $L > L_s$(초장파)는 $c < 0$(서진/역행).",
      exp: "정체파장 수치 감각(~6000 km)을 묻는 빈출 문항입니다."
    },
    {
      id: "dyn-ex-32-5c", grade: "5급", year: "2016", type: "essay", noteRef: "ref-d32-rossby",
      sourceRef: "2016년 5급 기상직 기상역학 1문 (16-5D-01, 30점)",
      q: "비발산 순압대기 로스비파의 분산관계식, 위상속도, 2차원 군속도 $(c_{gx}, c_{gy})$를 유도하고, 평균류 $\\bar{u}$가 남북으로 변할 때 임계위도($\\bar{u}=c$)에서의 파동 거동을 설명하시오.",
      answer: "1) $c = \\bar{u} - \\beta/(k^2+l^2)$, $c_{gx} = \\bar{u} + \\beta(k^2-l^2)/(k^2+l^2)^2$, $c_{gy} = 2\\beta kl/(k^2+l^2)^2$.\n2) 임계위도($\\bar{u}\\to c$)에서는 $l^2 = \\frac{\\beta}{\\bar{u}-c} - k^2 \\to \\infty$가 되어 남북 파장이 0으로 압축되고 $c_{gy}\\to 0$이 되면서 파동이 흡수·쇄파된다.",
      exp: "2016년 5급 기출(16-5D-01, 30점) 핵심입니다."
    },
    {
      id: "dyn-ex-32-5b", grade: "5급", year: "2020", type: "essay", noteRef: "ref-d32-adjust",
      sourceRef: "2020년 5급 기상직 기상역학 2문 (20-5D-02, 30점)",
      q: "선형 천수방정식에서 초기 수위 불연속($\\eta(x,0)=-\\eta_0\\operatorname{sgn}(x), v=0$)이 지균조절을 거친 후의 최종 수위 분포 $\\eta_\\infty(x)$, 지균풍 $v_\\infty(x)$, 그리고 최종 운동에너지와 위치에너지 변화량의 비($KE_\\infty/\\Delta PE = 1/3$)를 증명하시오.",
      answer: "섭동 PV 보존 $q'_\\infty = q'_0$으로부터 $\\frac{d^2\\eta_\\infty}{dx^2} - \\frac{1}{\\lambda_R^2}\\eta_\\infty = \\frac{\\eta_0}{\\lambda_R^2}\\operatorname{sgn}(x)$ 풀이 → $\\eta_\\infty = -\\eta_0\\operatorname{sgn}(x)(1-e^{-|x|/\\lambda_R})$, $v_\\infty = \\frac{g\\eta_0}{f_0\\lambda_R}e^{-|x|/\\lambda_R}$. 에너지 적분 시 $\\Delta PE = \\frac{3}{2}\\rho g\\eta_0^2\\lambda_R$, $KE_\\infty = \\frac{1}{2}\\rho g\\eta_0^2\\lambda_R \\implies KE_\\infty/\\Delta PE = 1/3$.",
      exp: "2020년 5급 기출(20-5D-02, 30점) 완전 유도입니다."
    },
    {
      id: "dyn-ex-32-5a", grade: "5급", year: "2023", type: "essay", noteRef: "ref-d32-rossby",
      sourceRef: "2023년 5급 기상직 기상역학 4문 (23-5D-04, 25점)",
      q: "순압 소용돌이도 방정식에서 로스비파의 위상속도와 동서 군속도를 유도하고, 종관 단파($k>l$)에서 에너지가 하류(동쪽)로 전파되는 하류발달(Downstream Development) 현상을 설명하시오.",
      answer: "$c = \\bar{u} - \\beta/(k^2+l^2)$는 항상 $\\bar{u}$보다 작으나, $c_{gx} = \\bar{u} + \\beta(k^2-l^2)/(k^2+l^2)^2$는 단파($k>l$)에서 $c_{gx} > \\bar{u} > c$가 되어 파동 에너지가 개별 기압골의 위상속도보다 빠르게 동쪽 하류로 전파되며 새로운 기압골·마루를 연속 발달시킨다.",
      exp: "2023년 5급 기출(23-5D-04, 25점)입니다."
    }
  ],

  "sn-dyn-33": [
    {
      id: "dyn-ex-33-im", grade: "임용", year: "2021", type: "essay", noteRef: "ref-d33-baroclinic",
      sourceRef: "지구과학 임용고시 대기역학 기출 (경압불안정 연직구조·열수송)",
      q: "경압불안정으로 발달하는 중위도 온대저기압에서 기압골과 온도골의 연직축 기울기 방향을 제시하고, 이 구조가 극향 열수송($\\overline{v'T'}>0$)과 유효위치에너지(APE) 방출로 이어지는 과정을 서술하시오.",
      answer: "기압골 축은 고도 증가에 따라 서쪽으로 기울어지고 온도골 축은 동쪽으로 기울어진다. 이로 인해 지상 저기압 동쪽의 따뜻한 공기가 남풍을 타고 상승($v'>0, T'>0, \\omega'<0$)하고, 서쪽의 찬 공기가 북풍을 타고 하강($v'<0, T'<0, \\omega'>0$)하여 무게중심이 낮아지며 APE가 EKE로 전환된다.",
      exp: "임용 및 5급 2차에서 단골로 출제되는 물리 해석입니다."
    },
    {
      id: "dyn-ex-33-5c", grade: "5급", year: "2010", type: "essay", noteRef: "ref-d33-baroclinic",
      sourceRef: "2010년 5급 기상직 기상역학 1문 (10-5D-01, 30점)",
      q: "준지균 2층 모델의 상·하층 와도방정식과 중층 열역학 방정식을 제시하고, 경압불안정이 발생하기 위한 연직시어 $U_T$와 파수 $k$의 조건을 도출하시오.",
      answer: "순압모드 $\\psi_m$·경압모드 $\\psi_T$ 변환 후 분산관계식 도출 → 근호 안 $<0$ 조건으로부터 단파 차단 $k < \\sqrt{2}\\lambda$, 최소 임계시어 $U_{T,c} = \\beta/\\lambda^2$ ($k=\\lambda$).",
      exp: "2010년 5급 기출(10-5D-01, 30점)입니다."
    },
    {
      id: "dyn-ex-33-5b", grade: "5급", year: "2019", type: "essay", noteRef: "ref-d33-baroclinic",
      sourceRef: "2019년 5급 기상직 기상역학 4문 (19-5D-04, 35점)",
      q: "2층 경압 모델의 분산방정식을 유도하고, $U_T$-$k$ 평면 위에 중립안정곡선(단파 차단, 최소 임계시어, 장파 $\\beta$-안정화 영역)을 도시·해석하시오.",
      answer: "분산식 $c = u_m - \\frac{\\beta(k^2+\\lambda^2)}{k^2(k^2+2\\lambda^2)} \\pm \\frac{\\sqrt{\\beta^2\\lambda^4 - k^4(4\\lambda^4-k^4)U_T^2}}{k^2(k^2+2\\lambda^2)}$. 중립곡선 $U_T = \\frac{\\beta\\lambda^2}{k^2\\sqrt{4\\lambda^4-k^4}}$은 $k\\to 0$($\\beta$ 안정화)과 $k\\to\\sqrt{2}\\lambda$(정적안정도 단파 차단)에서 발산하며, $k=\\lambda$에서 최솟값 $\\beta/\\lambda^2$을 갖는다.",
      exp: "2019년 5급 기출(19-5D-04, 35점)입니다."
    },
    {
      id: "dyn-ex-33-5a", grade: "5급", year: "2026", type: "essay", noteRef: "ref-d33-barotropic",
      sourceRef: "2026년 5급 기상직 기상역학 3·4문 (26-5D-03, 26-5D-04)",
      q: "순압 불안정에서 섭동 운동에너지 방정식($dK'/dt = -\\iint \\overline{u'v'}(d\\bar{u}/dy)\\,dx\\,dy$)을 통해 제트 남쪽·북쪽에서의 기압골 축 기울기 조건을 설명하고, 2층 경압파의 APE→EKE 에너지 변환과 대비하시오.",
      answer: "1) 순압 불안정: 평균류 운동에너지(ZKE)가 에너지원이며, 제트 남쪽($d\\bar{u}/dy>0$)에서는 $\\overline{u'v'}<0$(북서-남동 기울기), 북쪽($d\\bar{u}/dy<0$)에서는 $\\overline{u'v'}>0$(북동-남서 기울기)일 때 성장.\n2) 경압 불안정: 남북 온도경도(ZAPE)가 에너지원이며, 연직 기압골 축이 서쪽으로 기울어 $\\overline{v'T'}>0$ 및 $\\overline{\\omega'T'}<0$으로 APE→EKE 전환.",
      exp: "2026년 최신 5급 기출(26-5D-03, 26-5D-04) 통합 핵심입니다."
    }
  ],

  "sn-dyn-41": [
    {
      id: "dyn-ex-41-7a", grade: "7급", year: "2023", type: "mcq", noteRef: "ref-d41-qgset",
      sourceRef: "7급 기상역학 기출 (준지균 근사 가정)",
      q: "준지균(QG) 방정식계 도출 시 적용하는 가정으로 옳지 않은 것은?",
      choices: [
        "수평 발산항에서도 비지균풍을 무시하고 지균풍 발산만 사용한다.",
        "로스비 수 $Ro \\ll 1$이며 $|\\beta y| \\ll f_0$인 $\\beta$-평면을 사용한다.",
        "정적안정도 파라미터 $\\sigma(p)$는 기압만의 함수로 취급한다.",
        "열역학 방정식에서 연직운동에 의한 단열냉각항 $-\\sigma\\omega$는 반드시 보존한다."
      ],
      answer: 0,
      exp: "지균풍은 비발산($\\nabla_p\\cdot\\mathbf{V}_g = 0$)이므로 발산항과 연속방정식에서는 반드시 **비지균풍 $\\mathbf{V}_a$**를 유지해야 연직운동 $\\omega$를 얻을 수 있습니다."
    },
    {
      id: "dyn-ex-41-5c", grade: "5급", year: "2012", type: "essay", noteRef: "ref-d41-qgpv",
      sourceRef: "2012년 5급 기상직 기상역학 2문 (12-5D-02, 30점)",
      q: "단열 준지균 위치소용돌이도($q$) 보존식을 선형화하여 3차원 정체 행성 로스비파의 연직 전파 조건(Charney-Drazin 임계속도 $0 < \\bar{u} < U_c$)을 유도하시오.",
      answer: "1) 선형화 QGPV 보존식에 $\\psi' \\propto e^{z/(2H)}e^{i(kx+ly+mz)}$ 대입 → $m^2 = \\frac{N^2}{f_0^2}\\left[\\frac{\\beta}{\\bar{u}} - (k^2+l^2)\\right] - \\frac{1}{4H^2}$.\n2) 연직 전파($m^2 > 0$) 조건: $0 < \\bar{u} < U_c = \\frac{\\beta}{k^2+l^2 + f_0^2/(4N^2 H^2)}$. 따라서 여름철 동풍($\\bar{u}<0$)이나 강한 서풍/단파에서는 성층권으로 전파하지 못한다.",
      exp: "2012년 5급 기출(12-5D-02, 30점) 및 5.3장 중층대기와 직결되는 명문항입니다."
    },
    {
      id: "dyn-ex-41-5b", grade: "5급", year: "2022", type: "essay", noteRef: "ref-d41-qgset",
      sourceRef: "2022년 5급 기상직 기상역학 2문 (22-5D-02, 20점)",
      q: "500hPa 지위고도 분포에서 지균풍의 시간 변화와 수평 온도경도 변화가 온도풍 균형을 깨뜨릴 때, 준지균 방정식계에서 비지균 2차순환이 이를 복원하는 메커니즘을 설명하시오.",
      answer: "지균풍 이류에 의한 지균와도 변화와 온도이류에 의한 층후(온도경도) 변화는 독립적이라 온도풍 균형을 파괴한다. 이에 QG 와도식의 $f_0\\partial\\omega/\\partial p$와 QG 열역학식의 $-\\sigma\\omega$가 동시에 작동하여 비지균 2차순환($\\mathbf{V}_a, \\omega$)을 유도함으로써 전향력 토크와 단열 냉각/가열을 통해 매 순간 온도풍 균형을 유지한다.",
      exp: "2022년 5급 기출(22-5D-02) 핵심입니다."
    },
    {
      id: "dyn-ex-41-5a", grade: "5급", year: "2024", type: "essay", noteRef: "ref-d41-qgset",
      sourceRef: "2024년 5급 기상직 기상역학 2문 (24-5D-02, 40점)",
      q: "상층 제트 주변의 준지균 수평 운동방정식으로부터 비지균풍 $\\mathbf{V}_a$와 2차순환이 유도되어 온도풍 균형이 유지되는 과정을 제트 입구(열적 직접)와 출구(열적 간접)로 나누어 서술하시오.",
      answer: "제트 입구(합류·가속)에서는 지균 변형이 남북 온도경도를 강화(전선발생)시키려 하므로, 상층 북향·하층 남향 비지균풍 및 남쪽 상승·북쪽 하강의 **열적 직접순환**이 유도되어 단열냉각/가열로 온도경도를 완화하고 코리올리 힘으로 상층 서풍을 가속시켜 온도풍 균형을 유지한다. 제트 출구(분류·감속)에서는 반대로 **열적 간접순환**이 유도된다.",
      exp: "2024년 5급 기출(24-5D-02, 40점 배점) 핵심입니다."
    }
  ],

  "sn-dyn-42": [
    {
      id: "dyn-ex-42-im", grade: "임용", year: "2023", type: "essay", noteRef: "ref-d42-qvec",
      sourceRef: "지구과학 임용고시 대기역학 기출 (Q-벡터 수렴과 상승류)",
      q: "700hPa 등압면에서 Q-벡터가 수렴($\\nabla\\cdot\\mathbf{Q}<0$)하는 구역의 연직운동 방향을 Q-벡터 오메가 방정식으로 판별하고, 전통적 오메가 방정식 대비 Q-벡터의 장점 2가지를 쓰시오.",
      answer: "1) $(\\sigma\\nabla^2 + f_0^2\\partial_{pp})\\omega = -2\\nabla\\cdot\\mathbf{Q}$에서 좌변 $\\propto -\\omega$이므로 $\\nabla\\cdot\\mathbf{Q}<0 \\implies$ 우변 $>0 \\implies \\omega < 0$(상승운동).\n2) 장점: ① 와도이류항·온도이류항 간 부분 상쇄 해소, ② 갈릴리안 불변성 확보(추가: 단일 등압면 자료만으로 계산 가능).",
      exp: "임용 및 5급 공통 최빈출 문항입니다."
    },
    {
      id: "dyn-ex-42-5c", grade: "5급", year: "2016", type: "essay", noteRef: "ref-d42-chi-omega",
      sourceRef: "2016년 5급 기상직 기상역학 2문 (16-5D-02, 20점)",
      q: "전통적 준지균 오메가 방정식을 유도하고, 우변 두 강제항(차등 절대와도 이류, 온도이류 라플라시안)이 각각 상승운동($\\omega<0$)을 유발하는 종관 조건을 설명하시오.",
      answer: "QG 와도식($\\partial/\\partial p$)과 QG 열역학식($\\nabla^2$)에서 $\\partial\\Phi/\\partial t$ 소거 → $(\\nabla^2 + \\frac{f_0^2}{\\sigma}\\partial_{pp})\\omega = \\frac{f_0}{\\sigma}\\frac{\\partial}{\\partial p}[\\mathbf{V}_g\\cdot\\nabla(\\zeta_g+f)] + \\frac{1}{\\sigma}\\nabla^2[\\mathbf{V}_g\\cdot\\nabla(-\\partial\\Phi/\\partial p)]$. 상승($\\omega<0$) 조건: ① 고도 증가에 따라 PVA 증가(상층 기압골 전면), ② 극대 온난이류 구역.",
      exp: "2016년 5급 기출(16-5D-02)입니다."
    },
    {
      id: "dyn-ex-42-5b", grade: "5급", year: "2018", type: "essay", noteRef: "ref-d42-qvec",
      sourceRef: "2018년 5급 기상직 기상역학 3문 (18-5D-03, 30점)",
      q: "Q-벡터 오메가 방정식을 유도하고, Q-벡터의 방향과 하층 비지균풍($\\mathbf{V}_a$)·연직운동($\\omega$)으로 이루어지는 2차순환이 온도풍 균형을 유지하는 원리를 설명하시오.",
      answer: "중간식 $\\sigma\\nabla_p\\omega - f_0^2\\partial\\mathbf{V}_a/\\partial p = -2\\mathbf{Q}$에 발산 적용 → $(\\sigma\\nabla^2 + f_0^2\\partial_{pp})\\omega = -2\\nabla\\cdot\\mathbf{Q}$. 하층 $\\mathbf{V}_a$는 $\\mathbf{Q}$ 방향(찬→따뜻한 쪽)으로 불어 따뜻한 쪽 상승($\\nabla\\cdot\\mathbf{Q}<0$)·찬 쪽 하강($\\nabla\\cdot\\mathbf{Q}>0$)의 2차순환을 형성해 온도풍 균형을 복원한다.",
      exp: "2018년 5급 기출(18-5D-03, 30점)입니다."
    },
    {
      id: "dyn-ex-42-5a", grade: "5급", year: "2025", type: "essay", noteRef: "ref-d42-chi-omega",
      sourceRef: "2025년 5급 기상직 기상역학 3문 (25-5D-03, 35점)",
      q: "준지균 지위경향 방정식($\\chi$)과 오메가 방정식($\\omega$)을 나란히 제시하고, 발달 중인 경압 파동(기압골 서쪽 기울임)에서 ① 파동의 동진(이동)과 ② 지상 저기압의 심화(발달)를 담당하는 항을 구분해 연직분포와 함께 해석하시오.",
      answer: "1) 지위경향식: 우변 제1항(절대와도 이류)은 500hPa 기압골 전면 PVA로 $\\chi<0$을 만들어 **파동 동진** 주도. 우변 제2항(차등 온도이류)은 기압골 전면 하층 온난이류(고도에 따라 감소)로 하층 $\\chi<0$을 만들어 **지상 저기압 발달(심화)** 주도.\n2) 오메가식: 상층 기압골 전면 PVA 증가 + 하층 온난이류 극대가 중첩되어 500hPa 부근에서 최대 상승($\\omega<0$) 형성.",
      exp: "2025년 최신 5급 기출(25-5D-03, 35점)입니다."
    }
  ],

  "sn-dyn-43": [
    {
      id: "dyn-ex-43-5d", grade: "5급", year: "2012", type: "essay", noteRef: "ref-d43-front",
      sourceRef: "2012년 5급 기상직 기상역학 3문 (12-5D-03, 20점)",
      q: "연직 정적안정도($N^2>0$)와 수평 관성안정도($S^2>0$)가 모두 만족되는 대기에서 조건부 대칭불안정(CSI)이 발생하는 조건을 $MPV_g$와 등-$M_g$/등-$\\theta_e$ 면의 기울기로 설명하시오.",
      answer: "정적안정·관성안정이지만 강한 연직 바람시어(경압성 $B^2$)로 인해 $N_m^2 S^2 - B^4 < 0 \\iff MPV_g < 0$이 성립할 때 CSI가 발생한다. 기하학적으로는 등-$M_g$ 면의 기울기가 등-$\\theta_e$ 면보다 완만하여 경사 상승 시 가속된다.",
      exp: "2012년 5급 기출(12-5D-03, 20점)입니다."
    },
    {
      id: "dyn-ex-43-5c", grade: "5급", year: "2015", type: "essay", noteRef: "ref-d43-jet",
      sourceRef: "2015년 5급 기상직 기상역학 3문 (15-5D-03, 20점)",
      q: "운동학적 전선발생 방정식 $\\mathcal{F}_{\\text{kin}} = \\frac{1}{2}|\\nabla\\theta|(F\\cos 2\\beta - D)$의 항별 의미를 설명하고, 상층 제트 입구에서의 합류 변형장이 전선발생과 2차순환을 유도하는 과정을 서술하시오.",
      answer: "수렴($D<0$)과 신장축 각도 $\\beta<45^\\circ$의 변형장($F\\cos 2\\beta>0$)이 등온선을 압축해 전선발생을 일으킨다. 제트 입구는 합류 변형($\\beta\\approx 0^\\circ$)으로 강한 전선발생이 일어나며, 이를 상쇄하는 열적 직접 2차순환(남쪽 우측 상승, 북쪽 좌측 하강)이 유도된다.",
      exp: "2015년 5급 기출(15-5D-03, 20점)입니다."
    },
    {
      id: "dyn-ex-43-5b", grade: "5급", year: "2023", type: "essay", noteRef: "ref-d43-front",
      sourceRef: "2023년 5급 기상직 기상역학 1문 (23-5D-01, 30점)",
      q: "반지균(Semi-Geostrophic) 근사 방정식계로부터 교차전선 2차순환 유선함수 $\\psi$에 대한 Sawyer-Eliassen 방정식을 유도하고, 지균 전선발생 강제항 $Q_g > 0$일 때의 2차순환 방향을 서술하시오.",
      answer: "전선 평행 방향 지균균형($u_g$)과 교차전선 비지균 이류($v_a, w$)를 유지한 반지균 운동식과 열역학식에서 시간미분을 소거하면 $\\frac{\\partial}{\\partial y}(S^2\\psi_y + B^2\\psi_z) + \\frac{\\partial}{\\partial z}(B^2\\psi_y + N^2\\psi_z) = -2Q_g$. $Q_g>0$(전선강화) 시 따뜻한 쪽 상승·찬 쪽 하강의 열적 직접 2차순환이 발생한다.",
      exp: "2023년 5급 기출(23-5D-01, 30점)입니다."
    },
    {
      id: "dyn-ex-43-5a", grade: "5급", year: "2024", type: "essay", noteRef: "ref-d43-front",
      sourceRef: "2024년 5급 기상직 기상역학 1문 (24-5D-01, 30점)",
      q: "서로 다른 기온($T_1, T_2$)과 지균풍($u_1, u_2$)을 갖는 두 기단 사이의 불연속 전선면에서 기압 연속 조건을 이용해 Margules 전선면 기울기 식 $\\tan\\alpha = \\frac{f}{g}\\frac{T_2 u_1 - T_1 u_2}{T_2 - T_1}$을 유도하고, 전선면에서 저기압성 시어 와도가 형성됨을 보이시오.",
      answer: "전선면 위에서 $dp_1 = dp_2$ 전개: $(\\partial p_1/\\partial y - \\partial p_2/\\partial y)dy + (\\partial p_1/\\partial z - \\partial p_2/\\partial z)dz = 0$. 지균풍($\\partial p/\\partial y = -\\rho f u$)과 정역학($\\partial p/\\partial z = -\\rho g$), 이상기체($\\rho = p/(R_d T)$) 대입 → $\\tan\\alpha = \\frac{dz}{dy} = \\frac{f}{g}\\frac{T_2 u_1 - T_1 u_2}{T_2 - T_1}$. 찬 공기가 북쪽($T_2<T_1$)이고 전선이 북쪽으로 기울어($\\tan\\alpha>0$)지려면 $u_1 > u_2$(남쪽 서풍>북쪽 서풍) → 저기압성 시어($-\\partial u/\\partial y > 0$) 형성.",
      exp: "2024년 5급 기출(24-5D-01, 30점) 정석 유도입니다."
    }
  ],

  "sn-dyn-51": [
    {
      id: "dyn-ex-51-7a", grade: "7급", year: "2022", type: "mcq", noteRef: "ref-d51-ekman",
      sourceRef: "7급 기상역학 기출 (에크만 펌핑 및 스핀다운)",
      q: "대기 깊이 $H$, 코리올리 파라미터 $f$, 일정 와동점성계수 $K_m$인 저기압의 마찰 스핀다운 시간 $\\tau_E = H/\\sqrt{f K_m / 2}$에 대한 설명으로 옳은 것은?",
      choices: [
        "와동점성계수 $K_m$이 클수록(지표가 거칠수록) 스핀다운 시간 $\\tau_E$가 짧아져 저기압이 빠르게 약화된다.",
        "$K_m$이 클수록 스핀다운 시간이 길어진다.",
        "저기압 중심에서 에크만 펌핑은 하강류를 유도한다.",
        "에크만 층 두께 $D_E$는 위도가 높아질수록 두꺼워진다."
      ],
      answer: 0,
      exp: "$\\tau_E \\propto 1/\\sqrt{K_m}$이므로 난류마찰($K_m$)이 클수록 저기압이 빠르게 소멸합니다(예: 태풍 상륙 시 급약화)."
    },
    {
      id: "dyn-ex-51-5c", grade: "5급", year: "2009", type: "essay", noteRef: "ref-d51-surface",
      sourceRef: "2009년 5급 기상직 기출 (09-5P-03 / 5.1 PBL TKE·리처드슨 수, 25점)",
      q: "난류운동에너지(TKE) 방정식을 제시하고, 플럭스 리처드슨 수($R_f$)와 구배 리처드슨 수($Ri$)의 정의 및 난류 발생 임계조건($Ri_c = 0.25$)의 물리적 의미를 설명하시오.",
      answer: "1) TKE식: $\\frac{D\\bar{e}}{Dt} = -\\overline{u'w'}\\frac{\\partial\\bar{u}}{\\partial z} + \\frac{g}{\\bar{\\theta}}\\overline{w'\\theta'} - \\frac{\\partial}{\\partial z}(\\dots) - \\varepsilon$.\n2) $R_f = \\frac{-(g/\\bar{\\theta})\\overline{w'\\theta'}}{-\\overline{u'w'}(\\partial\\bar{u}/\\partial z)}$, $K$-이론 대입 시 $Ri = \\frac{(g/\\bar{\\theta})(\\partial\\bar{\\theta}/\\partial z)}{(\\partial\\bar{u}/\\partial z)^2}$.\n3) $Ri < 0.25$일 때 연직 바람시어에 의한 난류 생성이 정적안정도에 의한 부력 억제를 압도해 켈빈-헬름홀츠 난류가 발생한다.",
      exp: "2009년 5급 기출(09-5P-03) 핵심입니다."
    },
    {
      id: "dyn-ex-51-5b", grade: "5급", year: "2013", type: "essay", noteRef: "ref-d51-ekman",
      sourceRef: "2013년 5급 기상직 기상역학 4문 (13-5D-04, 25점)",
      q: "에크만 층의 수평 운동방정식에서 에크만 나선 해 $(u(z), v(z))$와 에크만 층 높이 $D_E$를 유도하고, 지표 편향각 45°를 증명하시오.",
      answer: "복소속도 $W=(u-u_g)+iv$에 대해 $K_m W_{zz} - ifW = 0$ 풀이 → $u=u_g(1-e^{-\\gamma z}\\cos\\gamma z), v=u_g e^{-\\gamma z}\\sin\\gamma z$ ($\\gamma=\\sqrt{f/(2K_m)}$, $D_E = \\pi\\sqrt{2K_m/f}$). $z\\to 0$ 극한에서 $v/u \\to 1 \\implies 45^\\circ$ 저기압 쪽 편향.",
      exp: "2009·2013년 5급 기출 정석 유도입니다."
    },
    {
      id: "dyn-ex-51-5a", grade: "5급", year: "2016", type: "essay", noteRef: "ref-d51-surface",
      sourceRef: "2016년 5급 기상직 기상역학 3문 (16-5D-03, 20점)",
      q: "중립 접지층에서 프란틀 혼합길이 이론($l=\\kappa z$)을 이용해 대수풍속분포 $\\bar{u}(z) = \\frac{u_*}{\\kappa}\\ln(z/z_0)$를 유도하고, 안정 및 불안정 대기에서의 연직 풍속분포 편차를 비교 설명하시오.",
      answer: "1) 일정 응력층 $u_*^2 = K_m\\frac{\\partial\\bar{u}}{\\partial z} = (\\kappa z)^2\\left(\\frac{\\partial\\bar{u}}{\\partial z}\\right)^2 \\implies \\frac{\\partial\\bar{u}}{\\partial z} = \\frac{u_*}{\\kappa z}$. $z_0$에서 $z$까지 적분 → $\\bar{u}(z) = \\frac{u_*}{\\kappa}\\ln(z/z_0)$.\n2) 불안정 시 강한 연직 혼합으로 시어가 작아지고(완만), 안정 시 난류 억제로 시어가 커진다(급경사).",
      exp: "2016년 5급 기출(16-5D-03, 20점)입니다."
    }
  ],

  "sn-dyn-52": [
    {
      id: "dyn-ex-52-im", grade: "임용", year: "2021", type: "essay", noteRef: "ref-d52-cells",
      sourceRef: "지구과학 임용고시 대기역학 기출 (각운동량 보존과 아열대 제트)",
      q: "적도($\\phi=0^\\circ, u=0$)에서 출발한 공기덩이가 각운동량 보존을 유지하며 위도 $30^\\circ$까지 이동할 때의 이론적 서풍속도 $u_M$을 유도하고, 실제 아열대 제트가 이보다 약한 이유를 서술하시오.",
      answer: "1) $m = a\\cos\\phi(\\Omega a\\cos\\phi + u) = \\Omega a^2 \\implies u_M(\\phi) = \\Omega a\\frac{\\sin^2\\phi}{\\cos\\phi}$. $\\phi=30^\\circ$에서 $u_M \\approx 134\\,\\mathrm{m/s}$.\n2) 실제 아열대 제트($\\sim 40\\text{--}60\\,\\mathrm{m/s}$)가 더 약한 이유는 중위도 경압불안정 에디가 아열대 상층의 서풍 운동량을 극지방으로 수송($\\overline{u'v'}>0$)하기 때문이다.",
      exp: "각운동량 보존 공식과 에디 운동량 수송의 핵심입니다."
    },
    {
      id: "dyn-ex-52-5c", grade: "5급", year: "2013", type: "essay", noteRef: "ref-d52-cells",
      sourceRef: "2013년 5급 기상직 기상역학 2문 (13-5D-02, 20점)",
      q: "물리량을 동서평균과 에디(정상에디·과도기에디)로 분해하는 식을 제시하고, 중위도에서 동서평균 열역학 방정식을 통해 평균 연직운동과 에디 열수송의 균형을 설명하시오.",
      answer: "$A = [\\bar{A}] + [A'] + \\bar{A}^* + A'^*$. 동서평균 열역학식에서 중위도 에디 열수송 수렴($-\\partial\\overline{v'T'}/\\partial y$)과 복사냉각이 평균 자오면순환의 단열 가열/냉각($S_p\\bar{\\omega}$)과 균형을 이룬다.",
      exp: "2013년 5급 기출(13-5D-02)입니다."
    },
    {
      id: "dyn-ex-52-5b", grade: "5급", year: "2012", type: "essay", noteRef: "ref-d52-cells",
      sourceRef: "2012년 5급 기상직 기상역학 4문 (12-5D-04, 30점)",
      q: "동서평균 준지균 방정식으로부터 질량수송 유선함수($\\chi_m$)에 대한 진단 방정식을 유도하고, 페렐 세포(열적 간접순환)가 중위도 에디에 의해 유지되는 원리를 설명하시오.",
      answer: "동서평균 운동식($p$ 미분)과 열역학식($y$ 미분)에서 $\\partial\\bar{u}/\\partial t$·$\\partial\\bar{T}/\\partial t$를 온도풍으로 소거해 자오면 유선함수 방정식 도출. 중위도 에디 열플럭스 극향수송과 운동량 수렴이 온도풍 균형을 깨뜨리므로, 이를 복구하는 열적 간접 페렐 순환이 강제된다.",
      exp: "2012년 5급 기출(12-5D-04, 30점)입니다."
    },
    {
      id: "dyn-ex-52-5a", grade: "5급", year: "2018", type: "essay", noteRef: "ref-d52-tem",
      sourceRef: "2018년 5급 기상직 기상역학 4문 (18-5D-04, 25점)",
      q: "변환 오일러 평균(TEM)에서 잔여평균순환($\\bar{v}^*, \\bar{w}^*$)과 Eliassen-Palm(EP) 플럭스($\\mathbf{F}$)를 정의하고, 비가속 정리($\\nabla\\cdot\\mathbf{F}=0$)의 성립 조건과 물리적 의미를 서술하시오.",
      answer: "$\\mathbf{F}=(0, -\\rho_0\\overline{u'v'}, \\rho_0 f_0\\overline{v'\\theta'}/\\bar{\\theta}_z)$. 파동이 정상·선형·단열·비마찰이면 $\\nabla\\cdot\\mathbf{F}=0$이 되어 평균류 $\\bar{u}$를 변화시키지 못한다(비가속 정리). 파동 쇄파 시 $\\nabla\\cdot\\mathbf{F}<0$이 되어 서풍 감속 및 극향 잔여순환 구동.",
      exp: "2018년 5급 기출(18-5D-04, 25점)입니다."
    }
  ],

  "sn-dyn-53": [
    {
      id: "dyn-ex-53-5d", grade: "5급", year: "2008", type: "essay", noteRef: "ref-d53-tropics",
      sourceRef: "2008년 5급 기상직 기상역학 2문 (08-5D-02, 20점)",
      q: "태풍의 WISHE(Wind-Induced Surface Heat Exchange) 카르노 열기관 메커니즘을 설명하고, 지구온난화에 따른 해수면온도(SST) 상승이 태풍의 잠재최대강도(MPI)와 발생 빈도에 미치는 영향을 서술하시오.",
      answer: "WISHE는 해양($T_s$)과 상층 유출부($T_o$) 사이 카르노 효율 $\\eta=(T_s-T_o)/T_s$으로 구동되는 양의 되먹임(풍속↑→잠열플럭스↑→중심기압↓→풍속↑)이다. 온난화로 SST 상승 시 MPI(최대강도·강한 태풍 비율)는 증가하나, 대류권 정적안정도 증가·연직시어 변화로 전체 발생 빈도는 감소하거나 불확실성이 크다.",
      exp: "2008년 5급 기출(08-5D-02)입니다."
    },
    {
      id: "dyn-ex-53-5c", grade: "5급", year: "2011", type: "essay", noteRef: "ref-d53-middle",
      sourceRef: "2011년 5급 기상직 기상역학 2문 (11-5D-02, 25점)",
      q: "적도 성층권 준2년 진동(QBO)의 관측 특징(주기·고도·전파방향)을 기술하고, 적도 켈빈파와 MRG파의 선택적 흡수를 통한 Lindzen-Holton 메커니즘을 설명하시오.",
      answer: "1) 특징: 적도 16~35 km 성층권에서 동풍·서풍이 평균 ~28개월 주기로 교대하며 상층에서 하층으로 **하향 전파**.\n2) 메커니즘: 동진 켈빈파($c>0$)가 서풍 시어층 하단에서 선택 흡수되어 동향 운동량 전달(서풍 하향 전파), 서진 MRG파($c<0$) 및 중력파가 동풍 시어층 하단에서 흡수되어 서향 운동량 전달(동풍 하향 전파).",
      exp: "2011년 5급 기출(11-5D-02, 25점)입니다."
    },
    {
      id: "dyn-ex-53-5b", grade: "5급", year: "2015", type: "essay", noteRef: "ref-d53-tropics",
      sourceRef: "2015년 5급 기상직 기상역학 4문 (15-5D-04, 30점)",
      q: "적도 $\\beta$-평면 선형 천수방정식에서 $v'=0$ 조건을 대입하여 적도 켈빈파의 위상속도와 남북 진폭 구조를 유도하고, 서진 해가 배제되는 이유를 증명하시오.",
      answer: "$\\partial^2\\eta'/\\partial t^2 - gH_e\\partial^2\\eta'/\\partial x^2 = 0 \\implies c = \\pm\\sqrt{gH_e}$, $u'=(g/c)\\eta'$. 남북 지균식 $\\beta y u' = -g\\partial\\eta'/\\partial y$ 적분 시 $\\eta'(y) = \\eta_0\\exp(-\\beta y^2/(2c))$. $|y|\\to\\infty$에서 발산하지 않으려면 $c = +\\sqrt{gH_e} > 0$(동진)만 물리적으로 허용된다.",
      exp: "2015년 5급 기출(15-5D-04, 30점)입니다."
    },
    {
      id: "dyn-ex-53-5a", grade: "5급", year: "2024", type: "essay", noteRef: "ref-d53-tropics",
      sourceRef: "2024년 5급 기상직 기상역학 3문 (24-5D-03, 30점)",
      q: "적도 $\\beta$-평면 선형 천수방정식으로부터 적도파 일반 분산관계식 $\\frac{\\nu^2}{gH_e} - k^2 - \\frac{\\beta k}{\\nu} = (2n+1)\\frac{\\beta}{\\sqrt{gH_e}}$을 제시하고, $n=-1$(켈빈파), $n=0$(MRG/Yanai파), $n\\ge 1$(적도 로스비·관성중력파)의 분산 특성을 비교 설명하시오.",
      answer: "1) $n=-1$(켈빈파): $v'=0$, 비분산 동진파($c=+\\sqrt{gH_e}$).\n2) $n=0$(MRG/Yanai파): 장파·동진 영역에서는 중력파 성격, 단파·서진 영역에서는 로스비파 성격을 띠는 혼합파($\\nu = \\frac{k\\sqrt{gH_e}}{2} + \\sqrt{\\frac{k^2 gH_e}{4} + \\beta\\sqrt{gH_e}}$ 등).\n3) $n\\ge 1$: 고주파 대역은 동·서진 적도 관성중력파, 저주파 대역은 서진 적도 로스비파로 분리된다.",
      exp: "2024년 5급 기출(24-5D-03, 30점)입니다."
    }
  ]
};
