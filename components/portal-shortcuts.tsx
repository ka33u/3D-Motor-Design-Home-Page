'use client';

import { usePathname } from 'next/navigation';

interface Shortcut {
  href: string;
  title: string;
  label: string;
  compact: string;
}

export function PortalShortcuts({ items }: { items: Shortcut[] }) {
  const path = usePathname()?.replace(/\/$/, '');
  return (
    <div className="portal-shortcuts">
      {items.map(({ href, title, label, compact }) => (
        <a href={href} key={title} aria-label={title} title={title} aria-current={path === href ? 'page' : undefined}>
          <span className="shortcut-label">{label}</span>
          <span className="shortcut-compact">{compact}</span>
        </a>
      ))}
    </div>
  );
}
