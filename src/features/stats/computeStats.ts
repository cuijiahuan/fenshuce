import type { ParsedSheet, ParsedStudent } from '@/features/parse/parseScoreSheet'

export interface SubjectStat {
  subject: string
  fullScore: number
  passLine: number
  avg: number
  max: number
  min: number
  passRate: number
}

export interface StudentStat extends ParsedStudent {
  total: number
  average: number
  rank: number
}

export interface ClassStats {
  subjects: string[]
  subjectStats: SubjectStat[]
  students: StudentStat[]
  count: number
  classAvgTotal: number
  classAvgRate: number
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

function guessFullScore(max: number): number {
  if (max <= 100) return 100
  if (max <= 120) return 120
  if (max <= 150) return 150
  return Math.ceil(max / 10) * 10
}

export function computeStats(sheet: ParsedSheet): ClassStats {
  const { subjects, students } = sheet

  const subjectStats: SubjectStat[] = subjects.map((subject) => {
    const values = students
      .map((s) => s.scores[subject])
      .filter((v): v is number => typeof v === 'number')
    const max = values.length ? Math.max(...values) : 0
    const min = values.length ? Math.min(...values) : 0
    const sum = values.reduce((a, b) => a + b, 0)
    const fullScore = guessFullScore(max)
    const passLine = Math.round(fullScore * 0.6)
    const passed = values.filter((v) => v >= passLine).length
    return {
      subject,
      fullScore,
      passLine,
      avg: values.length ? round1(sum / values.length) : 0,
      max,
      min,
      passRate: values.length ? Math.round((passed / values.length) * 100) : 0,
    }
  })

  const withTotal: Omit<StudentStat, 'rank'>[] = students.map((s) => {
    const total = subjects.reduce((sum, subject) => {
      const v = s.scores[subject]
      return sum + (typeof v === 'number' ? v : 0)
    }, 0)
    return { ...s, total: round1(total), average: round1(total / subjects.length) }
  })

  // 按总分降序，同分并列；用下标回填，避免同名同学互相覆盖
  const order = withTotal
    .map((s, index) => ({ index, total: s.total }))
    .sort((a, b) => b.total - a.total)
  const ranks = new Array<number>(withTotal.length)
  order.forEach((cur, i) => {
    const prev = order[i - 1]
    ranks[cur.index] = prev && prev.total === cur.total ? ranks[prev.index] : i + 1
  })

  const stats: StudentStat[] = withTotal.map((s, i) => ({ ...s, rank: ranks[i] }))
  const totalSum = stats.reduce((a, b) => a + b.total, 0)
  const fullSum = subjectStats.reduce((a, b) => a + b.fullScore, 0)

  return {
    subjects,
    subjectStats,
    students: stats,
    count: stats.length,
    classAvgTotal: stats.length ? round1(totalSum / stats.length) : 0,
    classAvgRate: stats.length && fullSum ? Math.round((totalSum / (stats.length * fullSum)) * 100) : 0,
  }
}
