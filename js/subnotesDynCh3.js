/**
 * HSPC Corp. 5급 기상직 2차 기상역학 서브노트 — 제3장: 대기 파동 및 불안정 (3.1 ~ 3.3)
 * 규격: [5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트
 * 출처: Holton 4판 Ch.7~8 (5판 Ch.5, 7 대응) + 중급예보관훈련용기술서(대기역학) Ch.14~15
 */
window.HSPC = window.HSPC || {};

window.HSPC.SUBNOTES_DYN_CH3 = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 3.1 섭동이론 및 내부중력파
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-31",
    track: "dyn",
    chapterNo: 3,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "III. 대기 파동 및 불안정 — 3.1 섭동이론 및 내부중력파",
    title: "3.1 섭동이론·내부중력파",
    subtitle: "섭동 선형화 · 위상속도 vs 군속도 · 부력진동수 N · 내부중력파 분산관계 & c_p⊥c_g · 산악파 · 관성중력파",
    unitWeight: 13,
    planMatchKeywords: ["3.1", "섭동이론", "내부중력파", "중력파", "부력진동수"],
    pastExams: [
      { grade: "5급", year: "'21", label: "내부중력파 N·분산관계·지형정체파", examId: "dyn-ex-31-5a" },
      { grade: "5급", year: "'14", label: "내부중력파 위상관계·위상단면", examId: "dyn-ex-31-5b" },
      { grade: "5급", year: "'09", label: "내부중력파 분산관계·군속도·산악파", examId: "dyn-ex-31-5c" },
      { grade: "임용", year: "'20", label: "부력진동수 N 및 관성불안정", examId: "dyn-ex-31-im" }
    ],
    topics: [
      {
        id: "t-d31-1",
        title: "3.1.1 섭동법 선형화 · 위상속도 vs 군속도 · 음파 및 외부중력파",
        items: [
          {
            id: "ref-d31-perturb",
            heading: "① 섭동법(Perturbation Method)과 위상속도($\\mathbf{c}_p$) · 군속도($\\mathbf{c}_g$)",
            definition: "비선형 지배방정식의 각 변수를 정상 기본상태와 미소 섭동의 합($A = \\bar{A} + A'$, $|A'| \\ll |\\bar{A}|$)으로 분해하고 섭동의 곱($A'B'$)을 무시하여 선형화한 뒤, 조화파 해 $A' = \\hat{A}\\exp[i(kx + ly + mz - \\nu t)]$를 대입해 {{분산관계식($\\nu = \\nu(k,l,m)$)}}을 도출한다.",
            equations: [
              {
                latex: "c_{px} = \\frac{\\nu}{k}, \\qquad \\mathbf{c}_g = \\left(\\frac{\\partial\\nu}{\\partial k},\\; \\frac{\\partial\\nu}{\\partial l},\\; \\frac{\\partial\\nu}{\\partial m}\\right)",
                variables: "c_{px}: x\\text{-방향 위상속도(마루 이동속도)},\\; \\mathbf{c}_g: 군속도(\\text{파동 에너지 전파속도}).\\; c_p\\text{가 } k\\text{에 의존하면 분산파}"
              },
              {
                latex: "c_{\\text{sound}} = \\bar{u} \\pm \\sqrt{\\gamma R_d \\bar{T}}, \\qquad c_{\\text{swg}} = \\bar{u} \\pm \\sqrt{gH}",
                variables: "c_{\\text{sound}} \\approx 330\\,\\mathrm{m\\,s^{-1}}: 음파(\\text{비분산, 압축성 복원}),\\; c_{\\text{swg}}: 얕은물 외부중력파(\\text{비분산, 자유표면 중력 복원})"
              }
            ],
            mechanisms: [
              "▶ **비분산파 vs 분산파**: 음파와 얕은물 외부중력파($kH \\ll 1$)는 위상속도가 파수 $k$에 무관하므로 $c_p = c_g$(비분산파)이나, 내부중력파와 로스비파는 $c_p \\neq c_g$(분산파)이다.",
              "▶ **수치예보 필터링**: 음파($330\\,\\mathrm{m/s}$)는 기상학적으로 불필요하나 CFL 조건($\\Delta t \\le \\Delta x / c$)을 극도로 제약하므로 정역학·비탄성·부시네스크 근사로 음파를 제거한다."
            ]
          }
        ]
      },
      {
        id: "t-d31-2",
        title: "3.1.2 부력진동수($N$), 내부중력파, 지형성 산악파 및 관성중력파",
        items: [
          {
            id: "ref-d31-igw",
            heading: "① 내부중력파 분산관계식, $\\mathbf{c}_p \\perp \\mathbf{c}_g$ 및 산악파(Scorer 파라미터)",
            definition: "안정 성층 대기($N^2 > 0$)에서 부력을 복원력으로 하여 대류권·성층권 내부로 전파하는 횡파. 위상 전파 방향과 에너지(군속도) 전파 방향이 서로 {{직교($\\mathbf{c}_p \\perp \\mathbf{c}_g$)}}하며, 에너지가 상향 전파($c_{gz}>0$)할 때 위상은 **하향 전파($c_{pz}<0$)**한다.",
            equations: [
              {
                latex: "N^2 = \\frac{g}{\\theta_0}\\frac{d\\theta_0}{dz} = \\frac{g}{T_0}(\\Gamma_d - \\Gamma) \\quad [\\text{대류권 } N \\approx 10^{-2}\\,\\mathrm{s^{-1}}]",
                variables: "N: 브룬트-바이살라(Brunt-Väisälä) 부력진동수. N^2>0\\text{ 안정(진동)},\\; N^2<0\\text{ 대류불안정}"
              },
              {
                latex: "\\hat{\\nu} \\equiv \\nu - \\bar{u}k = \\pm \\frac{Nk}{\\sqrt{k^2 + m^2}} = \\pm N\\cos\\alpha, \\qquad \\mathbf{c}_p\\cdot\\mathbf{c}_g = 0 \\;(\\bar{u}=0)",
                variables: "\\hat{\\nu}: 도플러 이동 고유진동수, \\alpha: 파수벡터 (k,m)과 수평축 사이 각도. \\text{정수압 근사}(m\\gg k)\\text{ 시 } \\hat{\\nu} = \\pm Nk/m"
              },
              {
                latex: "m^2 = \\frac{N^2}{\\bar{u}^2} - k^2 \\equiv l^2 - k^2 \\quad (\\text{정상 산악파, } \\nu = 0), \\qquad \\hat{\\nu}^2 = f^2 + N^2\\frac{k^2}{m^2} \\quad (\\text{관성중력파})",
                variables: "l = N/\\bar{u}: \\text{Scorer 파라미터}(u_{zz}=0\\text{ 시}).\\; k < l\\text{ 이면 연직전파파},\\; k > l\\text{ 이면 연직감쇄파(evanescent)}"
              }
            ],
            mechanisms: [
              "▶ **에너지 상향 전파와 위상 하향 전파 (5급 '14, '21 기출)**: $\\hat{\\nu} = \\frac{Nk}{\\sqrt{k^2+m^2}} > 0$일 때, 연직 군속도 $c_{gz} = \\frac{\\partial\\hat{\\nu}}{\\partial m} = \\frac{-Nkm}{(k^2+m^2)^{3/2}}$이다. 지형에 의해 지표에서 생성된 에너지가 **상향 전파($c_{gz} > 0$)**하려면 반드시 {{$m < 0$}}이어야 하며, 이때 연직 위상속도 $c_{pz} = \\hat{\\nu}/m < 0$(하향 전파)이고 등위상선(기압골 축)은 고도에 따라 **풍상측(서쪽)으로 기울어진다**.",
              "▶ **지형성 산악파의 연직 전파 조건**: 산의 수평규모가 커서 $k < N/\\bar{u}$(넓은 산)이면 $m^2 > 0$으로 파동이 성층권까지 연직 전파하며(풍상측 기울임), $k > N/\\bar{u}$(좁은 산)이면 $m$이 순허수가 되어 고도에 따라 지수감쇄한다.",
              "▶ **관성파 및 관성불안정**: 회전 효과($f$)가 포함된 관성중력파의 고유진동수 범위는 {{$|f| < |\\hat{\\nu}| < N$}}. 기본류 수평시어가 존재할 때 $f(f - \\partial\\bar{u}/\\partial y) < 0$ (북반구에서 반시계 시어가 아닌 강한 고기압성 시어 $\\partial\\bar{u}/\\partial y > f$)이면 **관성불안정**이 발생한다."
            ],
            derivations: [
              {
                num: "①",
                title: "2차원 부시네스크 방정식계로부터 내부중력파 분산관계 및 $\\mathbf{c}_p\\perp\\mathbf{c}_g$ 유도 (5급 '09, '21 기출)",
                steps: [
                  "Step 1. 기본류 $\\bar{u}=\\text{const}$, 비회전($f=0$) 2차원($x,z$) 선형화 부시네스크 방정식계 ($b' = g\\theta'/\\theta_0$, $P' = p'/\\rho_0$):",
                  "$$\\frac{Du'}{Dt} = -\\frac{\\partial P'}{\\partial x}, \\quad \\frac{Dw'}{Dt} = -\\frac{\\partial P'}{\\partial z} + b', \\quad \\frac{\\partial u'}{\\partial x}+\\frac{\\partial w'}{\\partial z} = 0, \\quad \\frac{Db'}{Dt} + N^2 w' = 0$$",
                  "Step 2. $u', P'$를 소거하기 위해 운동식에서 $\\frac{\\partial}{\\partial z}(x\\text{-식}) - \\frac{\\partial}{\\partial x}(z\\text{-식})$을 취하고 연속식을 대입한다:",
                  "$$\\frac{D}{Dt}\\left(\\frac{\\partial^2 w'}{\\partial x^2} + \\frac{\\partial^2 w'}{\\partial z^2}\\right) = \\frac{\\partial^2 b'}{\\partial x^2}$$",
                  "Step 3. 양변에 $D/Dt$를 적용하고 열역학식 $Db'/Dt = -N^2 w'$를 대입하면 $w'$에 대한 단일 편미분방정식을 얻는다:",
                  "$$\\frac{D^2}{Dt^2}\\left(\\frac{\\partial^2 w'}{\\partial x^2} + \\frac{\\partial^2 w'}{\\partial z^2}\\right) + N^2\\frac{\\partial^2 w'}{\\partial x^2} = 0$$",
                  "Step 4. 평면파 해 $w' = \\hat{w}e^{i(kx+mz-\\nu t)}$를 대입하면 ($D/Dt \\to -i\\hat{\\nu}$):",
                  "$$(-i\\hat{\\nu})^2(-k^2-m^2) + N^2(-k^2) = 0 \\implies \\hat{\\nu}^2 = \\frac{N^2 k^2}{k^2 + m^2}$$",
                  "Step 5. $\\bar{u}=0$일 때 군속도 벡터 $\\mathbf{c}_g = (\\partial\\hat{\\nu}/\\partial k, \\partial\\hat{\\nu}/\\partial m) = \\frac{Nm}{(k^2+m^2)^{3/2}}(m, -k)$이므로 파수벡터 $\\mathbf{K}=(k,m)$와의 내적 $\\mathbf{K}\\cdot\\mathbf{c}_g = 0 \\implies \\mathbf{c}_p \\perp \\mathbf{c}_g$ 증명 완료."
                ],
                note: "5급 기출에서는 $\\mathbf{c}_p \\perp \\mathbf{c}_g$와 함께 에너지 상향 전파($c_{gz}>0$) 시 $m<0$이므로 기압골 등위상선이 고도에 따라 풍상측(서쪽)으로 기울어짐을 그림과 함께 제시해야 만점이다."
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d31-1",
        type: "mcq",
        noteRef: "ref-d31-igw",
        q: "서풍($\\bar{u}>0$)이 산맥을 넘어 생성된 정상 내부중력파($\\nu=0$)가 성층권으로 에너지를 상향 전파($c_{gz}>0$)하기 위한 조건과 위상 구조로 옳은 것은?",
        choices: [
          "$k < N/\\bar{u}$이고 $m < 0$이며, 등위상선은 고도가 높아질수록 풍상측(서쪽)으로 기울어진다.",
          "$k > N/\\bar{u}$이고 $m > 0$이며, 등위상선은 고도가 높아질수록 풍하측(동쪽)으로 기울어진다.",
          "$k < N/\\bar{u}$이고 $m > 0$이며, 에너지와 위상이 모두 상향 전파한다.",
          "파수 $k$와 무관하게 항상 연직 전파하며 등위상선은 연직으로 서 있다."
        ],
        answer: 0,
        exp: "연직 전파 조건은 $m^2 = N^2/\\bar{u}^2 - k^2 > 0 \\iff k < N/\\bar{u}$이며, $\\hat{\\nu} = -\\bar{u}k < 0$이므로 $c_{gz}>0$을 만족하려면 $m<0$ (또는 부호 규약상 $km$이 음수, 등위상선 풍상측 기울임)이 되어야 합니다."
      },
      {
        id: "q-d31-2",
        type: "essay",
        noteRef: "ref-d31-igw",
        q: "[5급 기출 유형] 2차원 부시네스크 근사 방정식계로부터 내부중력파의 분산관계식을 유도하고, 위상속도와 군속도가 서로 수직($\\mathbf{c}_p \\perp \\mathbf{c}_g$)임을 증명하시오.",
        answer: "1) 선형화 부시네스크 4식에서 $u', P', b'$를 소거하면 $\\frac{D^2}{Dt^2}(\\nabla^2 w') + N^2\\frac{\\partial^2 w'}{\\partial x^2} = 0$.\n2) $w' \\propto e^{i(kx+mz-\\nu t)}$ 대입 시 $\\hat{\\nu}^2 = N^2 k^2/(k^2+m^2)$.\n3) $\\bar{u}=0$에서 $\\mathbf{c}_g = \\frac{Nm}{(k^2+m^2)^{3/2}}(m, -k)$이므로 $\\mathbf{K}\\cdot\\mathbf{c}_g = 0 \\implies \\mathbf{c}_p\\perp\\mathbf{c}_g$. 에너지 상향($c_{gz}>0$) 시 위상은 하향($c_{pz}<0$).",
        exp: "2009·2014·2021년 5급에서 반복 출제된 핵심 유도입니다.",
        rubric: [
          "선형화 부시네스크 운동·연속·열역학 4식을 정확히 제시했는가?",
          "$w'$ 단일 방정식 도출 및 분산관계 $\\hat{\\nu}^2 = N^2 k^2/(k^2+m^2)$를 생략 없이 유도했는가?",
          "군속도 벡터 $(c_{gx}, c_{gz})$를 편미분해 $\\mathbf{K}\\cdot\\mathbf{c}_g = 0$을 증명했는가?",
          "에너지 상향 전파 시 위상 하향 전파 및 풍상측 기울임을 해석했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3.2 로스비 파동과 지균조절
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-32",
    track: "dyn",
    chapterNo: 3,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "III. 대기 파동 및 불안정 — 3.2 로스비 파동과 지균조절",
    title: "3.2 로스비파·지균조절",
    subtitle: "β-평면 순압 로스비파 분산관계 · 군속도(장파 서진/단파 동진) · 지균조절(댐 붕괴 1/3 에너지 증명) · 변형반경",
    unitWeight: 12,
    planMatchKeywords: ["3.2", "로스비", "지균조절", "변형반경"],
    pastExams: [
      { grade: "5급", year: "'23", label: "순압 로스비파 위상·군속도·에너지", examId: "dyn-ex-32-5a" },
      { grade: "5급", year: "'20", label: "댐 붕괴 지균조절·1/3 에너지 변환", examId: "dyn-ex-32-5b" },
      { grade: "5급", year: "'16", label: "로스비파 분산·임계위도", examId: "dyn-ex-32-5c" },
      { grade: "임용", year: "'22", label: "정체파장·장파 vs 단파 군속도", examId: "dyn-ex-32-im" }
    ],
    topics: [
      {
        id: "t-d32-1",
        title: "3.2.1 자유 순압 로스비 파동과 분산관계 · 군속도",
        items: [
          {
            id: "ref-d32-rossby",
            heading: "① $\\beta$-평면 로스비파 분산관계, 정체파장($L_s$) 및 동서 군속도($c_{gx}$)",
            definition: "중위도 행성와도 남북경도({{$\\beta = \\partial f/\\partial y = 2\\Omega\\cos\\phi/a > 0$}})를 복원력으로 하여 절대소용돌이도 보존 법칙에 따라 평균류에 대해 항상 **서쪽으로 전파**하는 행성규모 횡파.",
            equations: [
              {
                latex: "\\left(\\frac{\\partial}{\\partial t} + \\bar{u}\\frac{\\partial}{\\partial x}\\right)\\nabla^2\\psi' + \\beta\\frac{\\partial\\psi'}{\\partial x} = 0 \\implies c = \\frac{\\nu}{k} = \\bar{u} - \\frac{\\beta}{k^2 + l^2}",
                variables: "\\psi': 섭동 유선함수(\\nabla^2\\psi'=\\zeta'),\\; k=2\\pi/L_x,\\; l=2\\pi/L_y.\\; \\text{항상 } c - \\bar{u} < 0\\text{ (평균류 대비 서진)}"
              },
              {
                latex: "L_s = 2\\pi\\sqrt{\\frac{\\bar{u}}{\\beta}} \\;(l=0), \\qquad c_{gx} = \\frac{\\partial\\nu}{\\partial k} = \\bar{u} + \\frac{\\beta(k^2 - l^2)}{(k^2 + l^2)^2}",
                variables: "L_s: 정체파장(c=0).\\; c_{gx} - \\bar{u} = \\frac{\\beta(k^2-l^2)}{(k^2+l^2)^2}: \\text{단파}(k>l)\\text{ 동진, 장파}(k<l)\\text{ 서진}"
              }
            ],
            mechanisms: [
              "▶ **서진 복원 메커니즘**: 북쪽으로 변위된 공기덩이는 $f\\uparrow \\implies \\zeta\\downarrow$(고기압성 시계 회전) → 서쪽에 남풍(북향 변위 유발), 동쪽에 북풍(남향 변위 유발)을 유도하여 파동 위상 전체가 서쪽으로 이동한다.",
              "▶ **군속도의 비대칭성 (5급 '10, '16, '23 기출)**: 위상속도($c - \\bar{u}$)는 모든 파장에서 서진하지만, 에너지 전파 속도인 군속도($c_{gx} - \\bar{u}$)는 **종관 단파($k > l$)에서 동진(+) — 하류 발달(Downstream Development)**, **행성 장파($k < l$)에서 서진(-)**한다.",
              "▶ **강제 지형성 로스비파와 Charney-Eliassen 공명**: 정체 조건($c=0$)을 만족하는 $k^2+l^2 = \\beta/\\bar{u}$에서 지형 강제에 의한 진폭이 극대화(공명)된다. 동풍($\\bar{u}<0$)에서는 정체파가 불가능하다."
            ],
            tables: [
              {
                title: "로스비파 단파 vs 장파 특성 비교",
                headers: ["구분", "파수 조건", "위상속도 ($c$)", "평균류 대비 군속도 ($c_{gx}-\\bar{u}$)", "종관 기상 현상"],
                rows: [
                  ["단파 (종관파)", "$k > l$ ($L_x < L_y$)", "동진 ($0 < c < \\bar{u}$)", "{{양(+) — 동쪽(하류) 에너지 전파}}", "이동성 온대저기압·하류발달"],
                  ["정체파", "$k^2+l^2 = \\beta/\\bar{u}$", "$c = 0$ (정지)", "$k=l$ 시 $c_{gx}=\\bar{u}$", "로키·티베트 풍하 정체 기압골"],
                  ["초장파 (행성파)", "$k < l$ ($L_x > L_y$)", "정체 또는 서진 ($c \\le 0$)", "{{음(-) — 서쪽 에너지 전파}}", "저지 고기압(Blocking)·역행파"]
                ]
              }
            ]
          }
        ]
      },
      {
        id: "t-d32-2",
        title: "3.2.2 지균조절(Geostrophic Adjustment)과 로스비 변형반경($\\lambda_R$)",
        items: [
          {
            id: "ref-d32-adjust",
            heading: "① 댐 붕괴 천수 지균조절 문제, 로스비 변형반경 및 1/3 에너지 전환 증명",
            definition: "초기 불균형 상태(예: 수위 불연속 댐 붕괴)에서 {{관성중력파(포앵카레파)}}가 과잉 에너지를 외부로 방출하며 최종적인 지균평형 상태로 수렴하는 과정을 {{지균조절(Geostrophic Adjustment)}}이라 하며, 그 수평 특성규모가 {{로스비 변형반경($\\lambda_R$)}}이다.",
            equations: [
              {
                latex: "\\lambda_R = \\frac{\\sqrt{gH}}{f_0} \\;(\\text{외부}), \\qquad L_R = \\frac{NH}{f_0} \\;(\\text{내부, 성층대기})",
                variables: "\\lambda_R: \\text{외부 로스비 변형반경}(\\sim 3000\\,\\mathrm{km}),\\; L_R: \\text{내부 변형반경}(\\sim 1000\\,\\mathrm{km})"
              },
              {
                latex: "\\eta_\\infty(x) = -\\eta_0\\operatorname{sgn}(x)\\left(1 - e^{-|x|/\\lambda_R}\\right), \\qquad v_\\infty(x) = \\frac{g\\eta_0}{f_0\\lambda_R}e^{-|x|/\\lambda_R}, \\qquad \\frac{\\Delta KE}{\\Delta PE} = \\frac{1}{3}",
                variables: "\\eta_0: 초기 수위차 절반,\\; \\text{초기 위치에너지 감소분 } \\Delta PE \\text{ 중 정확히 } 1/3\\text{만 지균류 운동에너지로 전환되고 } 2/3\\text{는 중력파로 방출}"
              }
            ],
            mechanisms: [
              "▶ **규모에 따른 적응 주체 결정 ($L$ vs $L_R$)**: (1) 교란 규모가 변형반경보다 작을 때({{$L \\ll L_R$}}, 소규모/저위도): **질량장(기압장)이 바람장에 적응**하여 바람장이 보존된다. (2) 교란 규모가 변형반경보다 클 때({{$L \\gg L_R$}}, 대규모/고위도): **바람장이 질량장(기압장)에 적응**하여 기압장이 보존된다.",
              "▶ **Charney-DeVore 순압 다중평형** [20-5D-03]: 동서평균류와 지형 강제 로스비파의 비선형 형태항력 상호작용으로 동일 외력에서 고지수(강한 동서류)와 저지수(블로킹) 2개 안정 다중평형 공존.",
              "▶ **지균 섭동 운동에너지와 기압골 축 기울기** [26-5D-04]: $\\frac{\\partial K'}{\\partial t}\\propto -\\overline{u'v'}\\frac{\\partial\\bar{u}}{\\partial y}$. 북동–남서(양의 기울기) 기압골은 $\\overline{u'v'}>0$으로 제트 북쪽($\\partial\\bar{u}/\\partial y<0$)에서 순압 에너지 전환 증폭."
            ],
            derivations: [
              {
                num: "①",
                title: "선형 천수방정식 댐 붕괴 지균조절 최종 해 및 $\\Delta KE / \\Delta PE = 1/3$ 완전 증명 (5급 '11, '20 기출)",
                steps: [
                  "Step 1. 1차원($x$) 선형 천수방정식 ($\\partial/\\partial y = 0$)에서 섭동 위치소용돌이도 $q' = \\frac{\\partial v}{\\partial x} - \\frac{f_0}{H}\\eta$는 시간에 대해 보존된다($\\partial q'/\\partial t = 0$).",
                  "Step 2. 초기($t=0$): $v_0 = 0$, $\\eta_{\\text{init}}(x) = -\\eta_0\\operatorname{sgn}(x)$이므로 초기 PV는 $q'_0(x) = \\frac{f_0\\eta_0}{H}\\operatorname{sgn}(x)$.",
                  "Step 3. 최종 지균평형($t\\to\\infty$): $u_\\infty = 0$, $v_\\infty = \\frac{g}{f_0}\\frac{d\\eta_\\infty}{dx}$를 $q'_\\infty = q'_0$에 대입하고 $\\lambda_R^2 = gH/f_0^2$를 쓰면:",
                  "$$\\frac{d^2\\eta_\\infty}{dx^2} - \\frac{1}{\\lambda_R^2}\\eta_\\infty = \\frac{\\eta_0}{\\lambda_R^2}\\operatorname{sgn}(x)$$",
                  "Step 4. 경계조건($x\\to\\pm\\infty$ 유계, $x=0$에서 $\\eta_\\infty, v_\\infty$ 연속)을 적용하면:",
                  "$$\\eta_\\infty(x) = -\\eta_0\\operatorname{sgn}(x)\\left(1 - e^{-|x|/\\lambda_R}\\right), \\qquad v_\\infty(x) = \\frac{g\\eta_0}{f_0\\lambda_R}e^{-|x|/\\lambda_R}$$",
                  "Step 5. 에너지 적분($x\\in(-\\infty,\\infty)$): 위치에너지 변화 $\\Delta PE = \\frac{1}{2}\\rho g\\int(\\eta_{\\text{init}}^2 - \\eta_\\infty^2)\\,dx = \\frac{3}{2}\\rho g\\eta_0^2\\lambda_R$, 최종 운동에너지 $KE_\\infty = \\frac{1}{2}\\rho H\\int v_\\infty^2\\,dx = \\frac{1}{2}\\rho g\\eta_0^2\\lambda_R$. 따라서:",
                  "$$\\frac{KE_\\infty}{\\Delta PE} = \\frac{\\frac{1}{2}\\rho g\\eta_0^2\\lambda_R}{\\frac{3}{2}\\rho g\\eta_0^2\\lambda_R} = \\frac{1}{3}$$"
                ],
                note: "2020년 5급 기출(20-5D-02) 30점 만점 문항과 100% 일치하는 핵심 유도이다. 나머지 $2/3$는 관성중력파 에너지로 무한원 방출된다."
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d32-1",
        type: "mcq",
        noteRef: "ref-d32-adjust",
        q: "1차원 댐 붕괴 지균조절 문제에서 초기 위치에너지 감소분 $\\Delta PE$ 중 최종 지균류의 운동에너지 $KE_\\infty$로 전환되는 비율과, $L \\ll L_R$일 때의 적응 주체는?",
        choices: [
          "1/3이 운동에너지로 전환되며, $L \\ll L_R$에서는 질량장(기압장)이 바람장에 적응한다.",
          "2/3가 운동에너지로 전환되며, $L \\ll L_R$에서는 바람장이 질량장에 적응한다.",
          "1/2이 운동에너지로 전환되며, $L \\ll L_R$에서는 질량장이 바람장에 적응한다.",
          "100%가 운동에너지로 전환되며, 항상 바람장이 질량장에 적응한다."
        ],
        answer: 0,
        exp: "$KE_\\infty/\\Delta PE = 1/3$이고 나머지 2/3는 중력파로 방출됩니다. $L\\ll L_R$에서는 질량장이 바람장에, $L\\gg L_R$에서는 바람장이 질량장에 적응합니다."
      },
      {
        id: "q-d32-2",
        type: "essay",
        noteRef: "ref-d32-rossby",
        q: "[5급 기출 유형] $\\beta$-평면 순압 소용돌이도 방정식으로부터 로스비파의 위상속도와 동서 군속도($c_{gx}$)를 유도하고, 단파($k>l$)와 장파($k<l$)의 에너지 전파 차이를 서술하시오.",
        answer: "1) $(\\partial/\\partial t + \\bar{u}\\partial/\\partial x)\\nabla^2\\psi' + \\beta\\partial\\psi'/\\partial x = 0$에 $\\psi'\\propto e^{i(kx+ly-\\nu t)}$ 대입 → $\\nu = \\bar{u}k - \\frac{\\beta k}{k^2+l^2}$, $c = \\bar{u} - \\frac{\\beta}{k^2+l^2}$.\n2) $c_{gx} = \\partial\\nu/\\partial k = \\bar{u} + \\frac{\\beta(k^2-l^2)}{(k^2+l^2)^2}$.\n3) 단파($k>l$)는 평균류 대비 동쪽(하류)으로 에너지 전파(하류발달), 장파($k<l$)는 평균류 대비 서쪽(상류)으로 에너지 전파.",
        exp: "2010·2016·2023년 5급 최빈출 유도입니다.",
        rubric: [
          "선형화 순압 소용돌이도 방정식과 파동 해 대입으로 $c = \\bar{u} - \\beta/(k^2+l^2)$을 유도했는가?",
          "동서 군속도 $c_{gx} = \\bar{u} + \\beta(k^2-l^2)/(k^2+l^2)^2$을 정확히 편미분했는가?",
          "단파($k>l$) 동진 에너지 전파와 장파($k<l$) 서진 에너지 전파를 구분했는가?",
          "정체파장 $L_s$ 또는 $\\beta$-효과 복원 메커니즘을 물리적으로 설명했는가?"
        ]
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 3.3 대기 불안정 (순압 / 경압)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: "sn-dyn-33",
    track: "dyn",
    chapterNo: 3,
    subject: "기상역학",
    docHeader: "[5급 공개경쟁채용시험 과학기술직군 – 기상직] 기상역학 서브노트",
    chapterTitle: "III. 대기 파동 및 불안정 — 3.3 대기 불안정 (순압/경압)",
    title: "3.3 순압·경압 대기불안정",
    subtitle: "순압불안정(Rayleigh-Kuo 조건) · 2층 준지균 경압모델 완전 유도 · APE→EKE 전환 & 서쪽 기울임 · Charney-Stern & Eady 모델",
    unitWeight: 15,
    planMatchKeywords: ["3.3", "대기 불안정", "순압", "경압", "2층 모델", "Eady"],
    pastExams: [
      { grade: "5급", year: "'26", label: "2층 경압파 에너지 변환·축 기울기", examId: "dyn-ex-33-5a" },
      { grade: "5급", year: "'19", label: "2층 모델 분산·임계파장·중립곡선", examId: "dyn-ex-33-5b" },
      { grade: "5급", year: "'10", label: "준지균 2층 모형 경압불안정", examId: "dyn-ex-33-5c" },
      { grade: "임용", year: "'21", label: "Rayleigh-Kuo·서쪽 기울임과 열수송", examId: "dyn-ex-33-im" }
    ],
    topics: [
      {
        id: "t-d33-1",
        title: "3.3.1 순압 불안정 (Barotropic Instability)과 Rayleigh-Kuo 조건",
        items: [
          {
            id: "ref-d33-barotropic",
            heading: "① 수평 시어에 의한 순압 불안정과 에너지원(ZKE → EKE)",
            definition: "연직 온도경도가 없는 순압대기에서 기본 동서류의 강한 **수평 시어($d\\bar{u}/dy$)**로부터 섭동이 평균류 운동에너지(ZKE)를 흡수하여 성장하는 불안정.",
            equations: [
              {
                latex: "\\beta - \\frac{d^2 \\bar{u}}{dy^2} = 0 \\quad \\text{(영역 내 최소 1회 부호 반전 — Rayleigh-Kuo 필요조건)}",
                variables: "\\beta - \\bar{u}_{yy} = \\frac{\\partial\\bar{\\eta}}{\\partial y}: 기본류 절대와도의 남북경도"
              },
              {
                latex: "\\frac{d K'}{dt} = -\\iint \\overline{u'v'}\\frac{d\\bar{u}}{dy}\\,dx\\,dy > 0",
                variables: "K': 섭동 운동에너지(EKE).\\; \\text{성장을 위해 기압골 축이 기본류 시어에 거슬러 기울어져야 함}"
              }
            ],
            mechanisms: [
              "▶ **기압골 축의 수평 기울기 (5급 '26 기출)**: 기본류 서풍이 북쪽으로 증가($d\\bar{u}/dy > 0$)하는 제트 남쪽에서는 $\\overline{u'v'} < 0$(기압골 축이 북서–남동 기울임)이어야 에디 운동에너지가 증가한다. 제트 북쪽($d\\bar{u}/dy < 0$)에서는 $\\overline{u'v'} > 0$(북동–남서 기울임)."
            ]
          }
        ]
      },
      {
        id: "t-d33-2",
        title: "3.3.2 경압 불안정 (Baroclinic Instability): 2층 모델 · Charney-Stern · Eady 모델",
        items: [
          {
            id: "ref-d33-baroclinic",
            heading: "① 2층 준지균 경압모델 분산관계, 임계 시어, 서쪽 연직축 기울임 및 APE→EKE 전환",
            definition: "중위도 남북 온도경도(연직 바람시어 $U_T$)에 축적된 {{유효위치에너지(APE)}}를 섭동이 방출하여 온대저기압을 발달시키는 메커니즘. 2층 준지균 모델로 단파 차단·장파 안정($\\beta$ 효과)·최대성장 종관파장을 정량 규명한다.",
            equations: [
              {
                latex: "c = u_m - \\frac{\\beta(k^2 + \\lambda^2)}{k^2(k^2 + 2\\lambda^2)} \\pm \\frac{\\sqrt{\\beta^2\\lambda^4 - k^4(4\\lambda^4 - k^4)U_T^2}}{k^2(k^2 + 2\\lambda^2)}",
                variables: "u_m = \\frac{u_1+u_3}{2}: 평균풍,\\; U_T = \\frac{u_1-u_3}{2}: 연직시어(온도풍),\\; \\lambda^2 = \\frac{2f_0^2}{\\sigma(\\Delta p)^2} = \\frac{2}{L_R^2}: 로스비 변형파수 제곱"
              },
              {
                latex: "\\text{불안정 조건: } U_T^2 > \\frac{\\beta^2\\lambda^4}{k^4(4\\lambda^4 - k^4)}, \\quad \\text{단파 차단: } k < \\sqrt{2}\\lambda, \\quad \\text{최소 임계 시어: } U_{T,c} = \\frac{\\beta}{\\lambda^2} \\;(\\text{at } k=\\lambda)",
                variables: "k \\ge \\sqrt{2}\\lambda\\text{ 인 단파는 연직시어가 아무리 커도 안정(정적안정도 효과)}.\\; \\text{장파는 } \\beta\\text{-효과로 안정}"
              },
              {
                latex: "\\sigma_{\\max,\\text{Eady}} \\approx 0.31\\,\\frac{f_0}{N}\\left|\\frac{d\\bar{u}}{dz}\\right|, \\qquad L_{\\max,\\text{Eady}} \\approx 3.9\\,\\frac{NH}{f_0} \\sim 4000\\,\\mathrm{km}",
                variables: "\\text{Eady 연속모델}(\\beta=0): \\text{최대성장률은 } f_0/N\\text{과 연직시어에 비례, 최대성장파장은 종관규모 } \\sim 4000\\,\\mathrm{km}"
              }
            ],
            mechanisms: [
              "▶ **서쪽 연직축 기울임과 에너지 전환 (5급 '26 기출)**: 경압불안정 파동이 성장하려면 기압골(지위고도 최소) 축이 고도가 높아짐에 따라 **서쪽으로 기울어지고**, 온도골 축은 **동쪽으로 기울어져야** 한다. 이때 따뜻한 남풍($v'>0, T'>0$)이 상승($\\omega'<0$)하고 찬 북풍($v'<0, T'<0$)이 하강($\\omega'>0$)하여 **극향 열수송($\\overline{v'T'}>0$)**과 **APE → EPE → EKE 전환**이 일어난다.",
              "▶ **Charney-Stern 일반화 필요조건**: 연속 경압대기에서 불안정이 발생하려면 영역 내부에서 기본류 준지균 위치소용돌이도 남북경도 $\\frac{\\partial\\bar{q}}{\\partial y} = \\beta - \\frac{\\partial^2\\bar{u}}{\\partial y^2} - \\frac{\\partial}{\\partial p}\\left(\\frac{f_0^2}{\\sigma}\\frac{\\partial\\bar{u}}{\\partial p}\\right)$가 부호를 바꾸거나, 내부 경도와 하부경계 온도경도($\\partial\\bar{T}_s/\\partial y$)가 반대 부호여야 한다."
            ],
            derivations: [
              {
                num: "①",
                title: "2층 준지균 모델 경압불안정 분산관계식 및 중립안정곡선 유도 (5급 '10, '19 기출)",
                steps: [
                  "Step 1. 상층(1: 250hPa)과 하층(3: 750hPa) QG 와도방정식과 중층(2: 500hPa) QG 열역학 방정식을 선형화하여 $\\omega_2'$를 소거하면 상·하층 유선함수($\\psi_1', \\psi_3'$) 연립식을 얻는다. 이를 순압모드 $\\psi_m = (\\psi_1'+\\psi_3')/2$와 경압모드 $\\psi_T = (\\psi_1'-\\psi_3')/2$로 합·차 변환한다:",
                  "$$\\left(\\frac{\\partial}{\\partial t} + u_m\\frac{\\partial}{\\partial x}\\right)\\nabla^2\\psi_m + U_T\\frac{\\partial}{\\partial x}\\nabla^2\\psi_T + \\beta\\frac{\\partial\\psi_m}{\\partial x} = 0$$",
                  "$$\\left(\\frac{\\partial}{\\partial t} + u_m\\frac{\\partial}{\\partial x}\\right)(\\nabla^2 - 2\\lambda^2)\\psi_T + U_T\\frac{\\partial}{\\partial x}(\\nabla^2 + 2\\lambda^2)\\psi_m + \\beta\\frac{\\partial\\psi_T}{\\partial x} = 0$$",
                  "Step 2. 평면파 해 $(\\psi_m, \\psi_T) = (A, B)e^{ik(x-ct)}$를 대입하면($\\nabla^2 \\to -k^2$) 계수행렬식 $= 0$ 조건으로부터 $c$에 대한 2차방정식을 얻는다:",
                  "$$\\big[(u_m - c)k^2 - \\beta\\big]\\big[(u_m - c)(k^2+2\\lambda^2) - \\beta\\big] - U_T^2 k^2(k^2 - 2\\lambda^2) = 0$$",
                  "Step 3. 근의 공식을 적용하면:",
                  "$$c = u_m - \\frac{\\beta(k^2+\\lambda^2)}{k^2(k^2+2\\lambda^2)} \\pm \\frac{\\sqrt{\\beta^2\\lambda^4 - k^4(4\\lambda^4 - k^4)U_T^2}}{k^2(k^2+2\\lambda^2)}$$",
                  "Step 4. $c$가 허수($c_i > 0$, 지수적 성장)가 될 조건은 근호 안 $< 0$: 즉 $4\\lambda^4 - k^4 > 0 \\implies k < \\sqrt{2}\\lambda$ (단파 차단)이면서 $U_T > \\frac{\\beta\\lambda^2}{k^2\\sqrt{4\\lambda^4-k^4}}$ (최솟값은 $k=\\lambda$에서 $U_{T,c} = \\beta/\\lambda^2$)."
                ],
                note: "5급 '19 기출(35점) 및 '26 기출의 핵심! $U_T$-$k$ 평면에 중립안정곡선을 그릴 때 $k=\\sqrt{2}\\lambda$ 수직 점근선(단파 차단)과 $k=\\lambda$ 최솟점($U_T=\\beta/\\lambda^2$)을 반드시 정확히 표기해야 한다."
              }
            ]
          }
        ]
      }
    ],
    questions: [
      {
        id: "q-d33-1",
        type: "mcq",
        noteRef: "ref-d33-baroclinic",
        q: "2층 준지균 경압불안정 모델에서 파수 $k$와 연직시어 $U_T$에 따른 안정도 특성으로 옳지 않은 것은?",
        choices: [
          "$k \\ge \\sqrt{2}\\lambda$인 단파 영역에서는 연직시어 $U_T$가 아무리 커도 경압불안정이 발생하지 않는다.",
          "최소 임계 연직시어 $U_{T,c} = \\beta/\\lambda^2$은 파수 $k = \\lambda$에서 나타난다.",
          "경압불안정 파동이 성장할 때 기압골 축은 고도에 따라 서쪽으로 기울어진다.",
          "$\\beta$-효과가 클수록 장파 영역의 경압불안정이 더욱 강화된다."
        ],
        answer: 3,
        exp: "$\\beta$-효과는 로스비파 복원력을 강화하여 장파 영역의 경압불안정을 **억제(안정화)**합니다."
      },
      {
        id: "q-d33-2",
        type: "essay",
        noteRef: "ref-d33-baroclinic",
        q: "[5급 기출 유형] 2층 준지균 경압모델의 순압·경압 모드 연립방정식으로부터 분산관계식 $c$를 유도하고, 단파 차단 조건($k<\\sqrt{2}\\lambda$), 최소 임계시어($U_{T,c}$), 그리고 성장 파동의 연직축 기울기 및 에너지 전환 과정을 서술하시오.",
        answer: "1) 순압모드 $\\psi_m$·경압모드 $\\psi_T$ 연립식에 $e^{ik(x-ct)}$ 대입 후 행렬식=0 전개 → $c = u_m - \\frac{\\beta(k^2+\\lambda^2)}{k^2(k^2+2\\lambda^2)} \\pm \\frac{\\sqrt{\\beta^2\\lambda^4 - k^4(4\\lambda^4-k^4)U_T^2}}{k^2(k^2+2\\lambda^2)}$.\n2) 불안정 조건: 단파 차단 $k < \\sqrt{2}\\lambda$, 최소 임계시어 $U_{T,c} = \\beta/\\lambda^2$ ($k=\\lambda$).\n3) 에너지 전환: 기압골 축 서쪽 기울임·온도골 동쪽 기울임 → 따뜻한 남풍 상승($\\overline{v'T'}>0, \\overline{\\omega'T'}<0$) → ZAPE → EPE → EKE 전환.",
        exp: "2010·2019·2026년 5급 기출의 최상위 핵심 문항입니다.",
        rubric: [
          "$\\psi_m, \\psi_T$ 연립방정식에서 분산관계식 $c$를 정확히 유도했는가?",
          "단파 차단 파수($k<\\sqrt{2}\\lambda$)와 최소 임계시어($\\beta/\\lambda^2$)를 도출했는가?",
          "기압골 축 서쪽 기울임과 극향 열수송($\\overline{v'T'}>0$)의 관계를 설명했는가?",
          "유효위치에너지(APE) → 섭동운동에너지(EKE) 전환 경로를 명시했는가?"
        ]
      }
    ]
  }
];
