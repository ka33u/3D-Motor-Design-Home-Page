import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Hexagon, ChevronRight, CircleCheck, Layers, BookOpen, Workflow } from 'lucide-react';
import { getModule, modules } from '@/lib/modules';
const content:Record<string,{heading:string,items:{title:string,tag:string,text:string}[]}>={
  products:{heading:'从立项到交付，让新品有迹可循',items:[
    {title:'需求与立项',tag:'概念阶段',text:'整理应用场景、性能目标与研发范围，形成清晰的产品需求。'},
    {title:'方案与样机',tag:'开发阶段',text:'关联电磁方案、结构设计和样机版本，让每次迭代都有依据。'},
    {title:'评审与发布',tag:'交付阶段',text:'汇集试验结论、评审记录和技术资料，准备完整的产品交付。'},
  ]},
  knowledge:{heading:'设计经验，在这里积累与生长',items:[
    {title:'电磁设计基础',tag:'设计规范',text:'磁路、负载与损耗的设计思路，以及方案评审时需要核对的关键输入。'},
    {title:'结构与材料选型',tag:'选型参考',text:'整理定转子结构、绝缘系统、轴承与冷却方式的选型依据。'},
    {title:'案例与经验复盘',tag:'经验沉淀',text:'归档典型设计问题、试验发现和改进过程，帮助团队复用经验。'},
  ]},
  winding:{heading:'把绕组方案，落实到每一匝',items:[
    {title:'方案与连接',tag:'方案设计',text:'明确槽极组合、相数与连接方式，将设计输入组织为可评审的绕组方案。'},
    {title:'导线与绝缘',tag:'参数管理',text:'记录导线规格、并绕根数和绝缘要求，保持计算输入与工艺资料一致。'},
    {title:'工艺与校核',tag:'制造协同',text:'关联绕制、嵌线和接线记录，整理方案校核结果与制造注意事项。'},
  ]},
  testing:{heading:'让每一次测试，都能支持设计决策',items:[
    {title:'试验计划',tag:'准备',text:'定义测试目标、工况与记录要求，关联对应样机和设计版本。'},
    {title:'数据记录',tag:'执行',text:'组织测试记录、原始数据与异常说明，保证试验过程可追溯。'},
    {title:'性能报告',tag:'分析',text:'汇集结果与设计预期的差异，形成下一轮改进的依据。'},
  ]},
  quality:{heading:'用清晰的标准，连接设计与制造',items:[
    {title:'检验要求',tag:'标准',text:'关联图纸版本、关键尺寸与验收要求，统一检查依据。'},
    {title:'测量记录',tag:'执行',text:'记录零件、测量方法与结果，让质量判断有据可查。'},
    {title:'问题闭环',tag:'改进',text:'整理问题原因、纠正措施与复查记录，推动问题得到解决。'},
  ]},
  assembly:{heading:'从零件到整机，让装配更有序',items:[
    {title:'物料准备',tag:'准备',text:'组织所需物料、工装和作业文件，核对装配前的准备条件。'},
    {title:'装配流程',tag:'作业',text:'关联装配顺序、关键工序与注意事项，为现场执行提供依据。'},
    {title:'过程记录',tag:'追溯',text:'记录装配状态、异常处理和完成检查，保留每次作业的过程信息。'},
  ]},
};
export function generateStaticParams(){return modules.map(m=>({id:m.id}));}
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{const {id}=await params;const m=getModule(id);return{title:m?`${m.title} · 机造空间`:'未找到模块 · 机造空间',description:m?.description};}
export default async function ModulePage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;const m=getModule(id);if(!m)notFound();const data=content[m.id];const symbols=[Layers,BookOpen,Workflow];
  return <main className="module-page">
    <header className="site-header"><a className="brand" href="/"><span className="brand-symbol"><Hexagon size={23}/><span/></span><span>机造空间<small>MOTOR WORKSPACE</small></span></a><div className="header-location"><a href="/">研发车间</a><ChevronRight size={13}/><span>{m.title}</span></div><div className="header-end"><span className="demo-pill">演示空间</span></div></header>
    <div className="module-content"><a className="back-link" href="/"><ArrowLeft size={16}/>返回 3D 车间</a>
      <section className="module-hero"><div className="module-title"><p className="eyebrow">WORKSPACE {m.number} / {m.english}</p><h1>{m.title}<span>。</span></h1><p>{m.description}</p><div className="module-connected"><CircleCheck size={15}/>已从研发车间进入</div></div><div className="module-big-number" aria-hidden="true">{m.number}<span>WORKSPACE</span></div></section>
      <div className="module-section-title"><h2>{data.heading}</h2><span>工作内容</span></div>
      <section className="work-cards" aria-label="模块内容示例">{data.items.map((item,i)=>{const Icon=symbols[i];return <article className="work-card" key={item.title}><div className="work-card-top"><span><Icon size={24} strokeWidth={1.4}/></span><small>0{i+1}</small></div><span className="work-card-tag">{item.tag}</span><h3>{item.title}</h3><p>{item.text}</p></article>;})}</section>
      <p className="demo-notice"><span/>当前为示例副页，尚未接入实际业务数据。</p>
      <section className="other-workspaces"><div><span className="eyebrow">CONTINUE EXPLORING</span><h2>下一站，去哪里？</h2></div><div>{modules.filter(o=>o.id!==id).map(o=><a href={o.href} key={o.id}><small>{o.number}</small>{o.title}<ArrowUpRight size={16}/></a>)}</div></section>
    </div><footer className="module-page-footer"><span>机造空间 / MOTOR WORKSPACE</span><a href="/">回到车间<ArrowUpRight size={13}/></a></footer>
  </main>;
}
