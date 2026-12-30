import { loadExcelJS } from '@/lib/excel'
import type { ClassStats } from '@/features/stats/computeStats'

export interface BuildOptions {
  stats: ClassStats
  examName: string
  className: string
  includeRank: boolean
  watermark: boolean
}

const BORDER_THIN = { style: 'thin' as const, color: { argb: 'FFBFBFBF' } }
const CELL_BORDER = { top: BORDER_THIN, left: BORDER_THIN, bottom: BORDER_THIN, right: BORDER_THIN }

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export async function buildNoticeWorkbook(opt: BuildOptions): Promise<ArrayBuffer> {
  const ExcelJS = await loadExcelJS()
  const { stats, examName, className, includeRank, watermark } = opt
  const wb = new ExcelJS.Workbook()
  wb.creator = '分数册'
  wb.created = new Date()

  const table = wb.addWorksheet('成绩册', {
    views: [{ state: 'frozen', ySplit: 3 }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })

  const headers = ['序号', '姓名', ...stats.subjects, '总分', '平均分', ...(includeRank ? ['名次'] : [])]
  const lastCol = headers.length

  table.mergeCells(1, 1, 1, lastCol)
  const titleCell = table.getCell(1, 1)
  titleCell.value = `${examName || '考试成绩'}统计表`
  titleCell.font = { size: 16, bold: true, name: '宋体' }
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
  table.getRow(1).height = 30

  table.mergeCells(2, 1, 2, lastCol)
  const metaCell = table.getCell(2, 1)
  metaCell.value = `班级：${className || '—'}　　人数：${stats.count}　　平均总分：${stats.classAvgTotal}　　平均得分率：${stats.classAvgRate}%`
  metaCell.font = { size: 10, name: '宋体', color: { argb: 'FF555555' } }
  metaCell.alignment = { horizontal: 'center', vertical: 'middle' }
  table.getRow(2).height = 22

  const headerRow = table.getRow(3)
  headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1)
    cell.value = h
    cell.font = { bold: true, size: 10, name: '宋体', color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17324D' } }
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
    cell.border = CELL_BORDER
  })
  headerRow.height = 24

  stats.students.forEach((s, index) => {
    const row = table.getRow(4 + index)
    row.getCell(1).value = index + 1
    row.getCell(2).value = s.name
    stats.subjects.forEach((subject, i) => {
      const v = s.scores[subject]
      row.getCell(3 + i).value = v === null ? '缺考' : v
    })
    row.getCell(3 + stats.subjects.length).value = s.total
    row.getCell(4 + stats.subjects.length).value = s.average
    if (includeRank) row.getCell(5 + stats.subjects.length).value = s.rank

    for (let c = 1; c <= lastCol; c += 1) {
      const cell = row.getCell(c)
      cell.font = { size: 10, name: '宋体' }
      cell.alignment = { horizontal: c === 2 ? 'left' : 'center', vertical: 'middle' }
      cell.border = CELL_BORDER
    }
    row.height = 20
  })

  table.getColumn(1).width = 6
  table.getColumn(2).width = 12
  stats.subjects.forEach((_, i) => {
    table.getColumn(3 + i).width = 10
  })

  const notice = wb.addWorksheet('家长通知书', {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })
  notice.getColumn(1).width = 4
  notice.getColumn(2).width = 16
  notice.getColumn(3).width = 40
  notice.getColumn(4).width = 16

  let cursor = 1
  stats.students.forEach((s) => {
    const titleRow = notice.getRow(cursor)
    notice.mergeCells(cursor, 1, cursor, 4)
    const title = titleRow.getCell(1)
    title.value = `${examName || '考试'}成绩通知单`
    title.font = { size: 14, bold: true, name: '宋体' }
    title.alignment = { horizontal: 'center', vertical: 'middle' }
    titleRow.height = 28
    cursor += 1

    const infoRow = notice.getRow(cursor)
    notice.mergeCells(cursor, 1, cursor, 4)
    const info = infoRow.getCell(1)
    info.value = `班级：${className || '—'}　　姓名：${s.name}　　总分：${s.total}　　平均分：${s.average}${includeRank ? `　　名次：${s.rank}` : ''}`
    info.font = { size: 10, name: '宋体' }
    info.alignment = { horizontal: 'left', vertical: 'middle' }
    infoRow.height = 22
    cursor += 1

    const scoreRow = notice.getRow(cursor)
    notice.mergeCells(cursor, 1, cursor, 4)
    const score = scoreRow.getCell(1)
    score.value = stats.subjects
      .map((subject) => `${subject} ${s.scores[subject] === null ? '缺考' : s.scores[subject]}`)
      .join('　　')
    score.font = { size: 10, name: '宋体' }
    score.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true }
    scoreRow.height = 22
    cursor += 1

    const commentRow = notice.getRow(cursor)
    notice.mergeCells(cursor, 1, cursor, 4)
    const comment = commentRow.getCell(1)
    comment.value = '教师评语：'
    comment.font = { size: 10, name: '宋体' }
    comment.alignment = { horizontal: 'left', vertical: 'top', wrapText: true }
    commentRow.height = 72
    cursor += 1

    const signRow = notice.getRow(cursor)
    notice.mergeCells(cursor, 1, cursor, 4)
    const sign = signRow.getCell(1)
    sign.value = `家长签字：______________　　　　日期：______年____月____日`
    sign.font = { size: 10, name: '宋体' }
    sign.alignment = { horizontal: 'right', vertical: 'middle' }
    signRow.height = 26
    cursor += 2
  })

  if (watermark) {
    const footer = `免费版 · ${className || '班级'} · ${today()}`
    for (const sheet of wb.worksheets) {
      sheet.headerFooter.oddFooter = `&C${footer}`
      sheet.headerFooter.evenFooter = `&C${footer}`
    }
  }

  const buffer = await wb.xlsx.writeBuffer()
  return buffer as ArrayBuffer
}
