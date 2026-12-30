// 轻量埋点：只上报「打开了工作台」「导出成功」这类行为计数
// 不发送文件名、姓名、分数、评语——props 里的值都在服务端白名单校验过

type TrackName = 'visit' | 'export'

const FROM_KEY = 'fs_from'

// 渠道归因：?from= 优先，其次记过的，最后按来源域名归类
const SOURCE_RULES: Array<[RegExp, string]> = [
  [/xiaohongshu\.com|xhslink\.com/i, 'xiaohongshu'],
  [/douyin\.com|iesdouyin\.com/i, 'douyin'],
  [/goofish\.com|taobao\.com|tmall\.com/i, 'taobao'],
  [/baidu\.com|bing\.com|sogou\.com|google\./i, 'search'],
]

export function channel(): string {
  try {
    const fromQuery = new URLSearchParams(window.location.search).get('from')
    if (fromQuery && fromQuery.trim()) {
      const value = fromQuery.trim().slice(0, 24)
      localStorage.setItem(FROM_KEY, value)
      return value
    }
    const saved = localStorage.getItem(FROM_KEY)
    if (saved) return saved

    const referrer = document.referrer
    if (!referrer) return 'direct'
    const host = new URL(referrer).hostname
    if (host === window.location.hostname) return 'direct'

    const hit = SOURCE_RULES.find(([re]) => re.test(host))
    const value = hit ? hit[1] : 'other'
    localStorage.setItem(FROM_KEY, value)
    return value
  } catch {
    return 'direct'
  }
}

export function track(name: TrackName, props?: Record<string, string | number | boolean>): void {
  try {
    void fetch('/api/event', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, path: window.location.pathname, from: channel(), props }),
      keepalive: true,
    }).catch(() => {
      /* 统计失败不影响主流程 */
    })
  } catch {
    /* 环境不支持 fetch 时静默跳过 */
  }
}
