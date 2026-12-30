// 导出：成绩册 + 每位学生一张家长通知书（A4 竖版）
// 版式来源：旧站 lib/excel-style.ts 的 downloadParentNotice，去掉 DOM 下载与全局 ExcelJS 依赖

import { loadExcelJS } from '@/lib/excel'
import { buildWatermarkTile } from './watermark'
import type { ExamAnalysis } from '@/features/stats/examStats'

export interface NoticeOptions {
  analysis: ExamAnalysis
  className?: string
  schoolName?: string
  examType?: string
  examDate?: string
  comments?: string[]
  includeGrades?: boolean
  includeRank?: boolean
  /** 免费版标记，付费后传 undefined */
  watermarkText?: string
}

const HEADER_FILL = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF1F4E78' } }
const BORDER_COLOR = { argb: 'FFD9DEE7' }
const BORDER = {
  top: { style: 'thin' as const, color: BORDER_COLOR },
  left: { style: 'thin' as const, color: BORDER_COLOR },
  bottom: { style: 'thin' as const, color: BORDER_COLOR },
  right: { style: 'thin' as const, color: BORDER_COLOR },
}

function sanitizeSheetName(name: string, used: Set<string>): string {
  let base = name.replace(/[\\/?*[\]:]/g, '').slice(0, 28) || '学生'
  let candidate = base
  let n = 2
  while (used.has(candidate)) {
    candidate = `${base.slice(0, 26)}${n++}`
  }
  used.add(candidate)
  return candidate
}

export async function buildNoticeWorkbook(opts: NoticeOptions): Promise<ArrayBuffer> {
  const {
    analysis,
    className = '',
    schoolName = '',
    examType = '',
    examDate = '',
    comments = [],
    includeGrades = true,
    includeRank = false,
    watermarkText,
  } = opts

  const ExcelJS = await loadExcelJS()
  const wb = new ExcelJS.Workbook()
  wb.creator = '分数册'
  wb.created = new Date()

  const today = new Date().toLocaleDateString('zh-CN')
  const usedNames = new Set<string>()

  // 免费版水印：做成平铺背景图铺满每张工作表（含成绩册），打印时每页都有；
  // 同时在页眉写一行文字，作为背景图被某些版本忽略时的兜底
  let watermarkImageId: number | null = null
  if (watermarkText) {
    const tile = buildWatermarkTile(watermarkText)
    if (tile) watermarkImageId = wb.addImage({ base64: tile, extension: 'png' })
  }

  // ---------- 表 1：成绩册 ----------
  const list = wb.addWorksheet('成绩册', {
    views: [{ state: 'frozen', ySplit: 3 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })
  if (watermarkImageId !== null) list.addBackgroundImage(watermarkImageId)
  if (watermarkText) list.headerFooter = { oddHeader: `&C&"微软雅黑,Regular"&9${watermarkText}` }
  const headers = ['序号', '姓名', ...analysis.subjects, '总分', '平均分', ...(includeRank ? ['名次'] : [])]
  const lastCol = headers.length

  list.mergeCells(1, 1, 1, lastCol)
  const title = list.getCell(1, 1)
  title.value = `${examType || '考试'}成绩册`
  title.font = { bold: true, size: 16, name: '微软雅黑', color: { argb: 'FF1F4E78' } }
  title.alignment = { vertical: 'middle', horizontal: 'center' }
  list.getRow(1).height = 34

  list.mergeCells(2, 1, 2, lastCol)
  const meta = list.getCell(2, 1)
  meta.value = [schoolName, className, `人数 ${analysis.students.length}`, examDate].filter(Boolean).join('　　')
  meta.font = { size: 10, name: '微软雅黑', color: { argb: 'FF666666' } }
  meta.alignment = { vertical: 'middle', horizontal: 'center' }
  list.getRow(2).height = 22

  const headRow = list.getRow(3)
  headers.forEach((h, i) => {
    const cell = headRow.getCell(i + 1)
    cell.value = h
    cell.font = { bold: true, size: 10, name: '微软雅黑', color: { argb: 'FFFFFFFF' } }
    cell.fill = HEADER_FILL
    cell.alignment = { vertical: 'middle', horizontal: 'center' }
    cell.border = BORDER
  })
  headRow.height = 24

  analysis.students.forEach((s, i) => {
    const row = list.getRow(4 + i)
    row.getCell(1).value = i + 1
    row.getCell(2).value = s.name
    analysis.subjects.forEach((subject, si) => {
      const score = s.scores[subject]
      row.getCell(3 + si).value = typeof score === 'number' ? score : '—'
    })
    row.getCell(3 + analysis.subjects.length).value = s.total
    row.getCell(4 + analysis.subjects.length).value = s.average
    if (includeRank) row.getCell(5 + analysis.subjects.length).value = s.absentSubjects.length ? `${s.rank}*` : s.rank

    for (let c = 1; c <= lastCol; c += 1) {
      const cell = row.getCell(c)
      cell.font = { size: 10, name: 'Arial' }
      cell.alignment = { vertical: 'middle', horizontal: c === 2 ? 'left' : 'center' }
      cell.border = BORDER
    }
    row.height = 20
  })

  list.getColumn(1).width = 6
  list.getColumn(2).width = 12
  analysis.subjects.forEach((_, i) => {
    list.getColumn(3 + i).width = 10
  })

  // 缺考说明：名次带 * 的注脚，避免家长误解排名
  const absentStudents = analysis.students.filter((s) => s.absentSubjects.length > 0)
  if (absentStudents.length > 0) {
    const noteRow = list.getRow(4 + analysis.students.length + 1)
    list.mergeCells(noteRow.number, 1, noteRow.number, lastCol)
    const note = noteRow.getCell(1)
    const subjectsText = Array.from(new Set(absentStudents.flatMap((s) => s.absentSubjects))).join('、')
    note.value = `* 含缺考科目（${subjectsText}），总分不含该科成绩，名次仅供参考`
    note.font = { size: 9, name: '微软雅黑', color: { argb: 'FF8A6A4F' } }
    note.alignment = { vertical: 'middle', horizontal: 'left' }
    noteRow.height = 18
  }

  // ---------- 表 2..N：每位学生一张通知书 ----------
  const titleText = schoolName ? `${schoolName} 家长通知书` : '家长通知书'

  for (const [index, student] of analysis.students.entries()) {
    const ws = wb.addWorksheet(sanitizeSheetName(student.name, usedNames), {
      views: [{ state: 'frozen', ySplit: 1 }],
    })
    if (watermarkImageId !== null) ws.addBackgroundImage(watermarkImageId)

    ws.pageSetup = {
      paperSize: 9,
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
    }
    ws.headerFooter = {
      ...(watermarkText ? { oddHeader: `&C&"微软雅黑,Regular"&9${watermarkText}` } : {}),
      oddFooter: `&L${examType} ${today}&R第 &P 页 / 共 &N 页`,
    }

    const colCount = includeGrades && analysis.subjects.length > 0 ? analysis.subjects.length + 2 : 4
    ws.getColumn(1).width = 12
    for (let i = 2; i <= colCount; i += 1) ws.getColumn(i).width = 14

    let row = 1

    ws.mergeCells(row, 1, row, colCount)
    const titleCell = ws.getCell(row, 1)
    titleCell.value = titleText
    titleCell.font = { bold: true, size: 18, name: '微软雅黑', color: { argb: 'FF1F4E78' } }
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' }
    ws.getRow(row).height = 40
    row += 1

    if (examType || examDate) {
      ws.mergeCells(row, 1, row, colCount)
      const sub = ws.getCell(row, 1)
      sub.value = `${examType}${examDate ? ` · ${examDate}` : ''}`
      sub.font = { size: 11, name: '微软雅黑', color: { argb: 'FF666666' } }
      sub.alignment = { vertical: 'middle', horizontal: 'center' }
      ws.getRow(row).height = 22
      row += 1
    }
    row += 1

    ws.mergeCells(row, 1, row, colCount)
    const info = ws.getCell(row, 1)
    info.value = `姓名：${student.name}        班级：${className || '________'}        ${
      includeRank ? `班级名次：${student.rank}        ` : ''
    }日期：${examDate || today}`
    info.font = { size: 11, name: '微软雅黑', color: { argb: 'FF1A1A1A' } }
    info.alignment = { vertical: 'middle', horizontal: 'left' }
    ws.getRow(row).height = 24
    row += 2

    if (includeGrades && analysis.subjects.length > 0) {
      const gradeHead = ws.getRow(row)
      gradeHead.getCell(1).value = '科目'
      analysis.subjects.forEach((subject, i) => {
        gradeHead.getCell(2 + i).value = subject
      })
      gradeHead.getCell(colCount).value = '总分'
      for (let c = 1; c <= colCount; c += 1) {
        const cell = gradeHead.getCell(c)
        cell.font = { bold: true, size: 10, name: '微软雅黑', color: { argb: 'FFFFFFFF' } }
        cell.fill = HEADER_FILL
        cell.alignment = { vertical: 'middle', horizontal: 'center' }
        cell.border = BORDER
      }
      ws.getRow(row).height = 22
      row += 1

      const gradeData = ws.getRow(row)
      gradeData.getCell(1).value = '成绩'
      analysis.subjects.forEach((subject, i) => {
        const score = student.scores[subject]
        gradeData.getCell(2 + i).value = typeof score === 'number' ? score : '—'
      })
      gradeData.getCell(colCount).value = student.total
      for (let c = 1; c <= colCount; c += 1) {
        const cell = gradeData.getCell(c)
        cell.font = { size: 10, name: 'Arial' }
        cell.alignment = { vertical: 'middle', horizontal: 'center' }
        cell.border = BORDER
      }
      ws.getRow(row).height = 20
      row += 2
    }

    const labelRow = ws.getRow(row)
    labelRow.getCell(1).value = '评语'
    labelRow.getCell(1).font = { bold: true, size: 11, name: '微软雅黑', color: { argb: 'FF1F4E78' } }
    ws.getRow(row).height = 22
    row += 1

    ws.mergeCells(row, 1, row + 5, colCount)
    const commentCell = ws.getCell(row, 1)
    commentCell.value = comments[index] ?? ''
    commentCell.font = { size: 11, name: '微软雅黑', color: { argb: 'FF1A1A1A' } }
    commentCell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true }
    commentCell.border = BORDER
    for (let r = row; r <= row + 5; r += 1) ws.getRow(r).height = 20
    row += 7

    ws.mergeCells(row, 1, row, colCount)
    const signCell = ws.getCell(row, 1)
    signCell.value = '班主任签字：________________          家长签字：________________          日期：________________'
    signCell.font = { size: 11, name: '微软雅黑', color: { argb: 'FF1A1A1A' } }
    signCell.alignment = { vertical: 'middle', horizontal: 'left' }
    ws.getRow(row).height = 30
  }

  const buffer = await wb.xlsx.writeBuffer()
  return buffer as ArrayBuffer
}
