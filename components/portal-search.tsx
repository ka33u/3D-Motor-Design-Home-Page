'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import type { PortalSystem } from '@/lib/catalog';
import { brandName } from '@/lib/brand';

type SearchItem = Pick<PortalSystem, 'title' | 'english' | 'features' | 'href'>;
type Mode = 'closed' | 'hover' | 'editing';

export default function PortalSearch({ items }: { items: SearchItem[] }) {
  const control = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [mode, setMode] = useState<Mode>('closed');
  const [query, setQuery] = useState('');
  const open = mode !== 'closed';
  const term = query.trim().toLowerCase();
  const results = items.filter(item =>
    [item.title, item.english, ...item.features].some(value => value.toLowerCase().includes(term))
  );

  const close = useCallback((returnFocus = false) => {
    window.clearTimeout(timer.current);
    if (returnFocus || panel.current?.contains(document.activeElement)) {
      trigger.current?.focus({ preventScroll: true });
    }
    setMode('closed');
  }, []);

  function toggleSearch() {
    window.clearTimeout(timer.current);
    if (mode === 'editing') close(true);
    else {
      if (!open) setQuery('');
      setMode('editing');
    }
  }

  useLayoutEffect(() => {
    if (mode === 'editing') input.current?.focus({ preventScroll: true });
  }, [mode]);

  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
      if (event.isComposing || event.keyCode === 229) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        trigger.current?.click();
      } else if (event.key === 'Escape' && open) {
        event.preventDefault();
        close(true);
      }
    }
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !control.current?.contains(event.target)) close();
    }
    window.addEventListener('keydown', shortcut, true);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('keydown', shortcut, true);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open, close]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function navigate(event: KeyboardEvent, index: number) {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    const links = panel.current?.querySelectorAll<HTMLAnchorElement>('.portal-results a');
    if (!links?.length) return;
    if (event.key === 'Enter' && index === -1) {
      event.preventDefault();
      links[0].click();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
      if (next === -1 || next === links.length) input.current?.focus();
      else links[next < 0 ? links.length - 1 : next].focus();
    }
  }

  return (
    <>
      <div className="portal-search-control" ref={control} data-open={open}
        onPointerEnter={event => { if (event.pointerType === 'mouse') window.clearTimeout(timer.current); }}
        onPointerLeave={event => {
          if (event.pointerType !== 'mouse') return;
          window.clearTimeout(timer.current);
          if (open) timer.current = window.setTimeout(() => close(), 170);
        }}
        onBlur={event => {
          if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) close();
        }}>
        <button className="portal-icon" ref={trigger} type="button" aria-label="搜索系统" aria-expanded={open}
          aria-controls="portal-search-panel" aria-keyshortcuts="Control+K Meta+K" onClick={toggleSearch}
          onPointerEnter={event => {
            if (event.pointerType !== 'mouse' || open) return;
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => { setQuery(''); setMode('hover'); }, 90);
          }}
          onPointerLeave={() => { if (!open) window.clearTimeout(timer.current); }}>
          <Search size={18} aria-hidden="true" />
        </button>
        <div className="portal-search" id="portal-search-panel" role="search" aria-label="系统搜索"
          inert={!open} aria-hidden={!open} ref={panel}>
          <div className="portal-search-clip"><div className="portal-search-scroll"><div className="portal-search-inner">
            <div className="portal-search-head">
              <label className="portal-search-input"><Search size={25} strokeWidth={2} aria-hidden="true" />
                <input ref={input} type="search" aria-label="系统名称或关键词" placeholder={'搜索' + brandName} value={query}
                  onChange={event => setQuery(event.target.value)} onKeyDown={event => navigate(event, -1)} />
              </label>
              <button className="search-close" type="button" aria-label="关闭搜索" onClick={() => close(true)}>
                <X size={19} aria-hidden="true" />
              </button>
            </div>
            <h3 className="portal-results-title" id="portal-results-title">{term ? '搜索结果' : '快速链接'}</h3>
            <div className="portal-results" role="group" aria-labelledby="portal-results-title">
              {results.map((item, index) => <a href={item.href} key={item.href}
                style={{ '--result-index': index } as CSSProperties}
                onClick={() => close()} onKeyDown={event => navigate(event, index)}>
                <ArrowRight size={15} aria-hidden="true" /><span>{item.title}</span>
              </a>)}
              {results.length === 0 && <output>未找到系统</output>}
            </div>
          </div></div></div>
        </div>
      </div>
      <div className="portal-search-curtain" aria-hidden="true" />
    </>
  );
}
