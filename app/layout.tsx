import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: '机造空间 · 电机研发工作室',
  description: '走进电机研发车间，探索新品管理、设计知识库与绕组工作台。点击设备，让工程师带你前往。',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
