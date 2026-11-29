import type { PortalSystem } from '@/lib/catalog';

/** Locally encoded WebP. The two wide photographs also have a mobile source. */
export default function SystemArt({ item, priority = false, className }: {
  item: PortalSystem;
  priority?: boolean;
  className?: string;
}) {
  const path = '/images/showcase/' + item.id;
  const wide = item.id === 'products' || item.id === 'electromagnetic';
  return (
    <picture className={className}>
      {wide && <source type="image/webp" srcSet={path + '-small.webp 820w, ' + path + '.webp 1800w'}
        sizes="(max-width: 1060px) 100vw, 1060px" />}
      <img src={path + '.webp'} alt={item.alt} width={wide ? 1800 : 623}
        height={wide ? (item.id === 'products' ? 693 : 784) : 414}
        fetchPriority={priority ? 'high' : 'auto'} loading={priority ? 'eager' : 'lazy'} />
    </picture>
  );
}
