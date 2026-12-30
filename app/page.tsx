import Link from 'next/link'

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 22 26" aria-hidden="true">
      <rect x="4.5" y="1.5" width="15" height="19" rx="1.6" fill="#dbe4ec" />
      <rect x="2" y="4" width="15" height="19" rx="1.6" fill="#fff" stroke="#17324d" strokeWidth="1.2" />
      <path d="M8.2 13.4l2.2 2.2 4.2-4.6" fill="none" stroke="#17324d" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function HomePage() {
  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <BrandMark />
          分数册
        </div>
        <nav>
          <Link href="/history/">本机记录</Link>
          <Link href="/workspace/">开始使用</Link>
        </nav>
      </header>

      <section className="hero">
        <h1>把一张成绩表，变成能打印的家长通知书</h1>
        <p>
          上传 Excel，自动算出总分、排名、及格率与分数段，一键导出带签字栏的通知书。成绩只在你的浏览器里处理，不上传服务器。
        </p>
        <div className="actions">
          <Link className="btn" href="/workspace/">
            免费试一次
          </Link>
          <span className="hint">不用注册，不用登录</span>
        </div>
      </section>

      <section className="steps">
        <div className="step">
          <span>1</span>
          <h3>上传成绩表</h3>
          <p>支持常见的 Excel 格式，第一行是表头，姓名列自动识别。</p>
        </div>
        <div className="step">
          <span>2</span>
          <h3>自动统计</h3>
          <p>总分、平均分、班级排名、及格率、各科分数段一次算完。</p>
        </div>
        <div className="step">
          <span>3</span>
          <h3>导出通知书</h3>
          <p>成绩册与家长通知书两个工作表，A4 直接打印。</p>
        </div>
      </section>

      <section className="privacy">
        <h2>关于学生信息</h2>
        <ul>
          <li>成绩表在浏览器内解析，原始文件不会上传到服务器</li>
          <li>不收集学号、身份证、家长电话等与教学无关的信息</li>
          <li>浏览器本地保存可随时一键清空，你也能导出备份带走</li>
          <li>排名只用于你自己核对，默认不写进导出的通知书</li>
        </ul>
      </section>
    </main>
  )
}
