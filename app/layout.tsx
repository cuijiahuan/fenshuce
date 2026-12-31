import type { Metadata } from 'next'
import './globals.css'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'

// 站点主域名。pages.dev 与子域同时可访问时，用它统一 canonical，避免权重分散
const SITE_URL = 'https://fenshuce.formulaai.net'
const SITE_NAME = '分数册'
const SITE_DESC =
  '上传成绩表，自动算总分、排名与及格率，一键导出可打印的家长通知书。成绩只在你的浏览器里处理，不上传服务器。'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${SITE_NAME} · 成绩统计、评语生成与家长通知书导出`,
  description: SITE_DESC,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    url: '/',
    siteName: SITE_NAME,
    title: `${SITE_NAME} · 把 Excel 成绩表变成家长通知书`,
    description: SITE_DESC,
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport = {
  themeColor: '#16324F',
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
