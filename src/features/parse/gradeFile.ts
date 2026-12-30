// 成绩档案建档：列识别、考试信息推断、命名与排序标识
// 来源：旧站 lib/grade-file.ts（真实表格喂出来的），纯函数，浏览器端本地解析

import { loadExcelJS } from '@/lib/excel'

export const STAGES = ['学前', '小学', '初中', '高中', '大学'] as const
export type Stage = (typeof STAGES)[number]

export const SEMESTERS = ['上学期', '下学期'] as const
export type Semester = (typeof SEMESTERS)[number]

export const EXAM_TYPES = ['第一次月考', '第二次月考', '期中考试', '第三次月考', '期末考试', '其他'] as const
export type ExamType = (typeof EXAM_TYPES)[number]

const NAME_PATTERN = /姓名|学生姓名|名字|name/i
const ID_PATTERN = /学号|考号|编号|序号|座号/
const CLASS_PATTERN = /班级|班别|所在班/
const NON_SCORE_PATTERN = /总分|合计|平均|排名|名次|等级|备注|性别|身份证|手机|电话|联系|地址|评语/

export interface ColumnInfo {
  headers: string[]
  /** 姓名列下标，-1 表示未识别出 */
  nameIdx: number
  idIdx: number
  classIdx: number
  scoreIdxs: number[]
}

function isNumericCell(value: string): boolean {
  const v = value.trim().replace(/%$/, '')
  return v !== '' && Number.isFinite(Number(v))
}

/**
 * 判断是否为标题行：
 * - 整行只有一个非空单元格（未展开的合并单元格）
 * - 或整行非空单元格内容完全相同（合并单元格被读取器展开到每一列）
 */
function isTitleRow(row: string[]): boolean {
  const cells = row.map((c) => c.trim()).filter((c) => c !== '')
  if (cells.length <= 1) return true
  return new Set(cells).size === 1
}

/** 去掉表格顶部的大标题行（可能连续多行） */
export function stripTitleRows(matrix: string[][]): string[][] {
  const out = [...matrix]
  while (out.length > 2 && isTitleRow(out[0])) {
    out.shift()
  }
  return out
}

/** 自动识别「姓名 / 学号 / 班级 / 各科成绩」列 */
export function detectColumns(rawMatrix: string[][]): ColumnInfo {
  const matrix = stripTitleRows(rawMatrix)
  if (matrix.length < 2) {
    return { headers: [], nameIdx: -1, idIdx: -1, classIdx: -1, scoreIdxs: [] }
  }

  const headers = matrix[0].map((h, i) => h.trim() || `列${i + 1}`)
  const dataRows = matrix.slice(1).filter((row) => row.some((c) => c.trim() !== ''))

  const nameIdx = headers.findIndex((h) => NAME_PATTERN.test(h))
  const idIdx = headers.findIndex((h) => ID_PATTERN.test(h))
  const classIdx = headers.findIndex((h) => CLASS_PATTERN.test(h))

  // 非成绩列：所有命中关键词的列都要排除（同一张表可能既有「序号」又有「学号」）
  const nonScoreCols = new Set<number>()
  headers.forEach((header, idx) => {
    if (
      NAME_PATTERN.test(header) ||
      ID_PATTERN.test(header) ||
      CLASS_PATTERN.test(header) ||
      NON_SCORE_PATTERN.test(header)
    ) {
      nonScoreCols.add(idx)
    }
  })

  const scoreIdxs: number[] = []
  headers.forEach((header, idx) => {
    if (nonScoreCols.has(idx)) return
    const values = dataRows.map((r) => (r[idx] ?? '').trim()).filter((v) => v !== '')
    if (values.length === 0) return
    if (values.filter(isNumericCell).length / values.length >= 0.8) scoreIdxs.push(idx)
  })

  return { headers, nameIdx, idIdx, classIdx, scoreIdxs }
}

export interface ExamInfo {
  stage: Stage
  schoolYear: string
  semester: Semester
  examType: ExamType
  /** yyyy-mm-dd */
  examDate: string
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function toDateString(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** 按学段推断学年：9 月开学，1-8 月属于上一学年开始的学年 */
function inferSchoolYear(today: Date): string {
  return String(today.getMonth() + 1 >= 9 ? today.getFullYear() : today.getFullYear() - 1)
}

const STAGE_PATTERN: Array<[Stage, RegExp]> = [
  ['学前', /学前|幼儿园|大班|中班|小班/],
  ['小学', /小学|小一|小二|小三|小四|小五|小六|[一二三四五六]年级/],
  ['初中', /初中|初一|初二|初三|七年级|八年级|九年级/],
  ['高中', /高中|高一|高二|高三/],
  ['大学', /大学|学院|本科|专科/],
]

/**
 * 从文件名推断学段 / 学期 / 考试类型 / 学年 / 日期。
 * 推断结果只作建议值，老师可在页面上改。
 */
export function inferExamInfo(fileName: string, today: Date = new Date(), fallbackStage: Stage = '小学'): ExamInfo {
  const name = fileName || ''
  const month = today.getMonth() + 1

  const stage = STAGE_PATTERN.find(([, re]) => re.test(name))?.[0] ?? fallbackStage

  const yearMatch = name.match(/20\d{2}/)
  const schoolYear = yearMatch ? yearMatch[0] : inferSchoolYear(today)

  let semester: Semester
  if (/下学期|第二学期|秋/.test(name)) semester = '下学期'
  else if (/上学期|第一学期|春/.test(name)) semester = '上学期'
  else semester = month >= 2 && month <= 8 ? '上学期' : '下学期'

  let examType: ExamType
  if (/期末/.test(name)) examType = '期末考试'
  else if (/期中/.test(name)) examType = '期中考试'
  else if (/月考\s*3|第三次月考/.test(name)) examType = '第三次月考'
  else if (/月考\s*2|第二次月考/.test(name)) examType = '第二次月考'
  else if (/月考|阶段考|单元/.test(name)) examType = '第一次月考'
  else examType = month >= 2 && month <= 8 ? '期末考试' : '期中考试'

  return { stage, schoolYear, semester, examType, examDate: toDateString(today) }
}

/**
 * 生成排序标识：`{学年}-{学期码}{考试类型码}-{序号}`
 * 例：2026-0105-001 = 2026 学年 · 上学期 · 期末考试 · 第 1 份
 */
export function buildSortKey(
  info: Pick<ExamInfo, 'schoolYear' | 'semester' | 'examType'>,
  existingKeys: string[],
): string {
  const semesterCode = pad2(SEMESTERS.indexOf(info.semester) + 1)
  const typeIdx = EXAM_TYPES.indexOf(info.examType)
  const typeCode = pad2((typeIdx < 0 ? EXAM_TYPES.length - 1 : typeIdx) + 1)
  const prefix = `${info.schoolYear}-${semesterCode}${typeCode}`

  const used = existingKeys
    .filter((k) => k.startsWith(`${prefix}-`))
    .map((k) => Number(k.slice(prefix.length + 1)))
    .filter((n) => Number.isFinite(n))
  const seq = (used.length ? Math.max(...used) : 0) + 1

  return `${prefix}-${String(seq).padStart(3, '0')}`
}

/** 自动生成展示用文件名 */
export function buildDisplayName(
  info: Pick<ExamInfo, 'stage' | 'schoolYear' | 'semester' | 'examType'>,
  ext = 'xlsx',
): string {
  return `${info.stage}_${info.schoolYear}学年度_${info.semester}_${info.examType}.${ext}`
}

/** 二维矩阵 ↔ 制表符文本，用于粘贴与降级存储 */
export function matrixToText(matrix: string[][]): string {
  return matrix.map((row) => row.join('\t')).join('\n')
}

/** 单行切分：逗号分隔时按 CSV 规则处理引号，其余按普通分隔 */
function splitLine(line: string, delimiter: string): string[] {
  if (delimiter !== ',') return line.split(delimiter).map((c) => c.trim())
  const cells: string[] = []
  let current = ''
  let quoted = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else if (ch === '"') {
        quoted = false
      } else {
        current += ch
      }
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ',') {
      cells.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  cells.push(current.trim())
  return cells
}

export function textToMatrix(text: string): string[][] {
  const lines = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => line.trim() !== '')
  if (lines.length === 0) return []
  const delimiter = lines.some((l) => l.includes('\t')) ? '\t' : lines.some((l) => l.includes(',')) ? ',' : ';'
  return lines.map((line) => splitLine(line, delimiter))
}

/** 读取 .xlsx / .csv 为二维字符串数组（仅浏览器端调用，本地解析） */
export async function readWorkbookMatrix(file: File): Promise<string[][]> {
  if (/\.csv$/i.test(file.name)) {
    return textToMatrix(await file.text())
  }
  // ExcelJS 只认 OOXML，旧版二进制 .xls 读不了，直接给出可操作的提示
  if (/\.xls$/i.test(file.name)) {
    throw new Error('这是旧版 .xls 格式，请在 Excel 里「另存为 .xlsx」后再上传')
  }

  const ExcelJS = await loadExcelJS()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer())
  const sheet = workbook.worksheets[0]
  if (!sheet) throw new Error('文件里没有找到工作表')

  const matrix: string[][] = []
  sheet.eachRow((row) => {
    const values: string[] = []
    row.eachCell({ includeEmpty: true }, (cell) => {
      const value = cell.value
      if (value === null || value === undefined) {
        values.push('')
      } else if (typeof value === 'object' && 'result' in value) {
        values.push(String(value.result ?? ''))
      } else {
        values.push(String(value))
      }
    })
    matrix.push(values)
  })
  return matrix
}

/** 判断能否开始统计：必须有姓名列 + 至少 1 列成绩 */
export function canConfirmDraft(info: {
  nameIdx: number
  scoreIdxs: number[]
  semester: string
  examType: string
}): boolean {
  return info.nameIdx >= 0 && info.scoreIdxs.length > 0 && info.semester !== '' && info.examType !== ''
}
