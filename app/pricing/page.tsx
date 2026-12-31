'use client'

import Link from 'next/link'
import { useState } from 'react'

// 商品上架后，把每个 plan 的 url 换成各自的 https://afdian.com/item/xxx
const AFDIAN_SHOP = 'https://afdian.com/a/fenshuce'
const PLANS = [
  {
    id: 'single',
    price: '9.9',
    name: '按次版',
    desc: '用一次买一次，最多 5 个班。适合一学期只做一次通知',
    url: AFDIAN_SHOP,
  },
  {
    id: 'term',
    price: '49',
    name: '学期版',
    desc: '一个学期内随便用，最多 20 个班',
    url: AFDIAN_SHOP,
    tag: '最多人选',
  },
  {
    id: 'year',
    price: '89',
    name: '学年版',
    desc: '两个学期通用，最多 40 个班，比买两次学期版省 9 元',
    url: AFDIAN_SHOP,
  },
]

export default function PricingPage() {
  const [picked, setPicked] = useState('term')
  const plan = PLANS.find((p) => p.id === picked) ?? PLANS[1]

  return (
    <main className="shell">
      <article className="doc">
        <h1>定价</h1>
        <p className="meta">免费版就能把活干完；付费只做一件事——去掉导出文件里的水印</p>

        <p className="lead">
          解析、统计、写评语、导出的全部功能都免费。未付费时，导出的 Excel 每一页都铺一层浅色水印「分数册免费版」，其余内容完整、可打印、可交给家长。
        </p>

        <div className="price-grid" role="radiogroup" aria-label="选择套餐">
          {PLANS.map((p) => (
            <button
              type="button"
              key={p.id}
              role="radio"
              aria-checked={picked === p.id}
              className={`price-card ${picked === p.id ? 'sel' : ''}`}
              onClick={() => setPicked(p.id)}
            >
              {p.tag ? <span className="tag">{p.tag}</span> : null}
              <b>
                {p.price}
                <s> 元</s>
              </b>
              <span className="name">{p.name}</span>
              <span className="desc">{p.desc}</span>
            </button>
          ))}
        </div>

        <div className="buy-row">
          <a className="btn" href={plan.url} target="_blank" rel="noreferrer">
            去爱发电购买 · {plan.name} {plan.price} 元
          </a>
          <Link className="btn ghost" href="/workspace/">
            已有权益码，去核销
          </Link>
        </div>

        <p className="note">
          付款后在爱发电拿到核销码，回到工作台输入即可解锁。核销码一码一用，只绑定一台设备。
        </p>

        <h2>付费后怎么用</h2>
        <ol>
          <li>在爱发电下单，付款成功后拿到一串核销码（形如 <strong>T7M2K-9XQPB</strong>）。</li>
          <li>回到工作台，把核销码输进去，权益立即生效。</li>
          <li>核销时会同时给你一个恢复码，请当场抄下来；之后也能在工作台点「查看恢复码」重新获取（新的会顶掉旧的）。</li>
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
          <dd>没有。解析、统计、评语模板、导出格式完全一样，唯一区别是未付费时每一页带一层浅色水印。</dd>

          <dt>可以开发票吗？</dt>
          <dd>暂不支持。金额较小，目前按个人收款处理。</dd>

          <dt>买错了能退吗？</dt>
          <dd>核销前 7 天内可联系退款；核销后不支持退款，因为权益已经生效且无法收回。</dd>

          <dt>学校要统一采购怎么办？</dt>
          <dd>机构版还在规划中。有需要可以先买学期版试用，再邮件联系我。</dd>

          <dt>以后会不会涨价？</dt>
          <dd>已购买的权益不受影响，涨价只对新订单生效。</dd>
        </dl>
      </article>
    </main>
  )
}
