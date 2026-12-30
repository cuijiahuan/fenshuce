import type { Metadata } from 'next'
import './globals.css'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'

export const metadata: Metadata = {
  title: '分数册 · 成绩统计、评语生成与家长通知书导出',
  description:
    '上传成绩表，自动算总分、排名与及格率，一键导出可打印的家长通知书。成绩只在你的浏览器里处理，不上传服务器。',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  )
}
