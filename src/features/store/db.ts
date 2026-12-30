// 本地库：学生数据只存在浏览器，不上传服务器
import Dexie, { type Table } from 'dexie'

export interface ClassRow {
  id: string
  name: string
  schoolName: string
  examType: string
  examDate: string
  studentCount: number
  createdAt: number
  updatedAt: number
}

export interface ExamRow {
  id: string
  classId: string
  name: string
  examDate: string
  /** 科目顺序，JSON 数组字符串 */
  subjects: string
  passLine: number
  excellentLine: number
  createdAt: number
}

export interface StudentRow {
  id: string
  classId: string
  name: string
  seq: number
}

export interface ScoreRow {
  id: string
  examId: string
  studentId: string
  subject: string
  score: number | null
}

export interface CommentRow {
  id: string
  studentId: string
  examId: string
  text: string
  updatedAt: number
}

class FenshuceDb extends Dexie {
  classes!: Table<ClassRow, string>
  exams!: Table<ExamRow, string>
  students!: Table<StudentRow, string>
  scores!: Table<ScoreRow, string>
  comments!: Table<CommentRow, string>
  meta!: Table<{ key: string; value: unknown }, string>

  constructor() {
    super('fenshuce')
    this.version(1).stores({
      classes: 'id, updatedAt, name',
      exams: 'id, classId, examDate',
      students: 'id, classId, [classId+seq]',
      scores: 'id, examId, studentId, [examId+subject]',
      comments: 'id, &[studentId+examId]',
      meta: 'key',
    })
  }
}

export const db = new FenshuceDb()
