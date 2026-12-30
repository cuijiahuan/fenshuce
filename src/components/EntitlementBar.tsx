'use client'

import { useEffect, useState } from 'react'

interface Ent {
  active: boolean
  planLabel?: string
  classQuota?: number
  expiresAt?: number
}

export default function EntitlementBar() {
  const [ent, setEnt] = useState<Ent | null>(null)
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [recovery, setRecovery] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void (async () => {
      try {
        const r = await fetch('/api/entitlement')
        setEnt((await r.json()) as Ent)
      } catch {
        setEnt({ active: false })
      }
    })()
  }, [])

  async function redeem() {
    const c = code.trim().toUpperCase()
    if (!c || busy) return
    setBusy(true)
    setMsg('')
    try {
      const r = await fetch('/api/redeem', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: c }),
      })
      const data = (await r.json()) as {
        ok?: boolean
        planLabel?: string
        classQuota?: number
        expiresAt?: number
        recoveryCode?: string | null
        error?: string
      }
      if (!r.ok || !data.ok) {
        setMsg('这个核销码无效，或已经被使用过。')
        return
      }
      setEnt({ active: true, planLabel: data.planLabel, classQuota: data.classQuota, expiresAt: data.expiresAt })
      setRecovery(data.recoveryCode ?? '')
      setCode('')
      setMsg('已解锁，导出文件将不再带来源标记。')
    } catch {
      setMsg('网络异常，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  if (ent?.active) {
    const date = ent.expiresAt ? new Date(ent.expiresAt).toLocaleDateString('zh-CN') : ''
    return (
      <div className="ent-bar on">
        <span className="ent-tag">已解锁</span>
        <span>
          {ent.planLabel}
          {date ? ` · 有效期至 ${date}` : ''}
          {ent.classQuota ? ` · 可保存 ${ent.classQuota} 个班` : ''}
        </span>
        {recovery ? <span className="ent-rec">恢复码 {recovery}（请抄下来，换电脑时用）</span> : null}
      </div>
    )
  }

  return (
    <div className="ent-bar">
      <span className="ent-tag free">免费版</span>
      <span className="ent-text">功能不限，导出的 Excel 页脚带一行来源标记</span>
      <span className="ent-input">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void redeem()
          }}
          placeholder="输入核销码"
          spellCheck={false}
          maxLength={20}
        />
        <button type="button" className="btn sm" onClick={() => void redeem()} disabled={busy}>
          {busy ? '核销中…' : '解锁'}
        </button>
      </span>
      {msg ? <span className="ent-msg">{msg}</span> : null}
    </div>
  )
}
