/**
 * HSPC Corp. 5급 기상직 2차 물리기상학 검수 기출 풀 (5급 · 7급 · 9급)
 * - 전 13단원(sn-phys-11 ~ sn-phys-42) 총 46문항 수록 (추록 2013~2025년 5급 핵심 기출 24문항 + 7·9급 객관식 22문항)
 * - 모든 문항은 본문 noteRef, sourceRef, answer, exp 완비 (5급 서술형은 4항목 rubric 포함)
 */
window.HSPC = window.HSPC || {};

window.HSPC.PHYS_VERIFIED_EXAMS = {
  "sn-phys-11": [
    {
      id: "phys-ex-11-5a", grade: "5급", year: "2022", type: "essay", noteRef: "ref-p11-hydro",
      sourceRef: "2022년 5급 기상직 물리기상학 기출 (정역학·일정감률 대기)",
      q: "정역학 평형 방정식과 이상기체 상태방정식을 결합하여 일정 감률 대기($T(z)=T_0-\\Gamma z$)의 기압 분포식 $p(z)$를 유도하고, 온도가 다른 두 대기 기둥의 연직 기압 감소를 척도고도($H$)로 비교하시오.",
      answer: "1) $dp/dz=-pg/(R_d T)$에 $T=T_0-\\Gamma z$, $dz=-dT/\\Gamma$ 대입 후 적분: $p(z)=p_0(1-\\Gamma z/T_0)^{g/(R_d\\Gamma)}=p_0(T/T_0)^{g/(R_d\\Gamma)}$.\n2) 척도고도 $H=R_d T_0/g$가 클수록(온난) 고도에 따른 기압 감소가 완만하고 상층 기압이 높다.",
      rubric: ["정역학 방정식과 상태방정식 결합을 명시했는가?", "치환 $dz=-dT/\\Gamma$와 로그 적분을 정확히 전개했는가?", "거듭제곱 지수 $g/(R_d\\Gamma)$를 정확히 도출했는가?", "척도고도 $H$의 기온 의존성(열대 vs 한대)을 설명했는가?"]
    },
    {
      id: "phys-ex-11-5b", grade: "5급", year: "2013", type: "essay", noteRef: "ref-p11-hydro",
      sourceRef: "2013년 5급 기상직 물리기상학 기출 (등온대기 척도고도)",
      q: "등온대기($T=T_0=\\text{const.}$)의 기압 분포식을 유도하고, 척도고도(Scale Height / e-folding depth, $H$)의 물리적 정의와 대류권 평균값을 서술하시오.",
      answer: "$dp/p=-g/(R_d T_0)dz$ 적분 → $p(z)=p_0\\exp(-z/H)$, $H\\equiv R_d T_0/g$. 기압·밀도가 지표값의 $1/e(\\approx 36.8\\%)$로 감소하는 고도이며 $T_0\\approx 255\\sim 273\\,\\mathrm{K}$에서 약 $7.5\\sim 8.0\\,\\mathrm{km}$.",
      rubric: ["등온 조건 적분 과정을 정확히 썼는가?", "$p(z)=p_0 e^{-z/H}$와 $H=R_d T_0/g$를 도출했는가?", "$1/e(\\approx 36.8\\%)$ 감소 의미를 명시했는가?", "대류권 평균값(7.5~8.0 km)을 정확히 제시했는가?"]
    },
    {
      id: "phys-ex-11-7a", grade: "7급", year: "2022", type: "mcq", noteRef: "ref-p11-first",
      sourceRef: "7급 물리기상학 기출 (에너지 등분배법칙·마이어)",
      q: "상온에서 이원자 기체($\\mathrm{N_2},\\,\\mathrm{O_2}$, 자유도 $f=5$)의 정적비열 $c_v$, 정압비열 $c_p$, 비열비 $\\gamma$로 옳은 것은?",
      choices: ["$c_v=\\frac{5}{2}R,\\;c_p=\\frac{7}{2}R,\\;\\gamma=1.40$", "$c_v=\\frac{3}{2}R,\\;c_p=\\frac{5}{2}R,\\;\\gamma=1.67$", "$c_v=R,\\;c_p=2R,\\;\\gamma=2.00$", "$c_v=2R,\\;c_p=3R,\\;\\gamma=1.50$"],
      answer: 0,
      exp: "등분배법칙에 의해 $c_v=(f/2)R$, $c_p=((f+2)/2)R$이므로 $f=5$일 때 $5R/2$, $7R/2$, $\\gamma=7/5=1.40$입니다."
    },
    {
      id: "phys-ex-11-9a", grade: "9급", year: "2021", type: "mcq", noteRef: "ref-p11-second",
      sourceRef: "9급 기상학개론 기출 (카르노 효율)",
      q: "고열원 $T_H=600\\,\\mathrm{K}$, 저열원 $T_C=300\\,\\mathrm{K}$ 사이에서 작동하는 가역 카르노 기관의 최대 열효율은?",
      choices: ["50%", "25%", "67%", "100%"],
      answer: 0,
      exp: "$e = 1 - T_C/T_H = 1 - 300/600 = 0.5$ (50%)입니다."
    }
  ],
  "sn-phys-12": [
    {
      id: "phys-ex-12-5a", grade: "5급", year: "2023", type: "essay", noteRef: "ref-p12-cc",
      sourceRef: "5급 기상직 물리기상학 (C-C 방정식 및 과냉각수/얼음)",
      q: "클라우시우스–클라페이롱 방정식으로부터 영하($T<T_0$)에서 과냉각수($e_{sw}$)와 얼음($e_{si}$)의 포화수증기압 비($e_{sw}/e_{si}>1$)를 유도하고, 이것이 구름 내 강수 발달(빙정과정) 및 정오표 교정 사항($\\theta_e$ 분모 $T_{\\mathrm{LCL}}$)과 갖는 의의를 서술하시오.",
      answer: "1) $d\\ln(e_{sw}/e_{si})/dT = (L_{wv}-L_{iv})/(R_v T^2) = -L_{iw}/(R_v T^2)$ 적분 → $e_{sw}/e_{si}=\\exp[(L_{iw}/(R_v T_0))(T_0/T-1)]>1$.\n2) 혼합운에서 $e_{si}<e<e_{sw}$가 되어 수적 증발·빙정 침적 성장(베르게론 과정).\n3) 불포화 공기의 $\\theta_e=\\theta\\exp(L_{wv}w/(c_{pd}T_{\\mathrm{LCL}}))$ 계산 시 응결 시작 온도인 $T_{\\mathrm{LCL}}$을 분모에 대입해야 정확하다.",
      rubric: ["C-C 식 기반 $e_{sw}/e_{si}$ 유도 과정을 썼는가?", "$L_{iv}-L_{wv}=L_{iw}$ 관계를 정확히 적용했는가?", "베르게론-핀다이젠 빙정과정의 원리를 서술했는가?", "불포화 공기 $\\theta_e$ 분모 $T_{\\mathrm{LCL}}$ 유의점을 명시했는가?"]
    },
    {
      id: "phys-ex-12-7a", grade: "7급", year: "2022", type: "mcq", noteRef: "ref-p12-moist",
      sourceRef: "7급 물리기상학 기출 (건습구 온도계 공식)",
      q: "불포화 공기의 건구온도($T$), 습구온도($T_w$), 이슬점온도($T_d$)의 대소관계와 건습구 온도계 공식의 올바른 형태는?",
      choices: ["$T_d<T_w<T$, $e=e_{sw}(T_w)-Ap(T-T_w)$", "$T_w<T_d<T$, $e=e_{sw}(T_w)+Ap(T-T_w)$", "$T_d<T<T_w$, $e=e_{sw}(T)-Ap(T-T_w)$", "$T_w=T_d<T$, $e=e_{sw}(T_d)-Ap(T-T_w)$"],
      answer: 0,
      exp: "불포화 시 항상 $T_d<T_w<T$이며 현열 손실=증발 잠열 평형에서 $e=e_{sw}(T_w)-Ap(T-T_w)$입니다."
    },
    {
      id: "phys-ex-12-9a", grade: "9급", year: "2020", type: "mcq", noteRef: "ref-p12-thetae",
      sourceRef: "9급 기상학개론 기출 (열역학적 보존량)",
      q: "포화(위)단열 상승 과정과 건조단열 상승 과정 모두에서 보존되는 물리량 조합은?",
      choices: ["상당온위($\\theta_e$), 습구온위($\\theta_w$)", "온위($\\theta$), 혼합비($w$)", "이슬점온도($T_d$), 기온($T$)", "비습($q$), 상대습도($RH$)"],
      answer: 0,
      exp: "건조·포화단열 모두에서 보존되는 열역학 변수는 $\\theta_e$와 $\\theta_w$입니다."
    }
  ],
  "sn-phys-13": [
    {
      id: "phys-ex-13-5a", grade: "5급", year: "2024", type: "essay", noteRef: "ref-p13-stab",
      sourceRef: "5급 기상직 물리기상학 (부력 진동수·대류불안정·CAPE)",
      q: "공기덩이법 가정 하에서 브런트–바이살라 진동수($N^2$) 식을 유도하여 정적 안정도 조건을 판별하고, 대류불안정($\\partial\\theta_e/\\partial z<0$) 기층이 강제 상승 시 불안정화되는 물리적 과정을 서술하시오.",
      answer: "1) $d^2(\\Delta z)/dt^2=g(T_p-T_e)/T_e=-g(\\Gamma_d-\\Gamma)/T_e\\,\\Delta z=-N^2\\Delta z$, $N^2=(g/\\theta)(\\partial\\theta/\\partial z)$. $N^2>0$ 안정($\\tau=2\\pi/N$), $=0$ 중립, $<0$ 불안정.\n2) 하층 온난습윤·상층 한랭건조 기층 강제 상승 시 하층은 빠르게 포화되어 $\\Gamma_s$로 천천히, 상층은 불포화 $\\Gamma_d$로 급랭되어 기층 감률 $\\Gamma$가 증가한다.",
      rubric: ["공기덩이법 3가지 가정을 기술했는가?", "$N^2=(g/T_e)(\\Gamma_d-\\Gamma)=(g/\\theta)(\\partial\\theta/\\partial z)$를 유도했는가?", "$N^2$ 부호별 운동 특성을 설명했는가?", "대류불안정 기층의 강제상승 시 하층 $\\Gamma_s$ vs 상층 $\\Gamma_d$ 냉각 차이를 서술했는가?"]
    },
    {
      id: "phys-ex-13-7a", grade: "7급", year: "2023", type: "mcq", noteRef: "ref-p13-cape",
      sourceRef: "7급 물리기상학 기출 (SRH·SWEAT)",
      q: "거대세포 뇌우의 회전 잠재력을 진단하기 위해 폭풍 상대바람과 환경 수평와도의 내적을 0~3 km 연직 적분한 지수는?",
      choices: ["폭풍상대 나선도(SRH)", "총체 리차드슨 수(BRN)", "쇼월터 지수(SSI)", "K-지수(KI)"],
      answer: 0,
      exp: "SRH $>150\\,\\mathrm{m^2 s^{-2}}$ 약한 토네이도, $>300$ 강한 토네이도 잠재력을 지시합니다."
    },
    {
      id: "phys-ex-13-9a", grade: "9급", year: "2022", type: "mcq", noteRef: "ref-p13-skewt",
      sourceRef: "9급 기상학개론 기출 (Skew T 주요 고도)",
      q: "Skew T–log p 선도에서 지표 가열에 의한 자유대류로 구름이 형성되는 고도(적운 운저고도)인 대류응결고도(CCL)는?",
      choices: ["지표 $T_d$의 포화혼합비선과 환경기온곡선의 교점", "지표 $T$의 건조단열선과 $T_d$의 포화혼합비선 교점", "LCL에서 포화단열선 상승 시 환경기온곡선 첫 교점", "LFC 상부 포화단열선과 환경기온곡선 재교점"],
      answer: 0,
      exp: "CCL은 지표 $T_d$ 포화혼합비선과 상태곡선 교점이며, CCL에서 건조단열선으로 지표까지 내린 온도가 대류온도($T_c$)입니다."
    }
  ],
  "sn-phys-21": [
    {
      id: "phys-ex-21-5a", grade: "5급", year: "2025", type: "essay", noteRef: "ref-p21-kelvin",
      sourceRef: "2025년 5급 기상직 물리기상학 기출 (켈빈 깁스 자유에너지)",
      q: "과포화비 $S=e/e_s(\\infty)$인 순수 수증기에서 반지름 $r$인 구형 물방울이 형성될 때의 깁스 자유에너지 변화 $\\Delta G(r)$ 식을 쓰고, 임계반경($r_c$)과 에너지 장벽($\\Delta G_c$)을 유도하시오.",
      answer: "$\\Delta G(r)=4\\pi r^2\\sigma - \\frac{4}{3}\\pi r^3\\rho_L R_v T\\ln S$. $d(\\Delta G)/dr=0$에서 $r_c=2\\sigma/(\\rho_L R_v T\\ln S)$, $\\Delta G_c=\\frac{4}{3}\\pi\\sigma r_c^2=16\\pi\\sigma^3/[3(\\rho_L R_v T\\ln S)^2]$. $r<r_c$는 증발, $r>r_c$는 자발적 응결 성장.",
      rubric: ["표면에너지 증가항과 부피에너지 감소항의 부호를 정확히 썼는가?", "$d(\\Delta G)/dr=0$ 미분으로 $r_c$를 도출했는가?", "$\\Delta G_c$ 최종 식을 정확히 구했는가?", "$r<r_c$ vs $r>r_c$의 에너지 기울기 물리 의미를 서술했는가?"]
    },
    {
      id: "phys-ex-21-5b", grade: "5급", year: "2023", type: "essay", noteRef: "ref-p21-kelvin",
      sourceRef: "2022·2023년 5급 기상직 물리기상학 기출 (쾰러 안정/불안정 평형)",
      q: "쾰러 곡선의 임계반경($r_c$) 좌측($r<r_c$)과 우측($r>r_c$)에서 미소 변위($+\\delta r$) 발생 시 안정·불안정 평형이 어떻게 결정되는지 증명하고, 구름덩이 과포화도 방정식($dS/dt=P-C$)의 변화를 설명하시오.",
      answer: "1) $r<r_c$($dS/dr>0$): $+\\delta r$ 시 평형포화비가 주위보다 커져 증발·원래 크기 복원(안정평형, 연무).\n2) $r>r_c$($dS/dr<0$): $+\\delta r$ 시 평형포화비가 주위보다 낮아져 계속 응결 성장(불안정평형, 활성화).\n3) $dS/dt=P-C$: 상승 초기 $P>C$ 증가 → 수적 활성화 증가로 $P=C$ 최대 과포화도(<1%) 후 감소.",
      rubric: ["기울기 $dS/dr$ 부호를 기준으로 좌·우 영역을 구분했는가?", "$+\\delta r$ 미소 섭동에 대한 증발/응결 피드백을 논리적으로 증명했는가?", "연무 vs 활성화 용어를 정확히 연결했는가?", "$dS/dt=P-C$의 최대 과포화도(<1%) 메커니즘을 설명했는가?"]
    },
    {
      id: "phys-ex-21-5c", grade: "5급", year: "2014", type: "essay", noteRef: "ref-p21-ice",
      sourceRef: "2014년 5급 기상직 물리기상학 기출 (빙정핵생성 순서)",
      q: "빙정핵생성 4가지 기구의 발생 가능성 순서를 제시하고 이유를 설명한 뒤, 실제 구름 수적 스펙트럼의 3대 관측 특징이 순수 응결 이론과 다른 이유(ETEM 모형)를 서술하시오.",
      answer: "1) 순서: 접촉동결/침지동결/응결-동결 > 침적핵생성 (수증기 직접 침적보다 과냉각수적 형성 후 동결이 에너지적으로 유리, -5~-15℃는 접촉동결 최활성).\n2) 실제 스펙트럼 3특징: ① 고도↑ 폭 확대, ② 전 고도 작은 수적 존재, ③ 2~3개 다중 첨두 → 상·측면 건조공기 유입·난류혼합(ETEM) 모형으로 설명.",
      rubric: ["4가지 빙정핵생성 기구와 발생 가능성 순서를 정확히 썼는가?", "접촉동결(-5~-15℃) 특성을 명시했는가?", "실제 스펙트럼 3대 관측 특징을 빠짐없이 열거했는가?", "ETEM(유입·난류혼합) 메커니즘을 연결했는가?"]
    },
    {
      id: "phys-ex-21-7a", grade: "7급", year: "2021", type: "mcq", noteRef: "ref-p21-ice",
      sourceRef: "7급 물리기상학 기출 (빙정 모양)",
      q: "기온 $-12\\sim -18^\\circ\\mathrm{C}$ 및 고과포화 조건에서 가장 우세하게 성장하며 함박눈 부착 효율을 높이는 빙정 모양은?",
      choices: ["수지상(나뭇가지형, Dendrites)", "바늘형(Needles)", "탄환형(Bullets)", "얇은 육각판"],
      answer: 0,
      exp: "$-12\\sim -18^\\circ\\mathrm{C}$ 고과포화에서 덴드라이트가 발달하고, $0\\sim -5^\\circ\\mathrm{C}$ 수막 층을 지나며 서로 엉켜 함박눈이 됩니다."
    }
  ],
  "sn-phys-22": [
    {
      id: "phys-ex-22-5a", grade: "5급", year: "2024", type: "essay", noteRef: "ref-p22-mp",
      sourceRef: "2024년 5급 기상직 물리기상학 기출 (Marshall-Palmer 분포)",
      q: "층운형 강수의 Marshall–Palmer 빗방울 크기 분포 $N(D)=N_0 e^{-\\Lambda D}$식을 쓰고, 강우강도($R$) 증가 시 $\\Lambda$ 및 $\\log N(D)$ 기울기 변화와 반사도 $Z=720 N_0\\Lambda^{-7}$의 유도 원리를 서술하시오.",
      answer: "$N_0=8000\\,\\mathrm{m^{-3}\\,mm^{-1}},\\;\\Lambda=4.1 R^{-0.21}\\,\\mathrm{mm^{-1}}$. $R$이 증가하면 $\\Lambda$가 감소해 $\\log N(D)$ 기울기가 완만해지며 큰 빗방울 비율이 급증. $Z=\\int_0^\\infty N_0 D^6 e^{-\\Lambda D}dD = N_0 \\cdot 6!/\\Lambda^7 = 720 N_0\\Lambda^{-7}$.",
      rubric: ["M-P 분포식과 $N_0, \\Lambda(R)$ 파라미터를 정확히 썼는가?", "$R$ 증가에 따른 기울기 완만화·대형 빗방울 증가를 설명했는가?", "감마 적분 $\\Gamma(7)=6!=720$ 관계를 기술했는가?", "$Z\\propto D^6$ 특성을 연결했는가?"]
    },
    {
      id: "phys-ex-22-5b", grade: "5급", year: "2022", type: "essay", noteRef: "ref-p22-mp",
      sourceRef: "5급 기상직 물리기상학 (Bulk vs Bin 모수화)",
      q: "수치예보 모델의 구름 미세물리 모수화에서 Bulk 방식과 Bin(Spectral) 방식을 입자크기분포(PSD), 계산 비용, 물리적 정밀도 측면에서 비교하고, 온난운 충돌-병합의 가속화 특성을 설명하시오.",
      answer: "1) Bulk는 PSD를 지수·감마 함수로 가정(계산 저비용·현업 표준), Bin은 크기 구간별 직접 예단(고정밀·고비용·연구용).\n2) 충돌-병합은 $dr_1/dt\\approx v_1 w_l E/(4\\rho_l)$로 반지름 증가 시 종단속도와 충돌효율이 동시 커지는 가속 과정.",
      rubric: ["Bulk(1M/2M)와 Bin의 PSD 가정 차이를 설명했는가?", "계산 비용과 현업/연구 적용성을 비교했는가?", "충돌-병합 연속포착모형 식을 썼는가?", "응결성장($\\propto 1/r$)과의 대비를 제시했는가?"]
    },
    {
      id: "phys-ex-22-7a", grade: "7급", year: "2021", type: "mcq", noteRef: "ref-p22-mp",
      sourceRef: "7급 물리기상학 기출 (인공강우)",
      q: "한랭운 인공강우에서 얼음과 유사한 육방정계 결정격자 구조로 $-5^\\circ\\mathrm{C}$ 부근에서도 비균질핵생성을 유도하는 살포 물질은?",
      choices: ["요오드화은(AgI)", "염화나트륨(NaCl)", "드라이아이스(고체 CO₂)", "황산암모늄"],
      answer: 0,
      exp: "AgI는 비균질 빙정핵 역할, 드라이아이스(-78℃)는 국지 급랭을 통한 균질핵생성, NaCl은 온난운 흡습성 거대핵입니다."
    },
    {
      id: "phys-ex-22-9a", grade: "9급", year: "2020", type: "mcq", noteRef: "ref-p22-precip",
      sourceRef: "9급 기상학개론 기출 (지형성 강수 Seeder-Feeder)",
      q: "상층 광범위 구름에서 떨어진 강수 입자가 산악 경사면 하층 지형운의 수적을 쓸어 모아 풍상측 산악 강수량을 증대시키는 과정은?",
      choices: ["Seeder-Feeder 과정", "Hallett-Mossop 과정", "베르게론-핀다이젠 과정", "브루어-돕슨 순환"],
      answer: 0,
      exp: "온난역 하층제트가 유입되는 산악 경사면에서 Seeder-Feeder 효과가 가장 극대화됩니다."
    }
  ],
  "sn-phys-23": [
    {
      id: "phys-ex-23-5a", grade: "5급", year: "2020", type: "essay", noteRef: "ref-p23-ptype",
      sourceRef: "5급 기상직 물리기상학 (겨울철 강수유형 예측 기법)",
      q: "Bourgouin(2000)의 PA/NA 면적법으로 눈·얼음싸라기(IP)·어는비(FZRA)·비를 판별하는 원리를 서술하고, 층후(1000–500, 1000–850, 850–700 hPa) 방법 및 습구온도($T_w=0^\\circ\\mathrm{C}$) 보정의 필요성을 설명하시오.",
      answer: "1) PA($0^\\circ\\mathrm{C}$ 우측 융해에너지)·NA(지표 좌측 재동결에너지): PA 대·NA 소 → 어는비, PA 소·NA 대 → 얼음싸라기.\n2) 층후: 1000–500 hPa ≤5400 gpm, 1000–850(1300)·850–700(1540) 조합 노모그램.\n3) $T_w=0^\\circ\\mathrm{C}$: 불포화 하층 낙하 시 증발냉각 반영.",
      rubric: ["PA/NA 면적의 물리적 의미를 정확히 기술했는가?", "어는비 vs 얼음싸라기의 기온 구조 차이를 설명했는가?", "층후 임계값(5400/1300/1540 gpm)을 제시했는가?", "습구온도 $T_w$ 증발냉각 보정 이유를 설명했는가?"]
    },
    {
      id: "phys-ex-23-7a", grade: "7급", year: "2022", type: "mcq", noteRef: "ref-p23-ptype",
      sourceRef: "7급 물리기상학 기출 (겨울철 강수유형)",
      q: "얇은 중층 온난층 아래 두꺼운 지표 한랭층이 놓여 부분 융해 후 재동결되어 내리는 투명 얼음 알갱이는?",
      choices: ["얼음싸라기(Ice Pellets)", "어는비(Freezing Rain)", "싸락눈(Graupel)", "함박눈(Snowflake)"],
      answer: 0,
      exp: "재동결할 충분한 지표 한랭층(큰 NA)이 있으면 투명한 얼음싸라기로 내립니다."
    },
    {
      id: "phys-ex-23-9a", grade: "9급", year: "2021", type: "mcq", noteRef: "ref-p23-fog",
      sourceRef: "9급 기상학개론 기출 (안개 유형)",
      q: "늦가을·초겨울 찬 공기가 상대적으로 따뜻한 호수·강 위를 이동할 때 급속 증발한 수증기가 응결해 형성되는 안개는?",
      choices: ["증기안개(김안개)", "복사안개", "이류안개", "활승안개"],
      answer: 0,
      exp: "증기안개는 증발에 의한 포화로 형성되며 수면 위 낮은 역전층이 있어야 유지됩니다."
    },
    {
      id: "phys-ex-23-7b", grade: "7급", year: "2021", type: "mcq", noteRef: "ref-p23-fog",
      sourceRef: "7급 물리기상학 기출 (안개 형성 기구)",
      q: "온난·습윤한 공기가 차가운 한류 해수면 위로 수평 이동하며 하부가 냉각되어 형성되며 주간에도 쉽게 소멸하지 않는 안개는?",
      choices: ["이류안개(해무)", "복사안개", "증기안개", "전선안개"],
      answer: 0,
      exp: "이류안개는 바람이 비교적 강해도 유지되며 주간에도 쉽게 사라지지 않습니다."
    }
  ],
  "sn-phys-24": [
    {
      id: "phys-ex-24-5a", grade: "5급", year: "2019", type: "essay", noteRef: "ref-p24-lightning",
      sourceRef: "2019년 5급 기상직 물리기상학 기출 (대기 전기·번개)",
      q: "뇌우의 쌍극자(삼극자) 전하 구조, 비유도성 충돌 대전과 종단속도 차이를 통한 전하 분리 원리, 그리고 구름–지면 번개(낙뢰)의 방전 4단계를 서술하시오.",
      answer: "1) 상부(<-20℃) 주(+), 중하부(-10~-20℃) 주(-), 운저 약한(+).\n2) 역전온도(-15℃) 이하에서 싸락눈(-)·빙정(+) 대전 후 종단속도 차로 분리.\n3) 계단선도(50m 하강) → 상향 스트리머 → 되돌이뇌격(c/3) → 화살선도·후속 되돌이뇌격.",
      rubric: ["뇌우 삼극자 전하 배치를 온도대와 함께 명시했는가?", "비유도성 충돌대전 및 역전온도(-15℃)를 설명했다?", "종단속도 차에 의한 거시 분리 메커니즘을 썼는가?", "낙뢰 4단계를 정확히 순서대로 서술했는가?"]
    },
    {
      id: "phys-ex-24-5b", grade: "5급", year: "2023", type: "essay", noteRef: "ref-p24-storm",
      sourceRef: "5급 기상직 물리기상학 (거대세포 폭풍 분열·우박)",
      q: "북반구에서 고도에 따라 풍향이 시계방향 회전(Veering)할 때 우측이동 거대세포가 선택적으로 강화되는 역학과, 우박 단면에 불투명층·투명층이 교대로 형성되는 원리를 설명하시오.",
      answer: "1) 수평와도 Tilting으로 생긴 쌍와류 중 난기이류·시계 굽은 호도그래프 환경의 동역학적 기압섭동이 반시계 회전 우측이동 세포를 강화.\n2) 저온·적은 $w_l$ 건조성장($T_s<0^\\circ\\mathrm{C}$, 불투명)과 0℃ 부근·고 $w_l$ 습윤성장($T_s=0^\\circ\\mathrm{C}$, 투명) 영역을 반복 통과.",
      rubric: ["수평와도 기울어짐(Tilting)과 쌍와류를 설명했는가?", "우측이동 세포의 동역학적 기압섭동 강화를 서술했는가?", "우박 건조성장 vs 습윤성장의 표면온도($T_s$) 차이를 명시했는가?", "양파 껍질 층상구조 생성 원리를 연결했는가?"]
    },
    {
      id: "phys-ex-24-7a", grade: "7급", year: "2022", type: "mcq", noteRef: "ref-p24-hail",
      sourceRef: "7급 물리기상학 기출 (토네이도 레이더 탐지)",
      q: "레이더 유효빔폭이 토네이도 직경보다 클 때 인접한 방위각 사이에서 극단적인 최대/최소 시선속도 쌍(Gate-to-gate shear)으로 관측되는 신호는?",
      choices: ["TVS (Tornado Vortex Signature)", "TS (Tornado Signature)", "BWER", "TBSS"],
      answer: 0,
      exp: "빔폭 ≤ 직경일 때 TS, 빔폭 > 직경일 때 인접 방위각 시어 쌍인 TVS로 관측됩니다."
    }
  ],
  "sn-phys-31": [
    {
      id: "phys-ex-31-5a", grade: "5급", year: "2025", type: "essay", noteRef: "ref-p31-dualpol",
      sourceRef: "2025년 5급 기상직 물리기상학 기출 (이중편파 변수)",
      q: "이중편파 기상레이더의 3대 핵심 변수($Z_{DR}$, $\\rho_{hv}$, $K_{DP}$)의 정의식과 물리적 의미를 쓰고, 밝은 띠·우박·토네이도 파편(TDS)·강한 폭우+우박 혼재 강수에서의 판별 특성을 비교하시오.",
      answer: "1) $Z_{DR}=10\\log_{10}(Z_H/Z_V)$: 모양(큰 비>0, 구형 우박≈0).\n2) $\\rho_{hv}$: 균질성(비/눈>0.97, 밝은 띠·우박·TDS<0.85).\n3) $K_{DP}=\\frac{1}{2}d\\Phi_{DP}/dr$: 감쇠·보정오차·구형 우박 무관 → 폭우+우박 $R(K_{DP})$ 최적.",
      rubric: ["3개 변수의 정의식을 정확히 썼는가?", "입자 모양·균질성·위상지연 물리 의미를 구분했는가?", "밝은 띠/우박/TDS의 저 $\\rho_{hv}(<0.85)$ 특징을 제시했는가?", "강한 폭우+우박 혼재 시 $K_{DP}$ 우위를 논증했는가?"]
    },
    {
      id: "phys-ex-31-5b", grade: "5급", year: "2022", type: "essay", noteRef: "ref-p31-pj",
      sourceRef: "5급 기상직 물리기상학 (도플러 딜레마·PPP)",
      q: "도플러 딜레마 관계식($R_{\\max}\\cdot V_{\\max}=c\\lambda/8$)과 펄스 쌍 위상 편이(PPP) $180^\\circ$ 모호성을 설명하고, 거리접힘과 속도접힘의 해결(풀기) 알고리즘을 서술하시오.",
      answer: "1) $R_{\\max}=c/(2\\,\\mathrm{PRF}), V_{\\max}=\\pm\\lambda\\,\\mathrm{PRF}/4 \\implies R_{\\max}V_{\\max}=c\\lambda/8$. 파장 긴 S-밴드가 유리.\n2) PPP: $|\\Delta\\phi|/180^\\circ=|V_r|/V_{\\max}$, $\\pm 180^\\circ$ 초과 시 속도 접힘.\n3) 이중 PRF(Dual-PRF) 비교 및 공간 연속성 Dealiasing 적용.",
      rubric: ["$R_{\\max}, V_{\\max}$ 및 곱 관계식을 정확히 썼는가?", "S-밴드가 C·X-밴드보다 유리한 이유를 명시했는가?", "PPP $180^\\circ$ 모호성 관계식을 제시했는가?", "이중 PRF 거리/속도 접힘 풀기 원리를 서술했는가?"]
    },
    {
      id: "phys-ex-31-7a", grade: "7급", year: "2022", type: "mcq", noteRef: "ref-p31-qc",
      sourceRef: "7급 물리기상학 기출 (레이더 빔 굴절·QC)",
      q: "하층에 강한 기온역전과 급격한 수증기 감소가 나타날 때 레이더 빔이 아래로 강하게 휘어 지형·파랑 이상전파(AP) 에코가 급증하는 현상은?",
      choices: ["과대굴절(Superrefraction)/갇힘", "과소굴절(Subrefraction)", "표준굴절(4/3 R_E)", "브래그 산란"],
      answer: 0,
      exp: "역전층과 급격한 건조화는 빔을 지표 쪽으로 강하게 굴절시켜 AP 에코를 유발합니다."
    },
    {
      id: "phys-ex-31-9a", grade: "9급", year: "2022", type: "mcq", noteRef: "ref-p31-pj",
      sourceRef: "9급 기상학개론 기출 (레이더 유전인자)",
      q: "레일라이 산란 영역에서 동일한 직경의 액체 물방울($|K|^2\\approx 0.93$)은 얼음 입자($|K|^2\\approx 0.197$)보다 레이더 반사 전력이 약 몇 배 강한가?",
      choices: ["약 5배", "약 2배", "약 10배", "동일하다"],
      answer: 0,
      exp: "$0.93/0.197\\approx 4.7$배(약 5배) 강하게 후방산란되며, 융해층 밝은 띠의 핵심 원인입니다."
    }
  ],
  "sn-phys-32": [
    {
      id: "phys-ex-32-5a", grade: "5급", year: "2023", type: "essay", noteRef: "ref-p32-zr",
      sourceRef: "5급 기상직 물리기상학 (Z-R 보정오차·3대 오차)",
      q: "$Z=aR^b$에서 레이더 반사도 보정 오차($\\Delta\\mathrm{dB}$)에 따른 강우강도 상대오차($R'/R$) 식을 유도하고($b=1.6, +3\\,\\mathrm{dB}$ 예시 포함), 레이더 강우추정의 3대 오차 원인을 서술하시오.",
      answer: "1) $R'/R=(Z'/Z)^{1/b}=(10^{\\Delta\\mathrm{dB}/10})^{1/b}$. $b=1.6, +3\\,\\mathrm{dB}$ → $2^{1/1.6}\\approx 1.54$(+54% 과대).\n2) Z 추정 오차(지형·감쇠·보정), Z-R 오차(DSD·우박·밝은 띠), 빔 전파 오차(Virga·이류·원거리 상승).",
      rubric: ["$R'/R=(10^{\\Delta\\mathrm{dB}/10})^{1/b}$ 식을 유도했는가?", "$+3\\,\\mathrm{dB}, b=1.6$에서 약 54% 과대추정을 계산했는가?", "3대 오차 범주와 편향(과대/과소)을 구분했는가?", "RAR 우량계 융합 보정을 언급했는가?"]
    },
    {
      id: "phys-ex-32-7a", grade: "7급", year: "2022", type: "mcq", noteRef: "ref-p32-dop",
      sourceRef: "7급 물리기상학 기출 (VAD·SRM)",
      q: "고정 고도각·고정 거리에서 방위각 $360^\\circ$ 시선속도를 사인 곡선으로 조화분석해 수평 풍향·풍속과 수평 발산을 산출하는 기법은?",
      choices: ["VAD (Velocity Azimuth Display)", "RAR (Radar-AWS Rainrate)", "CAPPI", "RHI"],
      answer: 0,
      exp: "VAD는 원주상 $V_r(\\beta)$ 조화분석으로 연직 바람 프로파일과 발산을 추정합니다."
    },
    {
      id: "phys-ex-32-9a", grade: "9급", year: "2021", type: "mcq", noteRef: "ref-p32-dop",
      sourceRef: "9급 기상학개론 기출 (돌발홍수 후미발달)",
      q: "개별 뇌우세포 이동 벡터($\\vec{V}_{\\mathrm{cell}}$)와 신생세포 전파 벡터($\\vec{V}_{\\mathrm{prop}}$)가 크기가 비슷하고 반대 방향일 때 발생하는 현상은?",
      choices: ["후미발달(Back Building) / 트레인 에코", "보우에코(Bow Echo)", "데레초(Derecho)", "밝은 띠(Bright Band)"],
      answer: 0,
      exp: "$\\vec{V}_{\\mathrm{MBE}}\\approx 0$이 되어 동일 지역에 세포가 기차처럼 연속 통과하며 돌발홍수를 일으킵니다."
    },
    {
      id: "phys-ex-32-7b", grade: "7급", year: "2021", type: "mcq", noteRef: "ref-p32-zr",
      sourceRef: "7급 물리기상학 기출 (강수 유형별 Z-R 관계식)",
      q: "큰 빗방울 비율이 높은 중위도 대류형 강수의 표준 NEXRAD $Z-R$ 관계식은?",
      choices: ["$Z=300R^{1.4}$", "$Z=200R^{1.6}$", "$Z=250R^{1.2}$", "$Z=2000R^2$"],
      answer: 0,
      exp: "층운형 $200R^{1.6}$, 대류형 NEXRAD $300R^{1.4}$, 열대성 $250R^{1.2}$, 강설 $2000R^2$입니다."
    }
  ],
  "sn-phys-33": [
    {
      id: "phys-ex-33-5a", grade: "5급", year: "2025", type: "essay", noteRef: "ref-p33-eq",
      sourceRef: "2025년 5급 기상직 물리기상학 기출 (비흑체 수평판 복사평형)",
      q: "단파 흡수율 $\\alpha_s$, 장파 방출률 $\\varepsilon_L$인 비흑체 수평판이 태양 직달복사 $S\\cos\\theta_z$와 하향 대기 장파복사 $F_\\downarrow$를 받아 복사평형을 이룰 때 평형온도 $T$를 유도하시오.",
      answer: "키르히호프 법칙($\\alpha_L=\\varepsilon_L$) 적용: 흡수=$\\alpha_s S\\cos\\theta_z + \\varepsilon_L F_\\downarrow$, 방출=$\\varepsilon_L\\sigma T^4$. 평형에서 $T=[\\alpha_s S\\cos\\theta_z/(\\varepsilon_L\\sigma) + F_\\downarrow/\\sigma]^{1/4}$.",
      rubric: ["단파·장파 흡수항과 방출항을 정확히 분리했는가?", "키르히호프 법칙($\\alpha_L=\\varepsilon_L$)을 명시했는가?", "최종 $T$ 식을 정확히 도출했는가?", "$\\alpha_s/\\varepsilon_L$ 비의 물리적 의미를 언급했는가?"]
    },
    {
      id: "phys-ex-33-5b", grade: "5급", year: "2024", type: "essay", noteRef: "ref-p33-eq",
      sourceRef: "2024년 5급 기상직 물리기상학 기출 (지구-태양 거리 변동)",
      q: "지구–태양 거리 변동($\\delta R/R=\\pm 3.5\\%$)에 따른 행성 복사평형온도($T_E$) 변동률($\\delta T_E/T_E$)을 자연로그 미분으로 증명하고 온도 변동 폭(K)을 추정하시오.",
      answer: "$S_0\\propto R^{-2}$, $T_E\\propto S_0^{1/4}\\propto R^{-1/2}$ → $\\ln T_E = C - \\frac{1}{2}\\ln R$ → $\\delta T_E/T_E=-\\frac{1}{2}(\\delta R/R)=\\mp 1.75\\%$ ($T_E\\approx 255\\,\\mathrm{K}$일 때 약 $\\mp 4.5\\,\\mathrm{K}$).",
      rubric: ["역제곱 법칙 $S_0\\propto R^{-2}$를 제시했는가?", "$T_E\\propto R^{-1/2}$ 관계를 도출했는가?", "로그 미분 $\\delta T_E/T_E=-(1/2)(\\delta R/R)$를 증명했는가?", "수치($\\mp 1.75\\%$, 약 $\\mp 4.5\\,\\mathrm{K}$)를 산출했는가?"]
    },
    {
      id: "phys-ex-33-5c", grade: "5급", year: "2023", type: "essay", noteRef: "ref-p33-eq",
      sourceRef: "2014·2023년 5급 기상직 물리기상학 기출 (회색체 1층 대기)",
      q: "단파 투명·장파 흡수·방출률 $\\varepsilon(<1)$인 회색체 1층 대기 모형의 $T_s$·$T_a$를 유도하고, 플랑크 법칙 $B_\\nu(T)$에서 장파 극한 레일라이–진스 법칙을 도출하시오.",
      answer: "1) 대기: $\\varepsilon\\sigma T_s^4=2\\varepsilon\\sigma T_a^4$, 지표: $F_0+\\varepsilon\\sigma T_a^4=\\sigma T_s^4$ → $T_s=[2/(2-\\varepsilon)]^{1/4}T_e$, $T_a=[1/(2-\\varepsilon)]^{1/4}T_e$.\n2) $B_\\nu(T)=2h\\nu^3/[c^2(e^x-1)]$, $x=h\\nu/(k_B T)\\ll 1$에서 $e^x-1\\approx x$ → $B_\\nu\\approx 2\\nu^2 k_B T/c^2\\propto T$.",
      rubric: ["회색체 연립 복사평형식을 정확히 풀었는가?", "$|d\\lambda/d\\nu|=c/\\nu^2$ 변환 원리를 썼는가?", "$e^x-1\\approx x$ 근사를 정확히 적용했는가?", "$B_\\nu\\propto T$ 선형 관계의 마이크로파 활용을 언급했는가?"]
    },
    {
      id: "phys-ex-33-5d", grade: "5급", year: "2022", type: "essay", noteRef: "ref-p33-eq",
      sourceRef: "2022년 5급 기상직 물리기상학 기출 (태양 기하학)",
      q: "태양 천정각($\\theta_z$) 공식으로부터 일출·일몰 시간각($\\omega_s$)과 낮의 길이($D$) 공식을 유도하고, 백야·극야 조건을 위도($\\phi$)와 적위($\\delta$)로 제시하시오.",
      answer: "$\\cos\\theta_z=\\sin\\phi\\sin\\delta+\\cos\\phi\\cos\\delta\\cos\\omega$. 일출/일몰 $\\theta_z=90^\\circ$ → $\\cos\\omega_s=-\\tan\\phi\\tan\\delta$, $D=\\frac{24}{\\pi}\\cos^{-1}(-\\tan\\phi\\tan\\delta)$[hr]. 백야: $-\\tan\\phi\\tan\\delta\\le -1$($|\\phi+\\delta|\\ge 90^\\circ$), 극야: $\\ge +1$.",
      rubric: ["태양 천정각 공식을 정확히 썼는가?", "$\\cos\\theta_z=0$ 대입으로 $\\cos\\omega_s$를 유도했는가?", "낮의 길이 $D$ 단위 변환($15^\\circ/\\mathrm{hr}$)을 설명했는가?", "백야·극야 조건을 정확히 제시했는가?"]
    }
  ],
  "sn-phys-34": [
    {
      id: "phys-ex-34-5a", grade: "5급", year: "2017", type: "essay", noteRef: "ref-p34-detect",
      sourceRef: "2017년 5급 기상직 물리기상학 기출 (3.8μm 산불 탐지)",
      q: "산불($T\\approx 500\\sim 1000\\,\\mathrm{K}$)이 화소 일부만 태우고 있어도 $3.8\\,\\mu\\mathrm{m}$ 단파적외 휘도온도가 $11\\,\\mu\\mathrm{m}$보다 훨씬 높게 관측되는 물리적 이유와 야간 안개(DCD)·황사(BTD) 탐지 부호를 비교하시오.",
      answer: "1) 빈 법칙상 산불 $\\lambda_{\\max}=3\\sim 6\\,\\mu\\mathrm{m}$ 및 플랑크 함수의 강한 비선형성 → $T_{b,3.8}-T_{b,11}\\gg 0$.\n2) 야간 안개(DCD): $T_{b,10.8}-T_{b,3.8}>0$(수적 $\\varepsilon_{3.8}<\\varepsilon_{10.8}$).\n3) 황사(BTD): $T_{b,10.8}-T_{b,12.0}<0$(규산염 역전 흡수).",
      rubric: ["빈의 변이법칙으로 3~6 μm 최대 방출을 설명했는가?", "플랑크 비선형성(아격자 고온 민감도)을 서술했는가?", "야간 안개 DCD 부호와 방출률 원리를 썼는가?", "황사 BTD 음수 역전 현상을 구분했는가?"]
    },
    {
      id: "phys-ex-34-5b", grade: "5급", year: "2022", type: "essay", noteRef: "ref-p34-amv",
      sourceRef: "5급 기상직 물리기상학 (AMV 고도할당 5법·수증기 영상)",
      q: "대기운동벡터(AMV) 산출 시 고도할당 5가지 방법(구름 표적 3법·청천 표적 2법)을 분류 서술하고, 수증기 영상(6.3~6.9 μm) 암역과 명암 경계의 종관 역학적 의미를 설명하시오.",
      answer: "1) 구름 표적: EBBT, IR/WV Intercept, STC / 청천 수증기 표적: NTC, NTCC (+650 hPa 이하 운저보정).\n2) 어두운 영역=중상층 건조 침강역(권계면 하강·양(+) PV 이상), 명암 경계=300 hPa 제트핵, 태풍 북서 건조역·CMB=전향 지표.",
      rubric: ["구름 표적 3법(EBBT/IR-WV/STC)을 썼는가?", "청천 표적 2법(NTC/NTCC)과 운저보정을 언급했는가?", "수증기 암역과 양(+) PV 이상을 연결했는가?", "300 hPa 제트핵 및 태풍 CMB를 설명했다?"]
    },
    {
      id: "phys-ex-34-7a", grade: "7급", year: "2023", type: "mcq", noteRef: "ref-p34-detect",
      sourceRef: "7급 물리기상학 기출 (적설 NDSI·Dvorak)",
      q: "가시(0.64 μm)에서 구름과 구분이 어려운 적설·해빙을 분리하기 위해 정규적설지수(NDSI)에서 활용하는 근적외 파장과 그 특징은?",
      choices: ["1.6 μm — 눈·얼음은 강하게 흡수해 어둡고 물구름은 밝다", "1.6 μm — 눈·얼음이 밝고 물구름이 어둡다", "12.0 μm — 수증기 연속흡수가 강하다", "9.6 μm — 오존 흡수가 강하다"],
      answer: 0,
      exp: "눈·얼음은 1.6 μm에서 강하게 흡수해 낮은 반사도를 보이므로 NDSI가 크게 양(+)으로 나옵니다."
    }
  ],
  "sn-phys-41": [
    {
      id: "phys-ex-41-5a", grade: "5급", year: "2016", type: "essay", noteRef: "ref-p41-ozone",
      sourceRef: "2015·2016년 5급 기상직 물리기상학 기출 (오존층 20-50km)",
      q: "성층권 오존층이 20~50 km 고도에 형성되는 물리적 이유와, 적도 생성률이 최대임에도 오존전량이 중·고위도에서 최대인 이유, 남극 오존홀 4단계 메커니즘을 서술하시오.",
      answer: "1) 50km↑는 산소 분자 밀도 희박, 20km↓는 UV(λ<242nm) 감쇠 → 두 조건이 겹치는 20~50km 최대.\n2) 브루어-돕슨 순환이 오존을 고위도로 수송·축적.\n3) 극소용돌이 격리 → PSC 형성 → 불균일 반응·탈질화(HNO_3 침강) → 봄철 UV 복귀·Cl_2O_2 폭발 파괴.",
      rubric: ["UV와 O_2 밀도의 상충으로 20~50 km 형성을 설명했다?", "브루어-돕슨 순환 수송을 명시했는가?", "남극 오존홀 4단계를 순서대로 썼는가?", "북극 오존홀이 약한 이유(행성파)를 덧붙였다?"]
    },
    {
      id: "phys-ex-41-5b", grade: "5급", year: "2015", type: "essay", noteRef: "ref-p41-aero",
      sourceRef: "2015·2016년 5급 기상직 물리기상학 기출 (Junge 분포·에어로졸 효과)",
      q: "대류권 에어로졸의 Junge 크기분포 식을 쓰고 단일 장비 측정이 어려운 이유를 설명한 뒤, 에어로졸의 직접·제1간접(Twomey)·제2간접(Albrecht)·준직접 복사강제력을 비교하시오.",
      answer: "1) $dN/dr=c_1 r^{-(\\beta+1)}$($\\beta\\approx 3$), 반경이 $0.1\\sim 10\\,\\mu\\mathrm{m}$ 수 자릿수이고 수농도·질량 기여 크기가 달라 단일 장비 측정 불가.\n2) 직접(산란−/흡수+), Twomey(수적↑·반경↓→반사도↑−), Albrecht(강수억제·구름수명↑−), 준직접(구름증발+).",
      rubric: ["Junge 거듭제곱 식과 β≈3을 정확히 썼는가?", "단일 장비 측정 곤란 이유를 서술했는가?", "직접효과 산란 vs 흡수 부호를 구분했는가?", "Twomey·Albrecht·준직접 효과를 정확히 비교했는가?"]
    },
    {
      id: "phys-ex-41-7a", grade: "7급", year: "2023", type: "mcq", noteRef: "ref-p41-pbl",
      sourceRef: "7급 물리기상학 기출 (PBL 보웬비·LLJ)",
      q: "표면 에너지 수지 $R_n=H+LE+G$에서 보웬비($B\\equiv H/LE$)가 1보다 훨씬 크게($B\\gg 1$) 나타나는 지표 유형은?",
      choices: ["사막·도심 지역", "열대 습윤 산림", "개방된 해양", "논·습지"],
      answer: 0,
      exp: "사막·도시는 증발 잠열($LE$)이 작고 현열($H$)이 지배적이라 $B\\gg 1$입니다."
    }
  ],
  "sn-phys-42": [
    {
      id: "phys-ex-42-5a", grade: "5급", year: "2022", type: "essay", noteRef: "ref-p42-clim",
      sourceRef: "5급 기상직 물리기상학 (CO₂ 대류권 가열 vs 성층권 냉각)",
      q: "대기 중 $\\mathrm{CO_2}$ 농도가 증가할 때 대류권은 가열되지만 성층권은 오히려 냉각되는 복사–대류 평형 vs 복사평형 차이를 서술하고, 복사강제력–기후민감도 식($\\Delta T_s=\\frac{\\lambda_0}{1-f}\\Delta F$)을 설명하시오.",
      answer: "1) 대류권(복사-대류 평형): 하향 장파↑ → 지표·대류권 온난화(권계면 상승). 성층권(복사평형 $\\varepsilon\\sigma T^4\\approx\\text{const.}$): $\\mathrm{CO_2}$ 증가로 $\\varepsilon\\uparrow$ → 우주로 장파 냉각 강화 → $T\\downarrow$.\n2) $\\Delta T_s=\\frac{\\lambda_0}{1-f}\\Delta F$: $f>0$ 양의 되먹임(수증기·얼음-알베도)은 증폭, $f<0$은 억제.",
      rubric: ["대류권 복사-대류 평형 가열을 설명했다?", "성층권 복사평형 및 ε↑ → T↓ 냉각을 유도했다?", "$\\Delta T_s=\\lambda_0/(1-f)\\Delta F$ 식과 $f$ 부호를 설명했다?", "대표 양·음 되먹임 예시를 들었다?"]
    },
    {
      id: "phys-ex-42-7a", grade: "7급", year: "2022", type: "mcq", noteRef: "ref-p42-opt",
      sourceRef: "7급 물리기상학 기출 (대기 광학)",
      q: "1차 무지개와 2차 무지개 사이의 상대적으로 어두운 하늘 영역과 2차 무지개의 반사 횟수·색 배열은?",
      choices: ["알렉산더의 암대 · 2회 반사 · 안쪽 빨강/바깥 보라", "브로켄의 요괴 · 1회 반사 · 안쪽 보라/바깥 빨강", "알렉산더의 암대 · 1회 반사 · 안쪽 보라/바깥 빨강", "환일 · 2회 반사 · 안쪽 빨강/바깥 보라"],
      answer: 0,
      exp: "2차 무지개는 빗방울 내부 2회 반사(51°~53°)로 색이 역전되며 1·2차 사이는 알렉산더의 암대입니다."
    },
    {
      id: "phys-ex-42-9a", grade: "9급", year: "2021", type: "mcq", noteRef: "ref-p42-clim",
      sourceRef: "9급 기상학개론 기출 (밀란코비치·ENSO)",
      q: "밀란코비치 궤도 주기 중 약 4.1만 년 주기로 변하며 계절 변화(연교차)를 지배하는 요인은?",
      choices: ["지구 자전축 경사각(22.1°↔24.5°)", "공전궤도 이심률", "세차운동", "태양 흑점 11년 주기"],
      answer: 0,
      exp: "이심률 ~10만 년, 자전축 경사각 ~4.1만 년, 세차운동 ~2.6만 년입니다."
    }
  ]
};
