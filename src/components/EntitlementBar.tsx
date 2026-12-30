'use client'

import { useEffect, useState } from 'react'
import { channel } from '@/lib/track'

interface Ent {
  active: boolean
  planLabel?: string
  classQuota?: number
  expiresAt?: number
}

const CACHE_KEY = 'fs_ent'

function readCache(): Ent | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const ent = JSON.parse(raw) as Ent
    if (!ent.active) return null
    if (ent.expiresAt && ent.expiresAt < Date.now()) return null
    return ent
  } catch {
    return null
  }
}

function writeCache(ent: Ent) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(ent))
  } catch {
    /* 隐私模式下写不进去，忽略 */
  }
}

export default function EntitlementBar() {
  const [ent, setEnt] = useState<Ent | null>(null)
  const [known, setKnown] = useState(false)
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [recovery, setRecovery] = useState('')
  const [busy, setBusy] = useState(false)
  const [busyRec, setBusyRec] = useState(false)

  useEffect(() => {
    // 先用本机缓存渲染，避免刷新时先闪一下「免费版」
    const cached = readCache()
    if (cached) {
      setEnt(cached)
      setKnown(true)
    }
    void (async () => {
      try {
        const r = await fetch('/api/entitlement')
        const data = (await r.json()) as Ent
        setEnt(data)
        writeCache(data)
      } catch {
        if (!cached) setEnt({ active: false })
      } finally {
        setKnown(true)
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
        body: JSON.stringify({ code: c, from: channel() }),
      })
      const data = (await r.json()) as Ent & { ok?: boolean; recoveryCode?: string | null }
      if (!r.ok || !data.ok) {
        setMsg('这个核销码无效，或已经被使用过。')
        return
      }
      const next: Ent = {
        active: true,
        planLabel: data.planLabel,
        classQuota: data.classQuota,
        expiresAt: data.expiresAt,
      }
      setEnt(next)
      writeCache(next)
      setRecovery(data.recoveryCode ?? '')
      setCode('')
      setMsg('已解锁，导出文件将不再带来源标记。')
    } catch {
      setMsg('网络异常，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  async function resetRecovery() {
    if (busyRec) return
    setBusyRec(true)
    setMsg('')
    try {
      const r = await fetch('/api/recovery', { method: 'POST' })
      const data = (await r.json()) as { ok?: boolean; recoveryCode?: string }
      if (!r.ok || !data.ok || !data.recoveryCode) {
        setMsg('取回恢复码失败，稍后重试。')
        return
      }
      setRecovery(data.recoveryCode)
    } catch {
      setMsg('网络异常，请稍后重试。')
    } finally {
      setBusyRec(false)
    }
  }

  // 状态未知：占位，不显示任何可能出错的文案
  if (!known && !ent) {
    return (
      <div className="ent-bar">
        <div className="ent-row">
          <span className="ent-skeleton" />
        </div>
      </div>
    )
  }

  if (ent?.active) {
    const date = ent.expiresAt ? new Date(ent.expiresAt).toLocaleDateString('zh-CN') : ''
    return (
      <div className="ent-bar on">
        <div className="ent-row">
          <span className="ent-tag">已解锁</span>
          <span>
            {ent.planLabel}
            {date ? ` · 有效期至 ${date}` : ''}
            {ent.classQuota ? ` · 最多 ${ent.classQuota} 个班` : ''}
          </span>
          {recovery ? (
            <span className="ent-rec">恢复码 {recovery}</span>
          ) : (
            <button type="button" className="btn ghost sm ent-recover" onClick={() => void resetRecovery()} disabled={busyRec}>
              {busyRec ? '生成中…' : '查看恢复码'}
            </button>
          )}
        </div>
        {recovery ? (
          <p className="ent-hint">
            请把恢复码抄下来或截图保存。换电脑时用它迁移权益；再次点击「查看恢复码」会生成新码，旧码立即失效。
          </p>
        ) : (
          <p className="ent-hint">换电脑时需要用恢复码迁移权益，点右侧「查看恢复码」即可获取。</p>
        )}
        {msg ? <p className="ent-msg">{msg}</p> : null}
      </div>
    )
  }

  return (
    <div className="ent-bar">
      <div className="ent-row">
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
      </div>
      {msg ? <p className="ent-msg">{msg}</p> : null}
    </div>
  )
}
