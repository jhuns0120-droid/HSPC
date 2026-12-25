/**
 * HSPC Corp. 5급 공채 학습 트랙 & 통합 커리큘럼 허브
 * - SUBNOTES_CONST (김유향 《5급 기본강의 헌법》 기준 14 중단원 + 4.0 실전 마무리 = 15 Steps · Part1~3 통합)
 * - SUBNOTES_MET (기상직 2차 규격 서브노트 + A 방식 서술형 루브릭)
 * - PSAT 약점 드릴 + 5급 헌법 기출(250) + 기상학 기출 DB(1,560)
 */
window.HSPC = window.HSPC || {};

window.HSPC.STUDY_TRACKS = [
  { id: "psat",     name: "PSAT", color: "#b45309" },
  { id: "const_r1", name: "헌법", color: "#2563eb" },
  { id: "dyn",      name: "기상역학", color: "#0f766e" },
  { id: "fcst",     name: "일기분석및예보법", color: "#0284c7" },
  { id: "phys",     name: "물리기상학", color: "#7c3aed" }
];

// v10.0 PSAT 오답태그 12종 (언어 L1~L4 / 자료 D1~D4 / 상황 S1~S4)
window.HSPC.PSAT_WRONG_TAGS = [
  { code: "L1", area: "언어논리", label: "L1 지문 오독·세부정보 누락" },
  { code: "L2", area: "언어논리", label: "L2 논증 구조·전제 오류" },
  { code: "L3", area: "언어논리", label: "L3 논리퀴즈 시간초과·조건누락" },
  { code: "L4", area: "언어논리", label: "L4 선지 함정·어휘 판단" },
  { code: "D1", area: "자료해석", label: "D1 단순 계산 실수·비율 착오" },
  { code: "D2", area: "자료해석", label: "D2 단위·각주·조건 확인 누락" },
  { code: "D3", area: "자료해석", label: "D3 과다 계산·풀이 속도 저하" },
  { code: "D4", area: "자료해석", label: "D4 표·그래프 변환·매칭 오류" },
  { code: "S1", area: "상황판단", label: "S1 법조문 예외·단서 누락" },
  { code: "S2", area: "상황판단", label: "S2 수리·경우의 수 설계 오류" },
  { code: "S3", area: "상황판단", label: "S3 퀴즈 분기 누락·시간초과" },
  { code: "S4", area: "상황판단", label: "S4 선지 소거 실패·판단 흔들림" }
];

window.HSPC.STUDY_UNITS = [
  ...(window.HSPC.SUBNOTES_CONST || []).filter((u) => u.track === "const_r1"),
  ...(window.HSPC.SUBNOTES_DYN_CH1 || []),
  ...(window.HSPC.SUBNOTES_DYN_CH2 || []),
  ...(window.HSPC.SUBNOTES_DYN_CH3 || []),
  ...(window.HSPC.SUBNOTES_DYN_CH4 || []),
  ...(window.HSPC.SUBNOTES_DYN_CH5 || []),
  ...(window.HSPC.SUBNOTES_FCST_CH1 || []),
  ...(window.HSPC.SUBNOTES_FCST_CH2 || []),
  ...(window.HSPC.SUBNOTES_FCST_CH3 || []),
  ...(window.HSPC.SUBNOTES_FCST_CH4 || []),
  ...(window.HSPC.SUBNOTES_FCST_CH5 || []),
  ...(window.HSPC.SUBNOTES_PHYS_CH1 || []),
  ...(window.HSPC.SUBNOTES_PHYS_CH2 || []),
  ...(window.HSPC.SUBNOTES_PHYS_CH3 || []),
  ...(window.HSPC.SUBNOTES_PHYS_CH4 || [])
];
