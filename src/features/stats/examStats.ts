// 成绩统计纯函数：排名、平均分、及格率、优秀率、分数段
// 来源：旧站 lib/exam-stats.ts，无副作用，便于单测与浏览器端复用

const NAME_PATTERN = /姓名|学生姓名|名字|name/i
const ID_PATTERN = /学号|考号|编号|序号|座号/
const CLASS_PATTERN = /班级|班别|所在班/
// 这些列不参与成绩求和，避免把已有的总分/排名重复计算
const NON_SCORE_PATTERN = /总分|合计|平均|排名|名次|等级|备注|性别|身份证|手机|电话|联系|地址|评语/

export interface ExamStudent {
  rank: number
  id: string
  name: string
  className: string
  scores: Record<string, number>
  total: number
  average: number
  grade: string
}

export interface SubjectStat {
  subject: string
  average: number
  max: number
  min: number
  passRate: number
  excellentRate: number
  validCount: number
}

export interface ScoreBand {
  label: string
  count: number
  ratio: number
}

export interface ExamAnalysis {
  subjects: string[]
  students: ExamStudent[]
  subjectStats: SubjectStat[]
  bands: ScoreBand[]
  passLine: number
  excellentLine: number
  warnings: string[]
}

function isNumericCell(value: string): boolean {
  const v = value.trim().replace(/%$/, '')
  return v !== '' && Number.isFinite(Number(v))
}

function toNumber(value: string): number {
  return Number(value.trim().replace(/%$/, ''))
}

/** 解析从 Excel 复制的内容：优先 Tab，其次逗号，最后连续空格 */
export function parseDelimited(text: string): string[][] {
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '')
  if (lines.length === 0) return []

  const delimiter = lines.some((l) => l.includes('\t')) ? '\t' : lines.some((l) => l.includes(',')) ? ',' : null

  const splitLine = (line: string): string[] => {
    if (delimiter) {
      return line
        .split(delimiter)
        .map((c) => c.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"'))
    }
    return line.trim().split(/\s{2,}/).map((c) => c.trim())
  }

  return lines.map(splitLine)
}

/** 老师手动确认过的列映射：传入后不再自动识别 */
export interface ColumnMapping {
  nameIdx: number
  idIdx: number
  classIdx: number
  scoreIdxs: number[]
}

/** 从二维表格计算成绩统计结果 */
export function analyzeGrades(
  matrix: string[][],
  passLine = 60,
  excellentLine = 90,
  mapping?: ColumnMapping,
): ExamAnalysis {
  const warnings: string[] = []
  if (matrix.length < 2) {
    throw new Error('至少需要一行表头和一行学生成绩')
  }

  // 容忍表格顶部被复制进来的大标题行（只有一个非空单元格）
  const source = [...matrix]
  if (source.length > 2 && source[0].filter((c) => c.trim() !== '').length <= 1) {
    source.shift()
  }

  const headers = source[0].map((h, i) => h.trim() || `列${i + 1}`)
  const dataRows = source.slice(1).filter((row) => row.some((c) => c.trim() !== ''))

  const nameIdx = mapping ? mapping.nameIdx : headers.findIndex((h) => NAME_PATTERN.test(h))
  const idIdx = mapping ? mapping.idIdx : headers.findIndex((h) => ID_PATTERN.test(h))
  const classIdx = mapping ? mapping.classIdx : headers.findIndex((h) => CLASS_PATTERN.test(h))

  let scoreIdxs: number[] = []
  if (mapping) {
    scoreIdxs = mapping.scoreIdxs.filter((i) => i >= 0 && i < headers.length)
  } else {
    headers.forEach((header, idx) => {
      if (idx === nameIdx || idx === idIdx || idx === classIdx) return
      if (NON_SCORE_PATTERN.test(header)) return
      const values = dataRows.map((r) => (r[idx] ?? '').trim()).filter((v) => v !== '')
      if (values.length === 0) return
      const numericRatio = values.filter(isNumericCell).length / values.length
      if (numericRatio >= 0.8) scoreIdxs.push(idx)
    })
  }

  if (scoreIdxs.length === 0) {
    throw new Error('没有识别到成绩列，请确认第一行是表头（如 学号、姓名、语文、数学、英语）')
  }

  const subjects = scoreIdxs.map((i) => headers[i])
  const fallbackNameIdx = nameIdx >= 0 ? nameIdx : headers.findIndex((_, i) => !scoreIdxs.includes(i))
  if (nameIdx < 0) warnings.push('未识别到「姓名」列，已用第一列作为学生姓名')

  const students: ExamStudent[] = []
  dataRows.forEach((row, rowIdx) => {
    const scores: Record<string, number> = {}
    let validCount = 0
    scoreIdxs.forEach((colIdx, si) => {
      const raw = (row[colIdx] ?? '').trim()
      if (isNumericCell(raw)) {
        scores[subjects[si]] = toNumber(raw)
        validCount += 1
      }
    })
    if (validCount === 0) {
      warnings.push(`第 ${rowIdx + 2} 行没有有效成绩，已跳过`)
      return
    }

    const total = Object.values(scores).reduce((a, b) => a + b, 0)
    const average = total / validCount
    const name = fallbackNameIdx >= 0 ? (row[fallbackNameIdx] ?? '').trim() : ''
    const id = idIdx >= 0 ? (row[idIdx] ?? '').trim() : ''
    const className = classIdx >= 0 ? (row[classIdx] ?? '').trim() : ''

    students.push({
      rank: 0,
      id,
      name: name || id || `学生${students.length + 1}`,
      className,
      scores,
      total: Math.round(total * 10) / 10,
      average: Math.round(average * 10) / 10,
      grade: '',
    })
  })

  if (students.length === 0) {
    throw new Error('没有解析到有效学生成绩，请检查表格内容')
  }

  // 排名：总分降序，同分并列（1,2,2,4）
  const sorted = [...students].sort((a, b) => b.total - a.total)
  sorted.forEach((student, idx) => {
    student.rank = idx > 0 && student.total === sorted[idx - 1].total ? sorted[idx - 1].rank : idx + 1
  })
  students.sort((a, b) => a.rank - b.rank)

  const goodLine = passLine + (excellentLine - passLine) / 2
  students.forEach((student) => {
    if (student.average >= excellentLine) student.grade = '优秀'
    else if (student.average >= goodLine) student.grade = '良好'
    else if (student.average >= passLine) student.grade = '及格'
    else student.grade = '不及格'
  })

  const subjectStats: SubjectStat[] = subjects.map((subject) => {
    const values = students.map((s) => s.scores[subject]).filter((v): v is number => typeof v === 'number')
    const sum = values.reduce((a, b) => a + b, 0)
    const passCount = values.filter((v) => v >= passLine).length
    const excellentCount = values.filter((v) => v >= excellentLine).length
    return {
      subject,
      average: values.length ? Math.round((sum / values.length) * 10) / 10 : 0,
      max: values.length ? Math.max(...values) : 0,
      min: values.length ? Math.min(...values) : 0,
      passRate: values.length ? Math.round((passCount / values.length) * 1000) / 10 : 0,
      excellentRate: values.length ? Math.round((excellentCount / values.length) * 1000) / 10 : 0,
      validCount: values.length,
    }
  })

  // 分数段按平均分划分，避免总分满分不同导致分段无意义
  const bandDefs = [
    { label: '0-60', min: 0, max: 60 },
    { label: '60-70', min: 60, max: 70 },
    { label: '70-80', min: 70, max: 80 },
    { label: '80-90', min: 80, max: 90 },
    { label: '90-100', min: 90, max: Number.POSITIVE_INFINITY },
  ]
  const bands: ScoreBand[] = bandDefs.map((band) => {
    const count = students.filter((s) => s.average >= band.min && s.average < band.max).length
    return { label: band.label, count, ratio: Math.round((count / students.length) * 1000) / 10 }
  })

  return { subjects, students, subjectStats, bands, passLine, excellentLine, warnings }
}

/** 学生成绩表现（预览/导出共用）。列序：排名 → 姓名 → 各科 → 总分 → 平均分；缺考显示「—」 */
export function toStudentRows(result: ExamAnalysis): Record<string, unknown>[] {
  return result.students.map((s) => {
    const row: Record<string, unknown> = { 排名: s.rank, 姓名: s.name }
    result.subjects.forEach((subject) => {
      const score = s.scores[subject]
      row[subject] = typeof score === 'number' ? score : '—'
    })
    row['总分'] = s.total
    row['平均分'] = s.average
    return row
  })
}

/** 学科统计表现 */
export function toSubjectRows(result: ExamAnalysis): Record<string, unknown>[] {
  return result.subjectStats.map((s) => ({
    学科: s.subject,
    平均分: s.average,
    最高分: s.max,
    最低分: s.min,
    [`及格率(≥${result.passLine})`]: `${s.passRate}%`,
    [`优秀率(≥${result.excellentLine})`]: `${s.excellentRate}%`,
    有效人数: s.validCount,
  }))
}

/** 分数段人数表 */
export function toBandRows(result: ExamAnalysis): Record<string, unknown>[] {
  return result.bands.map((b) => ({ 分数段: b.label, 人数: b.count, 占比: `${b.ratio}%` }))
}
