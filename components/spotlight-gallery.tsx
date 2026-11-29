'use client';

import { useEffect, useRef, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { Pause, Play } from 'lucide-react';
import type { PortalSystem } from '@/lib/catalog';
import './spotlight-gallery.css';

type Spotlight = Pick<PortalSystem, 'id' | 'title'>;

export default function SpotlightGallery({ items }: { items: Spotlight[] }) {
  const section = useRef<HTMLElement>(null);
  const [viewport, carousel] = useEmblaCarousel({
    loop: true, align: 'center', duration: 36, watchFocus: false,
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
  });
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPlaying(!media.matches);
    const onPreference = () => { if (media.matches) setPlaying(false); };
    media.addEventListener('change', onPreference);
    return () => media.removeEventListener('change', onPreference);
  }, []);

  useEffect(() => {
    const element = section.current;
    if (!element) return;
    let inView = false;
    const sync = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  useEffect(() => {
    if (!carousel) return;
    const sync = () => setSelected(carousel.selectedScrollSnap());
    let dragStart = carousel.selectedScrollSnap();
    const hold = () => {
      dragStart = carousel.selectedScrollSnap();
      setDragging(true);
    };
    const release = () => {
      if (dragStart !== carousel.selectedScrollSnap()) setPlaying(false);
      setDragging(false);
    };
    sync();
    carousel.on('select', sync).on('reInit', sync).on('pointerDown', hold).on('pointerUp', release);
    return () => { carousel.off('select', sync).off('reInit', sync).off('pointerDown', hold).off('pointerUp', release); };
  }, [carousel]);

  function choose(index: number) {
    setPlaying(false);
    carousel?.scrollTo(index);
  }

  const running = Boolean(carousel && visible && playing && !dragging);

  return (
    <section className="spotlight" ref={section} aria-label="系统精选" aria-roledescription="轮播"
      data-ready={Boolean(carousel)} data-running={running}
      onKeyDown={event => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const next = (selected + (event.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length;
        choose(next);
        if (event.target instanceof HTMLElement && event.target.closest('.spotlight-pages')) {
          section.current?.querySelectorAll<HTMLButtonElement>('.spotlight-pages button')[next]?.focus({ preventScroll: true });
        }
      }}>
      <div className="spotlight-viewport" ref={viewport}>
        <div className="spotlight-track">
          {items.map((item, index) => (
            <div key={item.id} className="spotlight-slide" role="group" aria-roledescription="幻灯片"
              aria-label={`${index + 1} / ${items.length}`} data-current={index === selected}>
              <div className={'spotlight-poster poster-' + item.id}>
                <picture>
                  <source media="(max-width: 640px)" srcSet={'/images/spotlight/' + item.id + '-mobile.webp'} />
                  <img src={'/images/spotlight/' + item.id + '.webp'} alt={item.title} width={1800} height={714}
                    draggable={false} loading="lazy" />
                </picture>
              </div>
            </div>
          ))}
        </div>
      </div>
      {carousel && <div className="spotlight-controls">
        <div className="spotlight-pages" role="group" aria-label="选择展示内容">
          {items.map((item, index) => <button key={item.id} type="button" aria-label={'展示' + item.title}
            aria-current={index === selected ? 'true' : undefined} onClick={() => choose(index)}>
            <span className="spotlight-dot">
              {index === selected && <span className="spotlight-clock" onAnimationEnd={() => {
                if (running) carousel.scrollNext();
              }} />}
            </span>
          </button>)}
        </div>
        <button type="button" className="spotlight-play" aria-label={playing ? '暂停轮播' : '播放轮播'}
          onClick={() => setPlaying(value => !value)}>
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        </button>
      </div>}
    </section>
  );
}
