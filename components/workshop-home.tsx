'use client';
import './workshop-home.css';
import { brandName, brandMark } from '@/lib/brand';
import { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowRight, RotateCcw, Plus, Minus, MoveUpRight, MousePointer2, Footprints, Box, BookOpen, Orbit, Wrench, LockKeyhole, ChartNoAxesCombined, Magnet, CircleGauge, Spool, X, LoaderCircle, Move, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { modules, reservedZones, type ModuleId, type ZoneId } from '@/lib/modules';
import type { WorkshopAPI, JourneyState } from '@/lib/workshop-engine';
const icons={products:Box,knowledge:BookOpen,toolbox:Wrench,winding:Orbit,decision:ChartNoAxesCombined,electromagnetic:Magnet,'direct-drive':CircleGauge,textile:Spool};
export default function WorkshopHome(){
  const host=useRef<HTMLDivElement>(null),api=useRef<WorkshopAPI|null>(null),labels=useRef(new Map<ZoneId,HTMLElement>());
  const [ready,setReady]=useState(false),[error,setError]=useState(''),[percent,setPercent]=useState(0);
  const [selected,setSelected]=useState<ModuleId|null>(null),[journey,setJourney]=useState<JourneyState>('idle');
  const current=modules.find(m=>m.id===selected);
  const titlePhrases=current?.id==='direct-drive'?['直驱电机','选型工作台']:current?.id==='textile'?['纺织装备','工艺交互系统']:null;
  useEffect(()=>{
    let cancelled=false;
    import('@/lib/workshop-engine').then(({createWorkshop})=>{
      if(cancelled||!host.current)return;
      try{api.current=createWorkshop(host.current,{
        labels:labels.current,onReady:()=>{setReady(true);setPercent(0);},onProgress:setPercent,onError:setError,
        onJourney:(state,id)=>{setJourney(state);setSelected(id);if(state==='walking')setPercent(0);},
      });}catch{setError('当前浏览器无法启动 3D 场景。你仍然可以通过下方入口访问各模块。');}
    }).catch(()=>setError('场景加载失败，请刷新页面重试。'));
    return()=>{cancelled=true;api.current?.dispose();api.current=null;};
  },[]);
  useEffect(()=>{const handler=(e:KeyboardEvent)=>{if(e.key==='Escape')api.current?.cancel();};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);},[]);
  const select=(id:ModuleId)=>api.current?.select(id);
  return <main className="workshop-home">
    <header className="site-header">
      <a className="brand" href="/" aria-label={brandName + '首页'}><picture><img src={brandMark} width={38} height={38} alt="" /></picture><span>{brandName}</span></a>
      <div className="header-location"><span className="header-line"/><span>研发车间</span><ChevronRight size={13}/><span className="muted">空间主页</span></div>
      <div className="header-end"><span className="live-label"><i/>交互漫游</span><span className="avatar">研</span></div>
    </header>
    <section className="scene-section" aria-label="研发车间互动场景">
      <div className="scene-heading"><p className="eyebrow">EXPLORE THE WORKSHOP <span>{String(modules.length).padStart(2,'0')} OPEN · {String(reservedZones.length).padStart(2,'0')} COMING SOON</span></p><h1>研发，从这里开始<span>。</span></h1><p className="scene-intro">点击一台设备，跟随工程师前往工作空间。</p></div>
      <div className="view-caption"><span className="orientation-icon">↗</span><div>电机研发车间<small>ISOMETRIC VIEW / 3D</small></div></div>
      <div className="scene-host" ref={host}>
        <div className="scene-labels" aria-label="设备入口">
          {modules.map(m=><button key={m.id} ref={el=>{if(el)labels.current.set(m.id,el);else labels.current.delete(m.id);}}
            className={`scene-label ${m.title.length>8?'long-label':''} ${selected===m.id?'is-selected':''}`} style={{opacity:0}} disabled={!ready||!!error}
            aria-label={`走到${m.title}`} aria-pressed={selected===m.id} onClick={()=>select(m.id)}>
            <span className="pin-number">{m.number}</span><span className="pin-title">{m.title}</span><ArrowDownRight size={13}/><span className="pin-stem"/>
          </button>)}
          {reservedZones.map(zone=><div key={zone.id} data-zone={zone.id}
            ref={el=>{if(el)labels.current.set(zone.id,el);else labels.current.delete(zone.id);}}
            className="scene-label reserved-label" style={{opacity:0}} role="note" aria-label={`${zone.title}，${zone.description}`}>
            <LockKeyhole size={13}/><span>{zone.title}</span><small>{zone.description}</small><span className="pin-stem"/>
          </div>)}
        </div>
      </div>
      {!ready&&!error&&<div className="loading-panel" role="status"><LoaderCircle className="spin" size={23}/><strong>正在打开研发车间</strong><span>载入设备与工程师 · {percent}%</span><div className="loading-track"><i style={{width:`${percent}%`}}/></div></div>}
      {error&&<div className="loading-panel error-panel" role="alert"><strong>暂时无法显示 3D 场景</strong><span>{error}</span><Button onClick={()=>location.reload()}>重新加载</Button></div>}
      <div className="scene-tools" aria-label="视角控制">
        <Button variant="ghost" size="icon-lg" title="放大" aria-label="放大场景" disabled={!ready} onClick={()=>api.current?.zoom(1.2)}><Plus/></Button>
        <Button variant="ghost" size="icon-lg" title="缩小" aria-label="缩小场景" disabled={!ready} onClick={()=>api.current?.zoom(1/1.2)}><Minus/></Button>
        <span/>
        <Button variant="ghost" size="icon-lg" title="恢复初始视角" aria-label="恢复初始视角" disabled={!ready} onClick={()=>api.current?.reset()}><RotateCcw/></Button>
      </div>
      {current&&journey==='arrived'&&<article className="arrival-card" aria-label={`${current.title}入口`}>
        <div className="arrival-top"><span><i/>已到达目的地</span><Button size="icon-sm" variant="ghost" aria-label="关闭入口卡片" onClick={()=>api.current?.cancel()}><X/></Button></div>
        <div className="arrival-heading"><span className="arrival-number">{current.number}</span><div><p className="eyebrow">{current.english}</p><h2>{titlePhrases?titlePhrases.map(phrase=><span className="title-phrase" key={phrase}>{phrase}</span>):current.title}</h2></div></div>
        <p className="arrival-description">{current.description}</p><p className="model-correspondence">{current.modelDescription}</p>
        <div className="feature-tags">{current.features.map(f=><span key={f}>{f}</span>)}</div>
        <a className="enter-link" href={current.href}>进入{current.title}<MoveUpRight size={18}/></a>
      </article>}
      <div className="journey-status" role="status" aria-live="polite" aria-atomic="true">
        <span className={`engineer-badge ${journey==='walking'?'walking':''}`}><Footprints size={20}/></span>
        <div><strong>{journey==='walking'?`正在前往${current?.title}`:journey==='arrived'?`已到达 · ${current?.title}`:'工程师已就位'}</strong><span>{journey==='walking'?'沿地面路线行走中，可随时切换目的地':journey==='arrived'?'点击入口按钮，进入工作空间':'选择场景设备或下方模块，开始探索'}</span>
          {journey==='walking'&&<div className="journey-track"><i style={{width:`${percent}%`}}/></div>}
        </div>
      </div>
      <div className="interaction-hint"><span><Move size={14}/>拖拽旋转</span><b>·</b><span><MousePointer2 size={14}/>滚轮缩放</span></div>
    </section>
    <footer className="module-footer">
      <div className="dock-caption"><span>选择目的地</span><small>YOUR NEXT STOP</small></div>
      <nav className="module-dock" aria-label="业务模块">
        {modules.map(m=>{const Icon=icons[m.id];const active=selected===m.id;return error?
          <a key={m.id} className={`dock-module ${m.title.length>8?'long-module':''}`} href={m.href}><Icon size={20}/><span>{m.id==='decision'?<><span>电机智造</span><span>数据与决策平台</span></>:m.id==='textile'?<><span>纺织装备</span><span>工艺交互系统</span></>:m.title}</span><ArrowRight size={13}/></a>:
          <button key={m.id} className={`dock-module ${m.title.length>8?'long-module':''} ${active?'active':''}`} disabled={!ready} aria-pressed={active} onClick={()=>select(m.id)}><span className="dock-icon"><Icon size={20}/></span><span>{m.id==='decision'?<><span>电机智造</span><span>数据与决策平台</span></>:m.id==='textile'?<><span>纺织装备</span><span>工艺交互系统</span></>:m.title}</span><small>{m.number}</small>{active&&<i/>}</button>;
        })}
      </nav>
      <span className="dock-end upcoming-caption"><LockKeyhole size={14}/><span>更多空间<br/>筹备中</span></span>
    </footer>
  </main>;
}
