/* ==========================================================================
   mock.js — 单一数据源（制造业业务数字化场景）
   所有页面从这里取数；字段即未来接口的实体结构。
   ========================================================================== */
window.TB = window.TB || {};

TB.TOOLS = [
  { route: 'overview',  code: '00', name: '工作台总览', stage: '总览',     icon: 'dashboard', desc: '全周期推进状态、关键决策与工具索引' },
  { route: 'demands',   code: '01', name: '需求雷达',   stage: '洞察预研', icon: 'inbox',     desc: '收集、清洗、评估需求，识别交差需求' },
  { route: 'cases',     code: '02', name: '案例智库',   stage: '洞察预研', icon: 'library',   desc: '制造标杆案例拆解与可复用条件判断' },
  { route: 'benchmark', code: '03', name: '标杆对标',   stage: '洞察预研', icon: 'target',    desc: 'CMMM 成熟度雷达、差距识别与补齐建议' },
  { route: 'capability',code: '04', name: '业务能力地图',stage: '建模设计', icon: 'network',   desc: 'L1/L2 能力热力、系统支撑与数字化机会' },
  { route: 'model',     code: '05', name: '业务模型画布',stage: '建模设计', icon: 'layers',    desc: '九宫格业务模式画布，澄清价值与运行逻辑' },
  { route: 'solution',  code: '06', name: '解决方案画布',stage: '方案评审', icon: 'bulb',      desc: '业务目标→能力→数据→技术的一页纸蓝图' },
  { route: 'review',    code: '07', name: '方案评审台', stage: '方案评审', icon: 'clipboard', desc: '六维加权评分、门禁结论与评审留痕' },
  { route: 'roadmap',   code: '08', name: '落地路线图', stage: '交付落地', icon: 'map',       desc: '价值/可行性矩阵与季度排期' },
  { route: 'projects',  code: '09', name: '项目作战室', stage: '交付落地', icon: 'kanban',    desc: '项目看板推进与 RAID 台账' },
  { route: 'value',     code: '10', name: '价值跟踪',   stage: '运营价值', icon: 'trend',     desc: 'KPI 基线/目标/实际、收益构成与采用率' },
  { route: 'guide',     code: '11', name: '使用指南',   stage: '使用帮助', icon: 'book',      desc: '快速开始、逐项操作、核心口径与数据接入' }
];

TB.DB = {
  meta: {
    user: '林知远',
    role: '业务数字化 BP / 解决方案专家',
    org: '制造事业部 · 业务数字化组',
    date: '2026-12-06'
  },

  focus: {
    time: '今天 15:00 · 第二会议室',
    title: 'APS 智能排产一期 · 方案评审',
    desc: '评审材料 V0.9 已就绪，3 位评委待确认。本次重点校验业务目标是否可量化、数据基础是否支撑、与 MES 的边界是否清晰。',
    primary: { label: '进入评审台', route: 'review' },
    secondary: { label: '查看方案画布', route: 'solution' }
  },

  decisions: [
    { id: 'DC-01', title: 'APS 一期方案评审结论', meta: '方案评审 · 3 位评委', due: '今天 15:00', tone: 'rust', route: 'review', action: '进入评审' },
    { id: 'DC-02', title: '供应商协同 SRM 是否立项', meta: '路线图 · 需补充投入产出测算', due: '12-08', tone: 'amber', route: 'roadmap', action: '查看看板' },
    { id: 'DC-03', title: '主数据治理范围确认', meta: 'BOM / 物料 / 供应商三域', due: '12-09', tone: 'teal', route: 'capability', action: '查看能力' },
    { id: 'DC-04', title: '质量追溯 UAT 遗留 P1 处置', meta: '项目作战室 · 2 项未闭环', due: '12-10', tone: 'amber', route: 'projects', action: '查看项目' }
  ],

  todos: [
    { id: 'T-01', text: '确认 APS 评审评委与材料版本', due: '今天 15:00', done: false, tone: 'rust' },
    { id: 'T-02', text: '回复质量部追溯范围变更', due: '今天 18:00', done: false, tone: 'amber' },
    { id: 'T-03', text: '准备主数据治理周会材料', due: '明天 10:00', done: false, tone: 'teal' },
    { id: 'T-04', text: '更新 2027 Q1 路线图与预算', due: '12-09', done: false, tone: 'neutral' }
  ],

  activity: [
    { time: '11:20', text: '登记需求 D-2612「排产结果按设备能力自动校正」' },
    { time: '10:05', text: '完成 6 大维度标杆对标，供应链协同差距最大' },
    { time: '昨天', text: '更新 APS 方案画布至 V0.9，补充数据与集成边界' },
    { time: '昨天', text: '质量追溯与 SPC 完成第 2 轮评审，加权 3.8' },
    { time: '12-04', text: '项目「订单全流程可视」正式上线' }
  ],

  demands: [
    {
      id: 'D-2612', title: '排产结果按设备能力自动校正', domain: '计划管理', type: '价值需求', priority: 'P0', status: '调研中',
      owner: '周启明 · 计划部', asker: '陈斌 · 计划主管', createdAt: '2026-11-18',
      kpi: '排产调整工时（小时/次）', pain: '多品种小批量插单后，计划员靠 Excel 手工核对设备与模具能力，一次调整约 3.5 小时。',
      impact: '插单响应慢，订单准时交付率被拉低约 6 个百分点。',
      value: 5, urgency: 4, feasibility: 4,
      q: { who: true, impact: true, measure: true, owner: true },
      tags: ['APS', '设备能力', '插单']
    },
    {
      id: 'D-2611', title: '车间日报自动汇总', domain: '生产执行', type: '交差需求', priority: 'P2', status: '待评估',
      owner: '李倩 · 生产部', asker: '某车间主任', createdAt: '2026-11-16',
      kpi: '', pain: '每天人工汇总 Excel，耗时约 1 小时，统计口径经常不一致。',
      impact: '重复劳动，暂未看到对交付或成本的可量化影响。',
      value: 3, urgency: 2, feasibility: 4,
      q: { who: true, impact: true, measure: false, owner: true },
      tags: ['MES', '报表']
    },
    {
      id: 'D-2610', title: '客户审厂资料一键导出', domain: '质量管理', type: '合规需求', priority: 'P1', status: '已立项',
      owner: '王敏 · 质量部', asker: '客户质量经理', createdAt: '2026-11-12',
      kpi: '审厂资料准备时长（人天）', pain: '每次客户审厂需从 QMS 与纸质记录中手工整理 12 类资料。',
      impact: '准备周期 7 天，影响新客户导入与年度审核评分。',
      value: 4, urgency: 5, feasibility: 4,
      q: { who: true, impact: true, measure: true, owner: true },
      tags: ['QMS', '审厂', '合规']
    },
    {
      id: 'D-2609', title: '供应商交期预测', domain: '供应链', type: '价值需求', priority: 'P1', status: '调研中',
      owner: '赵磊 · 采购部', asker: '采购总监', createdAt: '2026-11-10',
      kpi: '供应商按期交付率（%）', pain: '交期靠电话跟催，异常发现滞后，采购员每天约 2 小时用于确认到货。',
      impact: '缺料停线每月约 2.5 次，单次损失约 8 万元。',
      value: 5, urgency: 4, feasibility: 3,
      q: { who: true, impact: true, measure: true, owner: true },
      tags: ['SRM', '交期', '缺料']
    },
    {
      id: 'D-2608', title: '领导要一个经营驾驶舱', domain: '经营管理', type: '交差需求', priority: 'P1', status: '待评估',
      owner: '待定', asker: '分管副总', createdAt: '2026-11-08',
      kpi: '', pain: '看不到经营全貌，汇报材料每次临时拼。',
      impact: '', value: 3, urgency: 4, feasibility: 3,
      q: { who: true, impact: false, measure: false, owner: false },
      tags: ['驾驶舱', '经营指标']
    },
    {
      id: 'D-2607', title: '仓库拣货效率提升', domain: '仓储物流', type: '价值需求', priority: 'P1', status: '调研中',
      owner: '孙浩 · 物流部', asker: '仓储主管', createdAt: '2026-11-05',
      kpi: '单均拣货时长（分钟）', pain: '纸质拣货单，找货路径长，旺季依赖加班。',
      impact: '旺季拣货差错率 1.8%，加班成本每月约 6 万元。',
      value: 4, urgency: 3, feasibility: 4,
      q: { who: true, impact: true, measure: true, owner: true },
      tags: ['WMS', '扫码', '拣货']
    },
    {
      id: 'D-2606', title: '设备点检表电子化', domain: '设备管理', type: '价值需求', priority: 'P2', status: '待评估',
      owner: '张伟 · 设备部', asker: '设备工程师', createdAt: '2026-11-03',
      kpi: '点检漏检率（%）', pain: '纸质点检表回收慢，漏检与代签难以发现。',
      impact: '设备异常发现滞后，去年因此发生 3 次非计划停机。',
      value: 4, urgency: 3, feasibility: 5,
      q: { who: true, impact: true, measure: true, owner: true },
      tags: ['EAM', '点检', '移动端']
    },
    {
      id: 'D-2605', title: '质量异常自动通知班组', domain: '质量管理', type: '价值需求', priority: 'P1', status: '已立项',
      owner: '王敏 · 质量部', asker: '质量工程师', createdAt: '2026-10-28',
      kpi: '异常响应时长（分钟）', pain: '异常靠电话逐级通知，平均 45 分钟才到班组。',
      impact: '响应窗口内可能产生批量不良，单次质量成本约 12 万元。',
      value: 4, urgency: 4, feasibility: 4,
      q: { who: true, impact: true, measure: true, owner: true },
      tags: ['QMS', 'SPC', '预警']
    },
    {
      id: 'D-2604', title: '生产报工与计件工资打通', domain: '生产执行', type: '价值需求', priority: 'P2', status: '待评估',
      owner: '李倩 · 生产部', asker: '车间主任', createdAt: '2026-10-24',
      kpi: '工资核算差错率（%）', pain: '报工数据与 HR 计件规则两套口径，月底人工核对。',
      impact: '每月工资争议约 15 起，核算加班 3 人天。',
      value: 4, urgency: 2, feasibility: 3,
      q: { who: true, impact: true, measure: true, owner: true },
      tags: ['MES', 'HR', '计件']
    },
    {
      id: 'D-2603', title: '历史 Excel 报表全部搬进系统', domain: '数据治理', type: '交差需求', priority: 'P3', status: '已关闭',
      owner: '待定', asker: '财务分析岗', createdAt: '2026-10-20',
      kpi: '', pain: '报表分散在个人电脑，版本多。',
      impact: '', value: 2, urgency: 1, feasibility: 4,
      q: { who: true, impact: false, measure: false, owner: false },
      tags: ['报表', '数据治理']
    },
    {
      id: 'D-2602', title: '能耗按产线分摊', domain: '能源管理', type: '合规需求', priority: 'P1', status: '调研中',
      owner: '刘洋 · 能源部', asker: '能源主管', createdAt: '2026-10-18',
      kpi: '单位产值能耗（tce/万元）', pain: '目前只有总表计量，无法定位高耗能产线。',
      impact: '碳排核算与成本分摊失真，影响年度节能目标考核。',
      value: 4, urgency: 3, feasibility: 3,
      q: { who: true, impact: true, measure: true, owner: true },
      tags: ['能源', '碳排', '计量']
    },
    {
      id: 'D-2601', title: '排产规则要能自己配置', domain: '计划管理', type: '价值需求', priority: 'P1', status: '已立项',
      owner: '周启明 · 计划部', asker: '计划主管', createdAt: '2026-10-15',
      kpi: '规则调整周期（天）', pain: '每次调整排产规则都要找 IT 排期，平均 2 周。',
      impact: '业务变化响应慢，计划员绕开系统用 Excel。',
      value: 4, urgency: 3, feasibility: 4,
      q: { who: true, impact: true, measure: true, owner: true },
      tags: ['APS', '规则引擎', '配置化']
    }
  ],

  cases: [
    {
      id: 'C-001', title: '汽车零部件企业 APS 排产上线', industry: '汽车零部件', domain: '计划管理', year: 2025,
      summary: '多品种小批量、插单频繁的约束排产，用设备与模具能力模型替代 Excel 手工核对。',
      result: { value: '+12pt', label: '订单准时交付率' },
      tags: ['APS', '约束排产', '插单'],
      background: '年营收 18 亿元，3 个工厂，2000+ SKU；订单呈现多品种、小批量、插单频繁特征。',
      challenge: ['排产依赖 3 名计划员的 Excel 经验，规则不可复用', '设备与模具能力靠人工核对，插单响应 4 小时以上', 'ERP、MES 与排产表数据口径不一致'],
      approach: [
        '先做主数据治理：设备能力、模具、工艺路线三张基础表统一口径',
        '建立可解释的排产规则库，把计划员经验显性化为 23 条约束',
        'APS 与 MES 工单闭环，排产结果每 2 小时回写一次实际进度',
        '保留人工调整入口，但每次调整需记录原因，形成规则迭代'
      ],
      metrics: [
        { label: '订单准时交付率', from: '82%', to: '94%', delta: '+12pt' },
        { label: '排产编制工时', from: '3.5h', to: '1.6h', delta: '-54%' },
        { label: '在制库存', from: '1.8亿', to: '1.5亿', delta: '-15%' }
      ],
      reusable: ['排产规则必须与业务共同定义，不能只由 IT 输出', '先用 2 条产线跑通，再复制到全厂', '人工调整入口是落地关键，不是妥协'],
      conditions: ['设备与工艺基础数据准确率 ≥ 90%', '计划团队愿意参与规则共建', 'MES 工单进度可实时回写'],
      risks: ['基础数据不准会让算法结果不可信', '计划员可能绕开系统继续用 Excel']
    },
    {
      id: 'C-002', title: '电子制造 MES 与 WMS 集成，拣货提效', industry: '电子制造', domain: '仓储物流', year: 2025,
      summary: '用条码与波次拣货替代纸质单据，打通工单领料与仓库库存。',
      result: { value: '+35%', label: '拣货效率' },
      tags: ['WMS', 'MES', '条码'],
      background: 'SMT 与组装混合产线，日均工单 180 张，仓库 1.2 万个库位。',
      challenge: ['纸质拣货单，找货路径依赖老员工', '工单领料与库存扣减不同步', '旺季加班严重，差错率上升'],
      approach: ['库位与物料条码化，先做 2 个高周转仓区', '波次拣货与路径优化，按工单齐套率合并拣货', 'PDA 扫码领料，库存实时扣减', '拣货差错与绩效看板周复盘'],
      metrics: [
        { label: '单均拣货时长', from: '11min', to: '7.2min', delta: '-35%' },
        { label: '拣货差错率', from: '1.8%', to: '0.5%', delta: '-72%' },
        { label: '旺季加班成本', from: '6万/月', to: '3.4万/月', delta: '-43%' }
      ],
      reusable: ['先条码化再谈路径优化，顺序不能反', '波次策略要按订单结构设计，不能照搬', '用差错率与绩效绑定推动执行'],
      conditions: ['库位与物料编码规范稳定', 'PDA 网络覆盖完整', '仓库主管愿意调整作业流程'],
      risks: ['条码贴错会导致整条链路失真', '老员工抵触扫码作业']
    },
    {
      id: 'C-003', title: '装备制造质量追溯，客户审厂周期减半', industry: '装备制造', domain: '质量管理', year: 2024,
      summary: '从来料、过程到出货的全链路追溯，客户审厂资料一键导出。',
      result: { value: '-50%', label: '审厂资料准备周期' },
      tags: ['QMS', '追溯', '审厂'],
      background: '单件小批量装备制造，客户以头部工程机械与能源企业为主，审厂要求严格。',
      challenge: ['质量记录分散在纸质单据、Excel 与 QMS', '批次追溯靠人工翻档案', '客户审厂前集中补资料'],
      approach: [
        '统一质量记录模板与编码规则',
        '关键工序绑定批次、设备、人员与检验结果',
        '建立审厂资料包模板，按客户要求一键生成',
        'SPC 异常与追溯记录联动'
      ],
      metrics: [
        { label: '审厂准备周期', from: '7天', to: '3.5天', delta: '-50%' },
        { label: '追溯查询时长', from: '2h', to: '10min', delta: '-92%' },
        { label: '客户审厂不符合项', from: '6项', to: '2项', delta: '-67%' }
      ],
      reusable: ['追溯粒度先按客户要求定义，避免过度设计', '记录模板统一比系统功能更重要', '审厂资料包要版本化'],
      conditions: ['关键工序有稳定的批次标识', '质量部主导而非 IT 主导', '客户审厂要求可提前获取'],
      risks: ['批次标识不规范会让追溯断链', '一线记录负担增加导致抵触']
    },
    {
      id: 'C-004', title: '流程行业设备预测性维护', industry: '流程制造', domain: '设备管理', year: 2025,
      summary: '关键机组振动与温度在线监测，从定期维修转向状态维修。',
      result: { value: '-28%', label: '非计划停机' },
      tags: ['EAM', '预测性维护', '物联'],
      background: '连续生产流程行业，关键机组停机 1 小时损失约 40 万元。',
      challenge: ['关键设备靠定期检修，过度维修与失修并存', '故障预警依赖老师傅听音', '维修记录未结构化'],
      approach: ['先选 6 台高价值关键机组试点', '振动、温度、电流三类信号在线采集', '建立故障特征库与阈值模型', '预警工单自动进入 EAM，维修结果回流'],
      metrics: [
        { label: '非计划停机', from: '42h/季', to: '30h/季', delta: '-28%' },
        { label: '维修成本', from: '180万/年', to: '148万/年', delta: '-18%' },
        { label: '预警准确率', from: '—', to: '76%', delta: '首年' }
      ],
      reusable: ['先选高价值设备，不要全厂铺开', '预警必须接入工单闭环，否则没人处理', '故障特征库需要设备专家参与'],
      conditions: ['关键设备具备可采集信号', '设备部有专人负责模型运营', '维修记录可结构化'],
      risks: ['误报过多会让现场失去信任', '传感器安装影响生产需提前规划']
    },
    {
      id: 'C-005', title: '离散制造主数据治理，BOM 准确率跃升', industry: '离散制造', domain: '数据治理', year: 2024,
      summary: '以 BOM 为切口，统一物料、供应商与工厂主数据，支撑 ERP 与 MES 协同。',
      result: { value: '76%→98%', label: 'BOM 准确率' },
      tags: ['MDM', 'BOM', '数据治理'],
      background: '多工厂、多系统，物料编码重复率 18%，BOM 版本混乱。',
      challenge: ['物料一物多码，采购与库存口径不一致', 'BOM 与图纸不同步', '缺少主数据责任人与变更流程'],
      approach: ['成立主数据委员会，明确三类主数据 Owner', '清洗历史数据，建立编码规则与查重机制', 'BOM 与 PLM、ERP 双向校验', '主数据变更纳入 ECN 流程'],
      metrics: [
        { label: 'BOM 准确率', from: '76%', to: '98%', delta: '+22pt' },
        { label: '物料重复编码', from: '18%', to: '3%', delta: '-83%' },
        { label: '采购与库存对账差异', from: '每月2天', to: '每月0.5天', delta: '-75%' }
      ],
      reusable: ['主数据治理是组织问题，不是工具问题', '从一个高价值域切入，不要全面开花', '变更流程必须嵌入现有 ECN'],
      conditions: ['高层授权与跨部门委员会', '有明确的业务 Owner', '愿意投入 3-6 个月做数据清洗'],
      risks: ['治理周期长，容易被业务紧急需求打断', '清洗后的数据无人维护会反弹']
    },
    {
      id: 'C-006', title: '家电企业供应商协同，采购周期缩短', industry: '家电制造', domain: '供应链', year: 2025,
      summary: 'SRM 门户承接订单、交期与对账，供应商从被动接单到主动协同。',
      result: { value: '-20%', label: '采购周期' },
      tags: ['SRM', '供应商协同', '对账'],
      background: '300+ 供应商，采购订单靠邮件与电话，交期确认平均 2 天。',
      challenge: ['订单与交期确认靠人工', '供应商交付异常发现晚', '对账差异每月集中处理'],
      approach: ['先做订单与交期确认线上化', '供应商交付绩效看板与分级管理', '对账单在线协同与差异标注', '与 ERP 采购订单双向同步'],
      metrics: [
        { label: '采购周期', from: '12天', to: '9.6天', delta: '-20%' },
        { label: '交期确认时长', from: '2天', to: '4小时', delta: '-92%' },
        { label: '供应商门户激活率', from: '—', to: '78%', delta: '首年' }
      ],
      reusable: ['先解决供应商最痛的对账，再推协同', '分级运营，不要要求所有供应商同一节奏', '移动端确认是关键'],
      conditions: ['采购部有供应商运营专人', '供应商具备基本信息化能力', 'ERP 采购订单接口稳定'],
      risks: ['小供应商不会用导致数据缺失', '线下习惯短期难改变']
    },
    {
      id: 'C-007', title: '新能源企业能耗管理，单位能耗下降', industry: '新能源', domain: '能源管理', year: 2025,
      summary: '分产线计量与班次对标，把能耗从总账变成可管理的现场指标。',
      result: { value: '-11%', label: '单位产值能耗' },
      tags: ['能源', '碳排', '计量'],
      background: '两条电池产线，能源成本占制造成本 9%，只有总表计量。',
      challenge: ['无法定位高耗能产线与班次', '节能目标无法分解到班组', '碳排核算靠估算'],
      approach: ['关键产线与主要设备加装分项计量', '建立班次能耗基线和对标看板', '异常能耗自动提醒班组长', '碳排因子库与月度核算'],
      metrics: [
        { label: '单位产值能耗', from: '0.42', to: '0.37', delta: '-11%' },
        { label: '异常能耗发现', from: '月度', to: '实时', delta: '—' },
        { label: '碳排核算工时', from: '6人天/月', to: '1人天/月', delta: '-83%' }
      ],
      reusable: ['计量粒度决定管理粒度', '能耗指标要进班组绩效', '碳排核算先解决因子与边界'],
      conditions: ['关键设备可分项计量', '能源部有数据分析能力', '班组愿意接受能耗对标'],
      risks: ['计量设备投入较大', '节能措施可能影响产能']
    },
    {
      id: 'C-008', title: '机械企业经管驾驶舱，月结周期压缩', industry: '机械制造', domain: '经营管理', year: 2024,
      summary: '统一经营指标口径，从多套报表到一屏经营驾驶舱。',
      result: { value: '12→5天', label: '月结周期' },
      tags: ['驾驶舱', '指标体系', '月结'],
      background: '集团与工厂两套报表，指标口径不一致，每月经营会前集中对数。',
      challenge: ['同一指标多个口径', '数据靠人工汇总', '经营分析滞后于决策'],
      approach: ['先定义 28 个一级经营指标与口径', '指标中台统一取数，保留血缘', '驾驶舱按角色分层：集团/工厂/车间', '月结流程与系统时点绑定'],
      metrics: [
        { label: '月结周期', from: '12天', to: '5天', delta: '-58%' },
        { label: '经营报表人工工时', from: '22人天/月', to: '6人天/月', delta: '-73%' },
        { label: '指标口径争议', from: '每月5+', to: '每月1', delta: '-80%' }
      ],
      reusable: ['先定指标口径，再做驾驶舱', '指标中台不是报表堆叠', '月结时点要跟业务动作绑定'],
      conditions: ['高层推动指标口径统一', '财务与业务共同定义指标', '源系统数据质量可接受'],
      risks: ['驾驶舱做成花瓶，缺少决策动作', '指标口径反复变更']
    }
  ],

  benchmark: {
    dims: [
      { key: 'rd', name: '研发设计', current: 2.4, target: 4.0 },
      { key: 'plan', name: '计划排产', current: 2.8, target: 4.0 },
      { key: 'prod', name: '生产执行', current: 3.1, target: 4.2 },
      { key: 'supply', name: '供应链协同', current: 2.2, target: 3.8 },
      { key: 'quality', name: '质量管理', current: 2.9, target: 4.0 },
      { key: 'asset', name: '设备管理', current: 2.5, target: 3.9 }
    ],
    profiles: {
      average: { label: '行业平均', values: { rd: 2.9, plan: 3.1, prod: 3.3, supply: 2.8, quality: 3.2, asset: 3.0 } },
      region: { label: '区域标杆', values: { rd: 3.5, plan: 3.8, prod: 4.0, supply: 3.4, quality: 3.8, asset: 3.6 } },
      lighthouse: { label: '灯塔工厂', values: { rd: 4.3, plan: 4.4, prod: 4.6, supply: 4.2, quality: 4.3, asset: 4.4 } }
    },
    notes: {
      rd: 'PLM 与 ERP 的 BOM 尚未贯通，设计变更影响评估靠经验，是后续 APS 与 MES 的共同数据底座。',
      plan: '排产仍以 Excel 为主，约束规则未显性化；需求预测与主计划缺少滚动机制。',
      prod: 'MES 已覆盖工单与报工，但无纸化与实时绩效不足，工单进度对计划侧不透明。',
      supply: '供应商交期协同弱，齐套检查滞后，是当前对交付影响最大的短板。',
      quality: '质量记录分散，SPC 尚未真正运行，追溯粒度不足以支撑客户审厂。',
      asset: '点检保养已电子化，但设备状态未在线，预测性维护仍属空白。'
    }
  },

  capabilities: [
    {
      id: 'rd', name: '研发设计', icon: 'flask',
      caps: [
        { id: 'RD-01', name: '产品数据管理', maturity: 2.3, value: 3.8, systems: 'PLM / 共享盘', pain: '图纸版本与 BOM 不同步，现场偶发用错版本', opportunity: 'PLM—ERP BOM 集成与版本受控', priority: 'P1' },
        { id: 'RD-02', name: 'BOM 管理', maturity: 2.6, value: 4.6, systems: 'ERP / Excel', pain: '多工厂 BOM 口径不一致，变更影响难评估', opportunity: '统一 BOM 主数据与 ECN 流程', priority: 'P0' },
        { id: 'RD-03', name: '工艺设计', maturity: 3.0, value: 3.6, systems: 'CAPP / 工艺卡片', pain: '工艺变更未同步到工单与现场', opportunity: '工艺版本与工单绑定', priority: 'P2' },
        { id: 'RD-04', name: '设计变更管理', maturity: 2.1, value: 3.9, systems: '邮件 / OA', pain: '变更影响评估依赖个人经验', opportunity: 'ECN 流程与影响面分析', priority: 'P1' }
      ]
    },
    {
      id: 'plan', name: '计划管理', icon: 'calendar',
      caps: [
        { id: 'PL-01', name: '需求预测', maturity: 2.2, value: 4.0, systems: 'Excel / ERP', pain: '多品种小批量，预测准确率仅 62%', opportunity: '滚动预测与客户协同', priority: 'P1' },
        { id: 'PL-02', name: '主生产计划', maturity: 2.8, value: 4.3, systems: 'Excel', pain: '计划版本每周 3 版，口径不一', opportunity: 'MPS 与 APS 联动，版本留痕', priority: 'P1' },
        { id: 'PL-03', name: '高级排产 APS', maturity: 2.4, value: 4.8, systems: 'Excel', pain: '设备/模具能力手工核对，插单响应 3.5 小时', opportunity: '约束排产与快速重排', priority: 'P0' },
        { id: 'PL-04', name: '物料齐套', maturity: 2.6, value: 4.4, systems: 'ERP / 手工', pain: '齐套率 78%，缺料发现滞后', opportunity: '齐套预警与采购协同', priority: 'P0' }
      ]
    },
    {
      id: 'prod', name: '生产执行', icon: 'factory',
      caps: [
        { id: 'PR-01', name: '工单管理', maturity: 3.2, value: 4.2, systems: 'MES', pain: '工单变更与计划侧不同步', opportunity: '工单闭环与计划回写', priority: 'P1' },
        { id: 'PR-02', name: '报工与追溯', maturity: 3.0, value: 4.0, systems: 'MES / 纸质', pain: '报工延迟 2 小时，批次追溯粗', opportunity: '扫码报工与批次绑定', priority: 'P1' },
        { id: 'PR-03', name: '无纸化作业', maturity: 2.5, value: 3.7, systems: '纸质 / 看板', pain: '作业指导书与工单分离', opportunity: '工位终端与电子 SOP', priority: 'P2' },
        { id: 'PR-04', name: '生产绩效', maturity: 3.3, value: 3.5, systems: 'Excel', pain: '班组绩效次日才能看到', opportunity: '实时绩效与异常提醒', priority: 'P3' }
      ]
    },
    {
      id: 'quality', name: '质量管理', icon: 'shield',
      caps: [
        { id: 'QU-01', name: '来料检验', maturity: 3.1, value: 3.8, systems: 'QMS', pain: '检验标准与供应商批次未关联', opportunity: '检验标准库与供应商质量档案', priority: 'P2' },
        { id: 'QU-02', name: '过程 SPC', maturity: 2.4, value: 4.2, systems: 'Excel / 纸质', pain: 'SPC 图表人工画，异常发现晚', opportunity: '关键工序在线 SPC', priority: 'P1' },
        { id: 'QU-03', name: '不良品处理', maturity: 2.8, value: 3.9, systems: 'QMS / 邮件', pain: '不良品评审流程长，责任难追溯', opportunity: 'MRB 在线闭环', priority: 'P1' },
        { id: 'QU-04', name: '质量追溯', maturity: 2.9, value: 4.5, systems: 'QMS / 纸质', pain: '批次追溯靠翻档案，审厂准备 7 天', opportunity: '全链路追溯与审厂资料包', priority: 'P0' }
      ]
    },
    {
      id: 'supply', name: '供应链协同', icon: 'truck',
      caps: [
        { id: 'SU-01', name: '供应商管理', maturity: 2.5, value: 4.1, systems: 'SRM / Excel', pain: '供应商绩效靠采购员主观评价', opportunity: '分级与绩效看板', priority: 'P1' },
        { id: 'SU-02', name: '采购执行', maturity: 2.8, value: 4.0, systems: 'ERP / 邮件', pain: '订单与交期确认靠电话', opportunity: '订单在线确认与异常协同', priority: 'P1' },
        { id: 'SU-03', name: '仓储管理', maturity: 2.3, value: 3.9, systems: 'WMS / 纸质', pain: '库位不准，拣货路径长', opportunity: '条码化与波次拣货', priority: 'P1' },
        { id: 'SU-04', name: '物流协同', maturity: 2.0, value: 3.4, systems: 'TMS / 邮件', pain: '发运计划与生产脱节', opportunity: '发运看板与承运商协同', priority: 'P2' }
      ]
    },
    {
      id: 'asset', name: '设备管理', icon: 'wrench',
      caps: [
        { id: 'AS-01', name: '设备台账', maturity: 3.0, value: 3.5, systems: 'EAM', pain: '设备编码与财务资产口径不一致', opportunity: '设备主数据统一', priority: 'P2' },
        { id: 'AS-02', name: '点检保养', maturity: 2.6, value: 3.8, systems: 'EAM / 纸质', pain: '点检漏检与代签难发现', opportunity: '移动点检与漏检提醒', priority: 'P1' },
        { id: 'AS-03', name: '故障维修', maturity: 2.4, value: 4.0, systems: 'EAM / 电话', pain: '维修记录未结构化，知识不沉淀', opportunity: '维修工单与故障知识库', priority: 'P1' },
        { id: 'AS-04', name: '预测性维护', maturity: 1.8, value: 4.3, systems: '无', pain: '关键机组定期检修，过度与失修并存', opportunity: '关键设备状态监测与预警', priority: 'P1' }
      ]
    },
    {
      id: 'data', name: '数据与集成', icon: 'database',
      caps: [
        { id: 'DA-01', name: '主数据管理', maturity: 1.9, value: 4.7, systems: '各系统自维护', pain: '一物多码，BOM 与供应商口径不一', opportunity: 'MDM 与主数据治理机制', priority: 'P0' },
        { id: 'DA-02', name: '系统集成', maturity: 2.6, value: 4.3, systems: '点对点接口', pain: '接口散落，故障排查困难', opportunity: '集成平台与接口资产目录', priority: 'P1' },
        { id: 'DA-03', name: '数据中台', maturity: 2.2, value: 3.9, systems: '报表库', pain: '指标口径不统一，取数靠人', opportunity: '指标中台与数据血缘', priority: 'P2' },
        { id: 'DA-04', name: '报表分析', maturity: 2.8, value: 3.6, systems: 'BI / Excel', pain: '自助分析能力弱，报表堆叠', opportunity: '自助分析与角色化看板', priority: 'P2' }
      ]
    }
  ],

  process: [
    { id: 'PS-01', name: '需求预测', cycle: '3.5 天', owner: '计划部', system: 'Excel / ERP', pain: '多品种小批量，预测准确率仅 62%', opportunity: '滚动预测与客户协同', severity: 'high' },
    { id: 'PS-02', name: '订单评审', cycle: '1.5 天', owner: '销售 / 计划', system: 'OA / 邮件', pain: '产能与料况靠人工确认，评审结论不可追溯', opportunity: '评审规则化、在线化', severity: 'mid' },
    { id: 'PS-03', name: '主计划', cycle: '2 天', owner: '计划部', system: 'Excel', pain: '每周 3 个版本，口径不一', opportunity: 'MPS 与 APS 联动，版本留痕', severity: 'mid' },
    { id: 'PS-04', name: '排产', cycle: '3.5 小时/次', owner: '计划员', system: 'Excel', pain: '设备与模具能力手工核对，插单响应慢', opportunity: '约束排产与快速重排', severity: 'high' },
    { id: 'PS-05', name: '采购齐套', cycle: '7 天', owner: '采购部', system: 'ERP / SRM', pain: '齐套率 78%，到货异常发现晚', opportunity: '齐套预警与供应商协同', severity: 'high' },
    { id: 'PS-06', name: '生产执行', cycle: '5.2 天', owner: '生产部', system: 'MES / 纸质', pain: '工单进度不透明，报工延迟 2 小时', opportunity: '工单闭环与无纸化', severity: 'mid' },
    { id: 'PS-07', name: '发运交付', cycle: '1 天', owner: '物流部', system: 'TMS', pain: '发运计划与生产脱节，OTD 82%', opportunity: '交付可视与异常预警', severity: 'mid' }
  ],

  model: {
    domains: ['计划管理', '生产执行', '质量管理', '供应链协同', '设备管理'],
    definitions: [
      { key: 'partners', title: '重要伙伴', en: 'KEY PARTNERS', icon: 'handshake' },
      { key: 'activities', title: '关键业务', en: 'KEY ACTIVITIES', icon: 'workflow' },
      { key: 'resources', title: '核心资源', en: 'KEY RESOURCES', icon: 'boxes' },
      { key: 'value', title: '价值主张', en: 'VALUE PROPOSITION', icon: 'bulb' },
      { key: 'relations', title: '客户关系', en: 'CUSTOMER RELATIONS', icon: 'message' },
      { key: 'channels', title: '渠道通路', en: 'CHANNELS', icon: 'send' },
      { key: 'segments', title: '服务对象', en: 'SEGMENTS', icon: 'user' },
      { key: 'costs', title: '成本结构', en: 'COST STRUCTURE', icon: 'coins' },
      { key: 'revenue', title: '收益结构', en: 'REVENUE STREAMS', icon: 'trend' }
    ],
    defaults: {
      partners: 'ERP 实施商\nAPS 算法伙伴\n设备厂商\n高校仿真团队',
      activities: '需求预测\n主计划编制\n排产与重排\n齐套检查',
      resources: '计划员经验\n设备能力数据\nBOM 与工艺路线\n历史订单数据',
      value: '多品种小批量下，用可解释的排产规则把订单准时交付率提升到 94%，同时降低在制库存。',
      relations: '计划部牵头\n生产 / 采购 / 销售协同\n每周产销协同会',
      channels: '计划工作台\n排产看板\n移动端异常提醒',
      segments: '计划部（主）\n生产车间\n销售与客服\n供应链',
      costs: 'APS 软件许可\n算法调优人力\n主数据治理\n变更管理培训',
      revenue: '交付准时率提升带来的客户续单\n在制库存下降\n排产人力节省'
    }
  },

  solution: {
    defaults: {
      name: 'APS 智能排产一期',
      sponsor: '制造事业部 / 计划部',
      goal: '订单准时交付率 82% → 94%，排产编制工时下降 40%，在制库存下降 15%。',
      scenarios: ['多品种小批量插单', '设备与模具能力约束', '物料齐套校验', '异常插单快速重排'],
      components: ['APS 排产引擎', '排产规则库', '设备能力模型', '物料齐套检查', '排产可视化看板', '异常预警'],
      data: ['ERP：订单 / 库存 / BOM', 'MES：工单 / 报工 / 在制', 'EAM：设备状态 / 维修计划', 'SRM：到货计划 / 交期'],
      architecture: ['微服务 + 规则引擎', '时序数据库（设备状态）', 'API 网关 / 统一身份', '低代码报表'],
      benefits: ['OTD +12pt', '排产工时 -40%', '在制库存 -15%'],
      risks: ['基础数据准确率不足', '计划员使用习惯改变', '与 MES 排产边界不清']
    },
    componentLibrary: [
      'APS 排产引擎', '排产规则库', '设备能力模型', '物料齐套检查', '排产可视化看板', '异常预警',
      '工单闭环', '质量追溯', '供应商协同门户', '主数据服务', '指标中台', '低代码报表',
      '移动报工', '设备物联采集', '条码 / RFID', 'SPC 引擎'
    ]
  },

  reviewDims: [
    { key: 'value', name: '业务价值与目标', weight: 25, hint: '是否对准可量化的业务指标，而不是功能清单；不做会怎样。' },
    { key: 'completeness', name: '方案完整性', weight: 20, hint: '业务、数据、集成、组织与变革是否形成闭环。' },
    { key: 'feasibility', name: '落地可行性', weight: 20, hint: '数据基础、系统边界、实施节奏与资源是否可支撑。' },
    { key: 'architecture', name: '架构与数据合规', weight: 15, hint: '是否符合企业架构、主数据、安全与合规要求。' },
    { key: 'cost', name: '成本效益', weight: 10, hint: '投入产出是否合理，是否有更轻的替代方案。' },
    { key: 'risk', name: '风险可控', weight: 10, hint: '关键风险是否识别，是否有预案与责任人。' }
  ],

  reviewPresets: {
    'P-002': { value: 4, completeness: 3, feasibility: 3, architecture: 4, cost: 3, risk: 3 },
    'P-004': { value: 4, completeness: 3, feasibility: 3, architecture: 4, cost: 4, risk: 3 },
    'P-006': { value: 4, completeness: 4, feasibility: 4, architecture: 4, cost: 4, risk: 4 },
    'P-007': { value: 5, completeness: 4, feasibility: 2, architecture: 4, cost: 3, risk: 2 }
  },

  reviewHistory: [
    { id: 'R-2026-011', date: '2026-11-20', project: 'APS 智能排产一期', reviewer: '林知远', score: 3.4, gate: '有条件通过', status: '已归档' },
    { id: 'R-2026-010', date: '2026-10-28', project: '质量追溯与 SPC', reviewer: '林知远 / 王敏', score: 3.8, gate: '有条件通过', status: '已归档' },
    { id: 'R-2026-009', date: '2026-09-15', project: '订单全流程可视', reviewer: '林知远', score: 4.2, gate: '通过', status: '已归档' }
  ],

  initiatives: [
    { id: 'I-001', name: 'APS 智能排产一期', domain: '计划管理', value: 9, feasibility: 6, owner: '周启明', benefit: 'OTD +12pt', effort: 'L', quarter: 'Q1' },
    { id: 'I-002', name: '车间无纸化 2.0', domain: '生产执行', value: 7, feasibility: 8, owner: '李倩', benefit: '报工及时率 +30%', effort: 'M', quarter: 'Q1' },
    { id: 'I-003', name: '质量追溯与 SPC', domain: '质量管理', value: 8, feasibility: 5, owner: '王敏', benefit: '追溯时长 -70%', effort: 'L', quarter: 'Q2' },
    { id: 'I-004', name: '供应商协同 SRM', domain: '供应链', value: 7, feasibility: 6, owner: '赵磊', benefit: '采购周期 -20%', effort: 'M', quarter: 'Q2' },
    { id: 'I-005', name: '设备预测性维护', domain: '设备管理', value: 8, feasibility: 4, owner: '张伟', benefit: '非计划停机 -25%', effort: 'L', quarter: 'Q3' },
    { id: 'I-006', name: '订单全流程可视', domain: '销售 / 计划', value: 6, feasibility: 9, owner: '陈斌', benefit: '查询自助率 80%', effort: 'S', quarter: 'Q1' },
    { id: 'I-007', name: '主数据治理 MDM', domain: '数据治理', value: 9, feasibility: 5, owner: '吴迪', benefit: 'BOM 准确率 98%', effort: 'L', quarter: 'Q2' },
    { id: 'I-008', name: '能耗与碳排核算', domain: '能源管理', value: 5, feasibility: 7, owner: '刘洋', benefit: '单位能耗 -8%', effort: 'M', quarter: 'Q3' },
    { id: 'I-009', name: '经营驾驶舱', domain: '经营管理', value: 4, feasibility: 8, owner: '林知远', benefit: '月结 12→5 天', effort: 'M', quarter: 'Q4' }
  ],

  projects: [
    { id: 'P-001', name: '车间无纸化与工单闭环', domain: '生产执行', status: '进行中', progress: 62, owner: '李倩', due: '2027-02-28', risk: 'mid', health: 78, priority: 'P1' },
    { id: 'P-002', name: 'APS 智能排产一期', domain: '计划管理', status: '进行中', progress: 35, owner: '周启明', due: '2027-03-31', risk: 'high', health: 74, priority: 'P0' },
    { id: 'P-003', name: '供应商协同 SRM 升级', domain: '供应链', status: '待启动', progress: 0, owner: '赵磊', due: '2027-05-30', risk: 'mid', health: 68, priority: 'P1' },
    { id: 'P-004', name: '质量追溯与 SPC', domain: '质量管理', status: '进行中', progress: 48, owner: '王敏', due: '2027-03-31', risk: 'high', health: 71, priority: 'P1' },
    { id: 'P-005', name: '设备预测性维护试点', domain: '设备管理', status: '待验收', progress: 88, owner: '张伟', due: '2026-12-20', risk: 'mid', health: 82, priority: 'P2' },
    { id: 'P-006', name: '订单全流程可视', domain: '销售 / 计划', status: '已上线', progress: 100, owner: '陈斌', due: '2026-09-30', risk: 'low', health: 91, priority: 'P2' },
    { id: 'P-007', name: '主数据治理 MDM', domain: '数据治理', status: '进行中', progress: 41, owner: '吴迪', due: '2027-06-30', risk: 'high', health: 66, priority: 'P0' },
    { id: 'P-008', name: '能耗与碳排核算', domain: '能源管理', status: '待启动', progress: 0, owner: '刘洋', due: '2027-04-30', risk: 'low', health: 75, priority: 'P2' }
  ],

  raid: [
    { id: 'R-01', type: '风险', title: 'BOM 准确率不足，影响 APS 排产结果可信度', owner: '吴迪', severity: 'high', due: '2027-01-15', status: '处理中' },
    { id: 'R-02', type: '风险', title: '计划员对新排产规则的接受度低', owner: '周启明', severity: 'mid', due: '2027-02-01', status: '待处理' },
    { id: 'A-01', type: '假设', title: 'ERP 订单接口可在 Q1 前完成改造', owner: '张涛 · IT', severity: 'mid', due: '2027-01-31', status: '跟踪中' },
    { id: 'I-01', type: '问题', title: 'MES 报工数据延迟约 2 小时，影响排产回写', owner: '李倩', severity: 'high', due: '2026-12-15', status: '处理中' },
    { id: 'D-01', type: '依赖', title: '设备物联采集由设备部牵头，接口待确认', owner: '张伟', severity: 'mid', due: '2027-03-01', status: '待确认' },
    { id: 'R-03', type: '风险', title: '供应商协同上线影响现有对账流程', owner: '赵磊', severity: 'mid', due: '2027-04-15', status: '待处理' }
  ],

  valueKpis: [
    { id: 'K-01', name: '订单准时交付率', unit: '%', baseline: 82, target: 94, actualYear: 87.5, actualQuarter: 84.2, better: 'up', owner: '计划部', project: 'APS / 订单可视', trendYear: [82, 83.4, 84.8, 86.1, 87.5], trendQuarter: [82, 82.6, 83.1, 83.7, 84.2] },
    { id: 'K-02', name: '设备综合效率 OEE', unit: '%', baseline: 68, target: 78, actualYear: 78.4, actualQuarter: 70.5, better: 'up', owner: '设备部', project: '预测性维护 / MES', trendYear: [68, 70.1, 73.4, 76.2, 78.4], trendQuarter: [68, 68.8, 69.5, 70.0, 70.5] },
    { id: 'K-03', name: '质量一次合格率 FTQ', unit: '%', baseline: 92.5, target: 97, actualYear: 94.1, actualQuarter: 93.2, better: 'up', owner: '质量部', project: 'SPC / 追溯', trendYear: [92.5, 93.1, 93.6, 93.9, 94.1], trendQuarter: [92.5, 92.7, 92.9, 93.0, 93.2] },
    { id: 'K-04', name: '库存周转天数', unit: '天', baseline: 46, target: 35, actualYear: 42, actualQuarter: 44.5, better: 'down', owner: '供应链', project: 'APS / 齐套', trendYear: [46, 45.1, 44.2, 43.1, 42], trendQuarter: [46, 45.6, 45.2, 44.8, 44.5] },
    { id: 'K-05', name: '排产编制工时', unit: 'h/次', baseline: 6.5, target: 3.5, actualYear: 5.2, actualQuarter: 5.9, better: 'down', owner: '计划部', project: 'APS 一期', trendYear: [6.5, 6.1, 5.8, 5.5, 5.2], trendQuarter: [6.5, 6.3, 6.1, 6.0, 5.9] },
    { id: 'K-06', name: '单位产值能耗', unit: 'tce/万元', baseline: 0.42, target: 0.36, actualYear: 0.40, actualQuarter: 0.41, better: 'down', owner: '能源部', project: '能耗核算', trendYear: [0.42, 0.415, 0.408, 0.403, 0.40], trendQuarter: [0.42, 0.418, 0.415, 0.412, 0.41] }
  ],

  benefits: [
    { label: '降本', plan: 420, actual: 286, tone: 'rust' },
    { label: '增效', plan: 310, actual: 214, tone: 'teal' },
    { label: '质量', plan: 180, actual: 126, tone: 'amber' },
    { label: '风险合规', plan: 90, actual: 54, tone: 'ink' }
  ],

  adoption: [
    { label: '工单线上化率', value: 76 },
    { label: '排产系统周活', value: 64 },
    { label: '自助报表使用率', value: 41 },
    { label: '供应商门户激活率', value: 58 }
  ],

  insights: [
    { tone: 'green', label: '已验证', title: '订单可视对 OTD 有正向拉动', text: '上线 2 个月，交付查询自助率 76%，销售催单电话下降约 40%。' },
    { tone: 'amber', label: '待验证', title: 'APS 排产工时下降尚未兑现', text: '当前 5.9h/次，主要受基础数据质量与人工复核习惯影响。' },
    { tone: 'red', label: '偏差', title: '主数据治理进度落后', text: 'BOM 准确率 81%，低于 90% 的阶段目标，需在 Q1 前完成高价值物料清洗。' }
  ]
};
