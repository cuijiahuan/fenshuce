'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { readWorkbookMatrix, detectColumns, inferExamInfo, type ColumnInfo, type ExamInfo } from '@/features/parse/gradeFile'
import { analyzeGrades, type ExamAnalysis } from '@/features/stats/examStats'
import { buildNoticeWorkbook } from '@/features/export/buildNoticeWorkbook'
import { recommendTemplates, buildContext, fillTemplate } from '@/features/comment/templates'
import { saveClass, loadClass } from '@/features/store/repository'
import { track } from '@/lib/track'
import EntitlementBar from '@/components/EntitlementBar'

/** 读 EntitlementBar 写的本机缓存，判断当前是否已解锁 */
function hasPaidEntitlement(): boolean {
  try {
    const raw = localStorage.getItem('fs_ent')
    if (!raw) return false
    const ent = JSON.parse(raw) as { active?: boolean; expiresAt?: number }
    if (!ent.active) return false
    return !ent.expiresAt || ent.expiresAt > Date.now()
  } catch {
    return false
  }
}

export default function WorkspacePage() {
  const [analysis, setAnalysis] = useState<ExamAnalysis | null>(null)
  const [columns, setColumns] = useState<ColumnInfo | null>(null)
  const [info, setInfo] = useState<ExamInfo | null>(null)
  const [fileName, setFileName] = useState('')
  const [className, setClassName] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [comments, setComments] = useState<string[]>([])
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [saveMsg, setSaveMsg] = useState('')

  // 打开工作台算一次活跃（只上报计数，不含任何表格内容）
  useEffect(() => {
    track('visit')
  }, [])

  // 从「本机记录」跳过来时按 id 载入
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('class')
    if (!id) return
    let cancelled = false
    void (async () => {
      const loaded = await loadClass(id)
      if (cancelled || !loaded) return
      setAnalysis(loaded.analysis)
      setInfo({
        stage: '小学',
        schoolYear: String(new Date().getFullYear()),
        semester: '上学期',
        examType: loaded.examType as ExamInfo['examType'],
        examDate: loaded.examDate,
      })
      setClassName(loaded.className)
      setSchoolName(loaded.schoolName)
      setComments(loaded.comments)
      setSavedId(loaded.classId)
      setSaveMsg('已从本机载入')
    })()
    return () => {
      cancelled = true
    }
  }, [])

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
      setComments(new Array(result.students.length).fill(''))
      setOpenIdx(null)
      setSavedId(null)
      setSaveMsg('')
      if (!className && result.students[0]?.className) setClassName(result.students[0].className)
    } catch (e) {
      setAnalysis(null)
      setColumns(null)
      setError(e instanceof Error ? e.message : '解析失败，请检查表格格式')
    } finally {
      setBusy(false)
    }
  }

  const recommendations = useMemo(() => {
    if (!analysis) return []
    return analysis.students.map((s, i) => recommendTemplates(s, analysis, i))
  }, [analysis])

  const summary = useMemo(() => {
    if (!analysis) return null
    const avgTotal = analysis.students.reduce((sum, s) => sum + s.total, 0) / Math.max(analysis.students.length, 1)
    const weakest = [...analysis.subjectStats].sort((a, b) => a.passRate - b.passRate)[0]
    return { avgTotal: Math.round(avgTotal * 10) / 10, weakest }
  }, [analysis])

  const filled = comments.filter((c) => c.trim() !== '').length

  function setComment(index: number, text: string) {
    setComments((prev) => {
      const next = [...prev]
      next[index] = text
      return next
    })
  }

  function applyTemplate(index: number, body: string) {
    if (!analysis) return
    setComment(index, fillTemplate(body, buildContext(analysis.students[index], analysis), index))
  }

  function autoFill() {
    if (!analysis) return
    setComments((prev) => {
      const next = [...prev]
      analysis.students.forEach((s, i) => {
        if ((next[i] ?? '').trim() !== '') return
        const rec = recommendations[i]?.[0]
        if (rec) next[i] = fillTemplate(rec.template.body, buildContext(s, analysis), i)
      })
      return next
    })
  }

  async function handleSave() {
    if (!analysis || !info) return
    setBusy(true)
    setError('')
    try {
      const id = await saveClass({
        classId: savedId ?? undefined,
        className,
        schoolName,
        examType: info.examType,
        examDate: info.examDate,
        passLine: analysis.passLine,
        excellentLine: analysis.excellentLine,
        analysis,
        comments,
      })
      setSavedId(id)
      setSaveMsg(`已保存 · ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败，可能是浏览器空间不足')
    } finally {
      setBusy(false)
    }
  }

  async function handleExport() {
    if (!analysis || !info) return
    setBusy(true)
    setError('')
    try {
      // 权益状态以 EntitlementBar 写下的本机缓存为准，付费后立刻生效，不必刷新
      const watermarkText = hasPaidEntitlement() ? undefined : '分数册免费版'
      const buffer = await buildNoticeWorkbook({
        analysis,
        className,
        schoolName,
        examType: info.examType,
        examDate: info.examDate,
        comments,
        includeGrades: true,
        includeRank: false,
        watermarkText,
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
      track('export', {
        students: analysis.students.length,
        commented: comments.filter((c) => c.trim() !== '').length,
        watermarked: Boolean(watermarkText),
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : '导出失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="shell workspace">
      <div className="page-head">
        <h1>{className ? `${className} · ${info?.examType ?? ''}` : '工作台'}</h1>
        <span className="hint">数据只保存在这台电脑的浏览器里</span>
      </div>

      <EntitlementBar />

      <section className="panel">
        <h2>1　选择成绩表</h2>
        <label className="drop">
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => handleFile(e.target.files?.[0])}
            disabled={busy}
          />
          <strong>{busy ? '正在处理…' : fileName || '点击选择文件'}</strong>
          <span>支持 .xlsx / .csv（旧版 .xls 请先另存为 .xlsx），第一行为表头，需包含“姓名”列</span>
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
            <div className="stat hl">
              <b>{summary.weakest ? `${summary.weakest.passRate}%` : '—'}</b>
              <span>及格率最低：{summary.weakest?.subject ?? '—'}</span>
            </div>
          </div>

          <section className="panel">
            <h2>2　核对数据</h2>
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
                  {analysis.students.map((s, i) => (
                    <tr key={`${s.name}-${i}`}>
                      <td>{s.absentSubjects.length ? `${s.rank}*` : s.rank}</td>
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
            <p className="note">
              名次仅用于你自己核对，不会写进导出的通知书。
              {analysis.students.some((s) => s.absentSubjects.length > 0) && ' 带 * 的学生有科目缺考，总分不含该科。'}
            </p>
          </section>

          <section className="panel">
            <div className="cmt-bar">
              <h2 style={{ margin: 0 }}>3　写评语</h2>
              <div className="cmt-actions">
                <span className="hint">
                  已填 {filled} / {analysis.students.length}
                  {saveMsg ? ` · ${saveMsg}` : ''}
                </span>
                <button className="btn ghost sm" onClick={handleSave} disabled={busy}>
                  保存到本机
                </button>
                <button className="btn ghost sm" onClick={autoFill}>
                  智能套用（只填空白）
                </button>
              </div>
            </div>

            <div className="cmt-list">
              {analysis.students.map((s, i) => (
                <div className={`cmt-row ${openIdx === i ? 'open' : ''}`} key={`${s.name}-${i}`}>
                  <span className="cmt-rank">{s.absentSubjects.length ? `${s.rank}*` : s.rank}</span>
                  <span className="cmt-name">{s.name}</span>
                  <span className={`cmt-prev ${comments[i] ? '' : 'empty'}`}>{comments[i] || '未填写'}</span>
                  <button className="cmt-btn" onClick={() => setOpenIdx(openIdx === i ? null : i)}>
                    {comments[i] ? '修改' : '写评语'}
                  </button>

                  {openIdx === i ? (
                    <div className="cmt-editor">
                      <p className="cmt-tip">
                        {s.name}：平均分 {s.average}，{s.grade}。下面三条按成绩推荐，点一下即套用，再改成自己的话。
                      </p>
                      <div className="tmpl-grid">
                        {recommendations[i]?.map((rec) => (
                          <button
                            key={rec.template.id}
                            className="tmpl"
                            onClick={() => applyTemplate(i, rec.template.body)}
                          >
                            <b>{rec.template.title}</b>
                            <span className="tmpl-reason">{rec.reason}</span>
                            <span className="tmpl-body">
                              {fillTemplate(rec.template.body, buildContext(s, analysis), i)}
                            </span>
                          </button>
                        ))}
                      </div>
                      <textarea
                        className="cmt-input"
                        rows={6}
                        value={comments[i] ?? ''}
                        placeholder="可以直接写，也可以先套用上面的模板再改。建议 100–150 字，提到一件具体的事。"
                        onChange={(e) => setComment(i, e.target.value)}
                      />
                      <div className="cmt-meta">
                        <span>{(comments[i] ?? '').length} 字</span>
                        <button className="cmt-btn" onClick={() => setOpenIdx(null)}>
                          收起
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <h2>4　导出通知书</h2>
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
              导出内容：一张成绩册 + 每位学生一张 A4 通知书。未填写评语的学生，评语栏留空供手写。免费版每一页带浅色水印「分数册免费版」。
            </p>
          </section>
        </>
      ) : null}
    </main>
  )
}
