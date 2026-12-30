// 仓储层：页面只依赖这里的函数，将来换境内库只改这一层
import { db, type ClassRow, type ExamRow, type StudentRow, type ScoreRow, type CommentRow } from './db'
import { analyzeGrades, type ExamAnalysis } from '@/features/stats/examStats'

export interface ClassSummary {
  id: string
  name: string
  schoolName: string
  examType: string
  examDate: string
  studentCount: number
  updatedAt: number
}

export interface SaveInput {
  classId?: string
  className: string
  schoolName: string
  examType: string
  examDate: string
  passLine: number
  excellentLine: number
  analysis: ExamAnalysis
  /** 与 analysis.students 顺序一致 */
  comments: string[]
}

export interface LoadedClass {
  classId: string
  className: string
  schoolName: string
  examType: string
  examDate: string
  analysis: ExamAnalysis
  comments: string[]
}

function uid(): string {
  return crypto.randomUUID()
}

export async function saveClass(input: SaveInput): Promise<string> {
  const { analysis } = input
  const now = Date.now()
  const classId = input.classId ?? uid()
  const examId = uid()

  const students: StudentRow[] = analysis.students.map((s, seq) => ({
    id: uid(),
    classId,
    name: s.name,
    seq,
  }))

  const scores: ScoreRow[] = []
  analysis.students.forEach((s, seq) => {
    analysis.subjects.forEach((subject) => {
      const score = s.scores[subject]
      scores.push({
        id: uid(),
        examId,
        studentId: students[seq].id,
        subject,
        score: typeof score === 'number' ? score : null,
      })
    })
  })

  const comments: CommentRow[] = analysis.students
    .map((_, seq) => ({ seq, text: (input.comments[seq] ?? '').trim() }))
    .filter((c) => c.text !== '')
    .map((c) => ({
      id: uid(),
      studentId: students[c.seq].id,
      examId,
      text: c.text,
      updatedAt: now,
    }))

  const classRow: ClassRow = {
    id: classId,
    name: input.className || '未命名班级',
    schoolName: input.schoolName,
    examType: input.examType,
    examDate: input.examDate,
    studentCount: analysis.students.length,
    createdAt: now,
    updatedAt: now,
  }

  const examRow: ExamRow = {
    id: examId,
    classId,
    name: input.examType,
    examDate: input.examDate,
    subjects: JSON.stringify(analysis.subjects),
    passLine: input.passLine,
    excellentLine: input.excellentLine,
    createdAt: now,
  }

  await db.transaction('rw', db.classes, db.exams, db.students, db.scores, db.comments, async () => {
    // 覆盖保存：先清掉这个班的旧考试与旧学生
    const oldExamIds = await db.exams.where({ classId }).primaryKeys() as string[]
    const oldStudentIds = await db.students.where({ classId }).primaryKeys() as string[]
    if (oldExamIds.length) {
      await db.scores.where('examId').anyOf(oldExamIds).delete()
      await db.comments.where('examId').anyOf(oldExamIds).delete()
      await db.exams.bulkDelete(oldExamIds)
    }
    if (oldStudentIds.length) {
      await db.scores.where('studentId').anyOf(oldStudentIds).delete()
      await db.comments.where('studentId').anyOf(oldStudentIds).delete()
      await db.students.bulkDelete(oldStudentIds)
    }

    await db.classes.put(classRow)
    await db.exams.put(examRow)
    await db.students.bulkPut(students)
    await db.scores.bulkPut(scores)
    await db.comments.bulkPut(comments)
  })

  return classId
}

export async function listClasses(): Promise<ClassSummary[]> {
  const rows = await db.classes.orderBy('updatedAt').reverse().toArray()
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    schoolName: r.schoolName,
    examType: r.examType,
    examDate: r.examDate,
    studentCount: r.studentCount,
    updatedAt: r.updatedAt,
  }))
}

export async function loadClass(classId: string): Promise<LoadedClass | null> {
  const classRow = await db.classes.get(classId)
  if (!classRow) return null

  const exam = await db.exams.where({ classId }).first()
  if (!exam) return null

  const students = await db.students.where({ classId }).sortBy('seq')
  const subjects: string[] = JSON.parse(exam.subjects)

  const scores = await db.scores.where({ examId: exam.id }).toArray()
  const scoreMap = new Map<string, number | null>()
  scores.forEach((s) => scoreMap.set(`${s.studentId}|${s.subject}`, s.score))

  // 用矩阵重建分析结果，保证与实时解析走同一套统计逻辑
  const matrix: string[][] = [['姓名', ...subjects]]
  students.forEach((stu) => {
    matrix.push([
      stu.name,
      ...subjects.map((subject) => {
        const score = scoreMap.get(`${stu.id}|${subject}`)
        return typeof score === 'number' ? String(score) : ''
      }),
    ])
  })

  const analysis = analyzeGrades(matrix, exam.passLine, exam.excellentLine)

  const commentRows = await db.comments.where({ examId: exam.id }).toArray()
  const textByStudent = new Map<string, string>()
  commentRows.forEach((c) => textByStudent.set(c.studentId, c.text))

  // analysis 按名次排序，用「姓名 + 总分」把评语对回去；同名同分时按出现顺序依次消耗
  const totalByStudent = new Map<string, number>()
  students.forEach((stu) => {
    let total = 0
    subjects.forEach((subject) => {
      const v = scoreMap.get(`${stu.id}|${subject}`)
      if (typeof v === 'number') total += v
    })
    totalByStudent.set(stu.id, Math.round(total * 10) / 10)
  })

  const used = new Set<string>()
  const comments = analysis.students.map((s) => {
    const match = students.find(
      (stu) => !used.has(stu.id) && stu.name === s.name && totalByStudent.get(stu.id) === s.total,
    )
    if (!match) return ''
    used.add(match.id)
    return textByStudent.get(match.id) ?? ''
  })

  return {
    classId: exam.classId,
    className: classRow.name,
    schoolName: classRow.schoolName,
    examType: classRow.examType,
    examDate: classRow.examDate,
    analysis,
    comments,
  }
}

export async function removeClass(classId: string): Promise<void> {
  await db.transaction('rw', db.classes, db.exams, db.students, db.scores, db.comments, async () => {
    const examIds = await db.exams.where({ classId }).primaryKeys() as string[]
    const studentIds = await db.students.where({ classId }).primaryKeys() as string[]
    if (examIds.length) {
      await db.scores.where('examId').anyOf(examIds).delete()
      await db.comments.where('examId').anyOf(examIds).delete()
      await db.exams.bulkDelete(examIds)
    }
    if (studentIds.length) {
      await db.scores.where('studentId').anyOf(studentIds).delete()
      await db.comments.where('studentId').anyOf(studentIds).delete()
      await db.students.bulkDelete(studentIds)
    }
    await db.classes.delete(classId)
  })
}

export async function clearAll(): Promise<void> {
  await db.transaction('rw', db.classes, db.exams, db.students, db.scores, db.comments, async () => {
    await Promise.all([
      db.classes.clear(),
      db.exams.clear(),
      db.students.clear(),
      db.scores.clear(),
      db.comments.clear(),
    ])
  })
}
