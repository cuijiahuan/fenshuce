import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero">
        <div>
          <span className="eyebrow">Excel 成绩表 → A4 通知书</span>
          <h1>
            把一张成绩表，变成
            <br />
            能打印的<em>家长通知书</em>
          </h1>
          <p>
            Excel 导入，自动算总分、名次、及格率，30 条评语模板直接套用，一键导出成绩册与家长通知书。成绩只在你的浏览器里处理，不上传服务器。
          </p>
          <div className="hero-actions">
            <Link className="btn" href="/workspace/">
              免费试一次
            </Link>
            <span className="hint">不用注册、不用登录，成绩不上传</span>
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
          <p>支持 .xlsx / .csv（旧版 .xls 请先另存为 .xlsx），第一行是表头，姓名列自动识别，学号、性别等无关列自动跳过。</p>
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

      <section className="adv">
        <div className="adv-head">
          <h2>为什么用它</h2>
          <p>
            同一件活，用 Excel 手工排版要两三个小时，这里三分钟。省下来的时间来自四件事——第一件，是拿「云同步」换来的。
          </p>
        </div>
        <div className="adv-grid">
          <article className="adv-card">
            <span className="adv-k">01</span>
            <h3>成绩不出这台电脑</h3>
            <p>
              表格在你自己的浏览器里解析，不上传服务器、不建云班级、不需要联网登录。关掉页面即从内存清除，本机缓存一次点击就能清空。
            </p>
          </article>
          <article className="adv-card">
            <span className="adv-k">02</span>
            <h3>导出的是 A4 通知书，不是一张表</h3>
            <p>
              每位学生一页，科目、总分、评语、班主任与家长签字栏都排好版，直接打印下发；另附一张成绩册，用来留档和核对。
            </p>
          </article>
          <article className="adv-card">
            <span className="adv-k">03</span>
            <h3>不用注册，也不用装软件</h3>
            <p>
              打开网页就能用，核销码输进去立即生效；换电脑用 12 位恢复码迁移。不绑手机号，不留账号和密码。
            </p>
          </article>
          <article className="adv-card">
            <span className="adv-k">04</span>
            <h3>评语从模板里挑，不用从零写</h3>
            <p>
              30 条评语模板按成绩自动推荐三条，句首自动轮换，一整班的评语不会撞成同一个开头；挑完还能改成自己的话。
            </p>
          </article>
        </div>
        <p className="adv-foot">
          名次只给自己看：默认不写进通知书，页面不公开、不生成分享链接，也不会替你外发给任何人。
        </p>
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
    </main>
  )
}
