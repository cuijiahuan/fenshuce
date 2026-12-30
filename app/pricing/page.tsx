import Link from 'next/link'

const PLANS = [
  { price: '9.9', name: '单次导出', desc: '一次付费，导出 5 个班。适合一学期只做一次的情况' },
  { price: '49', name: '单学期卡', desc: '本学期不限班级、不限次数。最常见的选择', pick: true, tag: '最多人选' },
  { price: '89', name: '双学期卡', desc: '两个学期通用，比买两次单学期省 9 元' },
]

export default function PricingPage() {
  return (
    <main className="shell">
      <header className="topbar">
        <Link className="brand" href="/">
          分数册
        </Link>
        <nav>
          <Link href="/workspace/">开始使用</Link>
          <Link href="/history/">本机记录</Link>
        </nav>
      </header>

      <article className="doc">
        <h1>定价</h1>
        <p className="meta">免费版就能把活干完；付费只做一件事——去掉导出的页脚标记</p>

        <p className="lead">
          解析、统计、写评语、导出的全部功能都免费。未付费时，导出的 Excel 在每个工作表页脚带一行来源标记，其余内容完整、可打印、可交给家长。
        </p>

        <div className="price-grid">
          {PLANS.map((p) => (
            <div className={`price-card ${p.pick ? 'pick' : ''}`} key={p.name}>
              {p.tag ? <span className="tag">{p.tag}</span> : null}
              <b>
                {p.price}
                <s> 元</s>
              </b>
              <span className="name">{p.name}</span>
              <span className="desc">{p.desc}</span>
            </div>
          ))}
        </div>

        <div className="buy-row">
          <a className="btn" href="https://afdian.com" target="_blank" rel="noreferrer">
            去爱发电购买（推荐）
          </a>
          <Link className="btn ghost" href="/workspace/">
            已有权益码，去核销
          </Link>
        </div>

        <h2>付费后怎么用</h2>
        <ol>
          <li>在爱发电下单，付款成功后拿到一串核销码（形如 <strong>K7M2-9XQP</strong>）。</li>
          <li>回到工作台，把核销码输进去，权益立即生效。</li>
          <li>核销时会同时给你一个 6 位恢复码，换电脑时用它把权益迁移过去。</li>
        </ol>

        <h2>几条规则，先说清楚</h2>
        <ul>
          <li><strong>不自动续费。</strong>买多久就是多久，到期不会扣钱，也不会自动展期。</li>
          <li><strong>一码一用。</strong>一个核销码只能绑定一台设备，重复使用会提示已核销。</li>
          <li><strong>权益跟设备走，不跟账号走。</strong>本站没有账号系统，所以你不需要注册、不需要记密码；代价是换设备要用恢复码。</li>
          <li><strong>数据不在我们这里。</strong>班级与成绩存在你自己的浏览器里，换电脑不会自动同步——请用导出的 Excel 留存。</li>
        </ul>

        <h2>常见问题</h2>
        <dl className="faq">
          <dt>免费版和付费版功能有区别吗？</dt>
          <dd>没有。解析、统计、评语模板、导出格式完全一样，唯一区别是页脚那一行来源标记。</dd>

          <dt>可以开发票吗？</dt>
          <dd>暂不支持。金额较小，目前按个人收款处理。</dd>

          <dt>买错了能退吗？</dt>
          <dd>核销前 7 天内可联系退款；核销后不支持退款，因为权益已经生效且无法收回。</dd>

          <dt>学校要统一采购怎么办？</dt>
          <dd>机构版还在规划中。有需要可以先买单学期卡试用，再邮件联系我。</dd>

          <dt>以后会不会涨价？</dt>
          <dd>已购买的权益不受影响，涨价只对新订单生效。</dd>
        </dl>
      </article>

      <div className="foot">
        <Link href="/privacy/">隐私政策</Link>　·　<Link href="/terms/">用户协议</Link>
      </div>
    </main>
  )
}
