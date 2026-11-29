export type ModuleId = 'products' | 'knowledge' | 'toolbox' | 'winding' | 'decision' | 'electromagnetic' | 'direct-drive' | 'textile';
export type SystemGroup = '研发管理' | '设计与选型' | '绕组与工艺';

export interface PortalSystem {
  id: ModuleId;
  title: string;
  english: string;
  href: string;
  description: string;
  features: string[];
  group: SystemGroup;
  line: string;
  alt: string;
}

const entries: Record<ModuleId, Omit<PortalSystem, 'id'>> = {
  products: {
    title: '新品管理', english: 'NEW PRODUCTS', href: '/modules/products', group: '研发管理',
    description: '从产品立项到原型验证，管理每一次研发迭代。',
    line: '从第一张图纸，到第一台样机。', alt: '剖切电机样机，露出铜绕组、转子和输出轴',
    features: ['研发立项', '样机开发', '版本归档'],
  },
  knowledge: {
    title: '设计知识库', english: 'DESIGN LIBRARY', href: '/modules/knowledge', group: '研发管理',
    description: '在资料、图纸与案例中，找到下一次设计的依据。',
    line: '翻阅图纸、规范与工程经验。', alt: '铺开的电机工程图与制图量具',
    features: ['设计规范', '材料与选型', '经验案例'],
  },
  toolbox: {
    title: '设计工具箱', english: 'DESIGN TOOLBOX', href: '/modules/toolbox', group: '设计与选型',
    description: '连接设计计算、工程选型与方案校核的常用工具。',
    line: '让计算、选型和校核就在手边。', alt: '千分尺、数显卡尺与量块',
    features: ['设计计算', '工程选型', '方案校核'],
  },
  winding: {
    title: '绕组工作台', english: 'WINDING STUDIO', href: '/modules/winding', group: '绕组与工艺',
    description: '把绕组方案与工艺记录，落实到每一匝的细节。',
    line: '把连接与工艺，落实到每一匝。', alt: '铜线卷盘与嵌有绕组的定子',
    features: ['方案设计', '绕组参数', '工艺记录'],
  },
  decision: {
    title: '电机智造数据与决策平台', english: 'DATA & DECISIONS', href: '/modules/decision', group: '研发管理',
    description: '汇聚电机研发与制造数据，关联生产、质量与能耗信息，为分析和决策提供依据。',
    line: '一起看懂产线、质量与能耗。', alt: '显示电机结构和制造趋势的监控终端',
    features: ['数据汇聚', '制造分析', '决策支持'],
  },
  electromagnetic: {
    title: '电磁设计工作台', english: 'ELECTROMAGNETIC DESIGN', href: '/modules/electromagnetic', group: '设计与选型',
    description: '从磁路与材料出发，组织电磁方案、仿真分析与性能校核。',
    line: '拆解磁路，推演每一版电磁方案。', alt: '依次展开的转子、定子、机壳与端盖',
    features: ['参数与材料', '电磁方案', '仿真与校核'],
  },
  'direct-drive': {
    title: '直驱电机选型工作台', english: 'DIRECT DRIVE SELECTION', href: '/modules/direct-drive', group: '设计与选型',
    description: '从负载工况与安装约束出发，对照直驱电机参数，整理适配方案与选型依据。',
    line: '从负载工况出发，找到合适的电机。', alt: '不同尺寸的中空环形直驱电机',
    features: ['工况输入', '型号对比', '选型校核'],
  },
  textile: {
    title: '纺织装备工艺交互系统', english: 'TEXTILE PROCESS STUDIO', href: '/modules/textile', group: '绕组与工艺',
    description: '围绕纺织装备与工序，组织工艺参数、流程说明和操作记录，让设备与工艺协同呈现。',
    line: '沿着一根纱线，探索织造工序。', alt: '织机上的经纱与蓝绿色布卷',
    features: ['装备与工序', '工艺参数', '流程交互'],
  },
};

export function system(id: ModuleId): PortalSystem {
  return { id, ...entries[id] };
}

export const catalog = (Object.keys(entries) as ModuleId[]).map(system);
export const findSystem = (id: string) => catalog.find(item => item.id === id);
export const systemGroups: SystemGroup[] = ['研发管理', '设计与选型', '绕组与工艺'];
