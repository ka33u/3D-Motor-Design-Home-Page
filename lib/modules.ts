/** Change href to your real business system URL; no scene code needs to change.
 * Coordinates are Three.js X/Z on the floor (Blender X/-Y). */
export type ModuleId = 'products' | 'knowledge' | 'winding' | 'testing' | 'quality' | 'assembly';
export interface WorkshopModule {
  id: ModuleId; number: string; title: string; english: string; description: string;
  href: string; accent: string; position: [number, number]; arrival: [number, number];
  label: [number, number, number]; features: string[];
}
export const modules: WorkshopModule[] = [
  { id:'products', number:'01', title:'新品管理', english:'NEW PRODUCTS',
    description:'让每个新想法，走向下一次交付。', href:'/modules/products', accent:'#df792d',
    position:[-1.2,.1], arrival:[-1.2,2.5], label:[-1.2,3.1,.1],
    features:['研发立项','样机开发','版本归档'] },
  { id:'knowledge', number:'02', title:'设计知识库', english:'DESIGN LIBRARY',
    description:'把经验沉淀为下一次设计的起点。', href:'/modules/knowledge', accent:'#347568',
    position:[-7.1,-5], arrival:[-7.1,-2.35], label:[-7.1,2.75,-5],
    features:['设计规范','材料与选型','经验案例'] },
  { id:'winding', number:'03', title:'绕组工作台', english:'WINDING STUDIO',
    description:'从绕组方案，到每一匝的细节。', href:'/modules/winding', accent:'#aa703c',
    position:[6.7,3.75], arrival:[6.3,6.1], label:[6.5,2.75,3.7],
    features:['方案设计','绕组参数','工艺记录'] },
  { id:'testing', number:'04', title:'性能测试', english:'PERFORMANCE LAB',
    description:'在测试中，找到性能的答案。', href:'/modules/testing', accent:'#547aa1',
    position:[7,-5], arrival:[7,-2.35], label:[7.2,2.7,-5],
    features:['测试计划','试验数据','性能报告'] },
  { id:'quality', number:'05', title:'质量检测', english:'QUALITY CONTROL',
    description:'关注每一个尺寸，守住每一道标准。', href:'/modules/quality', accent:'#718167',
    position:[.3,-5.25], arrival:[.2,-2.35], label:[.2,3.25,-5.25],
    features:['检验标准','测量记录','问题追踪'] },
  { id:'assembly', number:'06', title:'工艺装配', english:'PROCESS & ASSEMBLY',
    description:'让零件有序协同，让制造更进一步。', href:'/modules/assembly', accent:'#9a873a',
    position:[-7.32,4.17], arrival:[-4.5,4.5], label:[-7.55,3.05,4.1],
    features:['装配流程','物料准备','作业指导'] },
];
export const getModule = (id: string) => modules.find(m => m.id === id);
