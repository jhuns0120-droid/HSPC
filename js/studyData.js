/**
 * HSPC Corp. 5급 공채 학습 트랙 & 통합 커리큘럼 허브
 * - SUBNOTES_CONST (헌법 1회독 2.5→2.6~2.7→3.1~3.5 + 2회독 핵심판례)
 * - SUBNOTES_MET (기상직 2차 규격 서브노트 + A 방식 서술형 루브릭)
 * - PSAT 약점 드릴 + 5급 헌법 기출(250) + 기상학 기출 DB(1,560)
 */
window.HSPC = window.HSPC || {};

window.HSPC.STUDY_TRACKS = [
  { id: "const_r1", name: "헌법", color: "#2563eb" },
  { id: "dyn",      name: "기상역학", color: "#0f766e" },
  { id: "fcst",     name: "일기분석및예보법", color: "#0284c7" },
  { id: "phys",     name: "물리기상학", color: "#7c3aed" }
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
