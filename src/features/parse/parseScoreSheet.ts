import { loadExcelJS } from '@/lib/excel'

export interface ParsedStudent {
  name: string
  scores: Record<string, number | null>
}

export interface ParsedSheet {
  subjects: string[]
  students: ParsedStudent[]
  ignoredColumns: string[]
  headerRow: number
}

const NAME_HEADERS = ['姓名', '学生', '学生姓名', '名字', '考生姓名']
const IGNORE_HEADERS = ['学号', '序号', '性别', '班级', '考号', '准考证号', '备注', '身份证', '身份证号']

function normalize(raw: string): string {
  return raw.replace(/\s+/g, '').replace(/[（(].*?[）)]/g, '').trim()
}

function cellNumber(text: string, value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (value && typeof value === 'object' && 'result' in value) {
    const r = (value as { result?: unknown }).result
    if (typeof r === 'number' && Number.isFinite(r)) return r
  }
  const t = text.trim()
  if (!t || /缺考|免考|未考|病假|事假/.test(t)) return null
  const n = Number.parseFloat(t.replace(/[^\d.-]/g, ''))
  return Number.isFinite(n) ? n : null
}

interface AnyCell {
  text: string
  value: unknown
}
interface AnyRow {
  eachCell(opts: { includeEmpty: boolean }, cb: (cell: AnyCell, col: number) => void): void
  getCell(col: number): AnyCell
}
interface AnySheet {
  eachRow(opts: { includeEmpty: boolean }, cb: (row: AnyRow, rowNumber: number) => void): void
}

export async function parseScoreSheet(file: File): Promise<ParsedSheet> {
  const ExcelJS = await loadExcelJS()
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(await file.arrayBuffer())

  const sheet = wb.worksheets[0] as unknown as AnySheet | undefined
  if (!sheet) throw new Error('文件里没有工作表')

  let headerRow = 0
  let nameCol = 0
  let headers: string[] = []

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (headerRow) return
    const texts: string[] = []
    row.eachCell({ includeEmpty: false }, (cell, col) => {
      texts[col - 1] = normalize(cell.text)
    })
    const filled = texts.filter(Boolean)
    if (filled.length < 3) return
    const idx = texts.findIndex((t) => t && NAME_HEADERS.includes(t))
    if (idx >= 0) {
      headerRow = rowNumber
      nameCol = idx + 1
      headers = texts
    }
  })

  if (!headerRow) throw new Error('没找到“姓名”这一列，请确认表格第一行是表头')

  const used = new Set<string>()
  const subjectCols: { subject: string; col: number }[] = []
  headers.forEach((raw, i) => {
    const col = i + 1
    const name = normalize(raw || '')
    if (!name || col === nameCol) return
    if (IGNORE_HEADERS.includes(name)) return
    let subject = name
    let n = 2
    while (used.has(subject)) subject = `${name}${n++}`
    used.add(subject)
    subjectCols.push({ subject, col })
  })

  if (subjectCols.length === 0) throw new Error('没找到科目列，表头里除姓名外至少需要一列成绩')

  const students: ParsedStudent[] = []
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber <= headerRow) return
    const name = row.getCell(nameCol).text.trim()
    if (!name || NAME_HEADERS.includes(normalize(name))) return
    const scores: Record<string, number | null> = {}
    subjectCols.forEach(({ subject, col }) => {
      const cell = row.getCell(col)
      scores[subject] = cellNumber(cell.text, cell.value)
    })
    students.push({ name, scores })
  })

  if (students.length === 0) throw new Error('表头下面没有读到学生数据')

  return {
    subjects: subjectCols.map((s) => s.subject),
    students,
    ignoredColumns: headers.filter((h) => IGNORE_HEADERS.includes(normalize(h || ''))),
    headerRow,
  }
}
