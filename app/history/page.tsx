'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { listClasses, removeClass, clearAll, type ClassSummary } from '@/features/store/repository'

export default function HistoryPage() {
  const [items, setItems] = useState<ClassSummary[] | null>(null)
  const [error, setError] = useState('')

  async function refresh() {
    try {
      setItems(await listClasses())
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取本地记录失败')
      setItems([])
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  async function handleRemove(id: string, name: string) {
    if (!window.confirm(`删除「${name}」及其全部成绩与评语？删除后无法恢复。`)) return
    await removeClass(id)
    await refresh()
  }

  async function handleClear() {
    if (!window.confirm('清空本机保存的全部班级？建议先导出备份。')) return
    await clearAll()
    await refresh()
  }

  return (
    <main className="shell workspace">
      <header className="topbar">
        <Link className="brand" href="/">
          分数册
        </Link>
        <nav>
          <Link href="/workspace/">工作台</Link>
          <Link href="/pricing/">定价</Link>
          <Link href="/">返回首页</Link>
        </nav>
      </header>

      <div className="page-head">
        <h1>本机记录</h1>
        <span className="hint">数据只保存在这台电脑的浏览器里，不会上传</span>
      </div>

      <section className="panel">
        <div className="cmt-bar">
          <h2 style={{ margin: 0 }}>已保存的班级</h2>
          <div className="cmt-actions">
            {items && items.length > 0 ? (
              <button className="btn ghost sm" onClick={handleClear}>
                清空全部
              </button>
            ) : null}
            <Link className="btn ghost sm" href="/workspace/">
              新建
            </Link>
          </div>
        </div>

        {error ? <div className="error">{error}</div> : null}

        {items === null ? (
          <p className="note">正在读取…</p>
        ) : items.length === 0 ? (
          <p className="note">还没有保存过班级。在工作台写完评语后点「保存到本机」即可。</p>
        ) : (
          <div className="cmt-list">
            {items.map((it) => (
              <div className="his-row" key={it.id}>
                <div className="his-main">
                  <b>{it.name}</b>
                  <span>
                    {it.examType} · {it.examDate} · {it.studentCount} 人
                    {it.schoolName ? ` · ${it.schoolName}` : ''}
                  </span>
                </div>
                <span className="his-time">{new Date(it.updatedAt).toLocaleString('zh-CN')}</span>
                <div className="his-actions">
                  <Link className="cmt-btn" href={`/workspace/?class=${it.id}`}>
                    打开
                  </Link>
                  <button className="cmt-btn" onClick={() => handleRemove(it.id, it.name)}>
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="note">
          换电脑或清理浏览器数据前，请先把导出的 Excel 留存好——本机记录无法从服务器恢复。
        </p>
      </section>
    </main>
  )
}
