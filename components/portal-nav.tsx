/* oxlint-disable next/no-html-link-for-pages -- The portal uses native document navigation and browser view transitions. */
import { ChevronRight, LayoutGrid } from 'lucide-react';
import { catalog, systemGroups, system, type ModuleId } from '@/lib/catalog';
import PortalSearch from './portal-search';
import { PortalShortcuts } from './portal-shortcuts';
import { brandName, brandMark } from '@/lib/brand';

const shortcuts: { id: ModuleId; label: string; compact: string }[] = [
  { id: 'products', label: '新品管理', compact: '新品' },
  { id: 'electromagnetic', label: '电磁设计', compact: '电磁' },
  { id: 'winding', label: '绕组工作台', compact: '绕组' },
  { id: 'direct-drive', label: '直驱选型', compact: '直驱选型' },
  { id: 'knowledge', label: '设计知识库', compact: '知识库' },
  { id: 'toolbox', label: '设计工具箱', compact: '工具箱' },
];

export function PortalNav() {
  return (
    <header className="portal-bar">
      <nav className="portal-nav" aria-label="主导航">
        <a className="portal-brand" href="/" aria-label={brandName + '首页'}>
          <picture><img src={brandMark} alt="" width={34} height={34} /></picture>
        </a>
        <PortalShortcuts items={shortcuts.map(({ id, label, compact }) => {
          const { href, title } = system(id);
          return { href, title, label, compact };
        })} />
        <a className="portal-all" href="#systems"><LayoutGrid size={14} aria-hidden="true" />全部系统</a>
        <PortalSearch items={catalog.map(({ title, href, english, features }) => ({ title, href, english, features }))} />
      </nav>
    </header>
  );
}

export function PortalFooter() {
  return (
    <footer className="portal-footer" id="systems" aria-labelledby="directory-title">
      <div className="portal-directory">
        <h2 id="directory-title">全部系统</h2>
        <nav aria-label="全部系统目录">
          {systemGroups.map(group =>
            <div className="directory-group" key={group}><h3>{group}</h3>
              {catalog.filter(item => item.group === group).map(item =>
                <a key={item.id} href={item.href}>{item.title}<ChevronRight size={16} aria-hidden="true" /></a>
              )}
            </div>
          )}
        </nav>
        <div className="portal-signoff">
          <span>{brandName}</span><span>更多系统，敬请期待。</span><a href="#top">返回顶部 ↑</a>
        </div>
      </div>
    </footer>
  );
}
