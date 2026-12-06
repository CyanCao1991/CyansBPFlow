/* ==========================================================================
   views-guide.js — 使用指南（操作手册）
   ========================================================================== */
(function () {
  const U = TB.ui;

  function sec(id, num, title, sub, body) {
    return '<section class="guide-sec" id="' + id + '">' +
      '<div class="guide-sec-head"><span class="mono">' + num + '</span>' +
      '<div><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div></div>' +
      body + '</section>';
  }

  function steps(list) {
    return '<ol class="guide-steps">' + list.map((s) => '<li>' + s + '</li>').join('') + '</ol>';
  }

  function toolCard(o) {
    return '<section class="guide-tool" id="g-' + o.route + '">' +
      '<div class="guide-tool-head">' +
      '<span class="mono guide-code">' + o.code + '</span>' +
      '<div class="guide-tool-title"><strong>' + o.name + '</strong><em>' + o.stage + '</em></div>' +
      '<a class="btn sm" href="#/' + o.route + '">前往工具' + U.icon('arrow-right', 13) + '</a>' +
      '</div>' +
      '<div class="guide-when"><span class="stat-label">什么时候用</span><p>' + o.when + '</p></div>' +
      '<div class="guide-how"><span class="stat-label">操作步骤</span>' + steps(o.steps) + '</div>' +
      '<div class="guide-out"><span class="mono">OUTPUT</span><p>' + o.output + '</p></div>' +
      '</section>';
  }

  const toc = [
    ['g-start', '快速开始'],
    ['g-shell', '界面与全局操作'],
    ['g-tools', '工具逐项操作'],
    ['g-demands', '需求雷达', 1],
    ['g-cases', '案例智库', 1],
    ['g-benchmark', '标杆对标', 1],
    ['g-capability', '业务能力地图', 1],
    ['g-model', '业务模型画布', 1],
    ['g-solution', '解决方案画布', 1],
    ['g-review', '方案评审台', 1],
    ['g-roadmap', '落地路线图', 1],
    ['g-projects', '项目作战室', 1],
    ['g-value', '价值跟踪', 1],
    ['g-rules', '核心口径与算法'],
    ['g-flows', '三条典型工作流'],
    ['g-data', '数据与持久化'],
    ['g-api', '接入真实数据'],
    ['g-faq', '常见问题'],
    ['g-keys', '快捷键速查']
  ];

  const tocHtml = toc.map((t) => (
    '<button class="guide-toc-item' + (t[2] ? ' sub' : '') + '" data-action="guide-jump" data-target="' + t[0] + '">' + t[1] + '</button>'
  )).join('');

  const tools = [
    {
      route: 'demands', code: '01', name: '需求雷达', stage: '洞察预研',
      when: '业务方只给了一句模糊诉求、需要清洗季度需求池、或售前收集线索时。',
      steps: [
        '点右上「登记需求」。标题必填，其余建议一次填全：业务域、需求类型、提出人、业务负责人、衡量指标、痛点与业务影响。',
        '拖动「业务价值 / 紧迫度 / 可行性」三个滑杆（1–5），下方实时显示综合分；点「登记需求」后自动生成编号并置顶。',
        '用工具栏按业务域、类型、状态筛选，按综合分 / 时间 / 优先级排序；搜索框支持标题、业务域、负责人与标签。',
        '点任一行打开详情抽屉：看价值四问通过情况、交差诊断、评分与痛点；用底部按钮把状态推进为「调研中 → 已立项 → 已关闭」。',
        '访谈前点「访谈提纲」，共 8 个问题并附追问提示，可一键复制到会议记录。'
      ],
      output: '一份有证据、有负责人、有衡量指标的需求清单；高交差风险的需求先澄清，不直接进入方案。'
    },
    {
      route: 'cases', code: '02', name: '案例智库', stage: '洞察预研',
      when: '做方案预研、标杆对标，或需要向业务方证明「同类企业这么干过」时。',
      steps: [
        '在搜索框按案例名称、行业、标签检索；顶部 chip 按业务域过滤。',
        '点案例卡打开详情：背景、挑战、做法、成效（量化指标）、可复用点、适用条件与风险提示。',
        '详情底部「收藏案例」加入个人收藏；「复制案例摘要」生成纯文本，可直接贴进方案或邮件。',
        '顶部「导出收藏」把全部收藏案例批量复制，用于对比或方案附录。'
      ],
      output: '可复用的做法清单与适用条件判断，而不是照搬模板；先确认条件成立，再谈复用。'
    },
    {
      route: 'benchmark', code: '03', name: '标杆对标', stage: '洞察预研',
      when: '做年度规划、向上汇报差距、判断下一阶段先补哪块能力时。',
      steps: [
        '右上切换对标档位：行业平均 / 区域标杆 / 灯塔工厂，雷达图与表格同步刷新。',
        '雷达图三条线：本企业当前（墨黑）、对标对象（赤锈）、2027 目标（工业青）。',
        '点表格任一行，底部会给出该业务域的差距解读与补齐方向。',
        '关注「优先补齐 TOP 3 GAPS」；差距 ≥1.5 级标记为「重点补齐」。',
        '点「复制对标结论」导出当前档位的六域对比文本。'
      ],
      output: '6 个业务域的差距排序、成熟度判断与补齐优先级，可直接用于规划汇报。'
    },
    {
      route: 'capability', code: '04', name: '业务能力地图', stage: '建模设计',
      when: '需要回答「从哪里动刀」、做能力盘点、或找跨系统断点时。',
      steps: [
        '两个页签：「业务能力地图」按业务域看 L2 能力；「端到端流程痛点」看订单到交付的 7 个环节。',
        '地图页可切换「按成熟度 / 按业务价值」，色阶与数值对应图例等级。',
        '点任一能力块，右侧显示成熟度、业务价值、优先级、系统支撑、现状痛点与数字化机会。',
        '点「带入方案画布」，该能力会自动写入方案草稿的名称、目标与组件。',
        '流程页点环节查看周期、责任角色、支撑系统与痛点，同样可「带入方案画布」。',
        '点「导出能力清单」复制全部业务域的能力与成熟度。'
      ],
      output: '能力短板清单与可立项的数字化机会，作为路线图与方案的输入。'
    },
    {
      route: 'model', code: '05', name: '业务模型画布', stage: '建模设计',
      when: '进入新业务域或新模式，需要先讲清价值与运行逻辑，避免直接堆功能时。',
      steps: [
        '顶部选择业务域：计划管理 / 生产执行 / 质量管理 / 供应链协同 / 设备管理。',
        '九宫格直接点击编辑：重要伙伴、关键业务、核心资源、价值主张、客户关系、渠道通路、服务对象、成本结构、收益结构；停止输入后自动保存，右上显示保存状态。',
        '点「AI 初稿」生成九宫格草稿（当前为本地桩，再次生成会覆盖当前内容）。',
        '点「复制全文」导出九宫格文本；「重置」恢复模板（会覆盖当前编辑）。',
        '用底部三条自检验证一致性：价值主张能否一句话说清、关键业务是否支撑主张、成本结构是否对应核心资源。'
      ],
      output: '一页业务模式说明，作为解决方案的上游假设与评审依据。'
    },
    {
      route: 'solution', code: '06', name: '解决方案画布', stage: '方案评审',
      when: '售前出方案、准备立项材料、需要一页纸对齐业务与 IT 时。',
      steps: [
        '填写方案名称与业务发起人；业务目标尽量写成「基线 → 目标值」。',
        '关键场景、数据与集成、技术架构、预期收益、关键风险均为「每行一条」，直接在文本域内换行。',
        '在能力组件库点选组件，选中项会进入右侧蓝图的「应用能力」层，再点一次取消。',
        '右侧「方案一页纸」实时预览四层结构（业务场景 / 应用能力 / 数据集成 / 技术底座）与文档摘要。',
        '「复制方案」导出全文；「载入模板」恢复 APS 示例（会覆盖当前方案）；「生成方案摘要」输出评审用摘要（本地桩）。'
      ],
      output: '可评审的一页纸方案与可复制摘要，是评审台的直接输入。'
    },
    {
      route: 'review', code: '07', name: '方案评审台', stage: '方案评审',
      when: '方案进入立项或阶段门禁前，需要一次有结论、有留痕的评审时。',
      steps: [
        '选择评审方案（来自项目作战室的项目）并填写评审人；切换方案会载入该方案的评分预设并清空评语。',
        '六个维度按证据打 1–5 分：业务价值 25%、方案完整性 20%、落地可行性 20%、架构与数据合规 15%、成本效益 10%、风险可控 10%。',
        '拖动滑杆时右侧总分与门禁结论实时计算；每个维度可填写评语与待补项。',
        '门禁结论：≥4.0 通过；3.3–3.9 有条件通过；<3.3 退回完善。',
        '「保存草稿」只保存当前评分；「提交评审」生成评审记录并写入下方历史表。'
      ],
      output: '带加权分、门禁结论、评语与历史留痕的一次决策，而不是一次印象打分。'
    },
    {
      route: 'roadmap', code: '08', name: '落地路线图', stage: '交付落地',
      when: '做季度 / 年度排期，或资源争抢需要给出排序依据时。',
      steps: [
        '左侧价值 / 可行性矩阵：横轴可行性、纵轴业务价值，气泡大小代表投入；颜色对应速赢 / 战略投入 / 顺手做 / 暂缓四个象限。',
        '点气泡或下方季度卡选中议题，右侧显示象限判断、预期收益、负责人与排期建议。',
        '用 Q1–Q4 按钮调整季度；「自动排期」按价值 60% + 可行性 40% 排序填入四个季度。',
        '「复制路线图」按季度导出文本，可直接贴进规划材料。',
        '「带入方案画布」把议题转成方案草稿。'
      ],
      output: '2027 年四季度排期与优先级依据；当前排期年度固定为 2027。'
    },
    {
      route: 'projects', code: '09', name: '项目作战室', stage: '交付落地',
      when: '周会跟踪交付、需要升级风险或同步项目状态时。',
      steps: [
        '「项目看板」分四列：待启动 / 进行中 / 待验收 / 已上线；卡片显示进度、风险、负责人与交付日。',
        '点卡片标题打开详情（进度、健康分、相关 RAID）；用左右按钮回退或推进状态，待验收项目点「上线」会置为已上线且进度 100%。',
        '点「新建项目」填名称、业务域、负责人、优先级、风险等级、交付日与初始状态。',
        '「RAID 台账」按风险 / 假设 / 问题 / 依赖过滤；点「关闭 / 重开」切换状态，状态会保存。',
        '点「复制周报」导出项目状态统计、重点风险与待决策事项。'
      ],
      output: '状态清晰的项目组合与可直接进周会的风险清单。'
    },
    {
      route: 'value', code: '10', name: '价值跟踪', stage: '运营价值',
      when: '系统上线后 1–3 个月复盘、季度经营分析、需要证明价值兑现时。',
      steps: [
        '右上切换「年度 / 本季度」，卡片数值、趋势与进度同步切换。',
        '6 张 KPI 卡显示名称、责任部门与项目、状态徽标、当前值、迷你趋势、基线与目标。',
        '状态口径：目标达成度 ≥100% 已达成、90–99% 在轨、<90% 滞后；指标方向自动识别（越高越好 / 越低越好）。',
        '点卡片查看详情：基线 / 当前 / 目标、趋势、距目标差距与复盘建议。',
        '下方查看收益构成（已兑现 / 年度计划，单位万元）、系统采用率与价值复盘洞察；采用率低于 50% 会提示先复盘流程适配与培训。',
        '点「复制价值复盘」导出当前口径的文本。'
      ],
      output: '可证明的价值兑现情况、采用率风险与下一步改进点。'
    }
  ];

  const toolsHtml = tools.map(toolCard).join('');

  const rules = [
    ['需求综合分', '(业务价值 × 0.45 + 紧迫度 × 0.3 + 可行性 × 0.25) × 2，满分 10；三个输入各为 1–5。'],
    ['交差风险', '价值四问（解决谁的问题 / 不做会怎样 / 如何衡量 / 谁为结果负责）命中 ≥3 为低、=2 为中、≤1 为高。'],
    ['评审加权分', '业务价值 25% + 方案完整性 20% + 落地可行性 20% + 架构与数据合规 15% + 成本效益 10% + 风险可控 10%。'],
    ['评审门禁', '加权分 ≥4.0 通过；3.3–3.9 有条件通过；<3.3 退回完善。'],
    ['KPI 达成度', '越高越好：实际 ÷ 目标；越低越好：目标 ÷ 实际。≥100% 已达成、90–99% 在轨、<90% 滞后。'],
    ['CMMM 成熟度', '<1.8 L1 规划；<2.6 L2 规范；<3.4 L3 集成；<4.2 L4 优化；≥4.2 L5 引领。'],
    ['路线图象限', '价值 ≥5.5 且可行性 ≥5.5 为速赢；仅价值高为战略投入；仅可行性高为顺手做；其余暂缓。'],
    ['项目健康度', '低于 70 需干预；风险等级与进度共同决定看板卡片的风险色。']
  ];

  const rulesRows = rules.map((r) => '<tr><td class="strong">' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('');

  const flows = [
    {
      tag: 'A', title: '重大项目售前：半天出一版可评审方案', meta: '约 2.5–3 小时',
      steps: [
        '<b>0:00 线索收敛</b>：在需求雷达登记 3–5 条线索，用综合分排序，只保留 1 条主诉求与 2 条支撑诉求。',
        '<b>0:20 找参照</b>：案例智库搜索同类行业与业务域，收藏 2–3 个案例，复制摘要备用。',
        '<b>0:40 定差距</b>：标杆对标切到灯塔工厂，确认差距最大的 1–2 个业务域。',
        '<b>1:00 找切口</b>：能力地图定位对应能力短板，「带入方案画布」形成初稿。',
        '<b>1:20 成方案</b>：补齐关键场景、数据集成、技术架构、预期收益与风险，生成方案摘要。',
        '<b>2:00 自评审</b>：评审台以评委视角自评，<3.3 先自行退回补齐；通过后复制方案与摘要。'
      ]
    },
    {
      tag: 'B', title: '长期业务域陪伴：每周 / 每月 / 每季节奏', meta: '固定节奏',
      steps: [
        '<b>每周一</b>：总览看待办与决策 → 作战室更新项目与 RAID → 复制周报发群。',
        '<b>每月</b>：需求雷达清洗需求池并推进状态；价值跟踪检查 KPI 与采用率，异常项进 RAID。',
        '<b>每季</b>：能力地图复盘成熟度变化；路线图重排下季度；方案评审台把新方案过一遍门禁。',
        '<b>年末</b>：标杆对标复测六域水平，价值跟踪输出年度复盘，形成下一年度规划输入。'
      ]
    },
    {
      tag: 'C', title: '方案评审治理：评审前中后', meta: '一次完整门禁',
      steps: [
        '<b>评审前</b>：方案画布更新到最新版本，复制方案；评审台选对项目并填写评审人。',
        '<b>评审中</b>：六维逐项按证据打分，不做印象分；先看总分被哪一维拖累，再讨论是否放行。',
        '<b>评审后</b>：提交评审留痕；「有条件通过」的待补项写入项目 RAID，指定责任人与截止日，下轮评审复核。'
      ]
    }
  ];

  const flowsHtml = flows.map((f) => (
    '<article class="guide-flow">' +
    '<div class="guide-flow-head"><span class="mono">' + f.tag + '</span><div><strong>' + f.title + '</strong><em>' + f.meta + '</em></div></div>' +
    steps(f.steps) + '</article>'
  )).join('');

  const faq = [
    ['刷新后数据会丢吗？', '不会。所有修改在停止输入约 160ms 后自动写入浏览器本地存储；换浏览器、换设备、无痕模式或清除站点数据才会丢失。'],
    ['需求分和评审分是怎么算的？', '见「核心口径与算法」。需求分是三维加权后乘 2；评审分是六维按权重加权，结果保留一位小数。'],
    ['「AI 初稿 / 生成方案摘要」是真模型吗？', '当前是本地异步桩，返回固定示例内容。替换 api.js 中对应函数即可接入真实模型或后端接口。'],
    ['能多人协作吗？', '不能。当前是单机本地存储，每个人打开都有自己的数据副本；需要协作要接入后端与登录。'],
    ['手机上能用吗？', '能。宽度 ≤1024px 时侧栏变为抽屉，表格可横向滚动，看板与卡片会自动换行。'],
    ['能导出 Excel 或 Word 吗？', '当前提供「复制文本」与「打印 / 存为 PDF」。Excel 导出需要接后端或另加导出逻辑。'],
    ['公开链接安全吗？', '站点只是公开的静态文件，不含你的本地数据；但不要把真实敏感资料写进示例数据后再公开部署。'],
    ['为什么有些数据改不了？', '案例、标杆、路线图议题与 RAID 条目来自 mock 固定数据；可改的是需求、模型、方案、评审、项目、待办、RAID 关闭状态与季度排期。'],
    ['清空后怎么恢复演示数据？', '清除本站浏览器数据，或在控制台执行 localStorage.removeItem("sx-toolbox-v1") 后刷新页面。']
  ];

  const faqHtml = faq.map((f) => (
    '<div class="guide-faq"><strong>' + f[0] + '</strong><p>' + f[1] + '</p></div>'
  )).join('');

  const keys = [
    ['⌘K / Ctrl+K', '打开快速搜索，检索工具与需求'],
    ['Esc', '关闭弹窗 / 抽屉 / 侧栏'],
    ['Enter / Space', '触发当前聚焦的卡片、气泡或按钮'],
    ['Tab', '在表单、卡片与按钮之间移动焦点'],
    ['⌘P / Ctrl+P', '打印当前页面，可在打印对话框中存为 PDF']
  ];

  const keysRows = keys.map((k) => '<tr><td><kbd>' + k[0] + '</kbd></td><td>' + k[1] + '</td></tr>').join('');

  TB.views.guide = function () {
    return U.pageHead({
      kick: '11 / 使用帮助 / 使用指南',
      title: '把工具箱真正用起来。',
      lede: '从快速上手到逐项操作，再到口径、工作流与数据接入；建议第一次按顺序读一遍，之后把它当速查手册。',
      actions: '<button class="btn" data-action="guide-print">' + U.icon('download', 15) + '打印 / 存为 PDF</button>' +
        '<a class="btn primary" href="#/overview">' + U.icon('dashboard', 15) + '回到总览</a>'
    }) +
      '<div class="guide-meta">' +
      '<div><b>11</b><span>个工具 / 5 个阶段</span></div>' +
      '<div><b>0</b><span>外部依赖，离线可用</span></div>' +
      '<div><b>本地</b><span>数据保存在当前浏览器</span></div>' +
      '</div>' +
      '<div class="guide-layout">' +
      '<aside class="guide-toc"><div class="guide-toc-title mono">CONTENTS</div>' + tocHtml + '</aside>' +
      '<div class="guide-doc">' +

      sec('g-start', '00', '快速开始', '三步进入工作状态。',
        '<div class="guide-cards">' +
        '<div class="guide-card"><span class="mono">STEP 1</span><strong>打开即用</strong><p>双击 index.html，或访问已发布地址。无需登录、无需联网，所有资源本地加载。</p></div>' +
        '<div class="guide-card"><span class="mono">STEP 2</span><strong>先看总览</strong><p>从 KPI、待办与「需要你决策」判断今天推进什么，再进入对应工具。</p></div>' +
        '<div class="guide-card"><span class="mono">STEP 3</span><strong>边用边存</strong><p>所有修改自动保存在当前浏览器；重要方案用「复制」或打印 PDF 留档。</p></div>' +
        '</div>' +
        '<div class="callout amber">' + U.icon('alert', 17) + '<div><strong>先说明数据边界</strong><br>当前内置的是制造业示例数据（2026-12-06 口径），用于演示工具方法与交互；正式使用前请替换为真实业务信息。接入方式见「接入真实数据」。</div></div>' +
        '<div class="section-title-sm">按场景选入口</div>' +
        '<div class="table-wrap"><table class="table guide-table"><thead><tr><th>你的场景</th><th>建议起点</th><th>推荐路径</th></tr></thead><tbody>' +
        '<tr><td class="strong">重大项目售前 / 方案设计</td><td>需求雷达</td><td>需求雷达 → 案例智库 → 标杆对标 → 解决方案画布 → 方案评审台</td></tr>' +
        '<tr><td class="strong">长期绑定业务域陪伴</td><td>业务能力地图</td><td>业务能力地图 → 需求雷达 → 落地路线图 → 项目作战室 → 价值跟踪</td></tr>' +
        '<tr><td class="strong">方案评审与治理</td><td>方案评审台</td><td>解决方案画布 → 方案评审台 → 项目作战室（RAID 跟踪）</td></tr>' +
        '<tr><td class="strong">全周期兼顾</td><td>工作台总览</td><td>总览串联五个阶段，按待办与决策逐项推进</td></tr>' +
        '</tbody></table></div>'
      ) +

      sec('g-shell', '01', '界面与全局操作', '导航、搜索、弹层与保存，一套规则贯穿全部工具。',
        '<div class="guide-two">' +
        '<div><div class="section-title-sm">左侧导航</div><ul class="bullet-list">' +
        '<li>按阶段分组：00 总览、01 洞察预研、02 建模设计、03 方案评审、04 交付落地、05 运营价值、06 使用帮助。</li>' +
        '<li>编号与阶段顺序一致，可按 00 → 10 从左到右推进一个完整周期。</li>' +
        '<li>需求与评审旁的计数徽标显示当前活跃数量。</li>' +
        '</ul></div>' +
        '<div><div class="section-title-sm">顶栏</div><ul class="bullet-list">' +
        '<li>面包屑显示当前工具，随路由切换。</li>' +
        '<li>搜索框或 ⌘K / Ctrl+K 打开命令面板，可搜工具与需求并直接跳转。</li>' +
        '<li>桌面端点左上菜单可收起侧栏；≤1024px 时侧栏变为抽屉，点遮罩或 Esc 关闭。</li>' +
        '</ul></div>' +
        '</div>' +
        '<div class="guide-two" style="margin-top:14px">' +
        '<div><div class="section-title-sm">弹层</div><ul class="bullet-list">' +
        '<li>抽屉用于查看详情（需求、案例、项目、KPI），弹窗用于登记与新建。</li>' +
        '<li>点右上关闭、点遮罩或按 Esc 均可退出。</li>' +
        '</ul></div>' +
        '<div><div class="section-title-sm">保存与反馈</div><ul class="bullet-list">' +
        '<li>表单与画布编辑自动保存，不设全局保存按钮。</li>' +
        '<li>操作结果以右上角 Toast 提示，如「需求已登记 D-2613」。</li>' +
        '<li>复制按钮优先用剪贴板 API，失败时自动降级为兼容复制。</li>' +
        '</ul></div>' +
        '</div>'
      ) +

      sec('g-tools', '02', '工具逐项操作', '每个工具都按「什么时候用 → 怎么做 → 产出什么」组织。',
        toolsHtml) +

      sec('g-rules', '03', '核心口径与算法', '评分与门禁是讨论的起点，不是结论本身。',
        '<div class="table-wrap"><table class="table guide-table"><thead><tr><th style="width:150px">口径</th><th>规则</th></tr></thead><tbody>' + rulesRows + '</tbody></table></div>' +
        '<div class="callout teal">' + U.icon('info', 17) + '<div><strong>使用建议</strong><br>先看证据是否齐全，再看分数高低。需求分低但合规刚需的，仍应保留并单列；评审分高但数据基础不实的，应在评语中明确待验证项。</div></div>'
      ) +

      sec('g-flows', '04', '三条典型工作流', '把工具串成可执行的节奏，而不是逐个点开。',
        '<div class="guide-flows">' + flowsHtml + '</div>'
      ) +

      sec('g-data', '05', '数据与持久化', '知道数据存在哪，才知道什么时候该留档。',
        '<div class="guide-two">' +
        '<div><div class="section-title-sm">保存在哪里</div><ul class="bullet-list">' +
        '<li>浏览器 localStorage，键名 <span class="mono">sx-toolbox-v1</span>。</li>' +
        '<li>范围：需求与筛选、案例收藏、业务模型、解决方案、评审草稿与历史、季度排期、项目、RAID 关闭状态、待办、侧栏状态。</li>' +
        '<li>保存为 160ms 防抖，停止输入后自动落盘。</li>' +
        '</ul></div>' +
        '<div><div class="section-title-sm">边界与留档</div><ul class="bullet-list">' +
        '<li>不同步：同一浏览器同一地址才共享数据，换设备或隐身模式不共享。</li>' +
        '<li>公开链接上的每个访问者，数据各自独立，互不可见。</li>' +
        '<li>需要长期留档时，用「复制方案 / 复制全文 / 复制价值复盘」，或打印为 PDF。</li>' +
        '</ul></div>' +
        '</div>' +
        '<div class="callout">' + U.icon('refresh', 17) + '<div><strong>重置演示数据</strong><br>清除本站浏览器数据，或在控制台执行 <span class="mono">localStorage.removeItem("sx-toolbox-v1")</span> 后刷新。注意：这会一并清空你自己录入的内容。</div></div>'
      ) +

      sec('g-api', '06', '接入真实数据', '从演示到生产，只需要替换数据层，不改页面结构。',
        '<div class="section-title-sm">分层结构</div>' +
        '<div class="guide-layers">' +
        '<div><span class="mono">01</span><strong>mock.js</strong><p>单一数据源。需求、案例、能力、项目、KPI 等实体字段，可直接对应未来表结构。</p></div>' +
        '<div><span class="mono">02</span><strong>state.js</strong><p>状态层与 localStorage 读写；替换 loadState / saveState 即可换成后端持久化。</p></div>' +
        '<div><span class="mono">03</span><strong>api.js</strong><p>5 个异步桩：拉取需求、登记需求、生成模型初稿、生成方案摘要、提交评审；均带 delay 与接口注释。</p></div>' +
        '<div><span class="mono">04</span><strong>views-*.js</strong><p>只负责渲染与交互，不直接关心数据来自本地还是接口。</p></div>' +
        '</div>' +
        '<div class="section-title-sm">建议接入顺序</div>' +
        steps([
          '先把 <span class="mono">fetchDemands</span> 换成真实只读接口，确认列表与详情正常。',
          '再把 <span class="mono">createDemand</span> 换成写接口，校验编号生成与刷新。',
          '接入 <span class="mono">submitReview</span>，把评审记录落到后端，保留历史查询。',
          '最后接 <span class="mono">generateModelDraft</span> 与 <span class="mono">generateSolutionSummary</span>，替换本地桩。',
          '把 localStorage 持久化替换为后端保存，并补上登录、权限与审计。'
        ]) +
        '<div class="callout amber">' + U.icon('shield', 17) + '<div><strong>安全提醒</strong><br>公开静态站点上的文件任何人可读。真实客户资料、报价、工艺参数等敏感数据不要写进静态示例；需要鉴权时部署到内网或加统一登录。</div></div>'
      ) +

      sec('g-faq', '07', '常见问题', '先把高频疑问一次说清。',
        '<div class="guide-faqs">' + faqHtml + '</div>'
      ) +

      sec('g-keys', '08', '快捷键速查', '少用鼠标，推进更快。',
        '<div class="table-wrap"><table class="table guide-table"><thead><tr><th style="width:180px">按键</th><th>作用</th></tr></thead><tbody>' + keysRows + '</tbody></table></div>'
      ) +

      '<div class="guide-foot">使用指南 V1.0 · 对应工具箱 2026-12 版 · 示例数据口径 2026-12-06。建议每季度随业务域与口径变化同步更新本页。</div>' +
      '</div></div>';
  };
})();
