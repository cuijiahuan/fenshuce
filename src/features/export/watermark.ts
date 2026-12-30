/**
 * 生成平铺用的水印位图（斜向、浅色的重复文字）。
 * xlsx 没有 Word 那种「水印」对象，最接近的做法是给工作表设背景图：
 * Excel / WPS 会把背景图铺满整张表，并随打印带到每一页。
 */
export function buildWatermarkTile(text: string): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 400
  canvas.height = 300
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = 'rgba(22, 50, 79, 0.09)'
  ctx.font = '600 20px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // 2×2 均布：文字旋转后仍完整落在画布内，平铺时不会出现半截字
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      ctx.save()
      ctx.translate(100 + col * 200, 75 + row * 150)
      ctx.rotate(-Math.PI / 9)
      ctx.fillText(text, 0, 0)
      ctx.restore()
    }
  }

  return canvas.toDataURL('image/png')
}
