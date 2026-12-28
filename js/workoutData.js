/**
 * HSPC Corp. Built-in Workout Tracker Seed Data ("2026 9th Routine")
 * 5-Split: Pull / Push / Legs / Upper / Lower (29 exercises)
 * Main lifts upgraded to Top Set -> Back-off Set (70% hypertrophy, rounded to 2.5kg)
 */
window.HSPC = window.HSPC || {};

window.HSPC.WORKOUT_SET_TYPES = {
  W: { label: "W", title: "워밍업/선피로", cls: "wo-tag-w" },
  TOP: { label: "TOP", title: "고점 탑세트", cls: "wo-tag-top" },
  BO: { label: "BO 70%", title: "백오프 70% 근비대", cls: "wo-tag-bo" },
  DROP: { label: "DROP", title: "드롭세트", cls: "wo-tag-drop" },
  N: { label: "본", title: "일반 본세트", cls: "wo-tag-n" }
};

window.HSPC.WORKOUT_ROUTINES_SEED = [
  {
    id: "rt-pull",
    name: "Pull",
    subtitle: "등 · 후면어깨 · 이두 (5종목)",
    exercises: [
      {
        id: "ex-pull-arm-pulldown",
        name: "Arm Pull Down",
        bodyPart: "Back",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "W", targetReps: "30" },
          { setType: "N", targetReps: "12-15" },
          { setType: "N", targetReps: "12-15" }
        ]
      },
      {
        id: "ex-pull-low-row",
        name: "Low Row Machine",
        bodyPart: "Back",
        isUpper: true,
        defaultRestSec: 150,
        isTopBackoff: true,
        backoffRatio: 0.7,
        setTemplate: [
          { setType: "TOP", targetReps: "고점" },
          { setType: "BO", targetReps: "70% 근비대" },
          { setType: "BO", targetReps: "70% 근비대" },
          { setType: "DROP", targetReps: "Drop" }
        ]
      },
      {
        id: "ex-pull-one-arm-lat",
        name: "One Arm Lat Pull Down",
        bodyPart: "Back",
        isUpper: true,
        defaultRestSec: 90,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "8-10" },
          { setType: "N", targetReps: "8-10" },
          { setType: "N", targetReps: "8-10" }
        ]
      },
      {
        id: "ex-pull-rev-pec-dec",
        name: "Reverse Pec Dec Fly",
        bodyPart: "Shoulder",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "12-15" },
          { setType: "N", targetReps: "12-15" },
          { setType: "N", targetReps: "12-15" }
        ]
      },
      {
        id: "ex-pull-incline-curl",
        name: "Incline Dumbbell Curl",
        bodyPart: "Biceps",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "8-10" },
          { setType: "N", targetReps: "8-10" },
          { setType: "N", targetReps: "8-10" }
        ]
      }
    ]
  },
  {
    id: "rt-push",
    name: "Push",
    subtitle: "가슴 · 측면어깨 · 삼두 · 복근 (5종목)",
    exercises: [
      {
        id: "ex-push-chest-fly",
        name: "Chest Fly Machine",
        bodyPart: "Chest",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "12-15" },
          { setType: "N", targetReps: "12-15" }
        ]
      },
      {
        id: "ex-push-incline-bench",
        name: "Incline Bench Press",
        bodyPart: "Chest",
        isUpper: true,
        defaultRestSec: 150,
        isTopBackoff: true,
        backoffRatio: 0.7,
        setTemplate: [
          { setType: "TOP", targetReps: "고점" },
          { setType: "BO", targetReps: "70% 근비대" },
          { setType: "BO", targetReps: "70% 근비대" },
          { setType: "DROP", targetReps: "Drop" }
        ]
      },
      {
        id: "ex-push-cable-lat-raise",
        name: "Leaning Cable Lateral Raise",
        bodyPart: "Shoulder",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" }
        ]
      },
      {
        id: "ex-push-cable-pushdown",
        name: "Cable Push Down",
        bodyPart: "Triceps",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "8-10" },
          { setType: "N", targetReps: "8-10" },
          { setType: "N", targetReps: "8-10" }
        ]
      },
      {
        id: "ex-push-crunch",
        name: "Crunch Machine",
        bodyPart: "Abs",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "12-15" },
          { setType: "N", targetReps: "12-15" }
        ]
      }
    ]
  },
  {
    id: "rt-legs",
    name: "Legs",
    subtitle: "하체 메인 · 후면어깨 (6종목)",
    exercises: [
      {
        id: "ex-legs-hip-abduction",
        name: "Hip Abduction",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" }
        ]
      },
      {
        id: "ex-legs-hip-adduction",
        name: "Hip Adduction",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "15-20" }
        ]
      },
      {
        id: "ex-legs-barbell-squat",
        name: "Barbell Squat",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 180,
        isTopBackoff: true,
        backoffRatio: 0.7,
        setTemplate: [
          { setType: "TOP", targetReps: "고점" },
          { setType: "BO", targetReps: "70% 근비대" },
          { setType: "BO", targetReps: "70% 근비대" }
        ]
      },
      {
        id: "ex-legs-seated-curl",
        name: "Seated Leg Curl",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 90,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "10-12" },
          { setType: "N", targetReps: "10-12" },
          { setType: "N", targetReps: "10-12" }
        ]
      },
      {
        id: "ex-legs-extension",
        name: "Leg Extension",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "12-15" },
          { setType: "N", targetReps: "12-15" },
          { setType: "N", targetReps: "12-15" }
        ]
      },
      {
        id: "ex-legs-bentover-lat",
        name: "Bentover Lateral Raise Machine",
        bodyPart: "Shoulder",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" }
        ]
      }
    ]
  },
  {
    id: "rt-upper",
    name: "Upper",
    subtitle: "상체 종합 · 어깨 메인 · 복근 (6종목)",
    exercises: [
      {
        id: "ex-upper-arm-pulldown",
        name: "Arm Pull Down",
        bodyPart: "Back",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "W", targetReps: "30" },
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" }
        ]
      },
      {
        id: "ex-upper-shoulder-press",
        name: "Standing Shoulder Press Machine",
        bodyPart: "Shoulder",
        isUpper: true,
        defaultRestSec: 150,
        isTopBackoff: true,
        backoffRatio: 0.7,
        setTemplate: [
          { setType: "TOP", targetReps: "고점" },
          { setType: "BO", targetReps: "70% 근비대" },
          { setType: "BO", targetReps: "70% 근비대" }
        ]
      },
      {
        id: "ex-upper-cable-lat-raise",
        name: "Leaning Cable Lateral Raise",
        bodyPart: "Shoulder",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" }
        ]
      },
      {
        id: "ex-upper-one-arm-lat",
        name: "One Arm Lat Pull Down",
        bodyPart: "Back",
        isUpper: true,
        defaultRestSec: 90,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "10-12" },
          { setType: "N", targetReps: "10-12" },
          { setType: "N", targetReps: "10-12" }
        ]
      },
      {
        id: "ex-upper-inner-chest",
        name: "Inner Chest Press Machine",
        bodyPart: "Chest",
        isUpper: true,
        defaultRestSec: 90,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "10-12" },
          { setType: "N", targetReps: "10-12" },
          { setType: "N", targetReps: "10-12" }
        ]
      },
      {
        id: "ex-upper-crunch",
        name: "Crunch Machine",
        bodyPart: "Abs",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "10-15" },
          { setType: "N", targetReps: "10-15" }
        ]
      }
    ]
  },
  {
    id: "rt-lower",
    name: "Lower",
    subtitle: "하체 볼륨 · 어깨 · 팔 (8종목)",
    exercises: [
      {
        id: "ex-lower-hip-abduction",
        name: "Hip Abduction",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" }
        ]
      },
      {
        id: "ex-lower-hip-adduction",
        name: "Hip Adduction",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "15-20" }
        ]
      },
      {
        id: "ex-lower-bulgarian",
        name: "Bulgarian Split Squat",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 120,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "8-12" },
          { setType: "N", targetReps: "8-12" },
          { setType: "N", targetReps: "8-12" }
        ]
      },
      {
        id: "ex-lower-seated-curl",
        name: "Seated Leg Curl",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 90,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "10-12" },
          { setType: "N", targetReps: "10-12" },
          { setType: "N", targetReps: "10-12" }
        ]
      },
      {
        id: "ex-lower-extension",
        name: "Leg Extension",
        bodyPart: "Legs",
        isUpper: false,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "12-15" },
          { setType: "N", targetReps: "12-15" },
          { setType: "N", targetReps: "12-15" }
        ]
      },
      {
        id: "ex-lower-cable-rev-fly",
        name: "Cable Reverse Fly",
        bodyPart: "Shoulder",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "15-20" },
          { setType: "N", targetReps: "15-20" }
        ]
      },
      {
        id: "ex-lower-preacher-curl",
        name: "Preacher Curl Machine",
        bodyPart: "Biceps",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "8-12" },
          { setType: "N", targetReps: "8-12" },
          { setType: "N", targetReps: "8-12" }
        ]
      },
      {
        id: "ex-lower-cable-ohte",
        name: "Cable Overhead Triceps Extension",
        bodyPart: "Triceps",
        isUpper: true,
        defaultRestSec: 60,
        isTopBackoff: false,
        setTemplate: [
          { setType: "N", targetReps: "8-12" },
          { setType: "N", targetReps: "8-12" },
          { setType: "N", targetReps: "8-12" }
        ]
      }
    ]
  }
];

window.HSPC.WORKOUT_BODY_PARTS = {
  Back: { ko: "등", color: "#38bdf8", short: "등" },
  Chest: { ko: "가슴", color: "#fb7185", short: "가슴" },
  Legs: { ko: "하체", color: "#a78bfa", short: "하체" },
  Shoulder: { ko: "어깨", color: "#fbbf24", short: "어깨" },
  Biceps: { ko: "이두", color: "#34d399", short: "이두" },
  Triceps: { ko: "삼두", color: "#f97316", short: "삼두" },
  Abs: { ko: "복근", color: "#2dd4bf", short: "복근" },
  Other: { ko: "전신", color: "#94a3b8", short: "전신" }
};

window.HSPC.WORKOUT_ROUTINES_2027_1ST = JSON.parse(JSON.stringify(window.HSPC.WORKOUT_ROUTINES_SEED)).map((rt) => {
  if (rt.id === "rt-pull") {
    // v10.0: 2027 1st Routine Pull에 양측 Lat Pull Down 공식 편입 (3대 중량 120kg KPI 실수행 추적)
    rt.exercises = rt.exercises.slice();
    rt.exercises.splice(2, 0, {
      id: "ex-27r1-pull-lat-pulldown",
      name: "Lat Pull Down",
      bodyPart: "Back",
      isUpper: true,
      defaultRestSec: 120,
      isTopBackoff: true,
      backoffRatio: 0.7,
      setTemplate: [
        { setType: "W", targetReps: "12" },
        { setType: "TOP", targetReps: "고점" },
        { setType: "BO", targetReps: "70% 근비대" },
        { setType: "BO", targetReps: "70% 근비대" }
      ]
    });
    rt.subtitle = "등(양측 랫풀다운 포함) · 후면어깨 · 이두 (6종목)";
    rt.season = "2027 1st Routine";
  } else if (rt.id === "rt-push") {
    // Bench Press 실수행 중량 KPI 측정용 (인클라인 별도 보존)
    rt.season = "2027 1st Routine";
    if (!rt.exercises.some((e) => e.id === "ex-27r1-push-bench")) {
      rt.exercises.splice(1, 0, {
        id: "ex-27r1-push-bench",
        name: "Bench Press",
        bodyPart: "Chest",
        isUpper: true,
        defaultRestSec: 150,
        isTopBackoff: true,
        backoffRatio: 0.7,
        setTemplate: [
          { setType: "W", targetReps: "10" },
          { setType: "TOP", targetReps: "고점" },
          { setType: "BO", targetReps: "70% 근비대" },
          { setType: "BO", targetReps: "70% 근비대" }
        ]
      });
    }
    rt.subtitle = "가슴(벤치프레스 포함) · 측면어깨 · 삼두 · 복근";
  } else {
    rt.season = "2027 1st Routine";
  }
  return rt;
});

window.HSPC.createDefaultWorkoutState = function () {
  return {
    activeRoutinePlan: "2027 1st Routine",
    routines: JSON.parse(JSON.stringify(window.HSPC.WORKOUT_ROUTINES_2027_1ST)),
    legacyRoutines2026: JSON.parse(JSON.stringify(window.HSPC.WORKOUT_ROUTINES_SEED)),
    history: [],
    restDays: [],
    activeSession: null,
    syncSameValueSets: true,
    syncSameValueSetsUpdatedAt: 0,
    ntfyTopic: "",
    injuryCount: 0
  };
};
