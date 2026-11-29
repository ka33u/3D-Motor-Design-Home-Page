import { Plus, Check } from 'lucide-react';
import type { PortalSystem } from '@/lib/catalog';
import SystemArt from './system-art';

const parts = [
  { id: 'rotor', name: '转子', text: '转子随输出轴转动，将电磁转矩传递给负载。', x: '30%', y: '61%' },
  { id: 'stator', name: '定子绕组', text: '铜线绕组嵌入定子槽内，通电后建立驱动转子的磁场。', x: '53%', y: '45%' },
  { id: 'endcap', name: '端盖', text: '端盖与机壳连接，支承轴承并帮助保持转子与定子的对中。', x: '88%', y: '34%' },
];

export default function MotorExplorer({ item }: { item: PortalSystem }) {
  return (
    <fieldset className="motor-explorer">
      <legend className="sr-only">选择电机部件，查看结构说明</legend>
      <div className="explorer-image">
        <SystemArt item={item} className="feature-art" />
        {parts.map(part => <label key={part.id} className={'part-marker marker-' + part.id}
          htmlFor={'part-' + part.id} style={{ left: part.x, top: part.y }} aria-hidden="true" title={part.name}>
          <span><Plus size={15} /><Check size={14} /></span>
        </label>)}
      </div>
      <div className="part-picker">
        {parts.map((part, index) => <label className="part-choice" key={part.id}>
          <input className="sr-only" type="radio" name="motor-part" id={'part-' + part.id}
            aria-label={part.name} aria-describedby={'note-' + part.id} defaultChecked={index === 0} />
          <span>{part.name}</span>
        </label>)}
      </div>
      <div className="part-notes">
        {parts.map(part => <p key={part.id} id={'note-' + part.id}>{part.text}</p>)}
      </div>
    </fieldset>
  );
}
