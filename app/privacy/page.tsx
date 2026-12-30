import Link from 'next/link'

export const metadata = {
  title: '隐私政策 · 分数册',
}

export default function PrivacyPage() {
  return (
    <main className="shell">
      <header className="topbar">
        <Link className="brand" href="/">
          分数册
        </Link>
        <nav>
          <Link href="/workspace/">开始使用</Link>
          <Link href="/pricing/">定价</Link>
        </nav>
      </header>

      <article className="doc">
        <h1>隐私政策</h1>
        <p className="meta">版本 1.0　生效日期 2026 年 12 月 30 日</p>

        <p className="lead">
          这份政策只描述本站<strong>实际在做的事</strong>，不写套话。如果你发现哪一条与你看到的行为不符，请直接联系我，我改。
        </p>

        <h2>一、成绩表不会上传</h2>
        <p>
          你选择的 Excel 文件在浏览器内解析，姓名、分数、评语都在你的设备上计算。本站服务器不接收原始文件，也不接收解析后的学生名单。
        </p>
        <p>
          如果你点「保存到本机」，数据会写入这台设备浏览器的本地数据库（IndexedDB），关掉浏览器仍在，但<strong>不会同步到任何服务器</strong>。清理浏览器数据、更换设备、重装系统都会导致这些数据消失，本站无法帮你找回。
        </p>

        <h2>二、我们会接触到哪些信息</h2>
        <ul>
          <li><strong>访问日志：</strong>由 Cloudflare 作为基础设施提供，含 IP、浏览器标识、访问时间，用于防滥用与故障排查。我们不据此识别个人。</li>
          <li><strong>核销记录：</strong>核销码、核销时间、套餐类型、设备令牌的哈希值。令牌是随机字符串，与你的身份无关。</li>
          <li><strong>订单号：</strong>支付平台回传的订单编号与金额，用于对账与售后。</li>
        </ul>
        <p>以上信息中<strong>不包含任何学生姓名、分数或评语</strong>。</p>

        <h2>三、学生信息由谁负责</h2>
        <p>
          学生成绩属于敏感个人信息（不满十四周岁未成年人的信息尤其如此）。在你这边的场景里，<strong>老师或学校是个人信息处理者</strong>，本站只是一个在本机运行的工具，不接收、不存储这类信息，因此不构成受托处理。
        </p>
        <p>也正因如此，本站无法替你行使「查阅、更正、删除学生信息」的义务——这些操作都在你自己的浏览器里完成。</p>

        <h2>四、第三方服务</h2>
        <ul>
          <li><strong>Cloudflare：</strong>提供网站托管与接口服务，数据存储在境外节点。因其上不承载学生信息，不构成个人信息出境。</li>
          <li><strong>爱发电 / 虎皮椒：</strong>处理支付。你在其页面上提交的信息受该平台隐私政策约束，本站不接触你的支付账户信息。</li>
          <li><strong>AI 评语：</strong>目前<strong>未启用</strong>。若将来启用，会在页面显著位置公示所用模型的名称与备案号，并在发送前去除姓名等可直接识别信息。</li>
          <li><strong>本站不接入</strong>任何第三方统计、广告、字体或脚本 CDN。</li>
        </ul>

        <h2>五、保存多久</h2>
        <ul>
          <li>浏览器内的班级与评语：由你控制，删除即消失，没有备份副本。</li>
          <li>核销记录与订单：保留用于对账与售后，通常不超过三年。</li>
          <li>访问日志：由 Cloudflare 按其策略自动滚动删除。</li>
        </ul>

        <h2>六、你的权利</h2>
        <ul>
          <li><strong>清除本机数据：</strong>在「本机记录」页可逐个删除班级，或清空全部。</li>
          <li><strong>删除核销记录：</strong>发邮件说明订单号，我会删除对应记录。</li>
          <li><strong>导出：</strong>你随时可以把成绩导出为 Excel 带走，不需要经过我同意。</li>
        </ul>

        <h2>七、未成年人</h2>
        <p>
          本站不面向未成年人提供服务，也不收集未成年人的账号或联系方式。工具中处理的学生成绩由你自行导入、自行保管。
        </p>

        <h2>八、政策变更</h2>
        <p>
          如果实现方式发生变化（例如启用 AI 评语、增加云端同步），我会先更新本页并修改生效日期，重大变化会在首页提示。
        </p>

        <h2>九、联系方式</h2>
        <p>
          邮箱：contact@formulaai.net
          <br />
          网站：formulaai.net
        </p>
      </article>

      <div className="foot">
        <Link href="/pricing/">定价</Link>　·　<Link href="/terms/">用户协议</Link>
      </div>
    </main>
  )
}
