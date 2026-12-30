import Link from 'next/link'

function BrandMark() {
  return (
    <svg className="brand-mark" width="20" height="24" viewBox="0 0 22 26" aria-hidden="true">
      <rect x="4.5" y="1.5" width="15" height="19" rx="1.6" fill="#dce4ec" />
      <rect x="2" y="4" width="15" height="19" rx="1.6" fill="#fff" stroke="#17324D" strokeWidth="1.2" />
      <path
        d="M8.2 13.4l2.2 2.2 4.2-4.6"
        fill="none"
        stroke="#17324D"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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
          <Link href="/pricing/">定价</Link>
          <Link href="/history/">本机记录</Link>
          <Link href="/workspace/">开始使用</Link>
        </nav>
      </header>

      <section className="hero">
        <div>
          <span className="eyebrow">Excel 成绩表 → A4 通知书</span>
          <h1>
            把一张成绩表，变成
            <br />
            能打印的<em>家长通知书</em>
          </h1>
          <p>
            上传 Excel，自动算总分、排名、及格率，一键导出成绩册与通知书。成绩只在你的浏览器里处理，不上传服务器。
          </p>
          <div className="hero-actions">
            <Link className="btn" href="/workspace/">
              免费试一次
            </Link>
            <span className="hint">不用注册，不用登录</span>
          </div>
          <div className="proof">
            <div>
              <b>3 分钟</b>
              <span>一个班出结果</span>
            </div>
            <div>
              <b>2 个工作表</b>
              <span>成绩册 + 通知书</span>
            </div>
            <div>
              <b>A4</b>
              <span>直接打印，含签字栏</span>
            </div>
          </div>
        </div>

        <div className="ba">
          <div className="mini">
            <div className="mt">上传的成绩表</div>
            <div className="sheet">
              {Array.from({ length: 20 }).map((_, i) => (
                <span
                  key={i}
                  className={i < 4 ? 'hd' : i % 4 === 3 ? 'hot' : i % 4 === 0 ? 'nm' : ''}
                />
              ))}
            </div>
          </div>
          <div className="arrow">→</div>
          <div className="mini out">
            <div className="mt">导出的通知书</div>
            <div className="out-inner">
              <span className="t">期中考试成绩通知单</span>
              班级 三年二班　姓名 王××
              <br />
              语文 92　数学 88　英语 95
              <br />
              教师评语：本期进步明显……
              <span className="sign">家长签字 ________</span>
            </div>
          </div>
        </div>
      </section>

      <section className="steps">
        <div className="step">
          <b>
            <s>1</s>上传成绩表
          </b>
          <p>支持 .xlsx / .xls / .csv，第一行是表头，姓名列自动识别，学号、性别等无关列自动跳过。</p>
        </div>
        <div className="step">
          <b>
            <s>2</s>核对与写评语
          </b>
          <p>总分、平均分、名次、及格率一次算完；评语可套用模板，也可以改成自己的话。</p>
        </div>
        <div className="step">
          <b>
            <s>3</s>导出与打印
          </b>
          <p>一张成绩册 + 每位学生一张 A4 通知书，含签字栏，直接打印。</p>
        </div>
      </section>

      <section className="privacy">
        <strong>关于学生信息</strong>
        <ul>
          <li>原始表格不上传</li>
          <li>不收集学号与身份证</li>
          <li>本机数据可一键清空</li>
          <li>排名默认不写进通知书</li>
        </ul>
      </section>

      <div className="foot">
        <Link href="/pricing/">定价</Link>　·　<Link href="/privacy/">隐私政策</Link>　·　
        <Link href="/terms/">用户协议</Link>
      </div>
    </main>
  )
}
