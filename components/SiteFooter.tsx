import Link from 'next/link'

export default function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="shell site-foot-inner">
        <div className="site-foot-brand">
          <b>分数册</b>
          <span>成绩只在你的浏览器里处理</span>
        </div>
        <nav>
          <a href="https://afdian.com/a/fenshuce" target="_blank" rel="noreferrer">
            在爱发电支持
          </a>
          <Link href="/privacy/">隐私政策</Link>
          <Link href="/terms/">用户协议</Link>
        </nav>
      </div>
    </footer>
  )
}
