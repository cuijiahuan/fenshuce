import Link from 'next/link'
import BrandMark from './BrandMark'

export default function SiteHeader() {
  return (
    <header className="site-head">
      <div className="shell topbar">
        <Link className="brand" href="/">
          <BrandMark />
          分数册
        </Link>
        <nav>
          <Link href="/pricing/">定价</Link>
          <Link href="/history/">本机记录</Link>
          <Link href="/workspace/">开始使用</Link>
        </nav>
      </div>
    </header>
  )
}
