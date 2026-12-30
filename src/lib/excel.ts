import type ExcelJS from 'exceljs'

/**
 * exceljs 的默认导出在不同打包环境下形态不同（命名空间或 default），
 * 统一在这里收口，避免每个调用点各写一套兼容判断。
 */
export async function loadExcelJS(): Promise<typeof ExcelJS> {
  const mod = await import('exceljs')
  const lib = (mod as unknown as { default?: typeof mod }).default ?? mod
  return lib as unknown as typeof ExcelJS
}
