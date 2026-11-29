/* oxlint-disable next/no-html-link-for-pages -- The portal uses native document navigation and browser view transitions. */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import SystemArt from '@/components/system-art';
import { catalog, findSystem, type ModuleId } from '@/lib/catalog';
import { brandName } from '@/lib/brand';
import './module.css';

const content:Record<ModuleId,{heading:string,items:{title:string,tag:string,text:string}[]}>={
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
  decision:{heading:'让制造数据，成为决策的依据',items:[
    {title:'数据汇聚',tag:'数据基础',text:'统一组织电机研发、生产过程、试验与质量记录，建立可关联、可追溯的数据视图。'},
    {title:'制造分析',tag:'运行洞察',text:'围绕生产进度、过程质量与能耗开展对照分析，帮助团队发现异常并追查原因。'},
    {title:'决策支持',tag:'协同决策',text:'汇集分析结论、待处理问题和方案比较依据，支持计划调整、工艺优化与质量改进。'},
  ]},
  electromagnetic:{heading:'从磁路出发，让电磁方案有据可依',items:[
    {title:'参数与材料',tag:'设计输入',text:'组织功率、转速、槽极组合与尺寸约束，关联永磁体、硅钢和导体材料的选型依据。'},
    {title:'电磁方案',tag:'方案设计',text:'整理定转子拓扑、气隙磁路与绕组配置，保存不同方案的设计输入和版本记录。'},
    {title:'仿真与校核',tag:'性能评审',text:'关联磁密分布、反电动势、转矩与损耗的仿真结果，汇集方案比较和评审结论。'},
  ]},
  'direct-drive':{heading:'让直驱选型，从真实工况开始',items:[
    {title:'工况与约束',tag:'选型输入',text:'整理负载、转矩、转速、运动节拍与安装空间，明确选型所需的工况和接口约束。'},
    {title:'型号与参数',tag:'方案对比',text:'对照候选电机的连续与峰值转矩、转速范围、尺寸及冷却条件，汇集产品资料和适配说明。'},
    {title:'校核与记录',tag:'选型评审',text:'关联工况核对、驱动与反馈配置、安装接口及热条件的评审记录，保留选型依据和待确认事项。'},
  ]},
  textile:{heading:'连接装备与工艺，让每道工序清晰可见',items:[
    {title:'装备与工序',tag:'装备认知',text:'按设备部件与工序组织资料，关联经纱准备、织造和卷取过程，展示装备在工艺流程中的位置。'},
    {title:'工艺参数',tag:'参数管理',text:'汇集纱线规格、织物组织、张力与速度等工艺资料，记录适用设备、版本及调整依据。'},
    {title:'流程与记录',tag:'工艺交互',text:'关联工序说明、操作要点与检查记录，整理问题反馈和过程变更，为工艺交流与培训提供入口。'},
  ]},
  toolbox:{heading:'让常用设计工具，就在手边',items:[
    {title:'设计计算',tag:'计算工具',text:'组织电机参数、损耗与温升等常用计算入口，让方案输入与结果易于对照。'},
    {title:'工程选型',tag:'选型参考',text:'汇集材料、绝缘、轴承与冷却方式的选型资料，关联设计约束与适用条件。'},
    {title:'方案校核',tag:'工程校核',text:'整理尺寸、结构与工艺约束的核对项目，为设计评审提供清晰的检查依据。'},
  ]},
};

type RouteProps = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return catalog.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const item = findSystem((await params).id);
  return { title: (item?.title ?? '未找到模块') + ' · ' + brandName, description: item?.description };
}

export default async function ModulePage({ params }: RouteProps) {
  const item = findSystem((await params).id);
  if (!item) notFound();
  const data = content[item.id];
  const titleParts = item.title.split(/(?=选型工作台|数据与决策平台|工艺交互系统)/);

  return (
    <main className="system-page" id="main">
      <div className="system-intro">
        <div className="system-intro-inner">
          <a className="back-link" href="/"><ChevronLeft size={16} aria-hidden="true" />返回首页</a>
          <div className="system-hero">
            <div><p className="system-category">{item.group}</p><h1>{titleParts.map(part => <span key={part}>{part}</span>)}</h1><p>{item.description}</p></div>
            <SystemArt item={item} priority className={'system-photo photo-' + item.id} />
          </div>
        </div>
      </div>
      <section className="system-work" aria-labelledby="work-title">
        <h2 id="work-title">{data.heading}</h2>
        <div className="work-topics">{data.items.map(topic =>
          <article key={topic.title}><p className="topic-tag">{topic.tag}</p><h3>{topic.title}</h3><p>{topic.text}</p></article>
        )}</div>
        <p className="system-notice">当前为示例副页，尚未接入实际业务数据。</p>
      </section>
    </main>
  );
}
