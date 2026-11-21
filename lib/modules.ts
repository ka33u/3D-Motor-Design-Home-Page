/** Active destinations only. Replace href to connect your business system.
 * Floor coordinates use Three.js X/Z, corresponding to Blender X/-Y. */
export type ModuleId = 'products' | 'knowledge' | 'toolbox' | 'winding' | 'decision' | 'electromagnetic' | 'direct-drive' | 'textile';
export type ReservedId = 'future_west';
export type ZoneId = ModuleId | ReservedId;
export interface WorkshopModule {
  id: ModuleId; status:'open'; number: string; title: string; english: string; description: string;
  href: string; accent: string; position: [number, number]; arrival: [number, number];
  label: [number, number, number]; features: string[]; modelDescription:string;
}
export const modules: WorkshopModule[] = [
  { id:'products',status:'open',number:'01',title:'新品管理',english:'NEW PRODUCTS',
    description:'从产品立项到原型验证，管理每一次研发迭代。',href:'/modules/products',accent:'#df792d',
    position:[-1.2,.1],arrival:[-1.2,2.5],label:[-1.2,3.25,.1],
    features:['研发立项','样机开发','版本归档'],modelDescription:'剖切电机样机 · 转子与端盖 · 研发看板' },
  { id:'knowledge',status:'open',number:'02',title:'设计知识库',english:'DESIGN LIBRARY',
    description:'在资料、图纸与案例中，找到下一次设计的依据。',href:'/modules/knowledge',accent:'#347568',
    position:[-7.15,-5.15],arrival:[-7.1,-2.35],label:[-7.15,3.35,-5.8],
    features:['设计规范','材料与选型','经验案例'],modelDescription:'资料书架 · 图纸阅读台' },
  { id:'toolbox',status:'open',number:'03',title:'设计工具箱',english:'DESIGN TOOLBOX',
    description:'连接设计计算、工程选型与方案校核的常用工具。',href:'/modules/toolbox',accent:'#547aa1',
    position:[7,-5],arrival:[7,-2.35],label:[7,3.35,-5],
    features:['设计计算','工程选型','方案校核'],modelDescription:'双屏设计终端 · 工具墙' },
  { id:'winding',status:'open',number:'04',title:'绕组工作台',english:'WINDING STUDIO',
    description:'把绕组方案与工艺记录，落实到每一匝的细节。',href:'/modules/winding',accent:'#aa703c',
    position:[6.7,3.75],arrival:[6.3,6.1],label:[6.5,3.17,3.1],
    features:['方案设计','绕组参数','工艺记录'],modelDescription:'绕线夹具 · 铜线卷盘' },
  { id:'decision',status:'open',number:'05',title:'电机智造数据与决策平台',english:'DATA & DECISIONS',
    description:'汇聚电机研发与制造数据，关联生产、质量与能耗信息，为分析和决策提供依据。',href:'/modules/decision',accent:'#348b9e',
    position:[.3,-5.25],arrival:[.3,-2.75],label:[.3,3.55,-5.85],
    features:['数据汇聚','制造分析','决策支持'],modelDescription:'数据大屏 · 决策控制台 · 服务器机柜' },
  { id:'electromagnetic',status:'open',number:'06',title:'电磁设计工作台',english:'ELECTROMAGNETIC DESIGN',
    description:'从磁路与材料出发，组织电磁方案、仿真分析与性能校核。',href:'/modules/electromagnetic',accent:'#438f9b',
    position:[-.8,10.6],arrival:[-.8,13.6],label:[-.8,3.45,10.3],
    features:['参数与材料','电磁方案','仿真与校核'],modelDescription:'磁极剖面模型 · 磁力线示意 · 电磁仿真终端' },
  { id:'direct-drive',status:'open',number:'07',title:'直驱电机选型工作台',english:'DIRECT DRIVE SELECTION',
    description:'从负载工况与安装约束出发，对照直驱电机参数，整理适配方案与选型依据。',href:'/modules/direct-drive',accent:'#4c8d89',
    position:[6.7,10.6],arrival:[6.7,13.6],label:[6.7,3.6,10.25],
    features:['工况输入','型号对比','选型校核'],modelDescription:'中空环形直驱电机 · 盘式样机 · 选型终端' },
  { id:'textile',status:'open',number:'08',title:'纺织装备工艺交互系统',english:'TEXTILE PROCESS STUDIO',
    description:'围绕纺织装备与工序，组织工艺参数、流程说明和操作记录，让设备与工艺协同呈现。',href:'/modules/textile',accent:'#397e8c',
    position:[-7.32,10.6],arrival:[-7.32,13.6],label:[-7.32,3.55,10.4],
    features:['装备与工序','工艺参数','流程交互'],modelDescription:'织机与布卷 · 经纱及纱筒架 · 工艺触控台' },
];
// Reserved cells deliberately have neither href nor arrival coordinates.
export const reservedZones: {id:ReservedId;status:'coming-soon';title:string;description:string;label:[number,number,number];position:[number,number]}[] = [
  {id:'future_west',status:'coming-soon',title:'敬请期待',description:'空间筹备中',label:[-7.32,2.74,4.17],position:[-7.32,4.17]},
];
export const sceneMarkers=[...modules,...reservedZones];
export const getModule=(id:string)=>modules.find(m=>m.id===id);
