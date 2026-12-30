'use client'

import Link from 'next/link'
import { useState } from 'react'
import { parseScoreSheet, type ParsedSheet } from '@/features/parse/parseScoreSheet'
import { computeStats, type ClassStats } from '@/features/stats/computeStats'
import { buildNoticeWorkbook } from '@/features/export/buildNoticeWorkbook'

export default function WorkspacePage() {
  const [sheet, setSheet] = useState<ParsedSheet | null>(null)
  const [stats, setStats] = useState<ClassStats | null>(null)
  const [fileName, setFileName] = useState('')
  const [className, setClassName] = useState('')
  const [examName, setExamName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const parsed = await parseScoreSheet(file)
      setSheet(parsed)
      setStats(computeStats(parsed))
      setFileName(file.name)
      if (!examName) setExamName(file.name.replace(/\.(xlsx|xls|csv)$/i, ''))
    } catch (e) {
      setSheet(null)
      setStats(null)
      setError(e instanceof Error ? e.message : '解析失败，请检查表格格式')
    } finally {
      setBusy(false)
    }
  }

  async function handleExport() {
    if (!stats) return
    setBusy(true)
    setError('')
    try {
      const buffer = await buildNoticeWorkbook({
        stats,
        examName,
        className,
        includeRank: false,
        watermark: true,
      })
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${className || '班级'}-${examName || '成绩'}-通知书.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e instanceof Error ? e.message : '导出失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="shell workspace">
      <header className="topbar">
        <Link className="brand" href="/">
          分数册
        </Link>
        <nav>
          <Link href="/">返回首页</Link>
        </nav>
      </header>

      <section className="panel">
        <h2>1. 选择成绩表</h2>
        <label className="drop">
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => handleFile(e.target.files?.[0])}
            disabled={busy}
          />
          <strong>{busy ? '正在处理…' : fileName || '点击选择文件'}</strong>
          <span>支持 .xlsx / .xls，第一行为表头，需包含“姓名”列</span>
        </label>
        {error ? <div className="error">{error}</div> : null}
        {sheet ? (
          <p className="note">
            识别到 {sheet.subjects.length} 个科目、{sheet.students.length} 名学生
            {sheet.ignoredColumns.length ? `；已忽略列：${sheet.ignoredColumns.join('、')}` : ''}
          </p>
        ) : null}
      </section>

      {stats ? (
        <>
          <div className="stats">
            <div className="stat">
              <b>{stats.count}</b>
              <span>学生人数</span>
            </div>
            <div className="stat">
              <b>{stats.classAvgTotal}</b>
              <span>平均总分</span>
            </div>
            <div className="stat">
              <b>{stats.classAvgRate}%</b>
              <span>平均得分率</span>
            </div>
            <div className="stat">
              <b>{stats.subjectStats.length}</b>
              <span>科目数</span>
            </div>
          </div>

          <section className="panel">
            <h2>2. 核对数据</h2>
            <div className="grid-scroll">
              <table className="grid">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>姓名</th>
                    {stats.subjects.map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                    <th>总分</th>
                    <th>平均分</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.students.map((s, i) => (
                    <tr key={`${s.name}-${i}`}>
                      <td>{i + 1}</td>
                      <td className="name">{s.name}</td>
                      {stats.subjects.map((subject) => (
                        <td key={subject}>{s.scores[subject] === null ? '缺考' : s.scores[subject]}</td>
                      ))}
                      <td>{s.total}</td>
                      <td>{s.average}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="note">排名仅用于你自己核对，不会写进导出的通知书。</p>
          </section>

          <section className="panel">
            <h2>3. 导出通知书</h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                marginBottom: 16,
              }}
            >
              <label style={{ fontSize: 13.5, color: 'var(--muted)' }}>
                班级名称
                <input
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="如 三年二班"
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 6,
                    padding: '9px 11px',
                    border: '1px solid var(--line)',
                    borderRadius: 6,
                    fontSize: 14,
                  }}
                />
              </label>
              <label style={{ fontSize: 13.5, color: 'var(--muted)' }}>
                考试名称
                <input
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  placeholder="如 期中考试"
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 6,
                    padding: '9px 11px',
                    border: '1px solid var(--line)',
                    borderRadius: 6,
                    fontSize: 14,
                  }}
                />
              </label>
            </div>
            <button className="btn" onClick={handleExport} disabled={busy}>
              {busy ? '正在生成…' : '导出 Excel（免费版）'}
            </button>
            <p className="note">免费版在页脚带一行来源标记；解锁后可导出无水印版本。</p>
          </section>
        </>
      ) : null}
    </main>
  )
}
