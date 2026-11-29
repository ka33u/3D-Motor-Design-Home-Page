import { catalog, type ModuleId, type PortalSystem } from './catalog.ts';
export type { ModuleId } from './catalog.ts';
export type ReservedId = 'future_west';
export type ZoneId = ModuleId | ReservedId;

interface SceneDetails {
  number: string;
  accent: string;
  position: [number, number];
  arrival: [number, number];
  label: [number, number, number];
  modelDescription: string;
}
export interface WorkshopModule extends PortalSystem, SceneDetails {
  status: 'open';
}

// Floor coordinates use Three.js X/Z, corresponding to Blender X/-Y.
const sceneDetails: Record<ModuleId, SceneDetails> = {
  products: { number: '01', accent: '#df792d', position: [-1.2,.1], arrival: [-1.2,2.5], label: [-1.2,3.25,.1], modelDescription: '剖切电机样机 · 转子与端盖 · 研发看板' },
  knowledge: { number: '02', accent: '#347568', position: [-7.15,-5.15], arrival: [-7.1,-2.35], label: [-7.15,3.35,-5.8], modelDescription: '资料书架 · 图纸阅读台' },
  toolbox: { number: '03', accent: '#547aa1', position: [7,-5], arrival: [7,-2.35], label: [7,3.35,-5], modelDescription: '双屏设计终端 · 工具墙' },
  winding: { number: '04', accent: '#aa703c', position: [6.7,3.75], arrival: [6.3,6.1], label: [6.5,3.17,3.1], modelDescription: '绕线夹具 · 铜线卷盘' },
  decision: { number: '05', accent: '#348b9e', position: [.3,-5.25], arrival: [.3,-2.75], label: [.3,3.55,-5.85], modelDescription: '数据大屏 · 决策控制台 · 服务器机柜' },
  electromagnetic: { number: '06', accent: '#438f9b', position: [-.8,10.6], arrival: [-.8,13.6], label: [-.8,3.45,10.3], modelDescription: '磁极剖面模型 · 磁力线示意 · 电磁仿真终端' },
  'direct-drive': { number: '07', accent: '#4c8d89', position: [6.7,10.6], arrival: [6.7,13.6], label: [6.7,3.6,10.25], modelDescription: '中空环形直驱电机 · 盘式样机 · 选型终端' },
  textile: { number: '08', accent: '#397e8c', position: [-7.32,10.6], arrival: [-7.32,13.6], label: [-7.32,3.55,10.4], modelDescription: '织机与布卷 · 经纱及纱筒架 · 工艺触控台' },
};

export const modules: WorkshopModule[] = catalog.map(item => ({
  ...item, status: 'open', ...sceneDetails[item.id],
}));

// Reserved cells deliberately have neither href nor arrival coordinates.
export const reservedZones: {id:ReservedId;status:'coming-soon';title:string;description:string;label:[number,number,number];position:[number,number]}[] = [
  {id:'future_west',status:'coming-soon',title:'敬请期待',description:'空间筹备中',label:[-7.32,2.74,4.17],position:[-7.32,4.17]},
];
export const sceneMarkers=[...modules,...reservedZones];
export const getModule=(id:string)=>modules.find(m=>m.id===id);
