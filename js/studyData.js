/**
 * HSPC Corp. 5급 공채 학습 트랙 & 통합 커리큘럼 허브
 * - SUBNOTES_CONST (헌법 1회독 2.5→2.6~2.7→3.1~3.5 + 2회독 핵심판례)
 * - SUBNOTES_MET (기상직 2차 규격 서브노트 + A 방식 서술형 루브릭)
 * - PSAT 약점 드릴 + 5급 헌법 기출(250) + 기상학 기출 DB(1,560)
 */
window.HSPC = window.HSPC || {};

window.HSPC.STUDY_TRACKS = [
  { id: "const_r1", name: "헌법 1회독 (2.5→3.5)", badge: "단권화→기출",   color: "#2563eb", desc: "2.5 청구권적 기본권(54단위) → 2.6~2.7 사회적 기본권·의무 → 3.1~3.5 통치구조 1회독 완결" },
  { id: "dyn",      name: "기상역학 (2차)",        badge: "5장 15단원·기출직결", color: "#0f766e", desc: "통합본 목차 1.1~5.3 전 15단원 고밀도 서브노트(각주 유도 완결) → 9·7·임용·5급 검수 기출 실전" },
  { id: "phys",     name: "물리기상학 (2차)",      badge: "서브노트→서술", color: "#7c3aed", desc: "구름물리(Bulk/Bin) · 레이더/위성기상학 서브노트 → 서술형 인출 & 4항목 루브릭 채점" },
  { id: "fcst",     name: "일기분석및예보법 (2차)", badge: "서브노트→서술", color: "#0284c7", desc: "수치예보 자료동화(3D/4D-Var) · MOS/PPM 통계후처리 서브노트 → 서술형 인출" },
  { id: "constdb",  name: "5급 헌법 기출 (250)",   badge: "17~26 10개년", color: "#1d4ed8", desc: "2017~2026년 5급 공채 헌법 250문항 전수 수록 · 연도별/단원별 실전 풀이" },
  { id: "pastdb",   name: "기상학 기출 DB (1,560)", badge: "9·7·5급 전범위", color: "#0f172a", desc: "기출문제_DB.xlsx 전체 1,560문항(9급·7급·5급) 과목·난이도별 집중 드릴" }
];

window.HSPC.PSAT_UNITS = [
  {
    id: "u-psat-data",
    track: "psat",
    subject: "PSAT",
    docHeader: "[5급 공개경쟁채용시험 1차 - PSAT] 자료해석 약점 보완 노트",
    chapterTitle: "■ 자료해석 고속 계산 · 판단 함정 보완",
    title: "자료해석 계산·판단 드릴",
    subtitle: "가비의 리 · 증가율 근사 · 시소 가중평균 · 판단함정",
    unitWeight: 3,
    planMatchKeywords: ["자료", "약점", "오답"],
    topics: [
      {
        id: "t-pd-1",
        title: "1) 5초 컷 고속 계산 3대 공식 & 판단 함정",
        items: [
          {
            id: "ref-pd-1",
            heading: "① 분수 비교(가비의 리) · 연속 증가율 · 시소 가중평균",
            equations: [
              {
                latex: "\\frac{A}{B} < \\frac{a}{b} \\iff \\frac{A}{B} < \\frac{A+a}{B+b}, \\qquad r_{\\text{total}} = a + b + \\frac{ab}{100}\\,(\\%)",
                variables: "A/B: 기준 분수, a/b: 증가분 분수, a·b: 연속 연도 증가율(%)"
              }
            ],
            mechanisms: [
              "▶ 가중평균 시소: A집단(인원 $n_1$), B집단(인원 $n_2$)일 때 전체평균까지의 거리비는 {{$n_2 : n_1$}} (인원비의 역비).",
              "▶ 판단 함정 ①: {{비중 감소 ≠ 절대값 감소}} (전체 분모가 더 크게 증가하면 절대값이 늘어도 비중은 하락).",
              "▶ 판단 함정 ②: {{수출액·비중 동시 감소 ≠ 수입액 반드시 증가}} (수입액이 덜 감소해도 수출 비중은 하락)."
            ]
          }
        ]
      }
    ],
    questions: [
      { id: "pd-1", type: "mcq", noteRef: "ref-pd-1", q: "[분수 비교 5초 컷] 342 / 718 과 389 / 812 중 더 큰 값은?", choices: ["342 / 718", "389 / 812", "거의 같다"], answer: 1, exp: "증가분 +47/+94 = 0.50. 원래 분수 342/718 < 0.50 이므로 389/812가 무조건 더 큽니다." },
      { id: "pd-2", type: "mcq", noteRef: "ref-pd-1", q: "[증가율 근사] +12% 증가 후 다음 해 +15% 증가했다면 2년간 총 증가율은?", choices: ["27.0%", "28.8%", "30.2%", "25.4%"], answer: 1, exp: "12 + 15 + (12×15)/100 = 28.8%." },
      { id: "pd-3", type: "mcq", noteRef: "ref-pd-1", q: "[시소 가중평균] A집단 평균 72점(40명), B집단 평균 84점(20명)일 때 전체 평균은?", choices: ["78점", "76점", "80점", "75점"], answer: 1, exp: "인원비 2:1 → 거리비 1:2 → 72 + 4 = 76점." },
      { id: "pd-4", type: "ox", noteRef: "ref-pd-1", q: "전년 대비 수출액이 감소하고 전체 무역액 대비 수출액 비중도 감소했다면, 수입액은 반드시 증가하였다.", answer: "X", exp: "수출 -20%, 수입 -5%여도 수출액과 비중 모두 감소합니다." }
    ]
  },
  {
    id: "u-psat-logic",
    track: "psat",
    subject: "PSAT",
    docHeader: "[5급 공개경쟁채용시험 1차 - PSAT] 언어논리·상황판단 약점 보완",
    chapterTitle: "■ 논리퀴즈 등가공식 · 2027 차등배점 전략",
    title: "논리퀴즈 · 차등배점 전략",
    subtitle: "대우/드모르간 + 1.5/2.5/3.5점 ROI 시간 배분",
    unitWeight: 3,
    planMatchKeywords: ["논리", "차등배점", "약점"],
    topics: [
      {
        id: "t-pl-1",
        title: "1) 논리퀴즈 필수 등가 & 차등배점 운영",
        items: [
          {
            id: "ref-pl-1",
            heading: "① 대우 · 드모르간 · 1.5/2.5/3.5점 시간 방어",
            mechanisms: [
              "▶ 대우: {{(P → Q) ≡ (~Q → ~P)}} / 드모르간: {{~(P ∨ Q) ≡ (~P ∧ ~Q)}}, {{~(P ∧ Q) ≡ (~P ∨ ~Q)}}.",
              "▶ 차등배점제(1.5 / 2.5 / 3.5점): 1.5점·2.5점 문항 실수 0개 방어가 최우선. 3.5점 고난도 문항은 {{3분 초과 시 즉시 넘겨}} 후반부 저·중난도 문항을 확보."
            ]
          }
        ]
      }
    ],
    questions: [
      { id: "pl-1", type: "mcq", noteRef: "ref-pl-1", q: "'A→B'와 '~B→C'가 참일 때, '~C'가 참이면 반드시 참인 것은?", choices: ["A", "B", "~A", "~B"], answer: 1, exp: "~B→C의 대우는 ~C→B. 따라서 ~C이면 반드시 B입니다." },
      { id: "pl-2", type: "mcq", noteRef: "ref-pl-1", q: "차등배점제(1.5/2.5/3.5점)에서 기대점수를 극대화하는 시간 배분 전략은?", choices: ["3.5점 문항만 먼저 집중 공략한다.", "1.5/2.5점에서 실수를 없애고, 3.5점은 3분 초과 시 넘겨 후반 저·중난도 문항을 확보한다.", "모든 문항에 동일하게 2분씩 쓴다."], answer: 1, exp: "3.5점 1문제에 5분 쓰다 후반 1.5+2.5점(4.0점)을 날리는 것을 막아야 합니다." },
      { id: "pl-3", type: "ox", noteRef: "ref-pl-1", q: "'갑이 합격하거나 을이 합격한다(P∨Q)'의 부정은 '갑이 불합격하거나 을이 불합격한다(~P∨~Q)'이다.", answer: "X", exp: "드모르간 법칙: ~(P∨Q) ≡ ~P ∧ ~Q ('갑과 을 모두 불합격')." }
    ]
  }
];

window.HSPC.STUDY_UNITS = [
  ...(window.HSPC.SUBNOTES_CONST || []).filter((u) => u.track === "const_r1"),
  ...(window.HSPC.SUBNOTES_DYN_CH1 || []),
  ...(window.HSPC.SUBNOTES_DYN_CH2 || []),
  ...(window.HSPC.SUBNOTES_DYN_CH3 || []),
  ...(window.HSPC.SUBNOTES_DYN_CH4 || []),
  ...(window.HSPC.SUBNOTES_DYN_CH5 || []),
  ...(window.HSPC.SUBNOTES_MET || []).filter((u) => u.track !== "dyn")
];
