import type { Metadata } from 'next';
import { PortalNav, PortalFooter } from '@/components/portal-nav';
import { brandName, brandMark } from '@/lib/brand';
import './globals.css';
import './portal.css';

export const metadata: Metadata = {
  title: brandName,
  applicationName: brandName,
  icons: { icon: { url: brandMark, type: 'image/svg+xml' } },
  description: '从新品立项、电磁与绕组设计，到直驱选型和制造工艺，一站访问电机研发系统。',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN"><body id="top">
      <a className="portal-skip" href="#main">跳到主要内容</a>
      <PortalNav />
      {children}
      <PortalFooter />
    </body></html>
  );
}
