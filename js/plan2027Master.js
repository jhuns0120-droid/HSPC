/**
 * HSPC Corp. 2027 Master Cascade Plan (seed v13 · Plan-Fix-2 SSOT 1:1)
 * - Canonical YYYY-WW metadata exported via window.HSPC.WEEK_META_2027
 * - ZERO estPages on all div !== "rnd" items (media -> estVideos/estMinutes, fin -> finType/estMinutes, hc -> targetVolumeKg, infra -> estMinutes)
 * - Global unique IDs (zero cross-week reuse), 100% parent-child pillar match, zero orphan month nodes
 * - Future weeks (startDate > "2026-12-30") include tier: "required" | "optional", R&D 1단위 = 10분, required <= 90단위
 */
window.HSPC = window.HSPC || {};
window.HSPC.PLAN_MASTER_VERSION = 13;

window.HSPC.PLAN_V11_SPLIT_IR_MAP = {
  "w2653-ir": ["w2653-ir-w", "w2653-ir-m", "w2653-ir-q", "w2653-ir-y"],
  "w2701-4ir": ["w2701-4ir-w", "w2701-4ir-m"],
  "w2702-4ir": ["w2702-4ir-w", "w2702-4ir-m"],
  "w2703-5ir": ["w2703-5ir-w", "w2703-5ir-m", "w2703-5ir-q"],
  "w2704-4ir": ["w2704-4ir-w", "w2704-4ir-m"],
  "w2705-4ir": ["w2705-4ir-w", "w2705-4ir-m"],
  "w2706-5ir": ["w2706-5ir-w", "w2706-5ir-m", "w2706-5ir-q"],
  "w2707-4ir": ["w2707-4ir-w", "w2707-4ir-m"],
  "w2708-4ir": ["w2708-4ir-w", "w2708-4ir-m"],
  "w2709-5ir": ["w2709-5ir-w", "w2709-5ir-m", "w2709-5ir-q"],
  "w2710-4ir": ["w2710-4ir-w", "w2710-4ir-m"],
  "w2711-4ir": ["w2711-4ir-w", "w2711-4ir-m"],
  "w2712-5ir": ["w2712-5ir-w", "w2712-5ir-m", "w2712-5ir-q", "w2712-5ir-y"]
};

window.HSPC.HABIT_TRACKER_DEFS = [
  // 자동 연동 습관 (7개 — dailyRecords에서 이번 주 일~토 자동 집계)
  { id: "hb-prot",  pillarId: 4, div: "hc",    title: "단백질 체중 2배",   mode: "auto", autoKey: "protein2x",  routineKey: null, mandalaId: "p4-6", desc: "일간 단백질 136g+ (체중 × 1.8g 이상 충족)" },
  { id: "hb-carb",  pillarId: 4, div: "hc",    title: "탄수화물 잘 챙기기", mode: "auto", autoKey: "carbTarget", routineKey: null, mandalaId: "p4-5", desc: "일간 탄수화물 가이던스 80%+ 충족 (이번 주 일~토)" },
  { id: "hb-fat",   pillarId: 4, div: "hc",    title: "지방 20-30%",        mode: "auto", autoKey: "fatRange",   routineKey: null, mandalaId: "p4-7", desc: "총 섭취 칼로리 중 지방 비중 20~35% (이번 주 일~토)" },
  { id: "hb-sleep", pillarId: 5, div: "infra", title: "평균 7-9시간 수면",  mode: "auto", autoKey: "sleep79",    routineKey: null, mandalaId: "p5-2", desc: "일간 수면 420~540분 충족 (이번 주 일~토)" },
  { id: "hb-reg",   pillarId: 5, div: "infra", title: "수면 규칙성",        mode: "auto", autoKey: "sleepReg",   routineKey: null, mandalaId: "p5-1", desc: "주간 수면 규칙성 점수 ≥ 50점 방어" },
  { id: "hb-wake",  pillarId: 5, div: "infra", title: "기상시각 고정",      mode: "auto", autoKey: "wakeFixed",  routineKey: null, mandalaId: "p5-0", desc: "타임블럭 기상 시각 일정 유지 (이번 주 일~토)" },
  { id: "hb-nz",    pillarId: 6, div: "fin",   title: "Net Zero 달성",      mode: "auto", autoKey: "netZero",    routineKey: null, mandalaId: "p6-0", desc: "변동현금흐름(수입 - 변동지출) ≥ 0 방어" },

  // v10.0 루틴 스펙트럼 1:1 연동 습관 (6개 — 수동 1탭 토글)
  { id: "hb-supp-am",  pillarId: 3, div: "hc",    title: "기상 영양제",       mode: "manual", freq: "weekly_count", maxCount: 7, routineKey: "supp_am",    mandalaId: "p3-7", desc: "아르기닌+유산균+물 300ml (기상 루틴 07:00~08:00)" },
  { id: "hb-weigh",    pillarId: 4, div: "hc",    title: "공복 체중 측정",    mode: "manual", freq: "weekly_count", maxCount: 7, routineKey: "wake_weigh", mandalaId: "p4-0", desc: "매일 기상 직후 공복 체중 측정 및 기록" },
  { id: "hb-supp-brk", pillarId: 3, div: "hc",    title: "아침 영양제",       mode: "manual", freq: "weekly_count", maxCount: 7, routineKey: "supp_brk",   mandalaId: "p3-7", desc: "비타민+실리마린+오메가3 (아침 10:00~11:00)" },
  { id: "hb-supp-pm",  pillarId: 3, div: "hc",    title: "취침 크레아틴",     mode: "manual", freq: "weekly_count", maxCount: 7, routineKey: "supp_pm",    mandalaId: "p3-7", desc: "크레아틴 복용 (취침 루틴 22:00~24:00)" },
  { id: "hb-stock",    pillarId: 6, div: "fin",   title: "전일 주식 기록",    mode: "manual", freq: "weekly_count", maxCount: 5, routineKey: "wake_data",  mandalaId: "p6-2", desc: "기상 루틴 전일 주식 변동 기록 (한·미 휴장일 중립)" },
  { id: "hb-media",    pillarId: 7, div: "media", title: "미디어 작업 슬롯",  mode: "manual", freq: "weekly_count", maxCount: 7, routineKey: "bed_media",  mandalaId: "p7-7", desc: "취침 [미디어] 선택 체크 시 누적 (미체크 페널티 0)" },

  // 주간 단위 체크 습관 (4개 — 일~토 직접 1탭 토글)
  { id: "hb-bal",    pillarId: 1, div: "rnd",   title: "2차 병행비율 조절", mode: "manual", freq: "weekly_once",  routineKey: "hb-bal",    mandalaId: "p1-7", desc: "주 1회 — 1차·2차 학습 비중 밸런스 점검" },
  { id: "hb-cardio", pillarId: 3, div: "hc",    title: "유산소",            mode: "manual", freq: "weekly_count", maxCount: 5, routineKey: "hb-cardio", mandalaId: "p3-6", desc: "주간 유산소 수행 횟수 체크 (0~5회)" },
  { id: "hb-cheat",  pillarId: 5, div: "infra", title: "치팅/리피드 데이",  mode: "manual", freq: "weekly_once",  routineKey: "hb-cheat",  mandalaId: "p5-3", desc: "주 1회 — 계획된 리피드/치팅 데이 준수" },
  { id: "hb-off",    pillarId: 5, div: "infra", title: "공부 Off-day",      mode: "manual", freq: "weekly_once",  routineKey: "hb-off",    mandalaId: "p5-6", desc: "주 1회 — 번아웃 방지 완전 휴식일 확보 (offDays 1:1)" }
];

window.HSPC.WEEK_META_2027 = (function () {
  const meta = {};
  const addDays = (s, d) => {
    const dt = new Date(s + "T09:00:00");
    dt.setDate(dt.getDate() + d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  };
  const register = (planKey, canonicalKey, startDate, quarter, workoutCycle, workoutPhase, examProtectedMedia) => {
    meta[planKey] = {
      planKey,
      canonicalKey,
      startDate,
      endDate: addDays(startDate, 6),
      quarter,
      workoutCycle: workoutCycle || 0,
      workoutPhase: workoutPhase || "main",
      isDeload: workoutPhase === "deload",
      isFullRest: workoutPhase === "rest",
      examProtectedMedia: Boolean(examProtectedMedia)
    };
  };

  register("2026-12-W51", "2026-51W", "2026-12-13", "Q1", 0, "main", false);
  register("2026-12-W52", "2026-52W", "2026-12-20", "Q1", 0, "main", false);
  register("2026-12-W53", "2026-53W", "2026-12-27", "Q1", 0, "main", false);

  const slots = [
    ["2027-01-W1", 1, "Q1", 1, "deload", false],
    ["2027-01-W2", 2, "Q1", 1, "main", false],
    ["2027-01-W3", 3, "Q1", 1, "main", false],
    ["2027-01-W4", 4, "Q1", 1, "main", false],
    ["2027-02-W1", 5, "Q1", 1, "main", false],
    ["2027-02-W2", 6, "Q1", 1, "main", false],
    ["2027-02-W3", 7, "Q1", 2, "deload", true],
    ["2027-02-W4", 8, "Q1", 2, "rest", true],
    ["2027-03-W1", 9, "Q1", 2, "main", false],
    ["2027-03-W2", 10, "Q1", 2, "main", false],
    ["2027-03-W3", 11, "Q1", 2, "main", false],
    ["2027-03-W4", 12, "Q1", 2, "main", false],
    ["2027-03-W5", 13, "Q1", 2, "main", false],
    ["2027-04-W1", 14, "Q2", 3, "deload", false],
    ["2027-04-W2", 15, "Q2", 3, "main", false],
    ["2027-04-W3", 16, "Q2", 3, "main", false],
    ["2027-04-W4", 17, "Q2", 3, "main", false],
    ["2027-05-W1", 18, "Q2", 3, "main", false],
    ["2027-05-W2", 19, "Q2", 3, "main", false],
    ["2027-05-W3", 20, "Q2", 4, "deload", false],
    ["2027-05-W4", 21, "Q2", 4, "main", false],
    ["2027-06-W1", 22, "Q2", 4, "main", false],
    ["2027-06-W2", 23, "Q2", 4, "main", false],
    ["2027-06-W3", 24, "Q2", 4, "main", false],
    ["2027-06-W4", 25, "Q2", 4, "main", false],
    ["2027-06-W5", 26, "Q2", 4, "rest", false],
    ["2027-07-W1", 27, "Q3", 5, "deload", true],
    ["2027-07-W2", 28, "Q3", 5, "main", true],
    ["2027-07-W3", 29, "Q3", 5, "main", true],
    ["2027-07-W4", 30, "Q3", 5, "rest", false],
    ["2027-08-W1", 31, "Q3", 5, "main", false],
    ["2027-08-W2", 32, "Q3", 5, "main", false],
    ["2027-08-W3", 33, "Q3", 5, "main", false],
    ["2027-08-W4", 34, "Q3", 6, "deload", false],
    ["2027-09-W1", 35, "Q3", 6, "main", false],
    ["2027-09-W2", 36, "Q3", 6, "main", false],
    ["2027-09-W3", 37, "Q3", 6, "main", false],
    ["2027-09-W4", 38, "Q3", 6, "main", false],
    ["2027-09-W5", 39, "Q3", 6, "main", false],
    ["2027-10-W1", 40, "Q4", 7, "deload", false],
    ["2027-10-W2", 41, "Q4", 7, "main", false],
    ["2027-10-W3", 42, "Q4", 7, "main", false],
    ["2027-10-W4", 43, "Q4", 7, "main", false],
    ["2027-11-W1", 44, "Q4", 7, "main", false],
    ["2027-11-W2", 45, "Q4", 7, "main", false],
    ["2027-11-W3", 46, "Q4", 8, "deload", false],
    ["2027-11-W4", 47, "Q4", 8, "main", false],
    ["2027-12-W1", 48, "Q4", 8, "main", false],
    ["2027-12-W2", 49, "Q4", 8, "main", false],
    ["2027-12-W3", 50, "Q4", 8, "main", false],
    ["2027-12-W4", 51, "Q4", 8, "main", false],
    ["2027-12-W5", 52, "Q4", 8, "rest", false]
  ];
  slots.forEach(([pk, wn, q, cyc, phase, prot]) => {
    register(pk, `2027-${String(wn).padStart(2, "0")}W`, addDays("2027-01-03", (wn - 1) * 7), q, cyc, phase, prot);
  });
  return meta;
})();

window.HSPC.create2027MasterCascade = function () {
  const PILLAR_DIV = { 1: "rnd", 2: "rnd", 3: "hc", 4: "hc", 5: "infra", 6: "fin", 7: "media", 8: "infra" };
  const q = (id, pillarId, text, extra) => Object.assign({ id, pillarId, div: PILLAR_DIV[pillarId], text, done: false, parentId: null }, extra || {});
  const m = (id, pillarId, text, parentId, extra) => Object.assign({ id, pillarId, div: PILLAR_DIV[pillarId], text, done: false, parentId }, extra || {});

  // R&D만 estPages 허용; 비-R&D(hc/fin/media/infra)는 estPages 완전 제거
  const wr = (id, pillarId, text, parentId, estPages, dayHint, extra) => Object.assign({
    id, pillarId, div: "rnd", text, done: false, parentId,
    estPages: Number(estPages) || 0,
    dayHint: dayHint || ""
  }, extra || {});
  const wf = (id, text, parentId, finType, estMinutes, dayHint, extra) => Object.assign({
    id, pillarId: 6, div: "fin", text, done: false, parentId,
    finType: finType || "ops",
    estMinutes: Number(estMinutes) || 20,
    dayHint: dayHint || ""
  }, extra || {});
  const wm = (id, text, parentId, estVideos, estMinutes, dayHint, extra) => Object.assign({
    id, pillarId: 7, div: "media", text, done: false, parentId,
    estVideos: Number(estVideos) || 1,
    estMinutes: Number(estMinutes) || 90,
    dayHint: dayHint || "월"
  }, extra || {});
  const wi = (id, pillarId, text, parentId, estMinutes, dayHint, extra) => Object.assign({
    id, pillarId, div: "infra", text, done: false, parentId,
    estMinutes: Number(estMinutes) || 30,
    dayHint: dayHint || "토"
  }, extra || {});
  const wh = (id, pillarId, text, parentId, estMinutes, dayHint, extra) => Object.assign({
    id, pillarId, div: "hc", text, done: false, parentId,
    estMinutes: Number(estMinutes) || 15,
    dayHint: dayHint || "월"
  }, extra || {});

  // 주간 5분할 운동 카드 (estPages 없음 · 디로딩 시 6,750kg = 67.5%)
  const makeWorkoutWeek = (prefix, parentId, tag) => {
    const isDeload = tag && String(tag).includes("디로딩");
    const suf = isDeload ? " (디로딩)" : "";
    const vol = isDeload ? 6750 : 10000;
    const phase = isDeload ? "deload" : "main";
    const mkWo = (id, label, day) => ({
      id, pillarId: 3, div: "hc", text: label, done: false, parentId,
      targetVolumeKg: vol, workoutPhase: phase, dayHint: day
    });
    return [
      mkWo(`${prefix}-wo1`, `Pull${suf}`, "월"),
      mkWo(`${prefix}-wo2`, `Push${suf}`, "화"),
      mkWo(`${prefix}-wo3`, `Legs${suf}`, "수"),
      mkWo(`${prefix}-wo4`, `Upper${suf}`, "금"),
      mkWo(`${prefix}-wo5`, `Lower${suf}`, "토")
    ];
  };

  const makePartTime = (prefix, parentId) => wf(`${prefix}-pt`, "알바", parentId, "parttime", 495, "일");

  // ── 1. 분기 계획 ──
  const quarters = {
    Q1: [
      q("q1-1", 1, "헌법 단권화+기출분석"),
      q("q1-2", 1, "헌법 핵심판례·최신판례 정리"),
      q("q1-3", 1, "기출풀이 및 취약점 분석"),
      q("q1-4", 2, "기상직 2차 3과목 병행 단권화 (1~3장)"),
      q("q1-5", 3, "운동 1·2사이클 (13주)"),
      q("q1-6", 4, "벌크업(상반기)"),
      q("q1-7", 7, "신야적지 영상 3편 업로드", { estVideos: 3 }),
      q("q1-fin", 6, "포트폴리오 투자 · 자동납입"),
      q("q1-8", 8, "1Q 분기 실적발표")
    ],
    Q2: [
      q("q2-1", 2, "기상직 2차 3과목 단권화 완주 · 2회독 압축"),
      q("q2-2", 2, "5급 연도별 기출 3과목 병행 · 120분 백지답안"),
      q("q2-3", 3, "운동 3·4사이클 (13주)"),
      q("q2-4", 4, "체중 75kg · 골격근량 34kg"),
      q("q2-5", 6, "포트폴리오 투자 · 자동납입"),
      q("q2-6", 7, "신야적지 영상 6편 · 쇼츠 시범 제작", { estVideos: 6 }),
      q("q2-7", 8, "2Q 분기 실적발표 · 상반기 점검")
    ],
    Q3: [
      q("q3-p1", 1, "7급 PSAT 시험 응시"),
      q("q3-1", 2, "5급·7급 기출분석 (2차 실전)"),
      q("q3-2", 2, "기출 약점 분석 및 보완"),
      q("q3-3", 3, "운동 5·6사이클 (13주)"),
      q("q3-4", 4, "다이어트(하반기)"),
      q("q3-5", 5, "운동 완전휴식주간 · 여행"),
      q("q3-fin", 6, "자산관리 · 자동납입 · 거시경제 점검"),
      q("q3-6", 7, "신규 콘텐츠 · 영상 6편", { estVideos: 6 }),
      q("q3-7", 8, "3Q 분기 실적발표")
    ],
    Q4: [
      q("q4-1", 2, "5급·7급 최종합격"),
      q("q4-2", 3, "운동 7·8사이클 · 3대 중량 달성"),
      q("q4-3", 4, "체지방률 16%"),
      q("q4-4", 6, "주식 목표수익률 7% · 보상 소비"),
      q("q4-5", 7, "영상 5편 (연20완결) · 100만뷰 · 1만구독 · $300", { estVideos: 5 }),
      q("q4-6", 8, "2027 연간 실적발표 · 목표주가 5만원")
    ]
  };

  // ── 2. 월간 계획 (전 과목 부모 노드 완비 · 고아 월간 0건) ──
  const months = {
    "2026-12": [
      m("m2612-c2", 1, "제2편 기본권", "q1-1"),
      m("m2612-c3", 1, "제3편 통치구조", "q1-1"),
      m("m2612-p",  1, "PSAT 기출·취약점 (17~18)", "q1-3"),
      m("m2612-w",  3, "2026 9th Routine 마무리", "q1-5"),
      m("m2612-d",  4, "벌크업(상반기) 1단계", "q1-6"),
      m("m2612-f",  6, "12월 주도주 분석 · 자동납입", "q1-fin"),
      m("m2612-ir", 8, "12월 실적발표", "q1-8")
    ],
    "2027-01": [
      m("m2701-1",  1, "헌법 핵심판례 · 제3편 마무리", "q1-2"),
      m("m2701-2",  1, "헌법 최신판례 핵심 정리", "q1-2"),
      m("m2701-3",  1, "PSAT 19~22년 기출 · 오답 및 약점분석", "q1-3"),
      m("m2701-m2", 2, "2차 3과목 이어서 병행 (역학 3.2~3.3 · 일기 3.1~3.2 · 물리 2.4~3.1)", "q1-4"),
      m("m2701-w",  3, "2027 1st Routine 1사이클 (디로딩·본운동 1~3주)", "q1-5"),
      m("m2701-d",  4, "벌크업(상반기) 71kg 진입", "q1-6"),
      m("m2701-f",  6, "1월 자산관리 · 포트폴리오 리밸런싱", "q1-fin"),
      m("m2701-m",  7, "신야적지 #01 업로드", "q1-7", { estVideos: 1 }),
      m("m2701-ir", 8, "1월 실적발표", "q1-8")
    ],
    "2027-02": [
      m("m2702-1",  1, "헌법 전범위 회독 · 최신판례 최종 정리", "q1-2"),
      m("m2702-2",  1, "PSAT 23~26년 기출 · 5급 1차 응시 (2/27)", "q1-3"),
      m("m2702-m2", 2, "2차 3과목 이어서 병행 (역학 4.1~4.2 · 일기 3.3~3.4 · 물리 3.2~3.3)", "q1-4"),
      m("m2702-w",  3, "1사이클 마감 · 2사이클 디로딩 · 8주 완전휴식", "q1-5"),
      m("m2702-d",  4, "상반기 벌크업 식단 유지", "q1-6"),
      m("m2702-f",  6, "2월 자산관리 · 포트폴리오 리밸런싱", "q1-fin"),
      m("m2702-m",  7, "신야적지 #02 업로드", "q1-7", { estVideos: 1 }),
      m("m2702-ir", 8, "2월 실적발표", "q1-8")
    ],
    "2027-03": [
      m("m2703-dyn",  2, "기상역학 1~3.2장 단권화", "q1-4"),
      m("m2703-phys", 2, "물리기상학 1~2장 단권화", "q1-4"),
      m("m2703-fcst", 2, "일기분석 1~3.3장 단권화", "q1-4"),
      m("m2703-w",    3, "2사이클 본운동 1~5주", "q1-5"),
      m("m2703-d",    4, "상반기 벌크업 식단 및 체성분 점검", "q1-6"),
      m("m2703-f",    6, "3월 자산관리 · 포트폴리오 리밸런싱", "q1-fin"),
      m("m2703-m",    7, "신야적지 #03 업로드", "q1-7", { estVideos: 1 }),
      m("m2703-ir",   8, "3월 실적발표 · 1Q", "q1-8")
    ],
    "2027-04": [
      m("m2704-dyn",  2, "기상역학 3.3~5.2장 단권화", "q2-1"),
      m("m2704-phys", 2, "물리기상학 3~4.1장 단권화", "q2-1"),
      m("m2704-fcst", 2, "일기분석 3.4~5.3장 단권화", "q2-1"),
      m("m2704-w",    3, "3사이클 (디로딩·본운동 1~3주)", "q2-3"),
      m("m2704-d",    4, "벌크업 73.5kg 진입", "q2-4"),
      m("m2704-f",    6, "4월 자산관리 · 포트폴리오 리밸런싱", "q2-5"),
      m("m2704-m",    7, "신야적지 #04~05 업로드", "q2-6", { estVideos: 2 }),
      m("m2704-ir",   8, "4월 실적발표", "q2-7")
    ],
    "2027-05": [
      m("m2705-dyn",  2, "기상역학 1회독 완주 · 전범위 2회독 압축", "q2-1"),
      m("m2705-phys", 2, "물리기상학 1회독 완주 · 전범위 2회독 압축", "q2-1"),
      m("m2705-fcst", 2, "일기분석 1회독 완주 · 전범위 2회독 압축", "q2-1"),
      m("m2705-w",    3, "3사이클 마감 · 4사이클 디로딩", "q2-3"),
      m("m2705-d",    4, "상반기 벌크업 74kg대 식단 유지", "q2-4"),
      m("m2705-f",    6, "5월 자산관리 · 포트폴리오 리밸런싱", "q2-5"),
      m("m2705-m",    7, "신야적지 #06~07 업로드", "q2-6", { estVideos: 2 }),
      m("m2705-ir",   8, "5월 실적발표", "q2-7")
    ],
    "2027-06": [
      m("m2706-1",  2, "5급 기출 연도별 3과목 병행 풀이 (08~26년)", "q2-2"),
      m("m2706-2",  2, "기상직 3과목 120분 백지답안 실전 순환", "q2-2"),
      m("m2706-w",  3, "4사이클 본운동 2~5주 · 26주 완전휴식", "q2-3"),
      m("m2706-d",  4, "벌크업 마감 (75kg · 근육34kg)", "q2-4"),
      m("m2706-f",  6, "6월 자산관리 · 포트폴리오 리밸런싱", "q2-5"),
      m("m2706-m",  7, "신야적지 #08~09 업로드", "q2-6", { estVideos: 2 }),
      m("m2706-ir", 8, "6월 실적발표 · 2Q", "q2-7")
    ],
    "2027-07": [
      m("m2707-p1", 1, "7급 PSAT 마무리 및 응시 (7/10)", "q3-p1"),
      m("m2707-1",  2, "5급 2차 시험 대비 및 응시 (7/20~23)", "q3-1"),
      m("m2707-w",  3, "5사이클 (디로딩·본운동 1~2주) · 30주 완전휴식", "q3-3"),
      m("m2707-d",  4, "다이어트(하반기) 전환", "q3-4"),
      m("m2707-r",  5, "3Q 운동 완전휴식주간 · 여행", "q3-5"),
      m("m2707-f",  6, "7월 자산관리 · 포트폴리오 리밸런싱", "q3-fin"),
      m("m2707-m",  7, "8월 영상 기획 정리", "q3-6", { estVideos: 0 }),
      m("m2707-ir", 8, "7월 실적발표", "q3-7")
    ],
    "2027-08": [
      m("m2708-1",  2, "7급 2차 기출 정리 · 약점 보완", "q3-2"),
      m("m2708-w",  3, "5사이클 본운동 3~5주 · 6사이클 디로딩", "q3-3"),
      m("m2708-d",  4, "다이어트 체지방 감량", "q3-4"),
      m("m2708-f",  6, "8월 자산관리 · 포트폴리오 리밸런싱", "q3-fin"),
      m("m2708-m",  7, "신야적지 #10~12 업로드", "q3-6", { estVideos: 3 }),
      m("m2708-ir", 8, "8월 실적발표", "q3-7")
    ],
    "2027-09": [
      m("m2709-1",  2, "7급 2차 실전모의 · 5급 2차 발표(9/24)", "q3-1"),
      m("m2709-w",  3, "6사이클 본운동 1~5주", "q3-3"),
      m("m2709-d",  4, "다이어트 체지방 17%대", "q3-4"),
      m("m2709-f",  6, "9월 자산관리 · 포트폴리오 리밸런싱", "q3-fin"),
      m("m2709-m",  7, "신야적지 #13~15 업로드", "q3-6", { estVideos: 3 }),
      m("m2709-ir", 8, "9월 실적발표 · 3Q", "q3-7")
    ],
    "2027-10": [
      m("m2710-1",  2, "7급 2차(10/2) · 5급 3차 면접(10/23)", "q4-1"),
      m("m2710-w",  3, "2027 1st Routine 7사이클 (디로딩·본운동 1~3주)", "q4-2"),
      m("m2710-d",  4, "체지방률 16% 마감", "q4-3"),
      m("m2710-f",  6, "10월 자산관리 · 포트폴리오 리밸런싱", "q4-4"),
      m("m2710-m",  7, "신야적지 #16~17 업로드", "q4-5", { estVideos: 2 }),
      m("m2710-ir", 8, "10월 실적발표", "q4-6")
    ],
    "2027-11": [
      m("m2711-1",  2, "5급 최종(11/5) · 7급 3차 면접", "q4-1"),
      m("m2711-w",  3, "7사이클 마감 · 8사이클 (디로딩·본운동 1주)", "q4-2"),
      m("m2711-d",  4, "체지방률 16% 유지 식단 관리", "q4-3"),
      m("m2711-f",  6, "11월 자산관리 · 포트폴리오 리밸런싱 · 보상 소비", "q4-4"),
      m("m2711-m",  7, "신야적지 #18~19 업로드", "q4-5", { estVideos: 2 }),
      m("m2711-ir", 8, "11월 실적발표 · 28년 계획 초안", "q4-6")
    ],
    "2027-12": [
      m("m2712-1",  2, "7급 최종(12/9) · 수험 자료 정리", "q4-1"),
      m("m2712-w",  3, "8사이클 본운동 2~5주 · 52주 완전휴식(예정)", "q4-2"),
      m("m2712-d",  4, "연간 식단 및 체성분 결산", "q4-3"),
      m("m2712-f",  6, "12월 자산관리 · 포트폴리오 리밸런싱 · 연간 결산", "q4-4"),
      m("m2712-m",  7, "신야적지 #20 업로드", "q4-5", { estVideos: 1 }),
      m("m2712-ir", 8, "12월 실적발표 · 2027 연간", "q4-6")
    ]
  };

  // ── 3. 주간 계획 (W51~W53 동결 보존 · 미래 주차 1단위=10분, required <= 95단위) ──
  const weeks = {
    "2026-12-W51": [
      wr("w2651-1", 1, "2.5 청구권적 기본권", "m2612-c2", 54, "목"),
      wr("w2651-2", 1, "2.6 사회적 기본권", "m2612-c2", 60, "금"),
      wr("w2651-3", 1, "2.7 국민의 기본적 의무", "m2612-c2", 6, "토"),
      wr("w2651-4", 1, "17 헌법", "m2612-p", 3, "목"),
      wr("w2651-5", 1, "17 언어논리", "m2612-p", 9, "금"),
      wr("w2651-6", 1, "17 자료해석", "m2612-p", 9, "토"),
      wr("w2651-7", 1, "17 상황판단", "m2612-p", 9, "일"),
      wr("w2651-8", 1, "17 오답·약점", "m2612-p", 12, "토"),
      ...makeWorkoutWeek("w2651", "m2612-w", ""),
      makePartTime("w2651", "m2612-f"),
      wi("w2651-ir1", 8, "51W 주간 실적발표", "m2612-ir", 30, "토")
    ],
    "2026-12-W52": [
      wr("w2652-p17", 1, "17 PSAT 오답·약점 마무리", "m2612-p", 15, "금"),
      ...makeWorkoutWeek("w2652", "m2612-w", ""),
      makePartTime("w2652", "m2612-f"),
      wf("w2652-fin", "12월 적금·청약", "m2612-f", "saving", 20, "화"),
      wf("w2652-scr", "12월 주도주 종목 점검", "m2612-f", "screening", 40, "토"),
      wi("w2652-ir", 8, "52W 주간 실적발표", "m2612-ir", 30, "토")
    ],
    "2026-12-W53": [
      wr("w2653-c31", 1, "3.1 통치구조의 구성원리", "m2612-c3", 85, "월"),
      wr("w2653-3", 1, "18 헌법", "m2612-p", 3, "화"),
      wr("w2653-4", 1, "18 언어논리", "m2612-p", 9, "목"),
      wr("w2653-5", 1, "18 자료해석", "m2612-p", 9, "금"),
      wr("w2653-6", 1, "18 상황판단", "m2612-p", 9, "토"),
      wr("w2653-7", 1, "18 오답·약점", "m2612-p", 12, "토"),
      ...makeWorkoutWeek("w2653", "m2612-w", ""),
      wh("w2653-hc-d1", 4, "12월 체중·식단 추세 점검", "m2612-d", 15, "토"),
      makePartTime("w2653", "m2612-f"),
      wi("w2653-ir-w", 8, "53W 주간 실적발표", "m2612-ir", 30, "토"),
      wi("w2653-ir-m", 8, "12월 월간 실적발표", "m2612-ir", 30, "수"),
      wi("w2653-ir-q", 8, "4Q 분기 실적발표", "m2612-ir", 30, "수"),
      wi("w2653-ir-y", 8, "2026 연간 실적발표", "m2612-ir", 60, "수")
    ],

    // 2027-01 (1단위 = 10분 · 65단원 unitWeight 1:1 정합 · PSAT 6종 분리 · 2차 3과목 선택 병행 분할)
    "2027-01-W1": [
      wr("w2701-c32", 1, "3.2 국회 조직·권한·특권", "m2701-1", 10, "수,목", { tier: "required", unitId: "sn-c32" }),
      wr("w2701-c32b", 1, "헌법 3.2 기본강의·기본서", "m2701-1", 24, "월,화", { tier: "required" }),
      wr("w2701-1p1", 1, "19 언어논리", "m2701-3", 9, "월", { tier: "required" }),
      wr("w2701-1p2", 1, "19 언어논리 오답 및 약점분석", "m2701-3", 3, "화", { tier: "required" }),
      wr("w2701-1p3", 1, "19 자료해석", "m2701-3", 9, "수", { tier: "required" }),
      wr("w2701-1p4", 1, "19 자료해석 오답 및 약점분석", "m2701-3", 3, "목", { tier: "required" }),
      wr("w2701-1p5", 1, "19 상황판단", "m2701-3", 9, "금", { tier: "required" }),
      wr("w2701-1p6", 1, "19 상황판단 오답 및 약점분석", "m2701-3", 3, "토", { tier: "required" }),
      wr("w2701-1d1", 2, "3.2 로스비파·지균조절 (1/2)", "m2701-m2", 6, "화", { tier: "optional", unitId: "sn-dyn-32" }),
      wr("w2701-1h1", 2, "2.4 대류 악기상·대기전기 (1/2)", "m2701-m2", 7, "목", { tier: "optional", unitId: "sn-phys-24" }),
      wr("w2701-1f1", 2, "3.1 대기구조·경계층 (1/2)", "m2701-m2", 5, "토", { tier: "optional", unitId: "sn-fcst-31" }),
      ...makeWorkoutWeek("w2701-1", "m2701-w", "디로딩"),
      wi("w2701-1ir", 8, "01W 주간 실적발표", "m2701-ir", 30, "토", { tier: "required" })
    ],
    "2027-01-W2": [
      wr("w2701-c33", 1, "3.3 대통령·행정부·감사·선관위", "m2701-1", 11, "화,수", { tier: "required", unitId: "sn-c33" }),
      wr("w2701-c34", 1, "3.4 사법부와 법원", "m2701-1", 7, "금", { tier: "required", unitId: "sn-c34" }),
      wr("w2701-c33b", 1, "헌법 3.3~3.4 기본강의·기본서", "m2701-1", 24, "월,목", { tier: "required" }),
      wr("w2701-2p1", 1, "20 언어논리", "m2701-3", 9, "월", { tier: "required" }),
      wr("w2701-2p2", 1, "20 언어논리 오답 및 약점분석", "m2701-3", 3, "화", { tier: "required" }),
      wr("w2701-2p3", 1, "20 자료해석", "m2701-3", 9, "수", { tier: "required" }),
      wr("w2701-2p4", 1, "20 자료해석 오답 및 약점분석", "m2701-3", 3, "목", { tier: "required" }),
      wr("w2701-2p5", 1, "20 상황판단", "m2701-3", 9, "금", { tier: "required" }),
      wr("w2701-2p6", 1, "20 상황판단 오답 및 약점분석", "m2701-3", 3, "토", { tier: "required" }),
      wr("w2701-2d1", 2, "3.2 로스비파·지균조절 (2/2)", "m2701-m2", 6, "화", { tier: "optional", unitId: "sn-dyn-32" }),
      wr("w2701-2h1", 2, "2.4 대류 악기상·대기전기 (2/2)", "m2701-m2", 6, "목", { tier: "optional", unitId: "sn-phys-24" }),
      wr("w2701-2f1", 2, "3.1 대기구조·경계층 (2/2)", "m2701-m2", 5, "토", { tier: "optional", unitId: "sn-fcst-31" }),
      ...makeWorkoutWeek("w2701-2", "m2701-w", "본운동"),
      wm("w2701-2m", "신야적지 #01 업로드", "m2701-m", 1, 120, "월", { tier: "required" }),
      wi("w2701-2ir", 8, "02W 주간 실적발표", "m2701-ir", 30, "토", { tier: "required" })
    ],
    "2027-01-W3": [
      wr("w2701-c35", 1, "3.5 헌법재판소", "m2701-1", 8, "목,금", { tier: "required", unitId: "sn-c35" }),
      wr("w2701-c35b", 1, "헌법 3.5 기본강의·기본서", "m2701-1", 28, "월,화,수", { tier: "required" }),
      wr("w2701-3p1", 1, "21 언어논리", "m2701-3", 9, "월", { tier: "required" }),
      wr("w2701-3p2", 1, "21 언어논리 오답 및 약점분석", "m2701-3", 3, "화", { tier: "required" }),
      wr("w2701-3p3", 1, "21 자료해석", "m2701-3", 9, "수", { tier: "required" }),
      wr("w2701-3p4", 1, "21 자료해석 오답 및 약점분석", "m2701-3", 3, "목", { tier: "required" }),
      wr("w2701-3p5", 1, "21 상황판단", "m2701-3", 9, "금", { tier: "required" }),
      wr("w2701-3p6", 1, "21 상황판단 오답 및 약점분석", "m2701-3", 3, "토", { tier: "required" }),
      wr("w2701-3d1", 2, "3.3 순압·경압 대기불안정 (1/2)", "m2701-m2", 8, "화", { tier: "optional", unitId: "sn-dyn-33" }),
      wr("w2701-3h1", 2, "3.1 기상레이더 기초·변수 (1/2)", "m2701-m2", 6, "목", { tier: "optional", unitId: "sn-phys-31" }),
      wr("w2701-3f1", 2, "3.2 대기역학·균형류 기초 (1/2)", "m2701-m2", 6, "토", { tier: "optional", unitId: "sn-fcst-32" }),
      ...makeWorkoutWeek("w2701-3", "m2701-w", "본운동"),
      wf("w2701-3f", "1월 적금+청약", "m2701-f", "saving", 20, "금", { tier: "required" }),
      wi("w2701-3exam", 8, "5급 공채 원서접수 (1/18~22)", "m2701-ir", 15, "월", { tier: "required" }),
      wi("w2701-3ir", 8, "03W 주간 실적발표", "m2701-ir", 30, "토", { tier: "required" })
    ],
    "2027-01-W4": [
      wr("w2701-4p1", 1, "22 언어논리", "m2701-3", 9, "월", { tier: "required" }),
      wr("w2701-4p2", 1, "22 언어논리 오답 및 약점분석", "m2701-3", 3, "화", { tier: "required" }),
      wr("w2701-4p3", 1, "22 자료해석", "m2701-3", 9, "수", { tier: "required" }),
      wr("w2701-4p4", 1, "22 자료해석 오답 및 약점분석", "m2701-3", 3, "목", { tier: "required" }),
      wr("w2701-4p5", 1, "22 상황판단", "m2701-3", 9, "금", { tier: "required" }),
      wr("w2701-4p6", 1, "22 상황판단 오답 및 약점분석", "m2701-3", 3, "토", { tier: "required" }),
      wr("w2701-4c1", 1, "1.1 헌법제정·개정·헌정사", "m2701-1", 5, "화", { tier: "required", unitId: "sn-c11" }),
      wr("w2701-4c2", 1, "1.2 헌법전문·기본원리·경제", "m2701-1", 7, "수", { tier: "required", unitId: "sn-c12" }),
      wr("w2701-4c3", 1, "2.1 기본권 총론", "m2701-1", 6, "목", { tier: "required", unitId: "sn-c21" }),
      wr("w2701-4c4", 1, "2.2 존엄·행복추구·평등권", "m2701-1", 5, "금", { tier: "required", unitId: "sn-c22" }),
      wr("w2701-4c5", 1, "3.1 통치원리·정당·선거", "m2701-1", 9, "월,토", { tier: "required", unitId: "sn-c31" }),
      wr("w2701-4lat", 1, "4.1 최신판례 핵심 정리 (1/2)", "m2701-2", 3, "목", { tier: "required", unitId: "sn-c-latest" }),
      wr("w2701-4d1", 2, "3.3 순압·경압 대기불안정 (2/2)", "m2701-m2", 7, "화", { tier: "optional", unitId: "sn-dyn-33" }),
      wr("w2701-4h1", 2, "3.1 기상레이더 기초·변수 (2/2)", "m2701-m2", 6, "목", { tier: "optional", unitId: "sn-phys-31" }),
      wr("w2701-4f1", 2, "3.2 대기역학·균형류 기초 (2/2)", "m2701-m2", 5, "토", { tier: "optional", unitId: "sn-fcst-32" }),
      ...makeWorkoutWeek("w2701-4", "m2701-w", "본운동"),
      wf("w2701-4reb", "포트폴리오 리밸런싱 점검", "m2701-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2701-4ir-w", 8, "04W 주간 실적발표", "m2701-ir", 30, "토", { tier: "required" }),
      wi("w2701-4ir-m", 8, "1월 월간 실적발표", "m2701-ir", 30, "토", { tier: "required" })
    ],

    // 2027-02 (05W required 73 / 06W 69 / 07W 64 / 08W 시험주간 64 · 2차 3과목 선택 병행, 08W 2차 미배정)
    "2027-02-W1": [
      wr("w2702-1p1", 1, "23 언어논리", "m2702-2", 9, "월", { tier: "required" }),
      wr("w2702-1p2", 1, "23 언어논리 오답 및 약점분석", "m2702-2", 3, "화", { tier: "required" }),
      wr("w2702-1p3", 1, "23 자료해석", "m2702-2", 9, "화", { tier: "required" }),
      wr("w2702-1p4", 1, "23 자료해석 오답 및 약점분석", "m2702-2", 3, "수", { tier: "required" }),
      wr("w2702-1p5", 1, "23 상황판단", "m2702-2", 9, "수", { tier: "required" }),
      wr("w2702-1p6", 1, "23 상황판단 오답 및 약점분석", "m2702-2", 3, "목", { tier: "required" }),
      wr("w2702-1q1", 1, "24 언어논리", "m2702-2", 9, "목", { tier: "required" }),
      wr("w2702-1q2", 1, "24 언어논리 오답 및 약점분석", "m2702-2", 3, "금", { tier: "required" }),
      wr("w2702-1q3", 1, "24 자료해석", "m2702-2", 9, "금", { tier: "required" }),
      wr("w2702-1q4", 1, "24 자료해석 오답 및 약점분석", "m2702-2", 3, "토", { tier: "required" }),
      wr("w2702-1c1", 1, "2.3 자유권 ① 신체·사생활", "m2702-1", 6, "월,수", { tier: "required", unitId: "sn-c23" }),
      wr("w2702-1c2", 1, "2.4 자유권 ② 표현·경제", "m2702-1", 7, "목,토", { tier: "required", unitId: "sn-c24" }),
      wr("w2702-1d1", 2, "4.1 준지균 방정식계 (1/2)", "m2702-m2", 6, "화", { tier: "optional", unitId: "sn-dyn-41" }),
      wr("w2702-1h1", 2, "3.2 레이더 강수추정·구조해석 (1/2)", "m2702-m2", 6, "목", { tier: "optional", unitId: "sn-phys-32" }),
      wr("w2702-1f1", 2, "3.3 상층파동·와도·연직운동 (1/2)", "m2702-m2", 7, "토", { tier: "optional", unitId: "sn-fcst-33" }),
      ...makeWorkoutWeek("w2702-1", "m2702-w", "본운동"),
      wi("w2702-1ir", 8, "05W 주간 실적발표", "m2702-ir", 30, "토", { tier: "required" })
    ],
    "2027-02-W2": [
      wr("w2702-2p5", 1, "24 상황판단", "m2702-2", 9, "월", { tier: "required" }),
      wr("w2702-2p6", 1, "24 상황판단 오답 및 약점분석", "m2702-2", 3, "화", { tier: "required" }),
      wr("w2702-2q1", 1, "25 언어논리", "m2702-2", 9, "화", { tier: "required" }),
      wr("w2702-2q2", 1, "25 언어논리 오답 및 약점분석", "m2702-2", 3, "수", { tier: "required" }),
      wr("w2702-2q3", 1, "25 자료해석", "m2702-2", 9, "목", { tier: "required" }),
      wr("w2702-2q4", 1, "25 자료해석 오답 및 약점분석", "m2702-2", 3, "금", { tier: "required" }),
      wr("w2702-2q5", 1, "25 상황판단", "m2702-2", 9, "금", { tier: "required" }),
      wr("w2702-2q6", 1, "25 상황판단 오답 및 약점분석", "m2702-2", 3, "토", { tier: "required" }),
      wr("w2702-2c1", 1, "2.5 청구권적 기본권", "m2702-1", 8, "월,화", { tier: "required", unitId: "sn-c25" }),
      wr("w2702-2c2", 1, "2.6 사회적 기본권", "m2702-1", 8, "수,목", { tier: "required", unitId: "sn-c26" }),
      wr("w2702-2c3", 1, "2.7 참정권·국민의 의무", "m2702-1", 5, "토", { tier: "required", unitId: "sn-c27" }),
      wr("w2702-2d1", 2, "4.1 준지균 방정식계 (2/2)", "m2702-m2", 6, "화", { tier: "optional", unitId: "sn-dyn-41" }),
      wr("w2702-2h1", 2, "3.2 레이더 강수추정·구조해석 (2/2)", "m2702-m2", 5, "목", { tier: "optional", unitId: "sn-phys-32" }),
      wr("w2702-2f1", 2, "3.3 상층파동·와도·연직운동 (2/2)", "m2702-m2", 6, "토", { tier: "optional", unitId: "sn-fcst-33" }),
      ...makeWorkoutWeek("w2702-2", "m2702-w", "본운동"),
      wm("w2702-2m", "신야적지 #02 업로드", "m2702-m", 1, 120, "월", { tier: "required" }),
      wi("w2702-2ir", 8, "06W 주간 실적발표", "m2702-ir", 30, "토", { tier: "required" })
    ],
    "2027-02-W3": [
      wr("w2702-3p1", 1, "26 언어논리", "m2702-2", 9, "월", { tier: "required" }),
      wr("w2702-3p2", 1, "26 언어논리 오답 및 약점분석", "m2702-2", 4, "화", { tier: "required" }),
      wr("w2702-3p3", 1, "26 자료해석", "m2702-2", 9, "수", { tier: "required" }),
      wr("w2702-3p4", 1, "26 자료해석 오답 및 약점분석", "m2702-2", 4, "목", { tier: "required" }),
      wr("w2702-3p5", 1, "26 상황판단", "m2702-2", 9, "금", { tier: "required" }),
      wr("w2702-3p6", 1, "26 상황판단 오답 및 약점분석", "m2702-2", 4, "토", { tier: "required" }),
      wr("w2702-3crev", 1, "헌법 기출 250문항 오답·취약판례 총정리", "m2702-1", 25, "월,수,금", { tier: "required" }),
      wr("w2702-3d1", 2, "4.2 오메가·지위경향방정식", "m2702-m2", 13, "화", { tier: "optional", unitId: "sn-dyn-42" }),
      wr("w2702-3h1", 2, "3.3 대기복사·기상위성 기초", "m2702-m2", 15, "목", { tier: "optional", unitId: "sn-phys-33" }),
      wr("w2702-3f1", 2, "3.4 전선·온대저기압 발달", "m2702-m2", 13, "토", { tier: "optional", unitId: "sn-fcst-34" }),
      ...makeWorkoutWeek("w2702-3", "m2702-w", "디로딩"),
      wf("w2702-3f", "2월 적금+청약", "m2702-f", "saving", 20, "월", { tier: "required" }),
      wf("w2702-3reb", "포트폴리오 리밸런싱 점검", "m2702-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2702-3ir", 8, "07W 주간 실적발표", "m2702-ir", 30, "토", { tier: "required" })
    ],
    // 08W: 신규 PSAT 회차 및 2차 배정 금지 — 최종 정리 + 2/27 시험 + 완전휴식
    "2027-02-W4": [
      wr("w2702-4a", 1, "4.0 핵심숫자·실전 25문항", "m2702-1", 8, "월,화", { tier: "required", unitId: "sn-c99" }),
      wr("w2702-4c", 1, "4.1 최신판례 핵심 정리 (2/2)", "m2702-1", 2, "수", { tier: "required", unitId: "sn-c-latest" }),
      wr("w2702-4prev", 1, "PSAT 과목별 취약유형 최종 점검", "m2702-2", 18, "수,목,금", { tier: "required" }),
      wr("w2702-4b", 1, "★ 2/27 5급 1차 시험 응시", "m2702-2", 36, "토", { isExam: true, tier: "required" }),
      { id: "w2702-4r", pillarId: 3, div: "hc", text: "★ 08W 1Q 운동 완전휴식주간 (확정)", done: false, parentId: "m2702-w", targetVolumeKg: 0, workoutPhase: "rest", dayHint: "월", tier: "required" },
      wi("w2702-4ir-w", 8, "08W 주간 실적발표", "m2702-ir", 30, "토", { tier: "required" }),
      wi("w2702-4ir-m", 8, "2월 월간 실적발표", "m2702-ir", 30, "일", { tier: "required" })
    ],

    // 2027-03 (09W~13W · 2차 3과목 동시 병행 1회독 1~5주차)
    "2027-03-W1": [
      wr("w2703-1d1", 2, "1.1 기상역학·벡터 기초", "m2703-dyn", 11, "월", { tier: "required", unitId: "sn-dyn-11" }),
      wr("w2703-1d2a", 2, "1.2 지배방정식·규모분석 (1/2)", "m2703-dyn", 7, "화", { tier: "required", unitId: "sn-dyn-12" }),
      wr("w2703-1d2b", 2, "1.2 지배방정식·규모분석 (2/2)", "m2703-dyn", 7, "목", { tier: "required", unitId: "sn-dyn-12" }),
      wr("w2703-1h1", 2, "1.1 건조공기 열역학 기초", "m2703-phys", 11, "수", { tier: "required", unitId: "sn-phys-11" }),
      wr("w2703-1f1", 2, "1.1 기상관측·원격탐사", "m2703-fcst", 11, "금", { tier: "required", unitId: "sn-fcst-11" }),
      wr("w2703-1f2", 2, "1.2 일기도·단열선도", "m2703-fcst", 11, "토", { tier: "required", unitId: "sn-fcst-12" }),
      wr("w2703-1e", 2, "5급 기상역학 백지답안 1문항", "m2703-dyn", 8, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2703-1", "m2703-w", "본운동"),
      wi("w2703-1ir", 8, "09W 주간 실적발표", "m2703-ir", 30, "토", { tier: "required" })
    ],
    "2027-03-W2": [
      wr("w2703-2d1", 2, "1.3 균형류·온도풍", "m2703-dyn", 12, "월", { tier: "required", unitId: "sn-dyn-13" }),
      wr("w2703-2d2", 2, "1.4 연직운동·지상기압경향", "m2703-dyn", 9, "목", { tier: "required", unitId: "sn-dyn-14" }),
      wr("w2703-2h1", 2, "1.2 수증기·습윤공기 열역학", "m2703-phys", 12, "화", { tier: "required", unitId: "sn-phys-12" }),
      wr("w2703-2f1", 2, "1.3 등온위면·잠재와도 분석", "m2703-fcst", 7, "수", { tier: "required", unitId: "sn-fcst-13" }),
      wr("w2703-2f2", 2, "2.1 지배방정식·수치해법", "m2703-fcst", 10, "금", { tier: "required", unitId: "sn-fcst-21" }),
      wr("w2703-2f3", 2, "2.2 대기물리·모수화", "m2703-fcst", 10, "토", { tier: "required", unitId: "sn-fcst-22" }),
      wr("w2703-2e", 2, "5급 물리기상학 백지답안 1문항", "m2703-phys", 8, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2703-2", "m2703-w", "본운동"),
      wm("w2703-2m", "신야적지 #03 업로드", "m2703-m", 1, 120, "월", { tier: "required" }),
      wi("w2703-2ir", 8, "10W 주간 실적발표", "m2703-ir", 30, "토", { tier: "required" })
    ],
    "2027-03-W3": [
      wr("w2703-3d1", 2, "2.1 소용돌이도", "m2703-dyn", 12, "월", { tier: "required", unitId: "sn-dyn-21" }),
      wr("w2703-3h1", 2, "1.3 단열선도·대기안정도", "m2703-phys", 13, "화", { tier: "required", unitId: "sn-phys-13" }),
      wr("w2703-3h2", 2, "2.1 구름입자 생성·응결성장", "m2703-phys", 12, "목", { tier: "required", unitId: "sn-phys-21" }),
      wr("w2703-3f1", 2, "2.3 자료동화·초기화", "m2703-fcst", 10, "수", { tier: "required", unitId: "sn-fcst-23" }),
      wr("w2703-3f2", 2, "2.4 모델한계·카오스·앙상블", "m2703-fcst", 8, "금", { tier: "required", unitId: "sn-fcst-24" }),
      wr("w2703-3e", 2, "5급 일기분석 백지답안 1문항", "m2703-fcst", 8, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2703-3", "m2703-w", "본운동"),
      wh("w2703-3bt6", 4, "인바디 21지표 기반 식단 목표 재설정 점검", "m2703-d", 15, "월", { tier: "optional" }),
      wf("w2703-3f", "3월 적금+청약", "m2703-f", "saving", 20, "월", { tier: "required" }),
      wi("w2703-3ir", 8, "11W 주간 실적발표", "m2703-ir", 30, "토", { tier: "required" })
    ],
    "2027-03-W4": [
      wr("w2703-4d1", 2, "2.2 위치와도·천수방정식", "m2703-dyn", 12, "월", { tier: "required", unitId: "sn-dyn-22" }),
      wr("w2703-4d2", 2, "3.1 섭동이론·내부중력파", "m2703-dyn", 13, "목", { tier: "required", unitId: "sn-dyn-31" }),
      wr("w2703-4h1", 2, "2.2 강수발달·인공강우", "m2703-phys", 11, "화", { tier: "required", unitId: "sn-phys-22" }),
      wr("w2703-4f1", 2, "2.5 현업모델·후처리·검증", "m2703-fcst", 10, "수", { tier: "required", unitId: "sn-fcst-25" }),
      wr("w2703-4f2", 2, "3.1 대기구조·경계층", "m2703-fcst", 10, "금", { tier: "required", unitId: "sn-fcst-31" }),
      wr("w2703-4e", 2, "5급 기상역학 백지답안 1문항", "m2703-dyn", 8, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2703-4", "m2703-w", "본운동"),
      wf("w2703-4reb", "포트폴리오 리밸런싱 점검", "m2703-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2703-4ir", 8, "12W 주간 실적발표", "m2703-ir", 30, "토", { tier: "required" })
    ],
    "2027-03-W5": [
      wr("w2703-5d1", 2, "3.2 로스비파·지균조절", "m2703-dyn", 12, "월", { tier: "required", unitId: "sn-dyn-32" }),
      wr("w2703-5h1", 2, "2.3 구름·안개·강수유형", "m2703-phys", 8, "화", { tier: "required", unitId: "sn-phys-23" }),
      wr("w2703-5h2", 2, "2.4 대류 악기상·대기전기", "m2703-phys", 13, "목", { tier: "required", unitId: "sn-phys-24" }),
      wr("w2703-5f1", 2, "3.2 대기역학·균형류 기초", "m2703-fcst", 11, "수", { tier: "required", unitId: "sn-fcst-32" }),
      wr("w2703-5f2", 2, "3.3 상층파동·와도·연직운동", "m2703-fcst", 13, "금", { tier: "required", unitId: "sn-fcst-33" }),
      wr("w2703-5e", 2, "5급 물리기상학 백지답안 1문항", "m2703-phys", 8, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2703-5", "m2703-w", "본운동"),
      wi("w2703-5ir-w", 8, "13W 주간 실적발표", "m2703-ir", 30, "토", { tier: "required" }),
      wi("w2703-5ir-m", 8, "3월 월간 실적발표", "m2703-ir", 30, "수", { tier: "required" }),
      wi("w2703-5ir-q", 8, "1Q 분기 실적발표", "m2703-ir", 40, "수", { tier: "required" })
    ],

    // 2027-04 (14W~17W · 2차 3과목 동시 병행 1회독 6~9주차)
    "2027-04-W1": [
      wr("w2704-1d1a", 2, "3.3 순압·경압 대기불안정 (1/2)", "m2704-dyn", 8, "월", { tier: "required", unitId: "sn-dyn-33" }),
      wr("w2704-1d1b", 2, "3.3 순압·경압 대기불안정 (2/2)", "m2704-dyn", 7, "목", { tier: "required", unitId: "sn-dyn-33" }),
      wr("w2704-1h1", 2, "3.1 기상레이더 기초·변수", "m2704-phys", 12, "화", { tier: "required", unitId: "sn-phys-31" }),
      wr("w2704-1f1", 2, "3.4 전선·온대저기압 발달", "m2704-fcst", 13, "수", { tier: "required", unitId: "sn-fcst-34" }),
      wr("w2704-1f2", 2, "3.5 잠재와도·수증기영상", "m2704-fcst", 11, "금", { tier: "required", unitId: "sn-fcst-35" }),
      wr("w2704-1e", 2, "5급 일기분석 백지답안 1문항", "m2704-fcst", 8, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2704-1", "m2704-w", "디로딩"),
      wm("w2704-1m", "신야적지 #04 업로드", "m2704-m", 1, 120, "월", { tier: "required" }),
      wi("w2704-1ir", 8, "14W 주간 실적발표", "m2704-ir", 30, "토", { tier: "required" })
    ],
    "2027-04-W2": [
      wr("w2704-2d1", 2, "4.1 준지균 방정식계", "m2704-dyn", 12, "월", { tier: "required", unitId: "sn-dyn-41" }),
      wr("w2704-2d2", 2, "4.2 오메가·지위경향방정식", "m2704-dyn", 13, "목", { tier: "required", unitId: "sn-dyn-42" }),
      wr("w2704-2h1", 2, "3.2 레이더 강수추정·구조해석", "m2704-phys", 11, "화", { tier: "required", unitId: "sn-phys-32" }),
      wr("w2704-2f1", 2, "3.6 종관모델·계절 기압계", "m2704-fcst", 10, "수", { tier: "required", unitId: "sn-fcst-36" }),
      wr("w2704-2f2", 2, "4.1 중규모 대류계·뇌우", "m2704-fcst", 11, "금", { tier: "required", unitId: "sn-fcst-41" }),
      wr("w2704-2e", 2, "5급 기상역학 백지답안 1문항", "m2704-dyn", 8, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2704-2", "m2704-w", "본운동"),
      wi("w2704-2ir", 8, "15W 주간 실적발표", "m2704-ir", 30, "토", { tier: "required" })
    ],
    "2027-04-W3": [
      wr("w2704-3d1", 2, "4.3 중규모역학·전선발생", "m2704-dyn", 12, "월", { tier: "required", unitId: "sn-dyn-43" }),
      wr("w2704-3h1a", 2, "3.3 대기복사·기상위성 기초 (1/2)", "m2704-phys", 8, "화", { tier: "required", unitId: "sn-phys-33" }),
      wr("w2704-3h1b", 2, "3.3 대기복사·기상위성 기초 (2/2)", "m2704-phys", 7, "목", { tier: "required", unitId: "sn-phys-33" }),
      wr("w2704-3f1", 2, "4.2 열대저기압·태풍", "m2704-fcst", 13, "수", { tier: "required", unitId: "sn-fcst-42" }),
      wr("w2704-3f2", 2, "5.1 집중호우·장마·몬순", "m2704-fcst", 12, "금", { tier: "required", unitId: "sn-fcst-51" }),
      wr("w2704-3e", 2, "5급 물리기상학 백지답안 1문항", "m2704-phys", 8, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2704-3", "m2704-w", "본운동"),
      wf("w2704-3f", "4월 적금+청약", "m2704-f", "saving", 20, "목", { tier: "required" }),
      wm("w2704-3m", "신야적지 #05 업로드", "m2704-m", 1, 120, "월", { tier: "required" }),
      wi("w2704-3ir", 8, "16W 주간 실적발표", "m2704-ir", 30, "토", { tier: "required" })
    ],
    "2027-04-W4": [
      wr("w2704-4d1", 2, "5.1 행성경계층·에크만층", "m2704-dyn", 13, "월", { tier: "required", unitId: "sn-dyn-51" }),
      wr("w2704-4d2", 2, "5.2 대기 대순환", "m2704-dyn", 11, "목", { tier: "required", unitId: "sn-dyn-52" }),
      wr("w2704-4h1", 2, "3.4 기상위성 산출물·탐지", "m2704-phys", 11, "화", { tier: "required", unitId: "sn-phys-34" }),
      wr("w2704-4h2", 2, "4.1 오존·대기오염·경계층", "m2704-phys", 13, "금", { tier: "required", unitId: "sn-phys-41" }),
      wr("w2704-4f1", 2, "5.2 대설·겨울 특이기상", "m2704-fcst", 12, "수", { tier: "required", unitId: "sn-fcst-52" }),
      wr("w2704-4f2", 2, "5.3 봄·가을 악기상·특수현상", "m2704-fcst", 11, "토", { tier: "required", unitId: "sn-fcst-53" }),
      wr("w2704-4e", 2, "5급 일기분석 백지답안 1문항", "m2704-fcst", 8, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2704-4", "m2704-w", "본운동"),
      wf("w2704-4reb", "포트폴리오 리밸런싱 점검", "m2704-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2704-4ir-w", 8, "17W 주간 실적발표", "m2704-ir", 30, "토", { tier: "required" }),
      wi("w2704-4ir-m", 8, "4월 월간 실적발표", "m2704-ir", 30, "토", { tier: "required" })
    ],

    // 2027-05 (18W 1회독 완주 + 19W~21W 3과목 전범위 2회독 압축)
    "2027-05-W1": [
      wr("w2705-1d1", 2, "5.3 열대·중층대기 역학", "m2705-dyn", 11, "월", { tier: "required", unitId: "sn-dyn-53" }),
      wr("w2705-1h1", 2, "4.2 대기광학·기후변화", "m2705-phys", 10, "화", { tier: "required", unitId: "sn-phys-42" }),
      wr("w2705-1f1", 2, "5.4 원격상관·기후영향", "m2705-fcst", 10, "수", { tier: "required", unitId: "sn-fcst-54" }),
      wr("w2705-1f2", 2, "5.5 요소별 단기예보 기법", "m2705-fcst", 10, "목", { tier: "required", unitId: "sn-fcst-55" }),
      wr("w2705-1rev", 2, "2차 3과목 1회독 취약단원 순환복습", "m2705-dyn", 15, "금", { tier: "required" }),
      wr("w2705-1e", 2, "5급 3과목 통합 백지답안 연습", "m2705-phys", 12, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2705-1", "m2705-w", "본운동"),
      wm("w2705-1m", "신야적지 #06 업로드", "m2705-m", 1, 120, "월", { tier: "required" }),
      wi("w2705-1ir", 8, "18W 주간 실적발표", "m2705-ir", 30, "토", { tier: "required" })
    ],
    "2027-05-W2": [
      wr("w2705-2d1", 2, "기상역학 1~2장 2회독 압축·순환복습", "m2705-dyn", 22, "월,화", { tier: "required" }),
      wr("w2705-2h1", 2, "물리기상학 1장·2.1~2.2 2회독 압축·순환복습", "m2705-phys", 20, "수,목", { tier: "required" }),
      wr("w2705-2f1", 2, "일기분석 1~2장 2회독 압축·순환복습", "m2705-fcst", 24, "목,금", { tier: "required" }),
      wr("w2705-2e", 2, "5급 3과목 기출 백지답안 연습", "m2705-fcst", 12, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2705-2", "m2705-w", "본운동"),
      wi("w2705-2ir", 8, "19W 주간 실적발표", "m2705-ir", 30, "토", { tier: "required" })
    ],
    "2027-05-W3": [
      wr("w2705-3d1", 2, "기상역학 3~4장 2회독 압축·순환복습", "m2705-dyn", 24, "월,화", { tier: "required" }),
      wr("w2705-3h1", 2, "물리기상학 2.3~3.2 2회독 압축·순환복습", "m2705-phys", 20, "수,목", { tier: "required" }),
      wr("w2705-3f1", 2, "일기분석 3장 2회독 압축·순환복습", "m2705-fcst", 24, "목,금", { tier: "required" }),
      wr("w2705-3e", 2, "5급 3과목 기출 백지답안 연습", "m2705-dyn", 12, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2705-3", "m2705-w", "디로딩"),
      wf("w2705-3f", "5월 적금+청약", "m2705-f", "saving", 20, "토", { tier: "required" }),
      wm("w2705-3m", "신야적지 #07 업로드", "m2705-m", 1, 120, "월", { tier: "required" }),
      wi("w2705-3ir", 8, "20W 주간 실적발표", "m2705-ir", 30, "토", { tier: "required" })
    ],
    "2027-05-W4": [
      wr("w2705-4d1", 2, "기상역학 5장 2회독 압축·순환복습", "m2705-dyn", 18, "월", { tier: "required" }),
      wr("w2705-4h1", 2, "물리기상학 3.3~4.2 2회독 압축·순환복습", "m2705-phys", 22, "화,수", { tier: "required" }),
      wr("w2705-4f1", 2, "일기분석 4~5장 2회독 압축·순환복습", "m2705-fcst", 26, "목,금", { tier: "required" }),
      wr("w2705-4e", 2, "5급 3과목 전범위 120분 백지답안 1회", "m2705-phys", 12, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2705-4", "m2705-w", "본운동"),
      wf("w2705-4reb", "포트폴리오 리밸런싱 점검", "m2705-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2705-4ir-w", 8, "21W 주간 실적발표", "m2705-ir", 30, "토", { tier: "required" }),
      wi("w2705-4ir-m", 8, "5월 월간 실적발표", "m2705-ir", 30, "토", { tier: "required" })
    ],

    // 2027-06 (22W~26W · 5급 기출 연도별 3과목 병행 풀이 + 120분 백지답안 순환)
    "2027-06-W1": [
      wr("w2706-1d", 2, "5급 기출 08~12년 기상역학 서술형 풀이", "m2706-1", 20, "월", { tier: "required" }),
      wr("w2706-1h", 2, "5급 기출 08~12년 물리기상학 서술형 풀이", "m2706-1", 20, "수", { tier: "required" }),
      wr("w2706-1f", 2, "5급 기출 08~12년 일기분석 서술형 풀이", "m2706-1", 20, "금", { tier: "required" }),
      wr("w2706-1e", 2, "기상역학·물리기상학 120분 백지답안 실전", "m2706-2", 24, "화,토", { tier: "required" }),
      ...makeWorkoutWeek("w2706-1", "m2706-w", "본운동"),
      wm("w2706-1m", "신야적지 #08 업로드", "m2706-m", 1, 120, "월", { tier: "required" }),
      wi("w2706-1ir", 8, "22W 주간 실적발표", "m2706-ir", 30, "토", { tier: "required" })
    ],
    "2027-06-W2": [
      wr("w2706-2d", 2, "5급 기출 13~17년 기상역학 서술형 풀이", "m2706-1", 20, "월", { tier: "required" }),
      wr("w2706-2h", 2, "5급 기출 13~17년 물리기상학 서술형 풀이", "m2706-1", 20, "수", { tier: "required" }),
      wr("w2706-2f", 2, "5급 기출 13~17년 일기분석 서술형 풀이", "m2706-1", 20, "금", { tier: "required" }),
      wr("w2706-2e", 2, "일기분석·기상역학 120분 백지답안 실전", "m2706-2", 24, "화,토", { tier: "required" }),
      ...makeWorkoutWeek("w2706-2", "m2706-w", "본운동"),
      wi("w2706-2ir", 8, "23W 주간 실적발표", "m2706-ir", 30, "토", { tier: "required" })
    ],
    "2027-06-W3": [
      wr("w2706-3d", 2, "5급 기출 18~22년 기상역학 서술형 풀이", "m2706-1", 20, "월", { tier: "required" }),
      wr("w2706-3h", 2, "5급 기출 18~22년 물리기상학 서술형 풀이", "m2706-1", 20, "수", { tier: "required" }),
      wr("w2706-3f", 2, "5급 기출 18~22년 일기분석 서술형 풀이", "m2706-1", 20, "금", { tier: "required" }),
      wr("w2706-3e", 2, "물리기상학·일기분석 120분 백지답안 실전", "m2706-2", 24, "화,토", { tier: "required" }),
      ...makeWorkoutWeek("w2706-3", "m2706-w", "본운동"),
      wf("w2706-3fsv", "6월 적금+청약", "m2706-f", "saving", 20, "화", { tier: "required" }),
      wm("w2706-3m", "신야적지 #09 업로드", "m2706-m", 1, 120, "월", { tier: "required" }),
      wi("w2706-3ir", 8, "24W 주간 실적발표", "m2706-ir", 30, "토", { tier: "required" })
    ],
    "2027-06-W4": [
      wr("w2706-4d", 2, "5급 기출 23~26년 기상역학 최신기출 풀이", "m2706-1", 20, "월", { tier: "required" }),
      wr("w2706-4h", 2, "5급 기출 23~26년 물리기상학 최신기출 풀이", "m2706-1", 20, "수", { tier: "required" }),
      wr("w2706-4f", 2, "5급 기출 23~26년 일기분석 최신기출 풀이", "m2706-1", 20, "금", { tier: "required" }),
      wr("w2706-4e", 2, "3과목 순환 120분 백지답안 실전", "m2706-2", 24, "화,토", { tier: "required" }),
      ...makeWorkoutWeek("w2706-4", "m2706-w", "본운동"),
      wf("w2706-4reb", "포트폴리오 리밸런싱 점검", "m2706-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2706-4ir", 8, "25W 주간 실적발표", "m2706-ir", 30, "토", { tier: "required" })
    ],
    "2027-06-W5": [
      wr("w2706-5a", 2, "임용 대기과학 핵심 서술형 3과목 병행 보완", "m2706-1", 36, "월,수,금", { tier: "required" }),
      wr("w2706-5e", 2, "5급 3과목 취약주제 120분 백지답안 순환", "m2706-2", 36, "화,목,토", { tier: "required" }),
      { id: "w2706-5r", pillarId: 3, div: "hc", text: "26W 2Q 운동 완전휴식주간 (예정)", done: false, parentId: "m2706-w", targetVolumeKg: 0, workoutPhase: "rest", dayHint: "월", tier: "required" },
      wh("w2706-5cut", 4, "하반기 감량 기간 확정 (표준 17주 vs 단축 11주)", "m2706-d", 20, "월", { tier: "required" }),
      wi("w2706-5ir-w", 8, "26W 주간 실적발표", "m2706-ir", 30, "토", { tier: "required" }),
      wi("w2706-5ir-m", 8, "6월 월간 실적발표", "m2706-ir", 30, "수", { tier: "required" }),
      wi("w2706-5ir-q", 8, "2Q 분기 실적발표", "m2706-ir", 40, "수", { tier: "required" })
    ],

    // Q3 (27~29W 미디어 수험보호 면제, 30W 5급 2차 시험주 보호·완전휴식)
    "2027-07-W1": [
      wr("w2707-1a", 1, "7급 PSAT 감각 점검 (30% 병행)", "m2707-p1", 18, "월,목", { tier: "required" }),
      wr("w2707-1b", 2, "5급 2차 3과목 기출 오답·120분 백지답안 순환 (70% 병행)", "m2707-1", 42, "화,수,금,토", { tier: "required" }),
      ...makeWorkoutWeek("w2707-1", "m2707-w", "디로딩"),
      wi("w2707-1ir", 8, "27W 주간 실적발표", "m2707-ir", 30, "토", { tier: "required" })
    ],
    "2027-07-W2": [
      wr("w2707-2a", 1, "★ 7/10 7급 PSAT 응시 (30% 병행)", "m2707-p1", 18, "토", { isExam: true, tier: "required" }),
      wr("w2707-2b", 2, "5급 2차 D-10 3과목 핵심수식·120분 백지답안 순환 (70% 병행)", "m2707-1", 42, "월,화,수,목", { tier: "required" }),
      ...makeWorkoutWeek("w2707-2", "m2707-w", "본운동"),
      wi("w2707-2ir", 8, "28W 주간 실적발표", "m2707-ir", 30, "토", { tier: "required" })
    ],
    "2027-07-W3": [
      wr("w2707-3a", 2, "5급 2차 D-7 기상역학·물리기상학·일기분석 전범위 최종 정리", "m2707-1", 36, "월,화,수,목", { tier: "required" }),
      wr("w2707-3e", 2, "5급 2차 3과목 최종 120분 백지답안 점검", "m2707-1", 24, "금,토", { tier: "required" }),
      ...makeWorkoutWeek("w2707-3", "m2707-w", "본운동"),
      wi("w2707-3ir", 8, "29W 주간 실적발표", "m2707-ir", 30, "토", { tier: "required" })
    ],
    "2027-07-W4": [
      wr("w2707-4a", 2, "★ 7/20~23 5급 2차 시험 응시", "m2707-1", 60, "화,수,목,금", { isExam: true, tier: "required" }),
      { id: "w2707-4r", pillarId: 3, div: "hc", text: "30W 3Q 운동 완전휴식주간 (예정)", done: false, parentId: "m2707-w", targetVolumeKg: 0, workoutPhase: "rest", dayHint: "금", tier: "required" },
      wi("w2707-4trv", 5, "하반기 휴식 주간 및 여행", "m2707-r", 60, "금", { tier: "optional" }),
      wm("w2707-4m", "신야적지 8월 영상 기획 정리", "m2707-m", 0, 60, "토", { tier: "optional" }),
      wf("w2707-4f", "7월 적금+청약", "m2707-f", "saving", 20, "목", { tier: "required" }),
      wf("w2707-4reb", "포트폴리오 리밸런싱 점검", "m2707-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2707-4ir-w", 8, "30W 주간 실적발표", "m2707-ir", 30, "토", { tier: "required" }),
      wi("w2707-4ir-m", 8, "7월 월간 실적발표", "m2707-ir", 30, "토", { tier: "required" })
    ],
    "2027-08-W1": [
      wr("w2708-1a", 2, "7급 2차 기출 정리 시작", "m2708-1", 40, "월", { tier: "required" }),
      wm("w2708-1m", "신야적지 #10 업로드", "m2708-m", 1, 150, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2708-1", "m2708-w", "본운동"),
      wi("w2708-1ir", 8, "31W 주간 실적발표", "m2708-ir", 30, "토", { tier: "required" })
    ],
    "2027-08-W2": [
      wr("w2708-2a", 2, "7급 2차 기출 풀이 및 약점 보완", "m2708-1", 40, "월", { tier: "required" }),
      wm("w2708-2m", "신야적지 #11 업로드", "m2708-m", 1, 120, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2708-2", "m2708-w", "본운동"),
      wi("w2708-2ir", 8, "32W 주간 실적발표", "m2708-ir", 30, "토", { tier: "required" })
    ],
    "2027-08-W3": [
      wr("w2708-3a", 2, "7급 1차 발표(8/20) · 2차 집중 학습", "m2708-1", 40, "월", { tier: "required" }),
      wm("w2708-3m", "신야적지 #12 업로드", "m2708-m", 1, 120, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2708-3", "m2708-w", "본운동"),
      wf("w2708-3f", "8월 적금+청약", "m2708-f", "saving", 20, "일", { tier: "required" }),
      wi("w2708-3ir", 8, "33W 주간 실적발표", "m2708-ir", 30, "토", { tier: "required" })
    ],
    "2027-08-W4": [
      wr("w2708-4a", 2, "7급 2차 전범위 1회독", "m2708-1", 40, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2708-4", "m2708-w", "디로딩"),
      wf("w2708-4reb", "포트폴리오 리밸런싱 점검", "m2708-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2708-4ir-w", 8, "34W 주간 실적발표", "m2708-ir", 30, "토", { tier: "required" }),
      wi("w2708-4ir-m", 8, "8월 월간 실적발표", "m2708-ir", 30, "토", { tier: "required" })
    ],
    "2027-09-W1": [
      wr("w2709-1a", 2, "7급 2차 실전모의 1~2회", "m2709-1", 45, "월", { tier: "required" }),
      wm("w2709-1m", "신야적지 #13 업로드", "m2709-m", 1, 150, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2709-1", "m2709-w", "본운동"),
      wi("w2709-1ir", 8, "35W 주간 실적발표", "m2709-ir", 30, "토", { tier: "required" })
    ],
    "2027-09-W2": [
      wr("w2709-2a", 2, "7급 2차 실전모의 3~4회", "m2709-1", 45, "월", { tier: "required" }),
      wm("w2709-2m", "신야적지 #14 업로드", "m2709-m", 1, 120, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2709-2", "m2709-w", "본운동"),
      wi("w2709-2ir", 8, "36W 주간 실적발표", "m2709-ir", 30, "토", { tier: "required" })
    ],
    "2027-09-W3": [
      wr("w2709-3a", 2, "7급 2차 전과목 고속 회독", "m2709-1", 48, "월", { tier: "required" }),
      wm("w2709-3m", "신야적지 #15 업로드", "m2709-m", 1, 120, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2709-3", "m2709-w", "본운동"),
      wf("w2709-3f", "9월 적금+청약", "m2709-f", "saving", 20, "수", { tier: "required" }),
      wi("w2709-3ir", 8, "37W 주간 실적발표", "m2709-ir", 30, "토", { tier: "required" })
    ],
    "2027-09-W4": [
      wr("w2709-4a", 2, "★ 9/24 5급 2차 발표 · 면접 준비 시작", "m2709-1", 45, "금", { tier: "required" }),
      ...makeWorkoutWeek("w2709-4", "m2709-w", "본운동"),
      wf("w2709-4reb", "포트폴리오 리밸런싱 점검", "m2709-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2709-4ir", 8, "38W 주간 실적발표", "m2709-ir", 30, "토", { tier: "required" })
    ],
    "2027-09-W5": [
      wr("w2709-5a", 2, "7급 2차 최종 오답 정리", "m2709-1", 40, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2709-5", "m2709-w", "본운동"),
      wi("w2709-5ir-w", 8, "39W 주간 실적발표", "m2709-ir", 30, "토", { tier: "required" }),
      wi("w2709-5ir-m", 8, "9월 월간 실적발표", "m2709-ir", 30, "목", { tier: "required" }),
      wi("w2709-5ir-q", 8, "3Q 분기 실적발표", "m2709-ir", 40, "목", { tier: "required" })
    ],

    // Q4
    "2027-10-W1": [
      wr("w2710-1a", 2, "★ 10/2 7급 2차 시험 응시", "m2710-1", 50, "토", { isExam: true, tier: "required" }),
      wm("w2710-1m", "신야적지 #16 업로드", "m2710-m", 1, 120, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2710-1", "m2710-w", "디로딩"),
      wi("w2710-1ir", 8, "40W 주간 실적발표", "m2710-ir", 30, "토", { tier: "required" })
    ],
    "2027-10-W2": [
      wr("w2710-2a", 2, "5급 3차 면접 발표·토의 실전 연습", "m2710-1", 48, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2710-2", "m2710-w", "본운동"),
      wi("w2710-2ir", 8, "41W 주간 실적발표", "m2710-ir", 30, "토", { tier: "required" })
    ],
    "2027-10-W3": [
      wr("w2710-3a", 2, "5급 면접 모의 연습", "m2710-1", 48, "월", { tier: "required" }),
      wm("w2710-3m", "신야적지 #17 업로드", "m2710-m", 1, 120, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2710-3", "m2710-w", "본운동"),
      wf("w2710-3f", "10월 적금+청약", "m2710-f", "saving", 20, "금", { tier: "required" }),
      wf("w2710-3reb", "포트폴리오 리밸런싱 점검", "m2710-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2710-3ir", 8, "42W 주간 실적발표", "m2710-ir", 30, "토", { tier: "required" })
    ],
    "2027-10-W4": [
      wr("w2710-4a", 2, "★ 10/23 5급 3차 면접 응시", "m2710-1", 50, "토", { isExam: true, tier: "required" }),
      ...makeWorkoutWeek("w2710-4", "m2710-w", "본운동"),
      wi("w2710-4ir-w", 8, "43W 주간 실적발표", "m2710-ir", 30, "토", { tier: "required" }),
      wi("w2710-4ir-m", 8, "10월 월간 실적발표", "m2710-ir", 30, "토", { tier: "required" })
    ],
    "2027-11-W1": [
      wr("w2711-1a", 2, "★ 11/5 5급 최종합격 발표", "m2711-1", 20, "금", { tier: "required" }),
      wm("w2711-1m", "신야적지 #18 업로드", "m2711-m", 1, 120, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2711-1", "m2711-w", "본운동"),
      wi("w2711-1ir", 8, "44W 주간 실적발표", "m2711-ir", 30, "토", { tier: "required" })
    ],
    "2027-11-W2": [
      wr("w2711-2a", 2, "11/9 7급 발표 · 면접 집중 연습", "m2711-1", 40, "화", { tier: "required" }),
      ...makeWorkoutWeek("w2711-2", "m2711-w", "본운동"),
      wi("w2711-2ir", 8, "45W 주간 실적발표", "m2711-ir", 30, "토", { tier: "required" })
    ],
    "2027-11-W3": [
      wr("w2711-3a", 2, "7급 3차 면접 최종 점검", "m2711-1", 40, "월", { tier: "required" }),
      wm("w2711-3m", "신야적지 #19 업로드", "m2711-m", 1, 120, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2711-3", "m2711-w", "디로딩"),
      wf("w2711-3f", "11월 적금+청약", "m2711-f", "saving", 20, "월", { tier: "required" }),
      wf("w2711-3reb", "포트폴리오 리밸런싱 점검", "m2711-f", "rebalance", 30, "토", { tier: "required" }),
      wi("w2711-3ir", 8, "46W 주간 실적발표", "m2711-ir", 30, "토", { tier: "required" })
    ],
    "2027-11-W4": [
      wr("w2711-4a", 2, "★ 11/24~27 7급 3차 면접", "m2711-1", 45, "수", { isExam: true, tier: "required" }),
      ...makeWorkoutWeek("w2711-4", "m2711-w", "본운동"),
      wi("w2711-4ir-w", 8, "47W 주간 실적발표", "m2711-ir", 30, "토", { tier: "required" }),
      wi("w2711-4ir-m", 8, "11월 월간 실적발표", "m2711-ir", 30, "토", { tier: "required" })
    ],
    "2027-12-W1": [
      wm("w2712-1a", "신야적지 #20 업로드", "m2712-m", 1, 180, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2712-1", "m2712-w", "본운동"),
      wi("w2712-1ir", 8, "48W 주간 실적발표", "m2712-ir", 30, "토", { tier: "required" })
    ],
    "2027-12-W2": [
      wr("w2712-2a", 2, "★ 12/9 7급 최종합격 발표", "m2712-1", 20, "목", { tier: "required" }),
      ...makeWorkoutWeek("w2712-2", "m2712-w", "본운동"),
      wi("w2712-2ir", 8, "49W 주간 실적발표", "m2712-ir", 30, "토", { tier: "required" })
    ],
    "2027-12-W3": [
      wf("w2712-3a", "12월 적금+청약", "m2712-f", "saving", 20, "수", { tier: "required" }),
      wf("w2712-3reb", "포트폴리오 리밸런싱 점검", "m2712-f", "rebalance", 30, "토", { tier: "required" }),
      ...makeWorkoutWeek("w2712-3", "m2712-w", "본운동"),
      wi("w2712-3ir", 8, "50W 주간 실적발표", "m2712-ir", 30, "토", { tier: "required" })
    ],
    "2027-12-W4": [
      wi("w2712-4a", 8, "2028년 연간 계획 최종 확정", "m2712-ir", 90, "월", { tier: "required" }),
      ...makeWorkoutWeek("w2712-4", "m2712-w", "본운동"),
      wi("w2712-4ir", 8, "51W 주간 실적발표", "m2712-ir", 30, "토", { tier: "required" })
    ],
    "2027-12-W5": [
      { id: "w2712-5r", pillarId: 3, div: "hc", text: "52W 4Q 운동 완전휴식주간 (예정)", done: false, parentId: "m2712-w", targetVolumeKg: 0, workoutPhase: "rest", dayHint: "월", tier: "required" },
      wi("w2712-5ir-w", 8, "52W 주간 실적발표", "m2712-ir", 30, "토", { tier: "required" }),
      wi("w2712-5ir-m", 8, "12월 월간 실적발표", "m2712-ir", 30, "금", { tier: "required" }),
      wi("w2712-5ir-q", 8, "4Q 분기 실적발표", "m2712-ir", 40, "금", { tier: "required" }),
      wi("w2712-5ir-y", 8, "2027 연간 실적발표", "m2712-ir", 90, "금", { tier: "required" })
    ]
  };

  Object.keys(weeks).forEach((wk) => {
    const arr = weeks[wk];
    if (!Array.isArray(arr)) return;
    const mKey = wk.slice(0, 7);
    const mList = months[mKey] || [];
    const metaInfo = window.HSPC.WEEK_META_2027 && window.HSPC.WEEK_META_2027[wk];
    const isFuture = Boolean(metaInfo && metaInfo.startDate && metaInfo.startDate > "2026-12-30");

    if (!arr.some((it) => it && String(it.text || "").includes("알바"))) {
      const finParent = mList.find((mn) => mn && mn.pillarId === 6) || null;
      arr.push(makePartTime(wk.replace(/[^a-zA-Z0-9]/g, ""), finParent ? finParent.id : null));
    }

    const canonMatch = metaInfo && String(metaInfo.canonicalKey || "").match(/^2027-(\d{2})W$/);
    if (canonMatch && Number(canonMatch[1]) % 2 === 1 && !arr.some((it) => it && String(it.text || "").includes("인바디 실적발표"))) {
      const irParent = mList.find((mn) => mn && mn.pillarId === 8) || null;
      const wn = Number(canonMatch[1]);
      const prevLbl = wn === 1 ? "53W" : `${String(wn - 1).padStart(2, "0")}W`;
      arr.push(wi(`${wk.replace(/[^a-zA-Z0-9]/g, "")}-inb`, 8, `${prevLbl} 인바디 실적발표`, irParent ? irParent.id : null, 20, "월", { tier: "required" }));
    }

    if (isFuture) {
      arr.forEach((it) => {
        if (it && !it.tier) it.tier = "required";
      });
    }
  });

  // 월간 식단 부모 노드(m27XX-d) 고아 방지: 기존 W53 템플릿과 동일한 월 1회 추세 점검(optional) 보강
  Object.keys(months).forEach((mk) => {
    if (mk <= "2026-12") return;
    const mDiet = (months[mk] || []).find((mn) => mn && mn.pillarId === 4);
    if (!mDiet) return;
    const mWeeks = Object.keys(weeks).filter((wk) => wk.startsWith(`${mk}-`)).sort();
    const hasChild = mWeeks.some((wk) => (weeks[wk] || []).some((it) => it && it.parentId === mDiet.id));
    if (!hasChild && mWeeks.length > 0) {
      const targetWk = mk === "2027-02" ? "2027-02-W3" : mWeeks[mWeeks.length - 1];
      const mNum = Number(mk.slice(5, 7));
      weeks[targetWk].push(wh(`${targetWk.replace(/[^a-zA-Z0-9]/g, "")}-dchk`, 4, `${mNum}월 체중·식단 추세 점검`, mDiet.id, 15, "토", { tier: "optional" }));
    }
  });

  return { quarters, months, weeks };
};

window.HSPC.DAILY_SCHEDULE_TEMPLATE = [
  { short: "일", label: "일요일", tag: "아르바이트 · 휴식" },
  { short: "월", label: "월요일", tag: "Pull" },
  { short: "화", label: "화요일", tag: "Push" },
  { short: "수", label: "수요일", tag: "Legs" },
  { short: "목", label: "목요일", tag: "운동 휴식 · 딥워크" },
  { short: "금", label: "금요일", tag: "Upper" },
  { short: "토", label: "토요일", tag: "Lower · 실적발표" }
];
