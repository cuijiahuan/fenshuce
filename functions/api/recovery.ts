import { json, sha256Hex, randomCode, readCookie } from '../_shared'
import type { Env } from '../_shared'

/**
 * 重新生成恢复码。
 * 恢复码只以哈希形式入库，所以无法"查回"，只能重置：
 * 每次调用都会让旧恢复码立即失效，新码只在本响应里出现一次。
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const token = readCookie(request, 'fs_token')
  if (!token) return json({ error: 'no_token' }, 401)

  const now = Date.now()
  const row = await env.DB.prepare(
    `SELECT t.id AS id FROM tokens t
       JOIN entitlements e ON e.token_id = t.id
      WHERE t.token_hash = ? AND t.status = 1 AND e.status = 1 AND e.expires_at > ?
      LIMIT 1`,
  )
    .bind(await sha256Hex(token), now)
    .first<{ id: string }>()

  if (!row) return json({ error: 'no_entitlement' }, 403)

  const recoveryCode = randomCode()
  await env.DB.prepare(`UPDATE tokens SET recovery_hash = ? WHERE id = ?`)
    .bind(await sha256Hex(recoveryCode), row.id)
    .run()

  return json({ ok: true, recoveryCode })
}
