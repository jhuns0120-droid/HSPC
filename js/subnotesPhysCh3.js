/**
 * HSPC Corp. 5급 기상직 2차 물리기상학 서브노트 — 제3장: 레이더 및 위성 기상학 (3.1 ~ 3.4)
 * 규격: [5급 공개경쟁채용시험 과학기술직군 – 기상직] 물리기상학 서브노트
 * 출처: 서브노트 합본 3.1~3.4 + 5급 기출 핵심 보강 추록(5.3) + 정오표 #1(3.1 소제목 중복) 교정 완료
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_PHYS_CH3 = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 3.1 기상레이더 기초 이론 및 변수 (정오표 #1 교정 + 이중편파 2025 + PPP)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-phys-31",
    track: "phys",
    chapterNo: 3,
    subject: "물리기상학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 물리기상학 서브노트",
    chapterTitle: "■ 제3장 레이더 및 위성 기상학 — 3.1 기상레이더 기초 이론 및 변수",
    title: "3.1 기상레이더 기초·변수",
    subtitle: "파장대·펄스부피 [정오교정] · Probert-Jones · 도플러 딜레마 · 이중편파 [2025] · PPP 180° · 빔 굴절 · QC",
    unitWeight: 12,
    planMatchKeywords: ["물리기상학", "레이더", "도플러", "이중편파", "Probert-Jones"],
    pastExams: [
      { grade: "5급", year: "'25", label: "이중편파 핵심 변수(Z_DR, ρ_hv, K_DP)", examId: "phys-ex-31-5a" },
      { grade: "5급", year: "'22", label: "도플러 딜레마·이중 PRF·PPP 모호성", examId: "phys-ex-31-5b" },
      { grade: "7급", year: "'22", label: "빔 굴절·지형에코 QC 변수", examId: "phys-ex-31-7a" }
    ],
    topics: [
      {
        id: "t-p31-1",
        // [정오표 #1 교정]: 기존 '3.1.2 Probert-Jones...' 중복 오류 정정
        title: "3.1.1 전자기파 전파, 펄스부피 및 후방산란 [정오표 #1 교정]",
        items: [
          {
            id: "ref-p31-pulse",
            // [정오표 #1 교정]: 기존 '2. 레이더 반사도...' → '1. 전자기파 파장대 및 펄스부피'
            heading: "① 1. 전자기파 파장대 및 펄스부피 · 후방산란(레일라이 vs 미 산란)",
            definition: "기상청 현업 주력 레이더는 강수 감쇠가 매우 작은 **S-밴드($\\lambda\\approx 10\\,\\mathrm{cm}$, 2~4 GHz)**이며, 중거리 **C-밴드($\\sim 5\\,\\mathrm{cm}$)**·국지 **X-밴드($\\sim 3\\,\\mathrm{cm}$)**로 구분된다. 빔 왕복 때문에 거리분해능은 펄스 공간 길이의 절반이다.",
            equations: [
              {
                latex: "\\Delta R = \\frac{c\\tau}{2}, \\qquad V \\approx \\pi\\left(\\frac{R\\theta}{2}\\right)^2 \\frac{c\\tau}{2} \\propto R^2, \\qquad S = \\frac{P_t G}{4\\pi R^2}",
                variables: "\\tau: 펄스 지속시간(1\\,\\mu\\mathrm{s}\\implies \\Delta R=150\\,\\mathrm{m}), \\theta: 빔폭[rad], V: 샘플(펄스)부피, S: 파워밀도"
              },
              {
                latex: "\\text{레일라이 산란}\\,(D < \\lambda/16):\\; \\sigma_b \\propto \\frac{D^6}{\\lambda^4}",
                variables: "S-밴드에서 D\\lesssim 7\\,\\mathrm{mm} 성립(대부분의 비·눈). 대형 우박(D\\gtrsim \\lambda/16)은 비레일라이(미) 산란으로 진동"
              }
            ],
            mechanisms: [
              "▶ **후방산란 에너지 4결정요소**: ① 입자 크기, ② 모양, ③ 상태(유전인자 $|K|^2$ 결정), ④ 수농도."
            ]
          }
        ]
      },
      {
        id: "t-p31-2",
        title: "3.1.2 Probert–Jones 레이더 방정식 · 3.1.3 도플러 딜레마 · 이중편파 [2025]",
        items: [
          {
            id: "ref-p31-pj",
            heading: "① Probert–Jones 방정식, 반사도(dBZ), 도플러 딜레마 및 PPP 180° 모호성",
            equations: [
              {
                latex: "P_r = \\left[\\frac{P_t G^2\\theta^2 H\\pi^3 |K|^2 L_a}{1024(\\ln 2)\\lambda^2}\\right]\\frac{Z}{R^2} = \\frac{C_r L_a Z}{R^2}, \\qquad Z = \\int_0^\\infty N(D)D^6\\,dD, \\qquad \\mathrm{dBZ} = 10\\log_{10} Z",
                variables: "|K|^2: 물\\approx 0.93, 얼음\\approx 0.197(물방울이 약 5배 강하게 반사). 0<Z<1은 음의 dBZ(청천 브래그 산란, -32 dBZ까지 탐지)"
              },
              {
                latex: "R_{\\max} = \\frac{c}{2\\,\\mathrm{PRF}}, \\qquad V_{\\max} = \\pm\\frac{\\lambda\\,\\mathrm{PRF}}{4}, \\qquad R_{\\max}\\cdot V_{\\max} = \\frac{c\\lambda}{8} = \\text{const.}",
                variables: "도플러 딜레마: PRF↑ ⇒ V_{\\max}↑, R_{\\max}↓ (파장 \\lambda 긴 S-밴드가 유리). 해결: 이중 PRF(Dual-PRF) 및 Dealiasing"
              },
              {
                latex: "\\frac{|\\Delta\\phi|}{180^\\circ} = \\frac{|V_r|}{V_{\\max}}",
                variables: "[추록 5.3] 펄스 쌍 위상 편이(PPP)와 180° 모호성 — 연속 펄스 위상 변화 \\Delta\\phi가 \\pm 180^\\circ 초과 시 속도 접힘 발생"
              }
            ]
          },
          {
            id: "ref-p31-dualpol",
            heading: "② [추록 5.3 · 2025 기출] 이중편파 레이더 핵심 변수 3종",
            tables: [
              {
                title: "이중편파 레이더 3대 핵심 변수 (2025 기출)",
                headers: ["변수", "정의식", "물리적 의미 및 강수입자 판별 활용"],
                rows: [
                  ["차등반사도 ($Z_{DR}$, dB)", "$10\\log_{10}(Z_H/Z_V)$", "입자 모양 지표. 큰 빗방울(편구형) $Z_{DR}>0$(최대 3~5 dB) / 작은 수적·구형 우박 $Z_{DR}\\approx 0$"],
                  ["교차상관계수 ($\\rho_{hv}$)", "$0\\sim 1$", "입자 균질성 지표. 순수 비·눈 $>0.97$ / 융해층(밝은 띠)·우박·비강수·토네이도 파편(TDS) $<0.85$"],
                  ["비차등위상차 ($K_{DP}$, $^\\circ\\,\\mathrm{km^{-1}}$)", "$\\frac{1}{2}\\frac{d\\Phi_{DP}}{dr}$", "편구형 빗방울 통과 위상 지연율. **감쇠·보정오차·구형 우박 무관** → 폭우·우박 혼재 시 $R(K_{DP})$ 최적"]
                ]
              }
            ]
          }
        ]
      },
      {
        id: "t-p31-3",
        title: "3.1.4 빔 굴절·표출 방식 및 3.1.5 시선속도·스펙트럼 폭·QC",
        items: [
          {
            id: "ref-p31-qc",
            heading: "① 대기 굴절(4/3 R_E), 도플러 시선속도(V_r), 스펙트럼 폭 및 비강수에코 QC",
            equations: [
              {
                latex: "f_{\\mathrm{dop}} = -\\frac{2V_r}{\\lambda} \\implies V_r = -\\frac{\\lambda f_{\\mathrm{dop}}}{2}",
                variables: "접근 시 f_{\\mathrm{dop}}>0, V_r<0(음) / 후퇴 시 f_{\\mathrm{dop}}<0, V_r>0(양). |V_r|\\le V(V_r=V\\cos\\phi), 수직 시 V_r=0(영등속도선)"
              }
            ],
            tables: [
              {
                title: "레이더 빔 굴절 4유형 및 표출 방식",
                headers: ["굴절 / 표출", "발생 조건 / 관측 기법", "관측 영향 / 용도"],
                rows: [
                  ["표준굴절", "표준대기 ($4/3\\,R_E$ 모형)", "정상 고도 산출"],
                  ["과소굴절 (Sub)", "건조단열 근접·상층 습윤(역V)", "빔 위로 휨 → 고도 과소추정·원거리 누락"],
                  ["과대굴절 (Super) / 갇힘", "하층 역전 + 급격한 수증기 감소", "빔 아래로 휨 → 고도 과대·이상전파(AP) 급증"],
                  ["PPI / RHI / CAPPI", "고도각 고정 / 방위각 고정 / 일정고도 내삽", "평면도 / 연직단면(밝은띠·BWER) / 1.5 km 수평도"]
                ]
              }
            ],
            mechanisms: [
              "▶ **부방사부 오염**: 강한 우박핵·산악 지형에 부방사부가 맞아 주방사부 방향에 허위 에코 발생(에코 꼭대기 과대추정).",
              "▶ **스펙트럼 폭($\\sigma_v$)**: 샘플부피 내 시선속도 표준편차(난류·바람시어·입자 낙하속도 차 증가 시 상승).",
              "▶ **지형/AP QC 변수**: 도플러 필터($V_r\\approx 0$ 제거, 영등속도선 강수 손실 주의), 반사도 질감(**TDBZ**), 연직 반사도 경도(**VDZ**, 200 km 이상 효율 저하).",
              "▶ **파장별 감쇄·장파장 한계·이중편파** [18-5P-04][25-5P-01]: 레일리($D\\ll\\lambda$, 장파장 한계) 이탈 시 미 산란 진입; X-band($\\sim 3\\,\\mathrm{cm}$)는 S-band($10\\,\\mathrm{cm}$) 대비 고해상도이나 강우 감쇄 극심. 차등반사도 $Z_{DR}=10\\log_{10}(Z_H/Z_V)$는 편평 대형 빗방울 양(+), 구형 우박 $\\approx 0\\,\\mathrm{dB}$."
            ]
          }
        ]
      }
    ],
    questions: [
      { id: "q-p31-1", type: "mcq", noteRef: "ref-p31-dualpol", q: "[2025 5급 기출] 강한 폭우에 구형 우박이 혼재할 때 감쇠·보정오차·우박 영향 없이 정량적 강우추정에 최적인 이중편파 변수는?", choices: ["비차등위상차(K_DP)", "차등반사도(Z_DR)", "교차상관계수(ρ_hv)", "반사도(Z_H)"], answer: 0, exp: "K_DP는 편구형 빗방울에 의한 위상 지연율이므로 감쇠·레이더 보정 오차·구형 우박 영향을 받지 않습니다." },
      { id: "q-p31-2", type: "ox", noteRef: "ref-p31-pulse", q: "펄스 지속시간이 τ = 1 μs일 때 기상레이더의 거리분해능(ΔR)은 300 m이다.", answer: "X", exp: "빔이 왕복하므로 ΔR = cτ/2 = (3×10^8 × 10^-6)/2 = 150 m입니다." },
      { id: "q-p31-3", type: "mcq", noteRef: "ref-p31-pj", q: "연속된 두 펄스 간 위상 변화(Δφ)가 ±180°를 초과할 때 발생하는 현상은?", choices: ["속도 접힘(Velocity Folding)", "거리 접힘(Second-trip)", "밝은 띠(Bright Band)", "삼체산란(TBSS)"], answer: 0, exp: "|Δφ|/180° = |V_r|/V_max 이므로 ±180° 초과 시 부호가 반대로 접힙니다." },
      { id: "q-p31-4", type: "essay", noteRef: "ref-p31-dualpol", q: "[2025 5급 기출] 이중편파 레이더의 3대 핵심 변수(Z_DR, ρ_hv, K_DP)의 정의식과 물리적 의미, 비강수에코·우박·폭우 판별 활용법을 서술하시오.", answer: "1) Z_DR=10log10(Z_H/Z_V): 입자 모양(큰 빗방울>0, 구형 우박≈0).\n2) ρ_hv(0~1): 균질성(순수 비/눈>0.97, 밝은 띠·우박·TDS<0.85).\n3) K_DP=(1/2)dΦ_DP/dr: 감쇠·보정오차·구형 우박 무관, 폭우+우박 R(K_DP) 최적.", rubric: ["Z_DR 정의식과 편구형/구형 입자 값을 정확히 썼는가?", "ρ_hv의 균질성 의미 및 <0.85 판별 대상을 제시했는가?", "K_DP 정의식과 폭우·우박 혼재 강우추정 장점을 설명했는가?", "밝은 띠 또는 TDS 탐지 사례를 포함했는가?"] }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3.2 레이더를 활용한 강수 추정 및 구조 해석
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-phys-32",
    track: "phys",
    chapterNo: 3,
    subject: "물리기상학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 물리기상학 서브노트",
    chapterTitle: "■ 제3장 레이더 및 위성 기상학 — 3.2 레이더 강수 추정 및 구조 해석",
    title: "3.2 레이더 강수추정·구조해석",
    subtitle: "Z-R · 보정오차 ΔdB [추록 5.3] · RAR · VAD · 영등속도선 · SRM · 악기상 신호 · TBSS · 후미발달(MBE)",
    unitWeight: 11,
    planMatchKeywords: ["물리기상학", "Z-R", "VAD", "TBSS", "후미발달", "보정오차"],
    pastExams: [
      { grade: "5급", year: "'23", label: "Z-R 보정오차 ΔdB · 강우추정 3대 오차", examId: "phys-ex-32-5a" },
      { grade: "7급", year: "'22", label: "도플러 속도패턴(영등속도선·SRM)", examId: "phys-ex-32-7a" },
      { grade: "9급", year: "'21", label: "TBSS·보우에코·MBE 벡터", examId: "phys-ex-32-9a" }
    ],
    topics: [
      {
        id: "t-p32-1",
        title: "3.2.1 Z–R 관계식, ΔdB 상대오차 [추록 5.3] 및 RAR 보정",
        items: [
          {
            id: "ref-p32-zr",
            heading: "① 강수 유형별 Z–R 식, 보정오차(ΔdB) 상대오차 및 강우추정 3대 오차",
            equations: [
              {
                latex: "Z = aR^b \\implies R = \\left(\\frac{Z}{a}\\right)^{1/b}, \\qquad \\frac{R'}{R} = \\left(\\frac{Z'}{Z}\\right)^{1/b} = \\left(10^{\\Delta\\mathrm{dB}/10}\\right)^{1/b}",
                variables: "[추록 5.3] \\Delta\\mathrm{dB}=10\\log_{10}(Z'/Z). 예: b=1.6, +3 dB 오차 시 Z'/Z=2 ⇒ R'/R=2^{1/1.6}\\approx 1.54(+54% 과대추정)"
              }
            ],
            tables: [
              {
                title: "강수 유형별 Z–R 관계식 & 3대 오차 원인",
                headers: ["구분", "대표 관계식 / 세부 원인", "특징 / 편향"],
                rows: [
                  ["층운 / 대류 / 열대 / 눈", "$200R^{1.6}$ / $300R^{1.4}$ / $250R^{1.2}$ / $2000R^2$", "동계 층운 $130R^2$·$75R^2$ · 천층 눈은 X-밴드 유리"],
                  ["Z 추정 오차", "지형에코 미제거 / 필터 오적용 / 감쇠 / 보정 오차", "과대 / 과소 / C·X-밴드 후방 과소"],
                  ["Z–R 관계식 오차", "DSD 변동 / 우박($D^6$) / 밝은 띠($|K|^2: 0.197\\to 0.93$)", "우박·밝은 띠 극심 과대추정"],
                  ["빔 전파 오차", "하부 증발(Virga) / 강풍 이류 / 원거리 빔 상승", "Virga 과대(1~2h 오차) / 원거리 과소"]
                ]
              }
            ],
            mechanisms: [
              "▶ **RAR(Radar–AWS Rainrate)**: 레이더 Z–R 추정치와 실시간 AWS 우량계를 융합해 평균장편향(MFB) 및 국지 Z–R 계수 보정.",
              "▶ **Marshall-Palmer 분포와 Z–R 도출** [18-5P-03][24-5P-04]: $N(D)=N_0 e^{-\\Lambda D}$($N_0=8\\times 10^3\\,\\mathrm{m^{-3}mm^{-1}}, \\Lambda=4.1R^{-0.21}$)에서 $Z=\\int_0^\\infty N(D)D^6 dD=720N_0/\\Lambda^7\\Rightarrow Z=aR^b$($\\mathrm{dBZ}=10\\log_{10}Z$)."
            ]
          }
        ]
      },
      {
        id: "t-p32-2",
        title: "3.2.2 도플러 패턴·VAD [추록 5.3] · 3.2.3 악기상 신호 · 3.2.4 돌발홍수",
        items: [
          {
            id: "ref-p32-dop",
            heading: "① VAD 기법, 영등속도선(온도이류), SRM 4패턴, TBSS 및 MBE 벡터",
            mechanisms: [
              "▶ **[추록 5.3] VAD (Velocity Azimuth Display)**: 고정 고도각·고정 거리에서 방위각 $360^\\circ$ 시선속도 $V_r(\\beta)$를 사인 곡선으로 조화분석해 해당 고도의 **수평 풍향·풍속과 수평 발산** 산출.",
              "▶ **영등속도선($V_r=0$)**: 직선(풍향 일정) · **S자형**(상층 시계 Veering → 북반구 **난기이류**) · **역S자형**(반시계 Backing → **한기이류**). 동심원 국지 최대값은 하층제트(LLJ).",
              "▶ **상승기류 판별 지표**: 상층 반사도 코어($-20^\\circ\\mathrm{C}$↑), **WER/BWER**(아치형 약한 에코), **VIL 밀도**($\\mathrm{VIL}/\\text{Echo Top} \\ge 3.5\\sim 4.0\\,\\mathrm{g\\,m^{-3}}$ 시 대형 우박 급증).",
              "▶ **TBSS (삼체산란 스파이크)**: 우박→지면→우박 3중 산란 지연 허위 에코. 강한 우박 코어($>60\\,\\mathrm{dBZ}$) 후방에 $15\\sim 25\\,\\mathrm{dBZ}$ 긴 꼬리, 낮은 $V_r$, 높은 $\\sigma_v$.",
              "▶ **후미발달(Back Building) & MBE 벡터**: $\\vec{V}_{\\mathrm{MBE}}=\\vec{V}_{\\mathrm{cell}}+\\vec{V}_{\\mathrm{prop}} \\approx 0$ 시 동일 경로에 세포 연속 생성(**Training Echo**) → 극심한 돌발홍수."
            ],
            tables: [
              {
                title: "스톰상대 시선속도(SRM) 4대 기본 패턴",
                headers: ["패턴", "최대값 배치 축", "레이더 기준 접근(−) / 후퇴(+) 위치"],
                rows: [
                  ["수렴 (Convergence)", "같은 방위각", "후퇴(+)가 가까이, 접근(−)이 멀리"],
                  ["발산 (Divergence)", "같은 방위각", "접근(−)이 가까이, 후퇴(+)가 멀리"],
                  ["저기압성 회전", "같은 거리", "접근(−)이 왼쪽, 후퇴(+)가 오른쪽"],
                  ["고기압성 회전", "같은 거리", "접근(−)이 오른쪽, 후퇴(+)가 왼쪽"]
                ]
              }
            ]
          }
        ]
      }
    ],
    questions: [
      { id: "q-p32-1", type: "mcq", noteRef: "ref-p32-zr", q: "[추록 5.3] Z=200R^1.6에서 레이더 반사도가 +3 dB 과대 보정되었을 때 강우강도(R'/R)는 약 몇 배가 되는가?", choices: ["약 1.54배(+54%)", "약 2.00배(+100%)", "약 1.15배(+15%)", "약 3.00배(+200%)"], answer: 0, exp: "+3 dB는 Z'/Z=2이며, R'/R = 2^(1/1.6) ≈ 1.54(54% 과대추정)입니다." },
      { id: "q-p32-2", type: "ox", noteRef: "ref-p32-dop", q: "도플러 속도 PPI에서 영등속도선(V_r=0)이 S자형으로 휘어지면 고도에 따라 풍향이 반시계방향 회전(한기이류)함을 의미한다.", answer: "X", exp: "S자형은 시계방향 회전(Veering)=북반구 난기이류이며, 역S자형이 반시계방향(Backing)=한기이류입니다." },
      { id: "q-p32-3", type: "mcq", noteRef: "ref-p32-dop", q: "우박→지면→우박의 3중 산란으로 대형 우박 코어(>60 dBZ) 후방에 나타나는 가늘고 긴 허위 에코는?", choices: ["삼체산란 스파이크(TBSS)", "갈고리 에코(Hook Echo)", "보우에코(Bow Echo)", "밝은 띠(Bright Band)"], answer: 0, exp: "TBSS는 대형 습윤 우박 존재의 확실한 증거로, 낮은 반사도(15~25 dBZ)·낮은 V_r·높은 σ_v를 보입니다." }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3.3 대기복사학 및 기상위성 기초 [추록 5.3 대량 기출 통합]
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-phys-33",
    track: "phys",
    chapterNo: 3,
    subject: "물리기상학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 물리기상학 서브노트",
    chapterTitle: "■ 제3장 레이더 및 위성 기상학 — 3.3 대기복사학 및 기상위성 기초",
    title: "3.3 대기복사·기상위성 기초",
    subtitle: "흑체 4법칙·B_ν(T) [2014] · 레일라이 편광 [2021] · RTE · 태양기하학 [2022] · 회색체·수평판 [2023·2025] · GK-2A",
    unitWeight: 15,
    planMatchKeywords: ["물리기상학", "복사", "플랑크", "레일라이", "복사평형", "GK-2A"],
    pastExams: [
      { grade: "5급", year: "'25", label: "비흑체 수평판 복사평형", examId: "phys-ex-33-5a" },
      { grade: "5급", year: "'24", label: "지구-태양 거리 δR에 따른 T_E 변동 증명", examId: "phys-ex-33-5b" },
      { grade: "5급", year: "'23", label: "회색체(ε<1) 1층 대기 복사평형 모형", examId: "phys-ex-33-5c" },
      { grade: "5급", year: "'22", label: "태양 천정각·일출 시간각·낮의 길이", examId: "phys-ex-33-5d" }
    ],
    topics: [
      {
        id: "t-p33-1",
        title: "3.3.1 흑체복사 4법칙·B_ν(T) [2014] 및 3.3.2 산란 편광 [2021]·복사전달(RTE)",
        items: [
          {
            id: "ref-p33-planck",
            heading: "① 플랑크(B_λ, B_ν)·빈·스테판-볼츠만·키르히호프 및 레일라이 편광",
            definition: "태양복사(단파, $0.1\\sim 4\\,\\mu\\mathrm{m}$, 최대 $0.5\\,\\mu\\mathrm{m}$)와 지구복사(장파, $4\\sim 100\\,\\mu\\mathrm{m}$, 최대 $10\\,\\mu\\mathrm{m}$)는 약 $4\\,\\mu\\mathrm{m}$ 경계로 분리된다(단, $3.7\\sim 3.9\\,\\mu\\mathrm{m}$ 주간 혼재). 등방성 복사에서 $F_\\lambda = \\pi I_\\lambda$.",
            equations: [
              {
                latex: "B_\\lambda(T) = \\frac{2hc^2}{\\lambda^5[\\exp(hc/(\\lambda k_B T))-1]}, \\qquad B_\\nu(T) = \\frac{2h\\nu^3}{c^2[\\exp(h\\nu/(k_B T))-1]} \\xrightarrow{x\\ll 1} \\frac{2\\nu^2 k_B T}{c^2}\\propto T",
                variables: "[추록 5.3 · 2014 기출] B_\\nu(T)|d\\nu|=B_\\lambda(T)|d\\lambda|, |d\\lambda/d\\nu|=c/\\nu^2 변환 및 장파 극한 레일라이-진스 법칙 유도"
              },
              {
                latex: "\\lambda_{\\max} T = 2898\\,\\mu\\mathrm{m}\\cdot\\mathrm{K}, \\qquad E = \\sigma T^4\\;(\\sigma=5.67\\times 10^{-8}\\,\\mathrm{W\\,m^{-2}\\,K^{-4}}), \\qquad \\varepsilon_\\lambda = \\alpha_\\lambda",
                variables: "빈의 변이 법칙 · 스테판-볼츠만 법칙 · 키르히호프 법칙(LTE)"
              },
              {
                latex: "I(\\Theta) \\propto \\lambda^{-4}(1 + \\cos^2\\Theta), \\qquad I_\\lambda(z)=I_\\lambda(\\infty)e^{-\\tau/\\mu}, \\qquad \\mu\\frac{dI_\\nu}{d\\tau}=I_\\nu - B_\\nu(T)",
                variables: "[추록 5.3 · 2021 기출] 레일라이 산란 편광(I_\\perp 무관, I_\\parallel\\propto\\cos^2\\Theta → \\Theta=90^\\circ에서 100% 직선편광) · 비어-람베르트 · 슈바르츠실트 식"
              }
            ],
            mechanisms: [
              "▶ **대기의 창**: 가시(0.4~0.7), 단파적외(3.5~4.0), 적외창(8~12, 특히 10.5~12.5 $\\mu\\mathrm{m}$). 온실 흡수대: $\\mathrm{H_2O}$(6.3, 18↑), $\\mathrm{CO_2}$(4.3, 15), $\\mathrm{O_3}$(9.6 $\\mu\\mathrm{m}$).",
              "▶ **위성 적외 RTE & 가중함수**: $I_\\nu(0)=\\varepsilon_\\nu B_\\nu(T_s)\\mathcal{T}_\\nu(p_s)+\\int_{p_s}^0 B_\\nu[T(p)](\\partial\\mathcal{T}_\\nu/\\partial p)\\,dp$, 가중함수 $W_\\nu(p)=\\partial\\mathcal{T}_\\nu/\\partial\\ln p$."
            ]
          }
        ]
      },
      {
        id: "t-p33-2",
        title: "3.3.3 태양 기하학 [2022] · 회색체·수평판·δR 증명 [2014~2025] · Manabe–Strickler",
        items: [
          {
            id: "ref-p33-eq",
            heading: "① 태양 천정각·낮의 길이, 회색체 1층 대기, 비흑체 수평판 및 복사 가열률",
            equations: [
              {
                latex: "\\cos\\theta_z = \\sin\\phi\\sin\\delta + \\cos\\phi\\cos\\delta\\cos\\omega, \\qquad \\cos\\omega_s = -\\tan\\phi\\tan\\delta, \\qquad D = \\frac{24}{\\pi}\\cos^{-1}(-\\tan\\phi\\tan\\delta)\\,[\\mathrm{hr}]",
                variables: "[추록 5.3 · 2022 기출] 위도 \\phi, 적위 \\delta(\\pm 23.5^\\circ), 시간각 \\omega(15^\\circ/hr). 백야: |\\phi+\\delta|\\ge 90^\\circ / 극야: -\\tan\\phi\\tan\\delta\\ge +1"
              },
              {
                latex: "T_s = \\left(\\frac{2}{2-\\varepsilon}\\right)^{1/4} T_e, \\quad T_a = \\left(\\frac{1}{2-\\varepsilon}\\right)^{1/4} T_e, \\qquad T_{\\text{plate}} = \\left(\\frac{\\alpha_s S\\cos\\theta_z}{\\varepsilon_L\\sigma}+\\frac{F_\\downarrow}{\\sigma}\\right)^{1/4}",
                variables: "[2014·2023] 회색체(\\varepsilon<1) 1층 대기(\\varepsilon=1이면 T_s=2^{1/4}T_e\\approx 303\\,\\mathrm{K}) · [2025] 비흑체 수평판 복사평형"
              },
              {
                latex: "\\frac{\\delta T_E}{T_E} = -\\frac{1}{2}\\frac{\\delta R}{R}, \\qquad \\frac{\\partial T}{\\partial t} = -\\frac{1}{\\rho c_p}\\frac{\\partial F_{\\mathrm{net}}}{\\partial z} = \\frac{g}{c_p}\\frac{\\partial F_{\\mathrm{net}}}{\\partial p}",
                variables: "[2024] S_0\\propto R^{-2}, T_E\\propto R^{-1/2} (\\delta R/R=\\pm 3.5\\% \\implies \\delta T_E\\approx\\mp 4.5\\,\\mathrm{K}) · [2015] 복사 가열/냉각률"
              }
            ],
            mechanisms: [
              "▶ **복사-대류 평형 (Manabe & Strickler, 1964)**: 순수 복사평형은 지표 고온·하층 초단열로 불안정 → 대류 열수송이 감률을 약 $6.5\\,\\mathrm{K\\,km^{-1}}$로 조정. **오존 소멸 시** 성층권 자외선 흡수 소실로 기온역전 소멸·계속 냉각.",
              "▶ **연평균 복사 수지 (입사 100)**: 반사 30(구름 20+산란 6+지표 4), 대기 흡수 20, 지표 흡수 50. 지표(+30)→대기(−30) 현열(7)+잠열(23) 수송."
            ]
          }
        ]
      },
      {
        id: "t-p33-3",
        title: "3.3.4 기상위성 궤도, COMS vs GK-2A [추록 5.3] 및 자료 처리 단계",
        items: [
          {
            id: "ref-p33-sat",
            heading: "① 정지궤도(GEO) vs 극궤도(LEO), COMS→GK-2A 대응 및 Level 0~2",
            tables: [
              {
                title: "COMS(천리안1호, 5채널) vs GK-2A(천리안2A호, 16채널, 동경 128.2°)",
                headers: ["채널군", "COMS (5채널)", "GK-2A AMI (16채널)"],
                rows: [
                  ["가시 (VIS)", "$0.675\\,\\mu\\mathrm{m}$", "$0.47, 0.51, \\mathbf{0.64\\,(0.5\\,\\mathrm{km})}, 0.86\\,\\mu\\mathrm{m}$ (RGB 구현)"],
                  ["근적외 (NIR)", "-", "$1.38\\,\\mu\\mathrm{m}$(권운), $1.6\\,\\mu\\mathrm{m}$(눈/얼음·구름 상변화)"],
                  ["단파적외 (SWIR)", "$3.75\\,\\mu\\mathrm{m}$", "$3.8\\,\\mu\\mathrm{m}$ (야간 안개·산불)"],
                  ["수증기 (WV)", "$6.75\\,\\mu\\mathrm{m}$", "$6.3, 6.9, 7.3\\,\\mu\\mathrm{m}$ (상·중·하층)"],
                  ["적외창·기타", "$10.8, 12.0\\,\\mu\\mathrm{m}$", "$8.7, 10.5, 11.2, 12.3\\,\\mu\\mathrm{m}$ + $9.6$($\\mathrm{O_3}$) + $13.3$($\\mathrm{CO_2}$)"]
                ]
              }
            ],
            mechanisms: [
              "▶ **관측 주기**: GK-2A 전구(FD) 10분, 한반도(LA) 2분 고속 관측. GEO(35,786 km, 24h) vs LEO(700~850 km, ~100분).",
              "▶ **전처리 단계**: Level 0(원시) → **Level 1A(방사보정: DC→복사휘도/반사도/휘도온도)** → **Level 1B(기하보정/INR: 위·경도 격자 재배열)** → Level 2(52종+ 기상산출물).",
              "▶ **광학두께·Schwarzschild·Rayleigh-Jeans** [11/13/14/19/26-5P]: $\\alpha+\\tau+\\rho=1$(불투명 $\\varepsilon=1-\\rho$), 광학두께 $\\tau$($\\mathcal{T}=e^{-\\tau/\\mu},\\alpha=1-e^{-\\tau/\\mu}$), Schwarzschild $\\mu dI/d\\tau=-I+B$(대기창 SST/LST). Rayleigh-Jeans $B_\\lambda\\approx2ckT/\\lambda^4\\Rightarrow T_b=\\varepsilon T_s e^{-\\tau}+T_a(1-e^{-\\tau})$.",
              "▶ **크기 파라미터($x=2\\pi r/\\lambda$)·보웬비** [09/11/21/22/24-5P]: $x\\ll1$ 레일리($\\lambda^{-4}$·하늘/석양), $x\\sim1$–50 미(흰구름), $x\\gg1$ 기하광학; 보웬비 $B=H/LE$(건조>1, 해양·산림<1); 태양상수 $S_0$=1361W/m²·알베도 0.3·남중고도 $h=90^\\circ-|\\phi-\\delta|$."
            ]
          }
        ]
      }
    ],
    questions: [
      { id: "q-p33-1", type: "mcq", noteRef: "ref-p33-planck", q: "[2021 5급 기출] 비편광 입사광의 레일라이 산란에서 산란광이 100% 직선편광되는 산란각(Θ)은?", choices: ["90°", "0°", "180°", "45°"], answer: 0, exp: "평행성분 I_∥ ∝ cos²Θ이므로 Θ=90°에서 I_∥=0이 되어 수직성분 I_⊥만 남는 100% 직선편광이 됩니다." },
      { id: "q-p33-2", type: "ox", noteRef: "ref-p33-eq", q: "[2024 5급 기출] 지구-태양 거리(R)가 +3.5% 증가하면 복사평형온도(T_E)는 약 +1.75% 상승한다.", answer: "X", exp: "δT_E/T_E = -(1/2)(δR/R) 이므로 R이 +3.5% 증가하면 T_E는 약 -1.75%(약 -4.5 K) 하강합니다." },
      { id: "q-p33-3", type: "mcq", noteRef: "ref-p33-sat", q: "천리안 2A호(GK-2A) 전처리 중 디지털 카운트(DC)를 복사휘도·휘도온도로 변환하는 단계는?", choices: ["Level 1A (방사보정)", "Level 0 (원시자료)", "Level 1B (기하보정)", "Level 2 (기상산출물)"], answer: 0, exp: "방사보정이 Level 1A, 자세·궤도 오차 보정 및 투영 재배열이 Level 1B입니다." },
      { id: "q-p33-4", type: "essay", noteRef: "ref-p33-eq", q: "[2014·2023·2025 5급 기출] 회색체(ε<1) 1층 대기 복사평형 모형에서 T_s와 T_a를 T_e로 표현 유도하고, 단파 흡수율 α_s·장파 방출률 ε_L인 비흑체 수평판의 평형온도식을 도출하시오.", answer: "1) 대기: εσT_s⁴=2εσT_a⁴ → T_s⁴=2T_a⁴. 지표: F_0+εσT_a⁴=σT_s⁴ → T_s=[2/(2-ε)]^(1/4)T_e, T_a=[1/(2-ε)]^(1/4)T_e.\n2) 수평판: α_s S cosθ_z + ε_L F_↓ = ε_L σ T⁴ → T = [α_s S cosθ_z/(ε_L σ) + F_↓/σ]^(1/4).", rubric: ["회색체 대기층·지표면 복사평형 연립식을 정확히 세웠는가?", "T_s=[2/(2-ε)]^(1/4)T_e 및 ε=1 극한을 확인했는가?", "비흑체 수평판 에너지 수지식을 세웠는가?", "변수(α_s, ε_L, θ_z, F_↓) 정의를 명시했는가?"] }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3.4 기상위성 산출물 및 기상현상 탐지
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-phys-34",
    track: "phys",
    chapterNo: 3,
    subject: "물리기상학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 물리기상학 서브노트",
    chapterTitle: "■ 제3장 레이더 및 위성 기상학 — 3.4 기상위성 산출물 및 기상현상 탐지",
    title: "3.4 기상위성 산출물·탐지",
    subtitle: "CMDPS 구름분석 · 복사비율법 · AMV 고도할당 5법 · 수증기영상 · 3.8μm 산불 [2017] · 안개·황사 · Dvorak · NDSI",
    unitWeight: 11,
    planMatchKeywords: ["물리기상학", "위성", "AMV", "Dvorak", "산불", "황사", "NDSI"],
    pastExams: [
      { grade: "5급", year: "'17", label: "3.8μm 단파적외 산불 탐지 원리", examId: "phys-ex-34-5a" },
      { grade: "5급", year: "'22", label: "AMV 고도할당 5법·복사비율법·수증기영상", examId: "phys-ex-34-5b" },
      { grade: "7급", year: "'23", label: "야간 안개(DCD)·황사(BTD)·NDSI", examId: "phys-ex-34-7a" }
    ],
    topics: [
      {
        id: "t-p34-1",
        title: "3.4.1 구름분석 · 3.4.2 AMV 고도할당 5법·가강수량·위성 강우강도",
        items: [
          {
            id: "ref-p34-amv",
            heading: "① 복사 비율법, AMV 고도할당 5가지 방법 [추록 5.3] 및 수증기 영상 역학",
            equations: [
              {
                latex: "\\frac{R_{m2}-R_{\\mathrm{clear2}}}{R_{m1}-R_{\\mathrm{clear1}}} \\approx \\frac{R_{\\mathrm{op2}}(p)-R_{\\mathrm{clear2}}}{R_{\\mathrm{op1}}(p)-R_{\\mathrm{clear1}}}, \\qquad u = \\frac{\\Delta x}{\\Delta t},\\; v = \\frac{\\Delta y}{\\Delta t}",
                variables: "반투명 권운 복사비율법(\\varepsilon_2/\\varepsilon_1\\approx 1 가정 시 운량 N·방출률 \\varepsilon 소거)"
              }
            ],
            mechanisms: [
              "▶ **[추록 5.3] AMV 고도할당 5가지 방법**: 구름 표적 = **EBBT**(상당흑체온도), **IR/WV Intercept**(수증기-적외 교차법), **STC**(반투명 구름 수정) / 청천 수증기 표적 = **NTC**(정규화된 총기여), **NTCC**(정규화된 총 누적기여) + **650 hPa 이하 하층운 운저보정**. 동적 추적영역으로 오추적·강풍 실패 동시 해결.",
              "▶ **[추록 5.3] 수증기 영상(6.3~6.9 μm) 종관 역학**: 어두운 영역(고휘도온도)=중·상층 건조 침강역 = **대류권계면 하강 및 양(+)의 PV 이상**. 명암 경계 = **300 hPa 제트핵**. 태풍 북서쪽 건조역 침입 및 **CMB**(Current Moisture Band) = 태풍 전향 예측 핵심.",
              "▶ **CMDPS 강우강도 융합**: 정지궤도 IR(고시간해상도) + 극궤도 MW/SSM-I(직접 관측 정확도) LUT 결합. 여름철 온난강우는 IR·MW 모두 과소추정 한계."
            ]
          }
        ]
      },
      {
        id: "t-p34-2",
        title: "3.4.3 안개·황사·산불 탐지 [2017] · 3.4.4 Dvorak·SST/LST·NDSI",
        items: [
          {
            id: "ref-p34-detect",
            heading: "① 채널차(DCD·BTD·산불 3.8μm), Dvorak 기법 및 분할창·NDSI",
            equations: [
              {
                latex: "T_s \\approx T_{b1} + \\eta(T_{b1} - T_{b2}), \\qquad \\mathrm{NDSI} = \\frac{R_{0.55-0.64} - R_{1.6}}{R_{0.55-0.64} + R_{1.6}}",
                variables: "분할창 SST/LST(수증기 연속흡수 보정) · 정규적설지수 NDSI(눈·얼음은 1.6\\,\\mu\\mathrm{m}에서 강흡수로 어두움)"
              }
            ],
            tables: [
              {
                title: "위성 채널차 현상 탐지 총정리 (시험 최빈출)",
                headers: ["탐지 대상", "핵심 신호 / 부호", "물리적 원인"],
                rows: [
                  ["야간 안개 (DCD)", "$T_{b,10.8} - T_{b,3.8} > 0$ (2~6 K+)", "작은 수적($5\\sim 10\\,\\mu\\mathrm{m}$)에서 $\\varepsilon_{3.8} < \\varepsilon_{10.8}$ (주간 태양광 혼입 불가)"],
                  ["황사 (BTD)", "$T_{b,10.8} - T_{b,12.0} < 0$ (음수)", "규산염 광물이 $10.8$에서 더 강하게 흡수(**역전 현상**)"],
                  ["산불 [2017 기출]", "$T_{b,3.8} - T_{b,11} \\gg 0$ (극대 양수)", "산불($500\\sim 1000\\,\\mathrm{K}$) $\\lambda_{\\max}=3\\sim 6\\,\\mu\\mathrm{m}$ + 플랑크 비선형성"],
                  ["청천 가강수량 (TPW)", "$T_{b,10.8} - T_{b,12.0} > 0$ (클수록 다습)", "$12.0\\,\\mu\\mathrm{m}$의 수증기 연속흡수가 $10.8$보다 강함"]
                ]
              }
            ],
            mechanisms: [
              "▶ **Dvorak 태풍 분석**: 중심(Eye/Curved Band/CDO/Shear) → DT·MET·PT → T-number → **CI-number**(쇠퇴기에는 바람·기압 약화가 6~12시간 지연되어 **CI > T** 유지).",
              "▶ **SST vs LST**: 해수면 방출률($\\varepsilon\\approx 0.99$) 균일 → 정확도 높음 / 육지 방출률 시공간 변동 극심 → 정확한 $\\varepsilon$ 추정 핵심. 미제거 구름은 SST·LST 체계적 과소추정.",
              "▶ **황사 BTD & 3.5~4μm 대기창 비교** [12-5P-03][15-5P-02]: 황사(규산염)는 $10.8\\,\\mu\\mathrm{m}$ 흡수가 $12.0\\,\\mu\\mathrm{m}$보다 커 $\\mathrm{BTD}=T_{10.8}-T_{12.0}<0$(구름 $\\ge 0$). 단파적외 대기창($3.5\\sim 4\\,\\mu\\mathrm{m}$)은 $10\\sim 12\\,\\mu\\mathrm{m}$ 대비 야간 하층운·안개 탐지 유리하나 주간 태양반사 혼입 주의."
            ]
          }
        ]
      }
    ],
    questions: [
      { id: "q-p34-1", type: "mcq", noteRef: "ref-p34-detect", q: "[2017 5급 기출] 화소 일부만 산불이 타더라도 3.8 μm 휘도온도가 11 μm보다 훨씬 높게 상승하는 핵심 원인은?", choices: ["빈의 변이법칙(λ_max=3~6 μm)과 플랑크 함수의 강한 비선형성", "수증기 연속흡수 역전 현상", "황사 규산염 광물의 선택 흡수", "빙정의 1.6 μm 강흡수"], answer: 0, exp: "500~1000 K의 고온 산불은 단파적외(3.8 μm) 부근에서 플랑크 복사휘도가 폭발적으로 증가합니다." },
      { id: "q-p34-2", type: "ox", noteRef: "ref-p34-detect", q: "황사 영역에서는 적외 분할창 차이(T_b,10.8 - T_b,12.0)가 양(+)의 값을 나타낸다.", answer: "X", exp: "규산염 광물이 10.8 μm에서 12.0 μm보다 더 강하게 흡수하므로 음(-)의 값(역전 현상)이 나타납니다." },
      { id: "q-p34-3", type: "mcq", noteRef: "ref-p34-amv", q: "수증기 영상(6.3~6.9 μm)에서 어두운 영역(고휘도온도)의 종관 역학적 의미는?", choices: ["중·상층 건조 침강역 및 양(+)의 PV 이상", "강한 대류상승역 및 습윤역", "하층 복사안개 정체역", "적란운 모루구름"], answer: 0, exp: "건조 침강역은 대류권계면 하강 및 양(+)의 위치소용돌이도(PV) 이상과 일치하며, 밝고 어두운 경계는 300 hPa 제트핵입니다." }
    ]
  }
];
