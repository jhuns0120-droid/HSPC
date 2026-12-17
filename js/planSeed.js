/**
 * HSPC Corp. Annual Plan Seed (2027 Mandalart + Key Milestones + Y/Q/M/W Cascade)
 * Clockwise block order:
 *  (0,0) 1. PSAT+헌법 [R&D]      (0,1) 2. 기상학 [R&D]       (0,2) 3. 운동 [헬스케어]
 *  (1,0) 6. 자산 [자산관리]       (1,1) 2027 HSPC [CORE]      (1,2) 4. 식단 [헬스케어]
 *  (2,0) 7. 신야적지 [미디어]     (2,1) 8. 계획 [경영지원]     (2,2) 5. 휴식 [경영지원]
 */
window.HSPC = window.HSPC || {};

window.HSPC.PLAN_DIVISIONS = {
  rnd:   { id: "rnd",   name: "R&D",     color: "#2563eb", softBg: "#eff6ff" },
  hc:    { id: "hc",    name: "헬스케어", color: "#10b981", softBg: "#ecfdf5" },
  infra: { id: "infra", name: "경영지원", color: "#8b5cf6", softBg: "#f5f3ff" },
  media: { id: "media", name: "미디어",   color: "#f59e0b", softBg: "#fffbeb" },
  fin:   { id: "fin",   name: "자산관리", color: "#e11d48", softBg: "#fff1f2" },
  core:  { id: "core",  name: "핵심목표", color: "#0f172a", softBg: "#f1f5f9" }
};

window.HSPC.createDefaultPlanForYear = function (year) {
  const yr = String(year || "2027");
  if (yr !== "2027") {
    return {
      year: yr,
      coreGoal: `${yr} HSPC`,
      coreSubtitle: `${yr}년 연간 마스터 플랜`,
      pillars: [
        { id: 1, title: "1. R&D 핵심①", div: "rnd", blockRow: 0, blockCol: 0, items: Array.from({ length: 8 }, (_, i) => ({ id: `p1-${i}`, text: "", type: "milestone", progress: 0, memo: "" })) },
        { id: 2, title: "2. R&D 핵심②", div: "rnd", blockRow: 0, blockCol: 1, items: Array.from({ length: 8 }, (_, i) => ({ id: `p2-${i}`, text: "", type: "milestone", progress: 0, memo: "" })) },
        { id: 3, title: "3. 운동", div: "hc", blockRow: 0, blockCol: 2, items: Array.from({ length: 8 }, (_, i) => ({ id: `p3-${i}`, text: "", type: "habit", progress: 0, memo: "" })) },
        { id: 4, title: "4. 식단", div: "hc", blockRow: 1, blockCol: 2, items: Array.from({ length: 8 }, (_, i) => ({ id: `p4-${i}`, text: "", type: "kpi", progress: 0, memo: "" })) },
        { id: 5, title: "5. 휴식", div: "infra", blockRow: 2, blockCol: 2, items: Array.from({ length: 8 }, (_, i) => ({ id: `p5-${i}`, text: "", type: "habit", progress: 0, memo: "" })) },
        { id: 8, title: "8. 계획", div: "infra", blockRow: 2, blockCol: 1, items: Array.from({ length: 8 }, (_, i) => ({ id: `p8-${i}`, text: "", type: "habit", progress: 0, memo: "" })) },
        { id: 7, title: "7. 미디어", div: "media", blockRow: 2, blockCol: 0, items: Array.from({ length: 8 }, (_, i) => ({ id: `p7-${i}`, text: "", type: "kpi", progress: 0, memo: "" })) },
        { id: 6, title: "6. 자산", div: "fin", blockRow: 1, blockCol: 0, items: Array.from({ length: 8 }, (_, i) => ({ id: `p6-${i}`, text: "", type: "habit", progress: 0, memo: "" })) }
      ],
      annualEvents: [],
      cascade: {
        quarters: { Q1: [], Q2: [], Q3: [], Q4: [] },
        months: {},
        weeks: {}
      }
    };
  }

  return {
    year: "2027",
    coreGoal: "2027 HSPC",
    coreSubtitle: "5급·7급 합격 & 주가 5만원 리레이팅",
    pillars: [
      {
        id: 1,
        title: "1. PSAT+헌법",
        div: "rnd",
        blockRow: 0,
        blockCol: 0,
        items: [
          { id: "p1-0", text: "기출풀이 및 취약점 분석", type: "milestone", progress: 0, memo: "" },
          { id: "p1-1", text: "언어논리 약점보완", type: "milestone", progress: 0, memo: "" },
          { id: "p1-2", text: "자료해석 약점보완", type: "milestone", progress: 0, memo: "" },
          { id: "p1-3", text: "상황판단 약점보완", type: "milestone", progress: 0, memo: "" },
          { id: "p1-4", text: "헌법 단권화+기출분석", type: "milestone", progress: 0, memo: "" },
          { id: "p1-5", text: "헌법 핵심판례 정리", type: "milestone", progress: 0, memo: "" },
          { id: "p1-6", text: "헌법 최신판례 정리", type: "milestone", progress: 0, memo: "" },
          { id: "p1-7", text: "2차 병행비율 조절", type: "habit", progress: 0, memo: "" }
        ]
      },
      {
        id: 2,
        title: "2. 기상학",
        div: "rnd",
        blockRow: 0,
        blockCol: 1,
        items: [
          { id: "p2-0", text: "기상역학 단권화", type: "milestone", progress: 0, memo: "" },
          { id: "p2-1", text: "일기분석및예보법 단권화", type: "milestone", progress: 0, memo: "" },
          { id: "p2-2", text: "물리기상학 단권화", type: "milestone", progress: 0, memo: "" },
          { id: "p2-3", text: "5급 기출분석", type: "milestone", progress: 0, memo: "" },
          { id: "p2-4", text: "7급 기출분석", type: "milestone", progress: 0, memo: "" },
          { id: "p2-5", text: "9급 기출분석", type: "milestone", progress: 0, memo: "" },
          { id: "p2-6", text: "임용 기출분석", type: "milestone", progress: 0, memo: "" },
          { id: "p2-7", text: "AI 문항 및 약점분석", type: "habit", progress: 0, memo: "" }
        ]
      },
      {
        id: 3,
        title: "3. 운동",
        div: "hc",
        blockRow: 0,
        blockCol: 2,
        items: [
          { id: "p3-0", text: "등 랫풀다운 120kg", type: "kpi", progress: 0, memo: "" },
          { id: "p3-1", text: "가슴 벤치프레스 90kg", type: "kpi", progress: 0, memo: "" },
          { id: "p3-2", text: "하체 스쿼트 130kg", type: "kpi", progress: 0, memo: "" },
          { id: "p3-3", text: "Push Cycle(3, 6)", type: "habit", progress: 0, memo: "" },
          { id: "p3-4", text: "Hold Cycle(1, 4, 7)", type: "habit", progress: 0, memo: "" },
          { id: "p3-5", text: "Recovery Cycle(2, 5, 8)", type: "habit", progress: 0, memo: "" },
          { id: "p3-6", text: "유산소", type: "habit", progress: 0, memo: "" },
          { id: "p3-7", text: "부상관리", type: "habit", progress: 0, memo: "" }
        ]
      },
      {
        id: 4,
        title: "4. 식단",
        div: "hc",
        blockRow: 1,
        blockCol: 2,
        items: [
          { id: "p4-0", text: "체중 75kg", type: "kpi", liveKey: "weight", targetVal: 75, unit: "kg", progress: 0, memo: "" },
          { id: "p4-1", text: "골격근량 34kg", type: "kpi", liveKey: "muscle", targetVal: 34, unit: "kg", progress: 0, memo: "" },
          { id: "p4-2", text: "체지방률 16%", type: "kpi", liveKey: "fatPct", targetVal: 16, unit: "%", progress: 0, memo: "" },
          { id: "p4-3", text: "벌크업(상반기)", type: "milestone", progress: 0, memo: "1~6월 식단계수 1.1" },
          { id: "p4-4", text: "다이어트(하반기)", type: "milestone", progress: 0, memo: "7~12월 체지방률 16% 감량" },
          { id: "p4-5", text: "탄수화물 잘 챙기기", type: "habit", progress: 0, memo: "" },
          { id: "p4-6", text: "단백질 체중 2배", type: "habit", progress: 0, memo: "" },
          { id: "p4-7", text: "지방 20-30%", type: "habit", progress: 0, memo: "" }
        ]
      },
      {
        id: 5,
        title: "5. 휴식",
        div: "infra",
        blockRow: 2,
        blockCol: 2,
        items: [
          { id: "p5-0", text: "기상시각 고정", type: "habit", progress: 0, memo: "" },
          { id: "p5-1", text: "수면 규칙성", type: "habit", progress: 0, memo: "50점+ 방어" },
          { id: "p5-2", text: "평균 7-9시간 수면", type: "habit", progress: 0, memo: "" },
          { id: "p5-3", text: "치팅/리피드 데이", type: "habit", progress: 0, memo: "" },
          { id: "p5-4", text: "디로딩", type: "habit", progress: 0, memo: "" },
          { id: "p5-5", text: "운동 완전휴식주간", type: "habit", progress: 0, memo: "" },
          { id: "p5-6", text: "공부 Off-day", type: "habit", progress: 0, memo: "" },
          { id: "p5-7", text: "여행", type: "milestone", progress: 0, memo: "" }
        ]
      },
      {
        id: 8,
        title: "8. 계획",
        div: "infra",
        blockRow: 2,
        blockCol: 1,
        items: [
          { id: "p8-0", text: "단계별 계획(Y/Q/M/W/D)", type: "habit", progress: 0, memo: "" },
          { id: "p8-1", text: "HSPC 실적발표", type: "habit", progress: 0, memo: "인바디·주간·월간·분기·연간" },
          { id: "p8-2", text: "목표주가 5만원", type: "kpi", liveKey: "price", targetVal: 50000, unit: "원", progress: 0, memo: "" },
          { id: "p8-3", text: "분기별 마일스톤 변경", type: "habit", progress: 0, memo: "" },
          { id: "p8-4", text: "매출 40억", type: "kpi", liveKey: "revenue", targetVal: 4000000000, unit: "원", progress: 0, memo: "" },
          { id: "p8-5", text: "슬럼프 체크", type: "habit", progress: 0, memo: "" },
          { id: "p8-6", text: "자사주 매입", type: "milestone", progress: 0, memo: "" },
          { id: "p8-7", text: "28년 디벨롭 사항 정리", type: "milestone", progress: 0, memo: "" }
        ]
      },
      {
        id: 7,
        title: "7. 신야적지",
        div: "media",
        blockRow: 2,
        blockCol: 0,
        items: [
          { id: "p7-0", text: "영상 20개 업로드", type: "kpi", progress: 0, memo: "" },
          { id: "p7-1", text: "경기결과 업로드", type: "habit", progress: 0, memo: "" },
          { id: "p7-2", text: "조회수 100만", type: "kpi", progress: 0, memo: "" },
          { id: "p7-3", text: "수익 $300", type: "kpi", progress: 0, memo: "" },
          { id: "p7-4", text: "구독자 1만", type: "kpi", progress: 0, memo: "" },
          { id: "p7-5", text: "Shorts 활용법 고안", type: "milestone", progress: 0, memo: "" },
          { id: "p7-6", text: "신규컨텐츠 발굴", type: "milestone", progress: 0, memo: "" },
          { id: "p7-7", text: "IP, 정체성 유지", type: "habit", progress: 0, memo: "" }
        ]
      },
      {
        id: 6,
        title: "6. 자산",
        div: "fin",
        blockRow: 1,
        blockCol: 0,
        items: [
          { id: "p6-0", text: "Net Zero 달성", type: "habit", progress: 0, memo: "" },
          { id: "p6-1", text: "잉여분 리워드 소비", type: "habit", progress: 0, memo: "" },
          { id: "p6-2", text: "포트폴리오 투자", type: "habit", progress: 0, memo: "" },
          { id: "p6-3", text: "주식 목표수익률 7%", type: "kpi", progress: 0, memo: "" },
          { id: "p6-4", text: "청년도약계좌", type: "habit", progress: 0, memo: "매월 22일 70만원" },
          { id: "p6-5", text: "주택청약", type: "habit", progress: 0, memo: "매월 22일 2만원" },
          { id: "p6-6", text: "FOMC/금통위", type: "habit", progress: 0, memo: "" },
          { id: "p6-7", text: "시장 주도주 분석", type: "habit", progress: 0, memo: "" }
        ]
      }
    ],

    annualEvents: [
      { id: "ae-27-01", startDate: "2027-01-18", endDate: "2027-01-22", title: "5급 PSAT 원서접수", category: "exam-apply" },
      { id: "ae-27-02", startDate: "2027-01-20", endDate: "2027-01-20", title: "생일", category: "personal" },
      { id: "ae-27-03", startDate: "2027-02-27", endDate: "2027-02-27", title: "5급 PSAT 시험", category: "exam" },
      { id: "ae-27-04", startDate: "2027-03-04", endDate: "2027-03-08", title: "5급 원서접수", category: "exam-apply" },
      { id: "ae-27-05", startDate: "2027-03-23", endDate: "2027-03-23", title: "5급 PSAT 성적 발표", category: "exam-result" },
      { id: "ae-27-06", startDate: "2027-04-16", endDate: "2027-04-16", title: "5급 1차 합격자 발표", category: "exam-result" },
      { id: "ae-27-07", startDate: "2027-05-17", endDate: "2027-05-21", title: "7급 PSAT 원서접수", category: "exam-apply" },
      { id: "ae-27-08", startDate: "2027-07-10", endDate: "2027-07-10", title: "7급 PSAT 시험", category: "exam" },
      { id: "ae-27-09", startDate: "2027-07-12", endDate: "2027-07-16", title: "7급 원서접수", category: "exam-apply" },
      { id: "ae-27-10", startDate: "2027-07-20", endDate: "2027-07-23", title: "5급 2차시험", category: "exam" },
      { id: "ae-27-11", startDate: "2027-08-03", endDate: "2027-08-03", title: "7급 PSAT 성적 발표", category: "exam-result" },
      { id: "ae-27-12", startDate: "2027-08-20", endDate: "2027-08-20", title: "7급 1차 합격자 발표", category: "exam-result" },
      { id: "ae-27-13", startDate: "2027-09-24", endDate: "2027-09-24", title: "5급 2차 합격자 발표", category: "exam-result" },
      { id: "ae-27-14", startDate: "2027-10-02", endDate: "2027-10-02", title: "7급 2차시험", category: "exam" },
      { id: "ae-27-15", startDate: "2027-10-23", endDate: "2027-10-23", title: "5급 3차시험", category: "exam" },
      { id: "ae-27-16", startDate: "2027-11-05", endDate: "2027-11-05", title: "5급 최종합격자 발표", category: "exam-result" },
      { id: "ae-27-17", startDate: "2027-11-09", endDate: "2027-11-09", title: "7급 2차 합격자 발표", category: "exam-result" },
      { id: "ae-27-18", startDate: "2027-11-24", endDate: "2027-11-27", title: "7급 3차시험", category: "exam" },
      { id: "ae-27-19", startDate: "2027-12-09", endDate: "2027-12-09", title: "7급 최종합격자 발표", category: "exam-result" }
    ],

    cascade: window.HSPC.create2027MasterCascade
      ? window.HSPC.create2027MasterCascade()
      : { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} },
    weeklyFeedback: {}
  };
};
