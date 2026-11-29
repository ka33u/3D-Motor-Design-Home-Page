import MotorExplorer from '@/components/motor-explorer';
import SystemArt from '@/components/system-art';
import SpotlightGallery from '@/components/spotlight-gallery';
import { system, type ModuleId, type PortalSystem } from '@/lib/catalog';
import './showcase.css';

function Feature({ item, first = false }: { item: PortalSystem; first?: boolean }) {
  const Title = first ? 'h1' : 'h2';
  return (
    <section id={item.id} className={'feature feature-' + item.id} aria-labelledby={'title-' + item.id}>
      <div className="feature-copy">
        <Title id={'title-' + item.id}>{item.title}</Title>
        <p>{item.line}</p>
        <div className="feature-actions">
          <a className="portal-button" href={item.href}>{first ? '进入新品管理' : '进入工作台'}</a>
          {first && <a className="portal-button portal-button-secondary" href="#systems">浏览全部系统</a>}
        </div>
      </div>
      {first ? <div className="hero-stage"><SystemArt item={item} className="feature-art" priority /></div>
        : <MotorExplorer item={item} />}
    </section>
  );
}

function ModuleTile({ item }: { item: PortalSystem }) {
  return (
    <article className={'portal-tile tile-' + item.id}>
      <a className="tile-link" href={item.href} aria-labelledby={'tile-title-' + item.id}>
        <div className="tile-copy">
          <h2 id={'tile-title-' + item.id}>{item.title}</h2>
          <p>{item.line}</p>
          <span className="portal-button tile-action">进入系统</span>
        </div>
        <SystemArt item={item} className="tile-media" />
      </a>
    </article>
  );
}

const highlights: ModuleId[] = ['winding', 'direct-drive', 'textile'];
const tileOrder: ModuleId[] = ['winding', 'direct-drive', 'knowledge', 'toolbox', 'decision', 'textile'];

// Run before the homepage content is laid out so a reload cannot restore the old banner position.
const homeEntryScript = `(() => {
  function startAtTop() {
    if (location.hash === '#highlights') {
      history.replaceState(history.state, '', location.pathname + location.search);
    }
    if (!location.hash) {
      history.scrollRestoration = 'manual';
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }
  startAtTop();
  window.addEventListener('pageshow', event => { if (event.persisted) startAtTop(); });
  window.addEventListener('hashchange', () => { if (location.hash === '#highlights') startAtTop(); });
})();`;

export default function Home() {
  return (
    <main className="showcase" id="main">
      <script dangerouslySetInnerHTML={{ __html: homeEntryScript }} />
      <Feature item={system('products')} first />
      <Feature item={system('electromagnetic')} />
      <SpotlightGallery items={highlights.map(id => ({ id, title: system(id).title }))} />
      <section className="portal-tiles" aria-label="更多研发系统">
        {tileOrder.map(id => <ModuleTile key={id} item={system(id)} />)}
      </section>
    </main>
  );
}
