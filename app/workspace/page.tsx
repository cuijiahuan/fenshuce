'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { readWorkbookMatrix, detectColumns, inferExamInfo, type ColumnInfo, type ExamInfo } from '@/features/parse/gradeFile'
import { analyzeGrades, type ExamAnalysis } from '@/features/stats/examStats'
import { buildNoticeWorkbook } from '@/features/export/buildNoticeWorkbook'

export default function WorkspacePage() {
  const [analysis, setAnalysis] = useState<ExamAnalysis | null>(null)
  const [columns, setColumns] = useState<ColumnInfo | null>(null)
  const [info, setInfo] = useState<ExamInfo | null>(null)
  const [fileName, setFileName] = useState('')
  const [className, setClassName] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const matrix = await readWorkbookMatrix(file)
      const cols = detectColumns(matrix)
      const result = analyzeGrades(matrix)
      const inferred = inferExamInfo(file.name)

      setAnalysis(result)
      setColumns(cols)
      setInfo(inferred)
      setFileName(file.name)
      if (!className && result.students[0]?.className) setClassName(result.students[0].className)
    } catch (e) {
      setAnalysis(null)
      setColumns(null)
      setError(e instanceof Error ? e.message : '解析失败，请检查表格格式')
    } finally {
      setBusy(false)
    }
  }

  async function handleExport() {
    if (!analysis || !info) return
    setBusy(true)
    setError('')
    try {
      const buffer = await buildNoticeWorkbook({
        analysis,
        className,
        schoolName,
        examType: info.examType,
        examDate: info.examDate,
        includeGrades: true,
        includeRank: false,
        watermarkText: `分数册 · 免费版 · ${className || '班级'} · ${info.examDate}`,
      })
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${className || '班级'}_${info.examType}_家长通知书.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e instanceof Error ? e.message : '导出失败')
    } finally {
      setBusy(false)
    }
  }

  const summary = useMemo(() => {
    if (!analysis) return null
    const avgTotal =
      analysis.students.reduce((sum, s) => sum + s.total, 0) / Math.max(analysis.students.length, 1)
    const weakest = [...analysis.subjectStats].sort((a, b) => a.passRate - b.passRate)[0]
    return { avgTotal: Math.round(avgTotal * 10) / 10, weakest }
  }, [analysis])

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
          <span>支持 .xlsx / .xls / .csv，第一行为表头，需包含“姓名”列</span>
        </label>
        {error ? <div className="error">{error}</div> : null}
        {analysis && columns ? (
          <p className="note">
            识别到 {analysis.subjects.length} 个科目、{analysis.students.length} 名学生
            {columns.idIdx >= 0 ? '；已跳过学号列' : ''}
            {columns.classIdx >= 0 ? '、班级列' : ''}
            {analysis.warnings.length ? `；提示：${analysis.warnings.slice(0, 2).join('；')}` : ''}
          </p>
        ) : null}
      </section>

      {analysis && summary ? (
        <>
          <div className="stats">
            <div className="stat">
              <b>{analysis.students.length}</b>
              <span>学生人数</span>
            </div>
            <div className="stat">
              <b>{summary.avgTotal}</b>
              <span>平均总分</span>
            </div>
            <div className="stat">
              <b>{analysis.subjects.length}</b>
              <span>科目数</span>
            </div>
            <div className="stat">
              <b>{summary.weakest ? `${summary.weakest.passRate}%` : '—'}</b>
              <span>及格率最低：{summary.weakest?.subject ?? '—'}</span>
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
                    {analysis.subjects.map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                    <th>总分</th>
                    <th>平均分</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.students.map((s) => (
                    <tr key={`${s.name}-${s.rank}`}>
                      <td>{s.rank}</td>
                      <td className="name">{s.name}</td>
                      {analysis.subjects.map((subject) => {
                        const score = s.scores[subject]
                        return <td key={subject}>{typeof score === 'number' ? score : '—'}</td>
                      })}
                      <td>{s.total}</td>
                      <td>{s.average}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="note">名次仅用于你自己核对，不会写进导出的通知书。</p>
          </section>

          <section className="panel">
            <h2>3. 导出通知书</h2>
            <div className="field-row">
              <label>
                学校名称
                <input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} placeholder="可留空" />
              </label>
              <label>
                班级名称
                <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="如 三年二班" />
              </label>
              <label>
                考试类型
                <input value={info?.examType ?? ''} readOnly />
              </label>
            </div>
            <button className="btn" onClick={handleExport} disabled={busy}>
              {busy ? '正在生成…' : '导出 Excel（免费版）'}
            </button>
            <p className="note">
              导出内容：一张成绩册 + 每位学生一张 A4 通知书（评语栏留空供手写）。免费版在页脚带来源标记。
            </p>
          </section>
        </>
      ) : null}
    </main>
  )
}
